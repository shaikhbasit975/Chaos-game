import mqtt, { type MqttClient } from 'mqtt';
import { BOT_NAMES, DEFAULT_ROOM_SETTINGS, QUICK_EMOTES } from '../engine/deckConfig';
import {
  buildClientView,
  callChaos,
  catchChaos,
  createMatch,
  drawCard,
  passAfterDraw,
  playCard,
  resolveTimerExpiry,
  respondToAttack,
} from '../engine/gameEngine';
import { chooseBotDecision } from '../engine/botEngine';
import type {
  BotDifficulty,
  GameSnapshot,
  LobbyRoomView,
  PlayerProfile,
  RoomSettings,
} from '../engine/types';
import type { ClientToServerMsg, ServerToClientMsg } from './protocol';

export type RoomConnectionStatus = 'disconnected' | 'connecting' | 'connected';

const TOPIC_PREFIX = 'chaoscards/v2/r/';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Public TLS WebSocket relay brokers (TCP 443/8084/8884 — works on 4G/5G, Wi-Fi & APKs)
const RELAY_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

function generateRoomCode(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return code;
}

function randomHex(byteCount = 8): string {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function safeText(input: unknown, fallback: string, maxLen: number): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.trim().replace(/[\r\n\t<>]/g, '').slice(0, maxLen);
  return cleaned || fallback;
}

function safePin(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.replace(/\D/g, '').slice(0, 6);
}

function sanitizeProfile(profile?: Partial<PlayerProfile>): PlayerProfile {
  return {
    nickname: safeText(profile?.nickname, 'Player', 18),
    avatarId: safeText(profile?.avatarId, 'chaos_cat', 32),
    avatarColor: /^#[0-9a-fA-F]{6}$/.test(profile?.avatarColor ?? '')
      ? (profile!.avatarColor as string)
      : '#8B5CF6',
  };
}

function sanitizeSettings(raw?: Partial<RoomSettings>): RoomSettings {
  const mode =
    raw?.mode && ['classic', 'extreme', 'speed', 'team', 'bot'].includes(raw.mode)
      ? raw.mode
      : DEFAULT_ROOM_SETTINGS.mode;
  const maxPlayers = Math.max(2, Math.min(8, Math.round(Number(raw?.maxPlayers ?? 4))));
  const startingCards = [5, 7, 10].includes(Number(raw?.startingCards))
    ? (Number(raw!.startingCards) as 5 | 7 | 10)
    : 7;
  const turnDurationSec =
    mode === 'speed' ? 5 : Math.max(5, Math.min(45, Math.round(Number(raw?.turnDurationSec ?? 20))));
  const pin = raw?.isPrivate ? safePin(raw.pin) : '';

  return {
    roomName: safeText(raw?.roomName, 'Chaos Table', 26),
    maxPlayers,
    mode,
    startingCards,
    turnDurationSec,
    powerCardsEnabled: Boolean(raw?.powerCardsEnabled ?? mode !== 'classic'),
    stackingEnabled: Boolean(raw?.stackingEnabled ?? true),
    chaosEventsEnabled: Boolean(raw?.chaosEventsEnabled ?? mode === 'extreme'),
    chaosEventEveryTurns: Math.max(4, Math.min(16, Math.round(Number(raw?.chaosEventEveryTurns ?? 8)))),
    isPrivate: Boolean(raw?.isPrivate && pin.length >= 4),
    pin,
    botCount: Math.max(0, Math.min(maxPlayers - 1, Math.round(Number(raw?.botCount ?? 0)))),
    botDifficulty:
      raw?.botDifficulty && ['easy', 'medium', 'hard'].includes(raw.botDifficulty)
        ? raw.botDifficulty
        : 'medium',
  };
}

function hostTopic(code: string): string {
  return `${TOPIC_PREFIX}${code.toUpperCase()}/host`;
}

function playerInboxTopic(code: string, inboxId: string): string {
  return `${TOPIC_PREFIX}${code.toUpperCase()}/p/${inboxId}`;
}

interface RelayEnvelope {
  fromInbox: string;
  sessionToken?: string;
  payload: ClientToServerMsg;
}

