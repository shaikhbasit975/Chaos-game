import type { CardKind } from '../engine/types';
/**
 * Authoritative room logic. Runs in two places with identical behaviour:
 *  - inside the host player's app (serverless relay rooms), and
 *  - inside server.ts (self-hosted WebSocket server).
 */
import { addRound } from '../utils/score';
import { BOT_NAMES, DEFAULT_ROOM_SETTINGS, QUICK_EMOTES , PREMIUM_POWERS } from '../engine/deckConfig';
import {
  buildClientView, callChaos, catchChaos, createMatch, drawCard,
  passAfterDraw, playCard, resolveTimerExpiry, respondToAttack,
} from '../engine/gameEngine';
import { chooseBotDecision } from '../engine/botEngine';
import type {
  BotDifficulty, GameSnapshot, LobbyRoomView, PlayerProfile, PublicRoomListing, RoomSettings,
} from '../engine/types';
import type { ClientToServerMsg, ServerToClientMsg } from './protocol';

export interface Conn {
  send(msg: ServerToClientMsg): void;
}

interface Member {
  id: string;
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
  conn: Conn | null;
  /** running session score */
  wins?: number;
  points?: number;
}

interface Room {
  code: string;
  settings: RoomSettings;
  members: Member[];
  status: 'lobby' | 'playing' | 'finished';
  game: GameSnapshot | null;
  lastActivityAt: number;
  badPins: number;
  botTimer: ReturnType<typeof setTimeout> | null;
  turnTimer: ReturnType<typeof setTimeout> | null;
}

export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomString(len: number, chars = CODE_CHARS): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(len));
  let out = '';
  for (let i = 0; i < len; i++) out += chars[bytes[i] % chars.length];
  return out;
}
const token = () => randomString(24);

function safeText(input: unknown, fallback: string, maxLen: number): string {
  if (typeof input !== 'string') return fallback;
  return input.trim().replace(/[\r\n\t<>]/g, '').slice(0, maxLen) || fallback;
}
const safePin = (input: unknown) => (typeof input === 'string' ? input.replace(/\D/g, '').slice(0, 6) : '');

function sanitizeProfile(p?: Partial<PlayerProfile>): PlayerProfile {
  return {
    nickname: safeText(p?.nickname, 'Player', 18),
    avatarId: safeText(p?.avatarId, 'chaos_cat', 32),
    avatarColor: /^#[0-9a-fA-F]{6}$/.test(p?.avatarColor ?? '') ? (p!.avatarColor as string) : '#FA5878',
  };
}

function sanitizeSettings(raw?: Partial<RoomSettings>): RoomSettings {
  const mode = raw?.mode && ['classic', 'extreme', 'speed', 'team', 'bot'].includes(raw.mode) ? raw.mode : DEFAULT_ROOM_SETTINGS.mode;
  const maxPlayers = Math.max(2, Math.min(4, Math.round(Number(raw?.maxPlayers ?? 4)) || 4));
  const startingCards = [5, 7, 10].includes(Number(raw?.startingCards)) ? (Number(raw!.startingCards) as 5 | 7 | 10) : 7;
  const pin = raw?.isPrivate ? safePin(raw.pin) : '';
  return {
    roomName: safeText(raw?.roomName, 'Chaos Table', 26),
    maxPlayers,
    mode,
    startingCards,
    turnDurationSec: mode === 'speed' ? 5 : Math.max(5, Math.min(45, Math.round(Number(raw?.turnDurationSec ?? 20)) || 20)),
    powerCardsEnabled: Boolean(raw?.powerCardsEnabled ?? mode !== 'classic'),
    stackingEnabled: Boolean(raw?.stackingEnabled ?? true),
    chaosEventsEnabled: Boolean(raw?.chaosEventsEnabled ?? mode === 'extreme'),
    chaosEventEveryTurns: Math.max(4, Math.min(16, Math.round(Number(raw?.chaosEventEveryTurns ?? 8)) || 8)),
    isPrivate: Boolean(raw?.isPrivate && pin.length >= 4),
    pin,
    botCount: Math.max(0, Math.min(maxPlayers - 1, Math.round(Number(raw?.botCount ?? 0)) || 0)),
    botDifficulty: raw?.botDifficulty && ['easy', 'medium', 'hard'].includes(raw.botDifficulty) ? raw.botDifficulty : 'medium',
  };
}

