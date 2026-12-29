import { lockedKinds } from '../utils/premium';
/**
 * Serverless rooms: the host's app runs RoomHub and guests reach it through a
 * public MQTT-over-WebSocket broker. Game traffic is end-to-end encrypted
 * (ECDH + AES-GCM) so the broker cannot read hands.
 */
import mqtt, { type MqttClient } from 'mqtt';
import { RoomHub, randomString, type Conn } from './roomHub';
import type { ClientToServerMsg, ServerToClientMsg } from './protocol';

const env = (import.meta as unknown as { env?: Record<string, string> }).env ?? {};
const BROKERS: string[] = env.VITE_RELAY_URLS
  ? env.VITE_RELAY_URLS.split(',')
  : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];

const topic = (code: string, tail: string) => `chaoscards/v2/${code}/${tail}`;

export interface Link {
  send(msg: ClientToServerMsg): void;
  close(): void;
}
export interface LinkEvents {
  onMessage(msg: ServerToClientMsg): void;
  /** Transport came back after a drop: the session must be restored. */
  onRestored(): void;
  onNotice(text: string): void;
}

/* ---------- crypto ---------- */
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function makeKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
  return { pair, pub: b64(await crypto.subtle.exportKey('raw', pair.publicKey)) };
}
async function shared(priv: CryptoKey, peerPub: string) {
  const pub = await crypto.subtle.importKey('raw', unb64(peerPub), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  return crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key: CryptoKey, value: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value)));
  return { iv: b64(iv), d: b64(data) };
}
async function open<T>(key: CryptoKey, iv: string, d: string): Promise<T> {
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(d));
  return JSON.parse(dec.decode(data)) as T;
}

/** Keeps async encrypt/decrypt work in order. */
function queue() {
  let tail: Promise<unknown> = Promise.resolve();
  return (job: () => Promise<unknown>) => {
    tail = tail.then(job).catch(() => {});
  };
}

interface Envelope {
  k: 'hello' | 'welcome' | 'm' | 'bye' | 'hostgone' | 'hostback' | 'closed';
  c?: string;
  pub?: string;
  iv?: string;
  d?: string;
}

function connectBroker(url: string, will: { topic: string; body: Envelope }, timeoutMs = 7000): Promise<MqttClient> {
  return new Promise((resolve, reject) => {
    const client = mqtt.connect(url, {
      clientId: `cc_${randomString(16)}`,
      keepalive: 20,
      reconnectPeriod: 2000,
      connectTimeout: timeoutMs,
      will: { topic: will.topic, payload: JSON.stringify(will.body) as unknown as Buffer, qos: 1, retain: false },
    });
    const timer = setTimeout(() => fail(new Error('timeout')), timeoutMs);
    const fail = (e: Error) => {
      clearTimeout(timer);
      client.end(true);
      reject(e);
    };
    client.once('connect', () => {
      clearTimeout(timer);
      client.removeListener('error', fail);
      client.on('error', () => {});
      resolve(client);
    });
    client.once('error', fail);
  });
}

function parse(payload: Uint8Array): Envelope | null {
  if (payload.length > 64_000) return null;
  try {
    return JSON.parse(dec.decode(payload)) as Envelope;
  } catch {
    return null;
  }
}
const publish = (c: MqttClient, t: string, body: Envelope) => c.publish(t, JSON.stringify(body), { qos: 1 });

/* ---------- host ---------- */
export async function hostRelayRoom(create: ClientToServerMsg, events: LinkEvents): Promise<Link> {
  const code = randomString(5);
  // Listen on every reachable relay, so a guest whose network blocks one can still get in.
  const relays: MqttClient[] = [];
  let closed = false;
  let attach: ((c: MqttClient) => void) | null = null;
  await new Promise<void>((resolve, reject) => {
    let failed = 0;
    for (const url of BROKERS) {
      connectBroker(url, { topic: topic(code, 'all'), body: { k: 'hostgone' } })
        .then((c) => {
          if (closed) return void c.end(true);
          relays.push(c);
          attach?.(c);
          resolve();
        })
        .catch(() => {
          if (++failed === BROKERS.length) reject(new Error('No internet relay reachable. Check your connection.'));
        });
    }
  });

  const keys = await makeKeys();
  // The hub picks room codes itself, so pin it to the code we subscribed to.
  const hub = new RoomHub(5, lockedKinds);
  const self: Conn = { send: (m) => queueMicrotask(() => events.onMessage(rewrite(m))) };
  let hubCode = '';
  const rewrite = (m: ServerToClientMsg): ServerToClientMsg => {
    if (m.type === 'session_joined') {
      hubCode = m.code;
      return { ...m, code, lobby: { ...m.lobby, code } };
    }
    if (m.type === 'lobby_update') return { ...m, lobby: { ...m.lobby, code } };
    return m;
  };

  interface Peer { conn: Conn; key: CryptoKey; pub: string; via: MqttClient; }
  const peers = new Map<string, Peer>();
  const inbox = queue();

  const onPacket = (mq: MqttClient, payload: Uint8Array) => {
    const env = parse(payload);
    const cid = env?.c;
    if (!env || !cid || !/^[A-Z0-9]{8,32}$/.test(cid)) return;
    inbox(async () => {
      if (env.k === 'hello' && env.pub) {
        let peer = peers.get(cid);
        if (!peer || peer.pub !== env.pub) {
          if (!peer && peers.size >= 32) return;
          const key = await shared(keys.pair.privateKey, env.pub);
          const outbox = queue();
          const conn: Conn = {
            send: (m) => outbox(async () => publish(peers.get(cid)!.via, topic(code, `c/${cid}`), { k: 'm', ...(await seal(key, rewrite(m))) })),
          };
          if (peer) hub.drop(peer.conn);
          peer = { conn, key, pub: env.pub, via: mq };
          peers.set(cid, peer);
        }
        publish(mq, topic(code, `c/${cid}`), { k: 'welcome', pub: keys.pub });
        return;
      }
      const peer = peers.get(cid);
      if (!peer) return;
      // A "bye" from a relay the guest is not using is just a losing connection closing.
      if (env.k === 'bye') {
        if (peer.via === mq) hub.drop(peer.conn);
      } else if (env.k === 'm' && env.iv && env.d) {
        const msg = await open<ClientToServerMsg>(peer.key, env.iv, env.d);
        peer.via = mq;
        if (msg.type === 'create_room') return;
        if (msg.type === 'join_room' || msg.type === 'reconnect') {
          hub.handle(peer.conn, { ...msg, code: msg.code === code ? hubCode : '' });
        } else hub.handle(peer.conn, msg);
      }
    });
  };

  let offline = false;
  attach = (mq) => {
    mq.on('message', (_t, payload) => onPacket(mq, payload));
    mq.subscribe(topic(code, 'h'), { qos: 1 });
    mq.on('close', () => {
      if (closed || offline || relays.some((c) => c.connected)) return;
      offline = true;
      events.onNotice('Connection lost, reconnecting…');
    });
    mq.on('connect', () => {
      mq.subscribe(topic(code, 'h'), { qos: 1 }, () => publish(mq, topic(code, 'all'), { k: 'hostback' }));
      if (offline) {
        offline = false;
        events.onNotice('');
      }
    });
  };
  relays.forEach(attach);

  hub.handle(self, create);

  return {
    send: (m) => hub.handle(self, m),
    close: () => {
      closed = true;
      relays.forEach((mq) => {
        publish(mq, topic(code, 'all'), { k: 'closed' });
        mq.end();
      });
      hub.dispose();
    },
  };
}