interface HostMember {
  id: string;
  inboxId: string;
  sessionToken: string;
  nickname: string;
  avatarId: string;
  avatarColor: string;
  isBot: boolean;
  botDifficulty?: BotDifficulty;
  isHost: boolean;
  connected: boolean;
  ready: boolean;
  teamId: 0 | 1 | null;
  lastSeenAt: number;
}

interface HostRoom {
  code: string;
  settings: RoomSettings;
  members: HostMember[];
  status: 'lobby' | 'playing' | 'finished';
  game: GameSnapshot | null;
}

/**
 * Zero-config phone-to-phone / browser-to-browser multiplayer room client.
 * Uses TLS WebSocket relay topics scoped strictly to a 4-character Room ID.
 * No server address, IP, port forwarding, or login required — works across Wi-Fi & 4G/5G.
 */
export class ChaosRoomRelayClient {
  private client: MqttClient | null = null;
  private hostRoom: HostRoom | null = null;
  private hostSelfId = '';
  private guestRoomCode = '';
  private guestInboxId = '';
  private guestSessionToken = '';
  private status: RoomConnectionStatus = 'disconnected';
  private listeners = new Set<(msg: ServerToClientMsg) => void>();
  private statusListeners = new Set<(status: RoomConnectionStatus) => void>();
  private heartbeatTimer: number | null = null;
  private botTimer: number | null = null;
  private turnTimer: number | null = null;
  private joinWaitTimer: number | null = null;
  private activeJoinResolve: (() => void) | null = null;
  private activeJoinReject: ((err: Error) => void) | null = null;