export class RoomHub {
  private rooms = new Map<string, Room>();
  private sessions = new Map<Conn, { code: string; playerId: string }>();
  private codeLength: number;

  private lockedKinds: (hostName: string) => readonly CardKind[];

  /** A plain server cannot verify purchases, so premium powers stay locked there by default. */
  constructor(codeLength = 5, lockedKinds: (hostName: string) => readonly CardKind[] = () => PREMIUM_POWERS) {
    this.codeLength = codeLength;
    this.lockedKinds = lockedKinds;
  }

  get roomCount(): number {
    return this.rooms.size;
  }

  listings(): PublicRoomListing[] {
    return [...this.rooms.values()]
      .filter((r) => r.status !== 'finished')
      .slice(0, 20)
      .map((r) => ({
        code: r.code,
        roomName: r.settings.roomName,
        mode: r.settings.mode,
        playerCount: r.members.length,
        maxPlayers: r.settings.maxPlayers,
        isPrivate: r.settings.isPrivate,
        status: r.status,
        hostName: r.members.find((m) => m.isHost)?.nickname ?? 'Host',
      }));
  }

  dispose(): void {
    for (const r of this.rooms.values()) this.clearTimers(r);
    this.rooms.clear();
    this.sessions.clear();
  }

  sweepIdle(maxIdleMs = 4 * 60 * 60 * 1000): void {
    const cutoff = Date.now() - maxIdleMs;
    for (const [code, r] of this.rooms) {
      if (r.lastActivityAt < cutoff && r.members.every((m) => m.isBot || !m.connected)) {
        this.clearTimers(r);
        this.rooms.delete(code);
      }
    }
  }

  private lobbyView(room: Room): LobbyRoomView {
    const host = room.members.find((m) => m.isHost) ?? room.members[0];
    return {
      code: room.code,
      settings: { ...room.settings, pin: room.settings.isPrivate ? '••••' : '' },
      hostId: host?.id ?? '',
      status: room.status,
      players: room.members.map((m) => ({
        id: m.id, nickname: m.nickname, avatarId: m.avatarId, avatarColor: m.avatarColor,
        isBot: m.isBot, isHost: m.isHost, connected: m.connected, ready: m.ready, teamId: m.teamId, wins: m.wins ?? 0, points: m.points ?? 0,
      })),
    };
  }

  private broadcastLobby(room: Room): void {
    const lobby = this.lobbyView(room);
    for (const m of room.members) if (!m.isBot) m.conn?.send({ type: 'lobby_update', lobby });
  }

  private broadcastGame(room: Room): void {
    if (!room.game) return;
    for (const m of room.members) {
      if (!m.isBot && m.conn) m.conn.send({ type: 'game_state', game: buildClientView(room.game, m.id), serverNow: Date.now() });
    }
  }

  private joined(conn: Conn, room: Room, member: Member): void {
    this.sessions.set(conn, { code: room.code, playerId: member.id });
    conn.send({
      type: 'session_joined',
      code: room.code,
      playerId: member.id,
      sessionToken: member.sessionToken,
      lobby: this.lobbyView(room),
      game: room.game ? buildClientView(room.game, member.id) : null,
      serverNow: Date.now(),
    });
  }

  private makeBot(room: Room): Member {
    const used = new Set(room.members.map((m) => m.nickname));
    const avatars = ['angry_potato', 'crazy_robot', 'sneaky_fox', 'evil_panda', 'mischievous_alien', 'angry_chicken', 'neon_frog', 'pirate_skull'];
    const colors = ['#FF8736', '#34D8FF', '#FF477E', '#FA5878', '#D6FF43', '#FFD166', '#7DFF9B'];
    const idx = room.members.length;
    return {
      id: `bot_${randomString(8)}`,
      sessionToken: token(),
      nickname: BOT_NAMES.find((n) => !used.has(n)) ?? `Bot ${idx}`,
      avatarId: avatars[idx % avatars.length],
      avatarColor: colors[idx % colors.length],
      isBot: true,
      botDifficulty: room.settings.botDifficulty,
      isHost: false,
      connected: true,
      ready: true,
      teamId: room.settings.mode === 'team' ? this.smallerTeam(room) : null,
      conn: null,
    };
  }

