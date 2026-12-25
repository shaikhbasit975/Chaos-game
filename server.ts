import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  BOT_NAMES,
  DEFAULT_ROOM_SETTINGS,
  PROTOCOL_VERSION,
  QUICK_EMOTES,
} from './src/engine/deckConfig';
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
} from './src/engine/gameEngine';
import { chooseBotDecision } from './src/engine/botEngine';
import type {
  BotDifficulty,
  GameSnapshot,
  LobbyRoomView,
  PlayerProfile,
  PublicRoomListing,
  RoomSettings,
} from './src/engine/types';
import type { ClientToServerMsg, ServerToClientMsg } from './src/network/protocol';

interface RoomMember {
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
  ws: WebSocket | null;
  lastSeenAt: number;
}

interface RoomRecord {
  code: string;
  settings: RoomSettings;
  members: RoomMember[];
  status: 'lobby' | 'playing' | 'finished';
  game: GameSnapshot | null;
  createdAt: number;
  lastActivityAt: number;
  botTimer: NodeJS.Timeout | null;
  turnTimer: NodeJS.Timeout | null;
}

const PORT = Number(process.env.PORT) || 3000;
const rooms = new Map<string, RoomRecord>();
const socketSession = new WeakMap<WebSocket, { code: string; playerId: string }>();

function safeText(input: unknown, fallback: string, maxLen: number): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.trim().replace(/[\r\n\t<>]/g, '').slice(0, maxLen);
  return cleaned || fallback;
}

function safePin(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.replace(/\D/g, '').slice(0, 6);
}

function verifyPin(expected: string, provided: string): boolean {
  if (!expected) return true;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let attempt = 0; attempt < 20; attempt++) {
    code = '';
    const bytes = crypto.randomBytes(4);
    for (let i = 0; i < 4; i++) code += chars[bytes[i] % chars.length];
    if (!rooms.has(code)) return code;
  }
  return `C${crypto.randomBytes(2).toString('hex').toUpperCase().slice(0, 3)}`;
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

function sendJson(ws: WebSocket | null, msg: ServerToClientMsg): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(msg));
  } catch {
    // Ignore closed socket races
  }
}

