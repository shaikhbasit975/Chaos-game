/** One interface for both transports: internet relay (default) and self-hosted server. */
import { PROTOCOL_VERSION } from '../engine/deckConfig';
import type { PlayerProfile, RoomSettings } from '../engine/types';
import type { ClientToServerMsg, ServerToClientMsg } from './protocol';
import type { Link, LinkEvents } from './relay';

const env = (import.meta as unknown as { env?: Record<string, string> }).env ?? {};
const SERVER_URL = env.VITE_SERVER_URL ?? '';

function wsUrl(base: string): string {
  let raw = base.trim().replace(/\/$/, '').replace(/\/ws$/, '');
  if (!raw) raw = window.location.origin;
  if (!/^[a-z]+:\/\//i.test(raw)) raw = `http://${raw}`;
  return `${raw.replace(/^http/i, 'ws')}/ws`;
}

function serverLink(base: string, events: LinkEvents): Promise<Link> {
  return new Promise((resolve, reject) => {
    let ws: WebSocket;
    let closed = false;
    let opened = false;
    let retries = 0;
    let beat = 0;
    const link: Link = {
      send: (m) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(m)),
      close: () => {
        closed = true;
        window.clearInterval(beat);
        ws.close();
      },
    };
    const openSocket = () => {
      ws = new WebSocket(wsUrl(base));
      const timeout = window.setTimeout(() => ws.close(), 6000);
      ws.onopen = () => {
        window.clearTimeout(timeout);
        retries = 0;
        if (opened) {
          events.onNotice('');
          events.onRestored();
        } else {
          opened = true;
          beat = window.setInterval(() => link.send({ type: 'ping', ts: Date.now() }), 15000);
          resolve(link);
        }
      };
      ws.onmessage = (ev) => {
        try {
          events.onMessage(JSON.parse(String(ev.data)) as ServerToClientMsg);
        } catch {
          // ignore malformed packets
        }
      };
      ws.onclose = () => {
        window.clearTimeout(timeout);
        if (!opened) return reject(new Error('Could not reach the server.'));
        if (closed) return;
        if (retries++ < 8) {
          events.onNotice('Connection lost, reconnecting…');
          window.setTimeout(openSocket, 1500);
        } else events.onMessage({ type: 'kicked', message: 'Lost connection to the server.' });
      };
    };
    try {
      openSocket();
    } catch {
      reject(new Error('Invalid server address.'));
    }
  });
}

class Net {
  private link: Link | null = null;
  private attempt = 0;
  private session: { code: string; playerId: string; sessionToken: string } | null = null;
  private listeners = new Set<(m: ServerToClientMsg) => void>();
  private noticeListeners = new Set<(t: string) => void>();

  onMessage(cb: (m: ServerToClientMsg) => void) {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }
  onNotice(cb: (t: string) => void) {
    this.noticeListeners.add(cb);
    return () => {
      this.noticeListeners.delete(cb);
    };
  }

  private events(attempt: number): LinkEvents {
    return {
      onMessage: (msg) => {
        if (attempt !== this.attempt) return;
        if (msg.type === 'session_joined') {
          this.session = { code: msg.code, playerId: msg.playerId, sessionToken: msg.sessionToken };
        }
        // Timers run on the host clock; shift them onto this device's clock.
        if ((msg.type === 'game_state' || msg.type === 'session_joined') && msg.game && msg.serverNow) {
          msg.game.turnStartedAt += Date.now() - msg.serverNow;
        }
        this.listeners.forEach((l) => l(msg));
      },
      onRestored: () => {
        if (attempt === this.attempt && this.session) {
          this.link?.send({ type: 'reconnect', ...this.session, protocolVersion: PROTOCOL_VERSION });
        }
      },
      onNotice: (t) => {
        if (attempt === this.attempt) this.noticeListeners.forEach((l) => l(t));
      },
    };
  }

  private async adopt(attempt: number, pending: Promise<Link>): Promise<Link> {
    const link = await pending;
    if (attempt !== this.attempt) {
      link.close(); // user backed out while we were connecting
      throw new Error('cancelled');
    }
    this.link = link;
    return link;
  }

  async create(settings: RoomSettings, profile: PlayerProfile): Promise<void> {
    this.close();
    const attempt = this.attempt;
    const msg: ClientToServerMsg = { type: 'create_room', settings, profile, protocolVersion: PROTOCOL_VERSION };
    const events = this.events(attempt);
    if (!SERVER_URL && globalThis.crypto?.subtle) {
      try {
        const { hostRelayRoom } = await import('./relay');
        await this.adopt(attempt, hostRelayRoom(msg, events));
        return;
      } catch (e) {
        if (attempt !== this.attempt) throw e;
        // No internet relay: fall back to a server on this origin (LAN play).
        const link = await this.adopt(attempt, serverLink('', events)).catch(() => {
          throw e;
        });
        link.send(msg);
        return;
      }
    }
    (await this.adopt(attempt, serverLink(SERVER_URL, events))).send(msg);
  }

  async join(code: string, pin: string | undefined, profile: PlayerProfile, hostUrl?: string): Promise<void> {
    this.close();
    const attempt = this.attempt;
    const msg: ClientToServerMsg = { type: 'join_room', code, pin, profile, protocolVersion: PROTOCOL_VERSION };
    const events = this.events(attempt);
    if (!hostUrl && !SERVER_URL && globalThis.crypto?.subtle) {
      try {
        const { joinRelayRoom } = await import('./relay');
        (await this.adopt(attempt, joinRelayRoom(code, events))).send(msg);
        return;
      } catch (e) {
        if (attempt !== this.attempt) throw e;
        const link = await this.adopt(attempt, serverLink('', events)).catch(() => {
          throw e;
        });
        link.send(msg);
        return;
      }
    }
    (await this.adopt(attempt, serverLink(hostUrl || SERVER_URL, events))).send(msg);
  }

  send(msg: ClientToServerMsg) {
    this.link?.send(msg);
  }

  close() {
    this.attempt++;
    this.link?.close();
    this.link = null;
    this.session = null;
  }
}

export const net = new Net();

export function makeActionId(): string {
  return `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