  private smallerTeam(room: Room): 0 | 1 {
    const a = room.members.filter((m) => m.teamId === 0).length;
    const b = room.members.filter((m) => m.teamId === 1).length;
    return a <= b ? 0 : 1;
  }

  private clearTimers(room: Room): void {
    if (room.botTimer) clearTimeout(room.botTimer);
    if (room.turnTimer) clearTimeout(room.turnTimer);
    room.botTimer = null;
    room.turnTimer = null;
  }

  private commit(room: Room, state: GameSnapshot): void {
    room.game = state;
    room.lastActivityAt = Date.now();
    this.broadcastGame(room);
    this.schedule(room);
  }

  private schedule(room: Room): void {
    this.clearTimers(room);
    const game = room.game;
    if (!game || game.phase !== 'playing') {
      if (game?.phase === 'finished' && room.status !== 'finished') {
        const scores = addRound(
          Object.fromEntries(room.members.map((m) => [m.id, { wins: m.wins ?? 0, points: m.points ?? 0 }])),
          game.players.map((p) => ({ id: p.id, cards: p.hand.length })),
          game.winnerPlayerIds,
        );
        for (const m of room.members) Object.assign(m, scores[m.id]);
        room.status = 'finished';
        this.broadcastLobby(room);
      }
      return;
    }
    const activeId = game.pendingAttack ? game.pendingAttack.targetPlayerId : game.players[game.currentTurnIndex]?.id;
    const active = room.members.find((m) => m.id === activeId);

    if (active?.isBot) {
      const delay = game.settings.mode === 'speed' ? 1600 + Math.random() * 1000 : 2400 + Math.random() * 1600;
      room.botTimer = setTimeout(() => {
        if (!room.game || room.game.phase !== 'playing') return;
        const d = chooseBotDecision(buildClientView(room.game, active.id), active.botDifficulty ?? 'medium');
        if (!d) return;
        const g = room.game;
        const res =
          d.type === 'play' ? playCard(g, { playerId: active.id, cardId: d.cardId, chosenColor: d.chosenColor, targetPlayerId: d.targetPlayerId })
          : d.type === 'respond' ? respondToAttack(g, { playerId: active.id, response: d.response, cardId: d.cardId, chosenColor: d.chosenColor })
          : d.type === 'draw' ? drawCard(g, { playerId: active.id })
          : d.type === 'pass' ? passAfterDraw(g, { playerId: active.id })
          : d.type === 'call_chaos' ? callChaos(g, { playerId: active.id })
          : catchChaos(g, { catcherId: active.id, targetId: d.targetId });
        if (res.ok) this.commit(room, res.state);
      }, delay);
    }

    const remaining = Math.max(1000, game.turnDurationSec * 1000 - (Date.now() - game.turnStartedAt));
    room.turnTimer = setTimeout(() => {
      if (!room.game || room.game.phase !== 'playing') return;
      const res = resolveTimerExpiry(room.game, Date.now());
      if (res.ok) this.commit(room, res.state);
    }, remaining + 400);
  }

  private startMatch(room: Room): string | null {
    if (room.members.length < 2) return 'Need at least 2 players to start.';
    if (room.members.some((m) => !m.isBot && !m.isHost && !m.ready)) return 'Wait for all players to mark Ready.';
    room.status = 'playing';
    room.game = createMatch({
      id: `${room.code}_${Date.now()}`,
      excludeKinds: this.lockedKinds(room.members.find((m) => m.isHost)?.nickname ?? ''),
      settings: room.settings,
      players: room.members.map((m, idx) => ({
        id: m.id, nickname: m.nickname, avatarId: m.avatarId, avatarColor: m.avatarColor,
        isBot: m.isBot, botDifficulty: m.botDifficulty, isHost: m.isHost, connected: m.connected, ready: true,
        teamId: room.settings.mode === 'team' ? (m.teamId ?? ((idx % 2) as 0 | 1)) : null,
      })),
    });
    room.lastActivityAt = Date.now();
    this.broadcastLobby(room);
    this.broadcastGame(room);
    this.schedule(room);
    return null;
  }