/* ---------- guest ---------- */
export async function joinRelayRoom(code: string, events: LinkEvents, timeoutMs = 15000): Promise<Link> {
  const cid = randomString(16);
  const keys = await makeKeys();
  const will = { topic: topic(code, 'h'), body: { k: 'bye' as const, c: cid } };
  const mine = topic(code, `c/${cid}`);

  // Ask every relay at once; whichever carries the host answers first.
  const found = await new Promise<{ client: MqttClient; hostPub: string }>((resolve, reject) => {
    const clients: MqttClient[] = [];
    let done = false;
    const finish = (win: MqttClient | null, pub?: string) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearInterval(retry);
      // a polite disconnect, so the relay does not send the "bye" last will
      clients.filter((c) => c !== win).forEach((c) => c.end());
      if (win && pub) resolve({ client: win, hostPub: pub });
      else reject(new Error(clients.length ? `Room "${code}" not found. Check the code and keep the host's app open.` : 'No internet relay reachable. Check your connection.'));
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    // the host may be away for a moment (e.g. sharing the code), so keep knocking
    const retry = setInterval(() => clients.forEach((c) => publish(c, topic(code, 'h'), { k: 'hello', c: cid, pub: keys.pub })), 2000);
    for (const url of BROKERS) {
      connectBroker(url, will, timeoutMs)
        .then((c) => {
          if (done) return c.end();
          clients.push(c);
          c.on('message', (t, payload) => {
            const env = parse(payload);
            if (t === mine && env?.k === 'welcome' && env.pub) finish(c, env.pub);
          });
          c.subscribe(mine, { qos: 1 }, () => publish(c, topic(code, 'h'), { k: 'hello', c: cid, pub: keys.pub }));
        })
        .catch(() => {});
    }
  });

  const mq = found.client;
  const key = await shared(keys.pair.privateKey, found.hostPub);
  const inbox = queue();
  const outbox = queue();
  const hello = () => publish(mq, topic(code, 'h'), { k: 'hello', c: cid, pub: keys.pub });

  mq.removeAllListeners('message');
  mq.on('message', (_t, payload) => {
    const env = parse(payload);
    if (!env) return;
    inbox(async () => {
      if (env.k === 'm' && env.iv && env.d) events.onMessage(await open<ServerToClientMsg>(key, env.iv, env.d));
      else if (env.k === 'closed') events.onMessage({ type: 'kicked', message: 'The host closed the room.' });
      else if (env.k === 'hostgone') events.onNotice('Host connection lost, waiting…');
      else if (env.k === 'hostback') {
        events.onNotice('');
        hello();
        events.onRestored();
      }
    });
  });
  mq.subscribe(topic(code, 'all'), { qos: 1 });

  let dropped = false;
  mq.on('close', () => {
    if (!dropped) events.onNotice('Connection lost, reconnecting…');
    dropped = true;
  });
  mq.on('connect', () => {
    if (!dropped) return;
    dropped = false;
    mq.subscribe([mine, topic(code, 'all')], { qos: 1 }, () => {
      events.onNotice('');
      hello();
      events.onRestored();
    });
  });

  return {
    send: (m) => outbox(async () => publish(mq, topic(code, 'h'), { k: 'm', c: cid, ...(await seal(key, m)) })),
    close: () => {
      outbox(async () => {
        publish(mq, topic(code, 'h'), { k: 'bye', c: cid });
        mq.end();
      });
    },
  };
}