  onMessage(cb: (msg: ServerToClientMsg) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  onStatus(cb: (status: RoomConnectionStatus) => void): () => void {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => this.statusListeners.delete(cb);
  }

  private emit(msg: ServerToClientMsg): void {
    for (const cb of this.listeners) cb(msg);
  }

  private setStatus(next: RoomConnectionStatus): void {
    this.status = next;
    for (const cb of this.statusListeners) cb(next);
  }

  private clearTimers(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.botTimer !== null) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    if (this.turnTimer !== null) {
      window.clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
    if (this.joinWaitTimer !== null) {
      window.clearTimeout(this.joinWaitTimer);
      this.joinWaitTimer = null;
    }
  }

  private async connectBroker(): Promise<MqttClient> {
    let lastErr: Error | null = null;
    for (const brokerUrl of RELAY_BROKERS) {
      try {
        const client = await new Promise<MqttClient>((resolve, reject) => {
          let settled = false;
          const c = mqtt.connect(brokerUrl, {
            clientId: `chaos_${randomHex(6)}`,
            clean: true,
            connectTimeout: 5000,
            reconnectPeriod: 2500,
            keepalive: 25,
          });

          const timer = window.setTimeout(() => {
            if (settled) return;
            settled = true;
            c.end(true);
            reject(new Error('Connection timed out.'));
          }, 5500);

          c.once('connect', () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            resolve(c);
          });

          c.once('error', (err) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            c.end(true);
            reject(err instanceof Error ? err : new Error('Relay unavailable.'));
          });
        });
        return client;
      } catch (err) {
        lastErr = err instanceof Error ? err : new Error('Could not reach relay.');
      }
    }
    throw lastErr ?? new Error('Internet connection unavailable. Turn on Wi-Fi or mobile data and try again.');
  }

  private subscribeTopic(client: MqttClient, topic: string): Promise<void> {
    return new Promise((resolve, reject) => {
      client.subscribe(topic, { qos: 1 }, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  private publishJson(topic: string, data: unknown): void {
    if (!this.client || !this.client.connected) return;
    try {
      this.client.publish(topic, JSON.stringify(data), { qos: 1 });
    } catch {
      // Ignore transient publish failure
    }
  }

  /**
   * Create a room and receive a 4-character Room ID directly.
   * Anyone on another phone can enter that ID to join right away.
   */
  async createRoom(settingsRaw: RoomSettings, profileRaw: PlayerProfile): Promise<void> {
    this.disconnect();
    this.setStatus('connecting');

    const settings = sanitizeSettings(settingsRaw);
    const profile = sanitizeProfile(profileRaw);
    const code = generateRoomCode();

    try {
      const client = await this.connectBroker();
      this.client = client;

      const inboxTopic = hostTopic(code);
      await this.subscribeTopic(client, inboxTopic);

      this.initHostRoom(client, code, settings, profile);
      this.setStatus('connected');
    } catch (err) {
      this.disconnect();
      throw err instanceof Error
        ? err
        : new Error('Unable to create room. Check your internet connection.');
    }
  }

  /**
   * Join an existing room using only the 4-character Room ID (and optional PIN).
   */
  async joinRoom(params: {
    code: string;
    pin?: string;
    profile: PlayerProfile;
    protocolVersion: number;
  }): Promise<void> {
    const cleanCode = params.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanCode.length < 3) {
      throw new Error('Enter a valid Room ID.');
    }

    this.disconnect();
    this.setStatus('connecting');

    const profile = sanitizeProfile(params.profile);
    const inboxId = randomHex(12); // unguessable private inbox for hidden hand privacy
    this.guestRoomCode = cleanCode;
    this.guestInboxId = inboxId;
    this.guestSessionToken = '';

    try {
      const client = await this.connectBroker();
      this.client = client;

      const myTopic = playerInboxTopic(cleanCode, inboxId);
      await this.subscribeTopic(client, myTopic);

      client.on('message', (topic, payloadBuf) => {
        if (topic !== myTopic) return;
        let msg: ServerToClientMsg;
        try {
          msg = JSON.parse(payloadBuf.toString()) as ServerToClientMsg;
        } catch {
          return;
        }

        if (msg.type === 'session_joined') {
          this.guestSessionToken = msg.sessionToken;
          if (this.joinWaitTimer !== null) {
            window.clearTimeout(this.joinWaitTimer);
            this.joinWaitTimer = null;
          }
          if (this.activeJoinResolve) {
            const done = this.activeJoinResolve;
            this.activeJoinResolve = null;
            this.activeJoinReject = null;
            done();
          }
          this.startGuestHeartbeat();
        } else if (msg.type === 'error' && this.activeJoinReject) {
          if (this.joinWaitTimer !== null) {
            window.clearTimeout(this.joinWaitTimer);
            this.joinWaitTimer = null;
          }
          const fail = this.activeJoinReject;
          this.activeJoinResolve = null;
          this.activeJoinReject = null;
          fail(new Error(msg.message));
          return;
        }

        this.emit(msg);
      });

      this.setStatus('connected');

      await new Promise<void>((resolve, reject) => {
        this.activeJoinResolve = resolve;
        this.activeJoinReject = reject;

        this.joinWaitTimer = window.setTimeout(() => {
          this.joinWaitTimer = null;
          if (this.activeJoinReject) {
            const fail = this.activeJoinReject;
            this.activeJoinResolve = null;
            this.activeJoinReject = null;
            fail(
              new Error(
                `Room "${cleanCode}" not found. Ask the host to keep the lobby open and check the Room ID.`,
              ),
            );
          }
        }, 7000);

        const env: RelayEnvelope = {
          fromInbox: inboxId,
          payload: {
            type: 'join_room',
            code: cleanCode,
            pin: params.pin?.trim() || undefined,
            profile,
            protocolVersion: params.protocolVersion,
          },
        };
        this.publishJson(hostTopic(cleanCode), env);
      });
    } catch (err) {
      this.disconnect();
      throw err instanceof Error ? err : new Error('Could not join room.');
    }
  }

  private startGuestHeartbeat(): void {
    if (this.heartbeatTimer !== null) window.clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = window.setInterval(() => {
      if (this.guestRoomCode && this.guestInboxId) {
        this.send({ type: 'ping', ts: Date.now() });
      }
    }, 12000);
  }

  private initHostRoom(
    client: MqttClient,
    code: string,
    settings: RoomSettings,
    profile: PlayerProfile,
  ): void {
    const hostId = `p_${randomHex(5)}`;
    const sessionToken = randomHex(12);
    const hostInbox = randomHex(12);
    this.hostSelfId = hostId;

    const room: HostRoom = {
      code,
      settings,
      members: [
        {
          id: hostId,
          inboxId: hostInbox,
          sessionToken,
          nickname: profile.nickname,
          avatarId: profile.avatarId,
          avatarColor: profile.avatarColor,
          isBot: false,
          isHost: true,
          connected: true,
          ready: true,
          teamId: settings.mode === 'team' ? 0 : null,
          lastSeenAt: Date.now(),
        },
      ],
      status: 'lobby',
      game: null,
    };

    for (let i = 0; i < settings.botCount && room.members.length < settings.maxPlayers; i++) {
      room.members.push(this.createBotMember(room, settings.botDifficulty));
    }

    this.hostRoom = room;
    const expectedTopic = hostTopic(code);

    client.on('message', (topic, payloadBuf) => {
      if (topic !== expectedTopic || !this.hostRoom) return;
      let env: RelayEnvelope;
      try {
        env = JSON.parse(payloadBuf.toString()) as RelayEnvelope;
      } catch {
        return;
      }
      if (!env?.fromInbox || !env.payload || typeof env.payload !== 'object') return;

      const msg = env.payload;
      if (msg.type === 'ping') {
        const member = this.hostRoom.members.find((m) => m.inboxId === env.fromInbox);
        if (member) member.lastSeenAt = Date.now();
        this.publishJson(playerInboxTopic(this.hostRoom.code, env.fromInbox), {
          type: 'pong',
          ts: msg.ts,
        } satisfies ServerToClientMsg);
        return;
      }

      if (msg.type === 'join_room') {
        this.handleHostJoin(env.fromInbox, msg);
        return;
      }

      const actor = this.hostRoom.members.find(
        (m) => m.inboxId === env.fromInbox && (!m.sessionToken || m.sessionToken === env.sessionToken),
      );
      if (!actor) return;
      actor.lastSeenAt = Date.now();
      this.handleHostAction(actor, msg);
    });

    // Notify local host UI immediately
    this.emit({
      type: 'session_joined',
      code,
      playerId: hostId,
      sessionToken,
      lobby: this.getLobbyView(room),
      game: null,
    });
  }

  private handleHostJoin(
    fromInbox: string,
    msg: Extract<ClientToServerMsg, { type: 'join_room' }>,
  ): void {
    const room = this.hostRoom;
    if (!room) return;
    const replyTopic = playerInboxTopic(room.code, fromInbox);

    // Idempotent duplicate join guard (e.g., broker redelivery)
    const existing = room.members.find((m) => m.inboxId === fromInbox);
    if (existing) {
      this.publishJson(replyTopic, {
        type: 'session_joined',
        code: room.code,
        playerId: existing.id,
        sessionToken: existing.sessionToken,
        lobby: this.getLobbyView(room),
        game: room.game ? buildClientView(room.game, existing.id) : null,
      } satisfies ServerToClientMsg);
      return;
    }

    if (room.status !== 'lobby') {
      this.publishJson(replyTopic, {
        type: 'error',
        message: 'This match is already in progress.',
      } satisfies ServerToClientMsg);
      return;
    }
    if (room.members.length >= room.settings.maxPlayers) {
      this.publishJson(replyTopic, {
        type: 'error',
        message: 'This room is full.',
      } satisfies ServerToClientMsg);
      return;
    }
    if (room.settings.isPrivate && safePin(msg.pin) !== room.settings.pin) {
      this.publishJson(replyTopic, {
        type: 'error',
        message: 'Incorrect room PIN.',
      } satisfies ServerToClientMsg);
      return;
    }

    const profile = sanitizeProfile(msg.profile);
    const playerId = `p_${randomHex(5)}`;
    const sessionToken = randomHex(12);
    const team0Count = room.members.filter((m) => m.teamId === 0).length;
    const team1Count = room.members.filter((m) => m.teamId === 1).length;

    const member: HostMember = {
      id: playerId,
      inboxId: fromInbox,
      sessionToken,
      nickname: profile.nickname,
      avatarId: profile.avatarId,
      avatarColor: profile.avatarColor,
      isBot: false,
      isHost: false,
      connected: true,
      ready: false,
      teamId: room.settings.mode === 'team' ? (team0Count <= team1Count ? 0 : 1) : null,
      lastSeenAt: Date.now(),
    };

    room.members.push(member);

    this.sendToMember(member, {
      type: 'session_joined',
      code: room.code,
      playerId,
      sessionToken,
      lobby: this.getLobbyView(room),
      game: null,
    });
    this.broadcastLobby();
  }

  private handleHostAction(actor: HostMember, msg: ClientToServerMsg): void {
    const room = this.hostRoom;
    if (!room) return;

    if (msg.type === 'leave_room') {
      if (actor.isHost) {
        for (const m of room.members) {
          if (!m.isHost && !m.isBot) {
            this.sendToMember(m, { type: 'kicked', message: 'The host closed this room.' });
          }
        }
        window.setTimeout(() => this.disconnect(), 80);
        return;
      }
      room.members = room.members.filter((m) => m.id !== actor.id);
      this.broadcastLobby();
      return;
    }

    if (msg.type === 'set_ready') {
      actor.ready = Boolean(msg.ready);
      this.broadcastLobby();
      return;
    }

    if (msg.type === 'toggle_team' && actor.isHost && room.status === 'lobby') {
      const target = room.members.find((m) => m.id === msg.targetPlayerId);
      if (target) {
        target.teamId = target.teamId === 0 ? 1 : 0;
        this.broadcastLobby();
      }
      return;
    }

    if (msg.type === 'add_bot' && actor.isHost && room.status === 'lobby') {
      if (room.members.length < room.settings.maxPlayers) {
        room.members.push(this.createBotMember(room, room.settings.botDifficulty));
        this.broadcastLobby();
      }
      return;
    }

    if (msg.type === 'remove_bot' && actor.isHost && room.status === 'lobby') {
      room.members = room.members.filter((m) => !(m.isBot && m.id === msg.botId));
      this.broadcastLobby();
      return;
    }

    if (msg.type === 'kick_player' && actor.isHost && room.status === 'lobby') {
      const target = room.members.find((m) => m.id === msg.targetPlayerId && !m.isHost);
      if (target) {
        this.sendToMember(target, { type: 'kicked', message: 'You were removed by the host.' });
        room.members = room.members.filter((m) => m.id !== target.id);
        this.broadcastLobby();
      }
      return;
    }

    if (msg.type === 'start_match' && actor.isHost && room.status === 'lobby') {
      const err = this.startHostMatch();
      if (err) this.sendToMember(actor, { type: 'error', message: err });
      return;
    }

    if (msg.type === 'rematch' && actor.isHost) {
      room.status = 'lobby';
      room.game = null;
      this.clearHostGameTimers();
      room.members.forEach((m) => {
        m.ready = m.isHost || m.isBot;
      });
      this.broadcastLobby();
      const err = this.startHostMatch();
      if (err) this.broadcastLobby();
      return;
    }

    if (msg.type === 'send_emote') {
      const def = QUICK_EMOTES.find((e) => e.id === msg.emoteId);
      if (!def) return;
      const payload = {
        id: `em_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        playerId: actor.id,
        playerName: actor.nickname,
        emoteId: def.id,
        label: def.label,
        timestamp: Date.now(),
      };
      for (const m of room.members) {
        if (!m.isBot) this.sendToMember(m, { type: 'emote', emote: payload });
      }
      return;
    }

    if (msg.type === 'game_action' && room.game && room.game.phase === 'playing') {
      const act = msg.action;
      let res;
      if (act.kind === 'play') {
        res = playCard(room.game, {
          playerId: actor.id,
          cardId: act.cardId,
          chosenColor: act.chosenColor,
          targetPlayerId: act.targetPlayerId,
          passBombToId: act.passBombToId,
          actionId: act.actionId,
        });
      } else if (act.kind === 'draw') {
        res = drawCard(room.game, { playerId: actor.id, actionId: act.actionId });
      } else if (act.kind === 'pass') {
        res = passAfterDraw(room.game, { playerId: actor.id, actionId: act.actionId });
      } else if (act.kind === 'respond') {
        res = respondToAttack(room.game, {
          playerId: actor.id,
          response: act.response,
          cardId: act.cardId,
          chosenColor: act.chosenColor,
          actionId: act.actionId,
        });
      } else if (act.kind === 'call_chaos') {
        res = callChaos(room.game, { playerId: actor.id });
      } else if (act.kind === 'catch_chaos') {
        res = catchChaos(room.game, { catcherId: actor.id, targetId: act.targetId });
      }

      if (!res) return;
      if (!res.ok) {
        this.sendToMember(actor, { type: 'error', message: res.error ?? 'Action rejected' });
        return;
      }
      room.game = res.state;
      this.broadcastGame();
      this.scheduleHostLoops();
    }
  }

  private startHostMatch(): string | null {
    const room = this.hostRoom;
    if (!room) return 'Room unavailable.';
    if (room.members.length < 2) {
      return 'Need at least 2 players to start.';
    }
    const humans = room.members.filter((m) => !m.isBot);
    if (humans.some((h) => !h.isHost && !h.ready)) {
      return 'Wait for all players to mark Ready.';
    }
    room.status = 'playing';
    room.game = createMatch({
      id: `${room.code}_${Date.now()}`,
      settings: room.settings,
      players: room.members.map((m, idx) => ({
        id: m.id,
        nickname: m.nickname,
        avatarId: m.avatarId,
        avatarColor: m.avatarColor,
        isBot: m.isBot,
        botDifficulty: m.botDifficulty,
        isHost: m.isHost,
        connected: m.connected,
        ready: true,
        teamId: room.settings.mode === 'team' ? (m.teamId ?? ((idx % 2) as 0 | 1)) : null,
      })),
    });
    this.broadcastLobby();
    this.broadcastGame();
    this.scheduleHostLoops();
    return null;
  }

  private clearHostGameTimers(): void {
    if (this.botTimer !== null) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    if (this.turnTimer !== null) {
      window.clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
  }

  private scheduleHostLoops(): void {
    this.clearHostGameTimers();
    const room = this.hostRoom;
    if (!room || !room.game || room.game.phase !== 'playing') {
      if (room?.game?.phase === 'finished') {
        room.status = 'finished';
        this.broadcastLobby();
      }
      return;
    }

    const game = room.game;
    const activeId = game.pendingAttack
      ? game.pendingAttack.targetPlayerId
      : game.players[game.currentTurnIndex]?.id;
    const activeMember = room.members.find((m) => m.id === activeId);

    // Strictly cap bot delay <= 5000ms
    if (activeMember?.isBot) {
      const MAX_BOT_DELAY_MS = 5000;
      const rawDelay =
        game.settings.mode === 'speed'
          ? 1600 + Math.floor(Math.random() * 1000)
          : 2600 + Math.floor(Math.random() * 1800);
      const delay = Math.min(MAX_BOT_DELAY_MS, Math.max(1500, rawDelay));
      this.botTimer = window.setTimeout(() => {
        if (!this.hostRoom || !this.hostRoom.game || this.hostRoom.game.phase !== 'playing') return;
        const currGame = this.hostRoom.game;
        const view = buildClientView(currGame, activeMember.id);
        const decision = chooseBotDecision(view, activeMember.botDifficulty ?? 'medium');
        if (!decision) return;

        if (decision.type === 'play') {
          const res = playCard(currGame, {
            playerId: activeMember.id,
            cardId: decision.cardId,
            chosenColor: decision.chosenColor,
            targetPlayerId: decision.targetPlayerId,
          });
          if (res.ok) this.hostRoom.game = res.state;
        } else if (decision.type === 'respond') {
          const res = respondToAttack(currGame, {
            playerId: activeMember.id,
            response: decision.response,
            cardId: decision.cardId,
            chosenColor: decision.chosenColor,
          });
          if (res.ok) this.hostRoom.game = res.state;
        } else if (decision.type === 'draw') {
          const res = drawCard(currGame, { playerId: activeMember.id });
          if (res.ok) this.hostRoom.game = res.state;
        } else if (decision.type === 'pass') {
          const res = passAfterDraw(currGame, { playerId: activeMember.id });
          if (res.ok) this.hostRoom.game = res.state;
        } else if (decision.type === 'call_chaos') {
          const res = callChaos(currGame, { playerId: activeMember.id });
          if (res.ok) this.hostRoom.game = res.state;
        } else if (decision.type === 'catch_chaos') {
          const res = catchChaos(currGame, { catcherId: activeMember.id, targetId: decision.targetId });
          if (res.ok) this.hostRoom.game = res.state;
        }

        this.broadcastGame();
        this.scheduleHostLoops();
      }, delay);
    }

    const remainingMs = Math.max(1000, game.turnDurationSec * 1000 - (Date.now() - game.turnStartedAt));
    this.turnTimer = window.setTimeout(() => {
      if (!this.hostRoom || !this.hostRoom.game || this.hostRoom.game.phase !== 'playing') return;
      const res = resolveTimerExpiry(this.hostRoom.game, Date.now());
      if (res.ok) {
        this.hostRoom.game = res.state;
        this.broadcastGame();
        this.scheduleHostLoops();
      }
    }, remainingMs + 400);
  }

  private createBotMember(room: HostRoom, difficulty: BotDifficulty = 'medium'): HostMember {
    const usedNames = new Set(room.members.map((m) => m.nickname));
    const botName = BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Bot ${room.members.length}`;
    const avatars = [
      'angry_potato',
      'crazy_robot',
      'sneaky_fox',
      'evil_panda',
      'mischievous_alien',
      'angry_chicken',
      'neon_frog',
      'pirate_skull',
    ];
    const colors = ['#FF8736', '#34D8FF', '#FF477E', '#8B5CF6', '#D6FF43', '#FFD166', '#7DFF9B'];
    const idx = room.members.length;
    return {
      id: `bot_${randomHex(3)}`,
      inboxId: `bot_${randomHex(4)}`,
      sessionToken: randomHex(6),
      nickname: botName,
      avatarId: avatars[idx % avatars.length],
      avatarColor: colors[idx % colors.length],
      isBot: true,
      botDifficulty: difficulty,
      isHost: false,
      connected: true,
      ready: true,
      teamId: room.settings.mode === 'team' ? ((idx % 2) as 0 | 1) : null,
      lastSeenAt: Date.now(),
    };
  }

  private getLobbyView(room: HostRoom): LobbyRoomView {
    const host = room.members.find((m) => m.isHost) ?? room.members[0];
    return {
      code: room.code,
      settings: {
        ...room.settings,
        pin: room.settings.isPrivate ? '••••' : '',
      },
      hostId: host?.id ?? '',
      status: room.status,
      players: room.members.map((m) => ({
        id: m.id,
        nickname: m.nickname,
        avatarId: m.avatarId,
        avatarColor: m.avatarColor,
        isBot: m.isBot,
        isHost: m.isHost,
        connected: m.connected,
        ready: m.ready,
        teamId: m.teamId,
      })),
    };
  }

  private sendToMember(member: HostMember, msg: ServerToClientMsg): void {
    if (member.isHost) {
      this.emit(msg);
      return;
    }
    if (!this.hostRoom) return;
    this.publishJson(playerInboxTopic(this.hostRoom.code, member.inboxId), msg);
  }

  private broadcastLobby(): void {
    const room = this.hostRoom;
    if (!room) return;
    const lobby = this.getLobbyView(room);
    for (const m of room.members) {
      if (!m.isBot) this.sendToMember(m, { type: 'lobby_update', lobby });
    }
  }

  private broadcastGame(): void {
    const room = this.hostRoom;
    if (!room || !room.game) return;
    for (const m of room.members) {
      if (!m.isBot) {
        const view = buildClientView(room.game, m.id);
        this.sendToMember(m, { type: 'game_state', game: view });
      }
    }
  }

  send(msg: ClientToServerMsg): void {
    if (this.hostRoom) {
      const hostActor = this.hostRoom.members.find((m) => m.id === this.hostSelfId);
      if (hostActor) this.handleHostAction(hostActor, msg);
      return;
    }
    if (this.guestRoomCode && this.guestInboxId) {
      const env: RelayEnvelope = {
        fromInbox: this.guestInboxId,
        sessionToken: this.guestSessionToken || undefined,
        payload: msg,
      };
      this.publishJson(hostTopic(this.guestRoomCode), env);
    }
  }

  disconnect(): void {
    this.clearTimers();
    this.hostRoom = null;
    this.hostSelfId = '';
    this.guestRoomCode = '';
    this.guestInboxId = '';
    this.guestSessionToken = '';
    this.activeJoinResolve = null;
    this.activeJoinReject = null;

    if (this.client) {
      try {
        this.client.end(true);
      } catch {
        // ignore
      }
      this.client = null;
    }

    this.setStatus('disconnected');
  }
}

export const p2pClient = new ChaosRoomRelayClient();

export function makeActionId(): string {
  return `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