  drop(conn: Conn): void {
    const sess = this.sessions.get(conn);
    this.sessions.delete(conn);
    if (!sess) return;
    const room = this.rooms.get(sess.code);
    const member = room?.members.find((m) => m.id === sess.playerId);
    if (!room || !member || member.conn !== conn) return;
    member.connected = false;
    member.conn = null;
    if (room.game) {
      const gp = room.game.players.find((p) => p.id === member.id);
      if (gp) gp.connected = false;
      this.broadcastGame(room);
    }
    if (room.status === 'lobby' && member.isHost) {
      const next = room.members.find((m) => !m.isBot && m.connected);
      if (next) {
        member.isHost = false;
        next.isHost = true;
      }
    }
    this.broadcastLobby(room);
  }

  private leave(conn: Conn, room: Room, actor: Member): void {
    this.sessions.delete(conn);
    const humansLeft = room.members.some((m) => !m.isBot && m.id !== actor.id);
    if (!humansLeft) {
      this.clearTimers(room);
      this.rooms.delete(room.code);
      return;
    }
    const wasHost = actor.isHost;
    actor.isHost = false;
    if (wasHost) {
      const next = room.members.find((m) => !m.isBot && m.id !== actor.id);
      if (next) next.isHost = true;
    }
    if (room.status === 'playing' && room.game) {
      // Mid-match: a bot takes over the seat so the table never stalls.
      Object.assign(actor, { isBot: true, botDifficulty: 'medium', conn: null, connected: true });
      const gp = room.game.players.find((p) => p.id === actor.id);
      if (gp) Object.assign(gp, { isBot: true, botDifficulty: 'medium', connected: true });
      this.broadcastLobby(room);
      this.broadcastGame(room);
      this.schedule(room);
      return;
    }
    room.members = room.members.filter((m) => m.id !== actor.id);
    this.broadcastLobby(room);
  }