function getLobbyView(room: RoomRecord): LobbyRoomView {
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

function getPublicRoomListings(): PublicRoomListing[] {
  const list: PublicRoomListing[] = [];
  for (const room of rooms.values()) {
    if (room.status === 'finished') continue;
    const host = room.members.find((m) => m.isHost);
    list.push({
      code: room.code,
      roomName: room.settings.roomName,
      mode: room.settings.mode,
      playerCount: room.members.length,
      maxPlayers: room.settings.maxPlayers,
      isPrivate: room.settings.isPrivate,
      status: room.status,
      hostName: host?.nickname ?? 'Host',
    });
  }
  return list.slice(0, 20);
}

function broadcastLobby(room: RoomRecord): void {
  const lobby = getLobbyView(room);
  for (const m of room.members) {
    if (!m.isBot) sendJson(m.ws, { type: 'lobby_update', lobby });
  }
}

function broadcastGame(room: RoomRecord): void {
  if (!room.game) return;
  for (const m of room.members) {
    if (!m.isBot && m.ws) {
      const view = buildClientView(room.game, m.id);
      sendJson(m.ws, { type: 'game_state', game: view });
    }
  }
}

function createBotMember(room: RoomRecord, difficulty: BotDifficulty = 'medium'): RoomMember {
  const usedNames = new Set(room.members.map((m) => m.nickname));
  const botName = BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Bot ${room.members.length}`;
  const avatars = ['angry_potato', 'crazy_robot', 'sneaky_fox', 'evil_panda', 'mischievous_alien', 'angry_chicken', 'neon_frog', 'pirate_skull'];
  const colors = ['#FF8736', '#34D8FF', '#FF477E', '#8B5CF6', '#D6FF43', '#FFD166', '#7DFF9B'];
  const idx = room.members.length;
  return {
    id: `bot_${crypto.randomBytes(4).toString('hex')}`,
    sessionToken: crypto.randomBytes(12).toString('hex'),
    nickname: botName,
    avatarId: avatars[idx % avatars.length],
    avatarColor: colors[idx % colors.length],
    isBot: true,
    botDifficulty: difficulty,
    isHost: false,
    connected: true,
    ready: true,
    teamId: room.settings.mode === 'team' ? ((idx % 2) as 0 | 1) : null,
    ws: null,
    lastSeenAt: Date.now(),
  };
}

function clearRoomTimers(room: RoomRecord): void {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
}

function scheduleServerLoops(room: RoomRecord): void {
  clearRoomTimers(room);
  if (!room.game || room.game.phase !== 'playing') {
    if (room.game?.phase === 'finished') {
      room.status = 'finished';
      broadcastLobby(room);
    }
    return;
  }

  const game = room.game;
  const activeId = game.pendingAttack
    ? game.pendingAttack.targetPlayerId
    : game.players[game.currentTurnIndex]?.id;
  const activeMember = room.members.find((m) => m.id === activeId);

  // Schedule authoritative bot move (strictly capped at <= 5000ms)
  if (activeMember?.isBot) {
    const MAX_BOT_DELAY_MS = 5000;
    const rawDelay =
      game.settings.mode === 'speed'
        ? 1600 + Math.floor(Math.random() * 1000)
        : 2600 + Math.floor(Math.random() * 1800);
    const delay = Math.min(MAX_BOT_DELAY_MS, Math.max(1500, rawDelay));
    room.botTimer = setTimeout(() => {
      if (!room.game || room.game.phase !== 'playing') return;
      const view = buildClientView(room.game, activeMember.id);
      const decision = chooseBotDecision(view, activeMember.botDifficulty ?? 'medium');
      if (!decision) return;
      if (decision.type === 'play') {
        const res = playCard(room.game, {
          playerId: activeMember.id,
          cardId: decision.cardId,
          chosenColor: decision.chosenColor,
          targetPlayerId: decision.targetPlayerId,
        });
        if (res.ok) room.game = res.state;
      } else if (decision.type === 'respond') {
        const res = respondToAttack(room.game, {
          playerId: activeMember.id,
          response: decision.response,
          cardId: decision.cardId,
          chosenColor: decision.chosenColor,
        });
        if (res.ok) room.game = res.state;
      } else if (decision.type === 'draw') {
        const res = drawCard(room.game, { playerId: activeMember.id });
        if (res.ok) room.game = res.state;
      } else if (decision.type === 'pass') {
        const res = passAfterDraw(room.game, { playerId: activeMember.id });
        if (res.ok) room.game = res.state;
      } else if (decision.type === 'call_chaos') {
        const res = callChaos(room.game, { playerId: activeMember.id });
        if (res.ok) room.game = res.state;
      } else if (decision.type === 'catch_chaos') {
        const res = catchChaos(room.game, { catcherId: activeMember.id, targetId: decision.targetId });
        if (res.ok) room.game = res.state;
      }
      room.lastActivityAt = Date.now();
      broadcastGame(room);
      scheduleServerLoops(room);
    }, delay);
  }

  // Schedule authoritative turn expiration timer
  const remainingMs = Math.max(1000, game.turnDurationSec * 1000 - (Date.now() - game.turnStartedAt));
  room.turnTimer = setTimeout(() => {
    if (!room.game || room.game.phase !== 'playing') return;
    const res = resolveTimerExpiry(room.game, Date.now());
    if (res.ok) {
      room.game = res.state;
      room.lastActivityAt = Date.now();
      broadcastGame(room);
      scheduleServerLoops(room);
    }
  }, remainingMs + 400);
}

function handleStartMatch(room: RoomRecord): string | null {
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
  room.lastActivityAt = Date.now();
  broadcastLobby(room);
  broadcastGame(room);
  scheduleServerLoops(room);
  return null;
}

function handleDisconnect(ws: WebSocket): void {
  const sess = socketSession.get(ws);
  if (!sess) return;
  const room = rooms.get(sess.code);
  if (!room) return;
  const member = room.members.find((m) => m.id === sess.playerId);
  if (!member || member.ws !== ws) return;

  member.connected = false;
  member.ws = null;
  member.lastSeenAt = Date.now();

  if (room.game) {
    const gp = room.game.players.find((p) => p.id === member.id);
    if (gp) gp.connected = false;
    broadcastGame(room);
  }

  // Promote next connected human host if host dropped in lobby
  if (room.status === 'lobby' && member.isHost) {
    const nextHuman = room.members.find((m) => !m.isBot && m.connected);
    if (nextHuman) {
      member.isHost = false;
      nextHuman.isHost = true;
    }
  }
  broadcastLobby(room);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  // Allow cross-origin requests from Capacitor Android APK / LAN clients
  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size, protocolVersion: PROTOCOL_VERSION });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getPublicRoomListings() });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32768 });

  wss.on('connection', (ws: WebSocket) => {
    ws.on('message', (raw) => {
      let msg: ClientToServerMsg;
      try {
        msg = JSON.parse(raw.toString()) as ClientToServerMsg;
      } catch {
        sendJson(ws, { type: 'error', message: 'Invalid message format' });
        return;
      }

      if (msg.type === 'ping') {
        sendJson(ws, { type: 'pong', ts: msg.ts });
        return;
      }

      if (msg.type === 'create_room') {
        const settings = sanitizeSettings(msg.settings);
        const profile = sanitizeProfile(msg.profile);
        const code = generateRoomCode();
        const hostId = `p_${crypto.randomBytes(5).toString('hex')}`;
        const sessionToken = crypto.randomBytes(20).toString('hex');

        const room: RoomRecord = {
          code,
          settings,
          members: [
            {
              id: hostId,
              sessionToken,
              nickname: profile.nickname,
              avatarId: profile.avatarId,
              avatarColor: profile.avatarColor,
              isBot: false,
              isHost: true,
              connected: true,
              ready: true,
              teamId: settings.mode === 'team' ? 0 : null,
              ws,
              lastSeenAt: Date.now(),
            },
          ],
          status: 'lobby',
          game: null,
          createdAt: Date.now(),
          lastActivityAt: Date.now(),
          botTimer: null,
          turnTimer: null,
        };

        // Pre-populate requested bots
        for (let i = 0; i < settings.botCount && room.members.length < settings.maxPlayers; i++) {
          room.members.push(createBotMember(room, settings.botDifficulty));
        }

        rooms.set(code, room);
        socketSession.set(ws, { code, playerId: hostId });
        sendJson(ws, {
          type: 'session_joined',
          code,
          playerId: hostId,
          sessionToken,
          lobby: getLobbyView(room),
          game: null,
        });
        return;
      }

      if (msg.type === 'join_room') {
        const code = safeText(msg.code, '', 8).toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: `Room "${code}" not found. Check the code and host connection.` });
          return;
        }
        if (room.status !== 'lobby') {
          sendJson(ws, { type: 'error', message: 'This match is already in progress.' });
          return;
        }
        if (room.members.length >= room.settings.maxPlayers) {
          sendJson(ws, { type: 'error', message: 'This room is full.' });
          return;
        }
        if (room.settings.isPrivate && !verifyPin(room.settings.pin, safePin(msg.pin))) {
          sendJson(ws, { type: 'error', message: 'Incorrect room PIN.' });
          return;
        }

        const profile = sanitizeProfile(msg.profile);
        const playerId = `p_${crypto.randomBytes(5).toString('hex')}`;
        const sessionToken = crypto.randomBytes(20).toString('hex');

        const team0Count = room.members.filter((m) => m.teamId === 0).length;
        const team1Count = room.members.filter((m) => m.teamId === 1).length;

        room.members.push({
          id: playerId,
          sessionToken,
          nickname: profile.nickname,
          avatarId: profile.avatarId,
          avatarColor: profile.avatarColor,
          isBot: false,
          isHost: false,
          connected: true,
          ready: false,
          teamId: room.settings.mode === 'team' ? (team0Count <= team1Count ? 0 : 1) : null,
          ws,
          lastSeenAt: Date.now(),
        });
        room.lastActivityAt = Date.now();
        socketSession.set(ws, { code, playerId });

        sendJson(ws, {
          type: 'session_joined',
          code,
          playerId,
          sessionToken,
          lobby: getLobbyView(room),
          game: null,
        });
        broadcastLobby(room);
        return;
      }

      if (msg.type === 'reconnect') {
        const code = safeText(msg.code, '', 8).toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: 'Room no longer exists.' });
          return;
        }
        const member = room.members.find(
          (m) => m.id === msg.playerId && verifyPin(m.sessionToken, String(msg.sessionToken ?? '')),
        );
        if (!member) {
          sendJson(ws, { type: 'error', message: 'Could not restore session.' });
          return;
        }
        member.ws = ws;
        member.connected = true;
        member.lastSeenAt = Date.now();
        if (room.game) {
          const gp = room.game.players.find((p) => p.id === member.id);
          if (gp) gp.connected = true;
        }
        socketSession.set(ws, { code, playerId: member.id });
        sendJson(ws, {
          type: 'session_joined',
          code,
          playerId: member.id,
          sessionToken: member.sessionToken,
          lobby: getLobbyView(room),
          game: room.game ? buildClientView(room.game, member.id) : null,
        });
        broadcastLobby(room);
        if (room.game) broadcastGame(room);
        return;
      }

      const sess = socketSession.get(ws);
      if (!sess) return;
      const room = rooms.get(sess.code);
      if (!room) return;
      const actor = room.members.find((m) => m.id === sess.playerId);
      if (!actor) return;

      if (msg.type === 'leave_room') {
        const idx = room.members.findIndex((m) => m.id === actor.id);
        if (idx >= 0) room.members.splice(idx, 1);
        socketSession.delete(ws);

        if (room.members.filter((m) => !m.isBot).length === 0) {
          clearRoomTimers(room);
          rooms.delete(room.code);
          return;
        }
        if (actor.isHost) {
          const nextHost = room.members.find((m) => !m.isBot);
          if (nextHost) nextHost.isHost = true;
        }
        broadcastLobby(room);
        return;
      }

      if (msg.type === 'set_ready') {
        actor.ready = Boolean(msg.ready);
        broadcastLobby(room);
        return;
      }

      if (msg.type === 'toggle_team' && actor.isHost && room.status === 'lobby') {
        const target = room.members.find((m) => m.id === msg.targetPlayerId);
        if (target) {
          target.teamId = target.teamId === 0 ? 1 : 0;
          broadcastLobby(room);
        }
        return;
      }

      if (msg.type === 'add_bot' && actor.isHost && room.status === 'lobby') {
        if (room.members.length < room.settings.maxPlayers) {
          room.members.push(createBotMember(room, room.settings.botDifficulty));
          broadcastLobby(room);
        }
        return;
      }

      if (msg.type === 'remove_bot' && actor.isHost && room.status === 'lobby') {
        room.members = room.members.filter((m) => !(m.isBot && m.id === msg.botId));
        broadcastLobby(room);
        return;
      }

      if (msg.type === 'kick_player' && actor.isHost && room.status === 'lobby') {
        const target = room.members.find((m) => m.id === msg.targetPlayerId && !m.isHost);
        if (target) {
          sendJson(target.ws, { type: 'kicked', message: 'You were removed by the host.' });
          room.members = room.members.filter((m) => m.id !== target.id);
          broadcastLobby(room);
        }
        return;
      }

      if (msg.type === 'start_match' && actor.isHost && room.status === 'lobby') {
        const err = handleStartMatch(room);
        if (err) sendJson(ws, { type: 'error', message: err });
        return;
      }

      if (msg.type === 'rematch' && actor.isHost) {
        room.status = 'lobby';
        room.game = null;
        clearRoomTimers(room);
        room.members.forEach((m) => {
          m.ready = m.isHost || m.isBot;
        });
        broadcastLobby(room);
        const err = handleStartMatch(room);
        if (err) broadcastLobby(room);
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
          if (!m.isBot) sendJson(m.ws, { type: 'emote', emote: payload });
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
          sendJson(ws, { type: 'error', message: res.error ?? 'Action rejected' });
          return;
        }
        room.game = res.state;
        room.lastActivityAt = Date.now();
        broadcastGame(room);
        scheduleServerLoops(room);
      }
    });

    ws.on('close', () => handleDisconnect(ws));
    ws.on('error', () => handleDisconnect(ws));
  });

  // Periodic room cleanup for abandoned rooms (> 4 hours idle)
  setInterval(() => {
    const cutoff = Date.now() - 4 * 60 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      if (room.lastActivityAt < cutoff && room.members.every((m) => m.isBot || !m.connected)) {
        clearRoomTimers(room);
        rooms.delete(code);
      }
    }
  }, 5 * 60 * 1000).unref();

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Chaos Cards server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Chaos Cards server:', err);
  process.exit(1);
});