  handle(conn: Conn, msg: ClientToServerMsg): void {
    if (!msg || typeof msg !== 'object') return;
    const err = (message: string) => conn.send({ type: 'error', message });

    if (msg.type === 'ping') {
      conn.send({ type: 'pong', ts: msg.ts });
      return;
    }

    if (msg.type === 'create_room') {
      if (this.sessions.has(conn)) return;
      const settings = sanitizeSettings(msg.settings);
      const profile = sanitizeProfile(msg.profile);
      let code = randomString(this.codeLength);
      while (this.rooms.has(code)) code = randomString(this.codeLength);
      const host: Member = {
        id: `p_${randomString(10)}`, sessionToken: token(), ...profile,
        isBot: false, isHost: true, connected: true, ready: true,
        teamId: settings.mode === 'team' ? 0 : null, conn,
      };
      const room: Room = {
        code, settings, members: [host], status: 'lobby', game: null,
        lastActivityAt: Date.now(), badPins: 0, botTimer: null, turnTimer: null,
      };
      for (let i = 0; i < settings.botCount && room.members.length < settings.maxPlayers; i++) {
        room.members.push(this.makeBot(room));
      }
      this.rooms.set(code, room);
      this.joined(conn, room, host);
      return;
    }

    if (msg.type === 'join_room') {
      if (this.sessions.has(conn)) return; // ignore duplicate delivery
      const code = safeText(msg.code, '', 8).toUpperCase();
      const room = this.rooms.get(code);
      if (!room) return err(`Room "${code}" not found. Check the code.`);
      if (room.status !== 'lobby') return err('This match is already in progress.');
      if (room.members.length >= room.settings.maxPlayers) return err('This room is full.');
      if (room.settings.isPrivate) {
        if (room.badPins >= 10) return err('Too many wrong PIN attempts. Ask the host for a new room.');
        if (safePin(msg.pin) !== room.settings.pin) {
          room.badPins++;
          return err('Incorrect room PIN.');
        }
      }
      const member: Member = {
        id: `p_${randomString(10)}`, sessionToken: token(), ...sanitizeProfile(msg.profile),
        isBot: false, isHost: false, connected: true, ready: false,
        teamId: room.settings.mode === 'team' ? this.smallerTeam(room) : null, conn,
      };
      room.members.push(member);
      room.lastActivityAt = Date.now();
      this.joined(conn, room, member);
      this.broadcastLobby(room);
      return;
    }

    if (msg.type === 'reconnect') {
      const room = this.rooms.get(safeText(msg.code, '', 8).toUpperCase());
      if (!room) return err('Room no longer exists.');
      const member = room.members.find((m) => m.id === msg.playerId && m.sessionToken === msg.sessionToken && !m.isBot);
      if (!member) return err('Could not restore session.');
      member.conn = conn;
      member.connected = true;
      const gp = room.game?.players.find((p) => p.id === member.id);
      if (gp) gp.connected = true;
      this.joined(conn, room, member);
      this.broadcastLobby(room);
      this.broadcastGame(room);
      return;
    }

    const sess = this.sessions.get(conn);
    const room = sess && this.rooms.get(sess.code);
    const actor = room?.members.find((m) => m.id === sess!.playerId);
    if (!room || !actor) return;
    const hostInLobby = actor.isHost && room.status === 'lobby';

    switch (msg.type) {
      case 'leave_room':
        this.leave(conn, room, actor);
        return;
      case 'set_ready':
        actor.ready = Boolean(msg.ready);
        this.broadcastLobby(room);
        return;
      case 'toggle_team': {
        const t = room.members.find((m) => m.id === msg.targetPlayerId);
        if (hostInLobby && t) {
          t.teamId = t.teamId === 0 ? 1 : 0;
          this.broadcastLobby(room);
        }
        return;
      }
      case 'add_bot':
        if (hostInLobby && room.members.length < room.settings.maxPlayers) {
          room.members.push(this.makeBot(room));
          this.broadcastLobby(room);
        }
        return;
      case 'remove_bot':
        if (hostInLobby) {
          room.members = room.members.filter((m) => !(m.isBot && m.id === msg.botId));
          this.broadcastLobby(room);
        }
        return;
      case 'kick_player': {
        const t = room.members.find((m) => m.id === msg.targetPlayerId && !m.isHost);
        if (hostInLobby && t) {
          t.conn?.send({ type: 'kicked', message: 'You were removed by the host.' });
          if (t.conn) this.sessions.delete(t.conn);
          room.members = room.members.filter((m) => m.id !== t.id);
          this.broadcastLobby(room);
        }
        return;
      }
      case 'start_match': {
        if (!hostInLobby) return;
        const e = this.startMatch(room);
        if (e) err(e);
        return;
      }
      case 'rematch': {
        if (!actor.isHost || room.status !== 'finished') return;
        this.clearTimers(room);
        room.status = 'lobby';
        room.game = null;
        room.members = room.members.filter((m) => m.isBot || m.connected);
        room.members.forEach((m) => (m.ready = true));
        const e = this.startMatch(room);
        if (e) {
          this.broadcastLobby(room);
          err(e);
        }
        return;
      }
      case 'send_emote': {
        const def = QUICK_EMOTES.find((q) => q.id === msg.emoteId);
        if (!def) return;
        const emote = {
          id: `em_${Date.now()}_${randomString(4)}`, playerId: actor.id, playerName: actor.nickname,
          emoteId: def.id, label: def.label, timestamp: Date.now(),
        };
        for (const m of room.members) if (!m.isBot) m.conn?.send({ type: 'emote', emote });
        return;
      }
      case 'game_action': {
        const g = room.game;
        const a = msg.action;
        if (!g || g.phase !== 'playing' || !a) return;
        const id = actor.id;
        const res =
          a.kind === 'play' ? playCard(g, { playerId: id, cardId: a.cardId, chosenColor: a.chosenColor, targetPlayerId: a.targetPlayerId, passBombToId: a.passBombToId, actionId: a.actionId })
          : a.kind === 'draw' ? drawCard(g, { playerId: id, actionId: a.actionId })
          : a.kind === 'pass' ? passAfterDraw(g, { playerId: id, actionId: a.actionId })
          : a.kind === 'respond' ? respondToAttack(g, { playerId: id, response: a.response, cardId: a.cardId, chosenColor: a.chosenColor, actionId: a.actionId })
          : a.kind === 'call_chaos' ? callChaos(g, { playerId: id })
          : a.kind === 'catch_chaos' ? catchChaos(g, { catcherId: id, targetId: a.targetId })
          : null;
        if (!res) return;
        if (!res.ok) return err(res.error ?? 'Action rejected');
        this.commit(room, res.state);
      }
    }
  }
}
