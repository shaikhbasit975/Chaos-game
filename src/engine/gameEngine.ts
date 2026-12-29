import {
  CARD_META,
  DECK_CONFIG,
  HUMOROUS_QUIPS,
  MAX_ATTACK_STACK,
  MAX_REFLECTION_DEPTH,
  PLAYABLE_COLORS,
  TIME_BOMB_TICKS,
} from './deckConfig';
import type {
  CardKind,
  ActiveBomb,
  ChaosEventType,
  ClientGameView,
  EngineActionResult,
  FxEvent,
  GameCard,
  GameSnapshot,
  MatchAward,
  MatchPlayerStats,
  PendingAttack,
  PlayableColor,
  PlayerState,
  PowerCardKind,
  PublicPlayerView,
  RoomSettings,
} from './types';

function nextRng(state: GameSnapshot): number {
  let t = (state.rngSeed + 0x6d2b79f5) | 0;
  state.rngSeed = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function nextSeededInt(seed: number): { seed: number; value: number } {
  const next = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), next | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { seed: next, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

function shuffleWithSeed<T>(items: T[], seed: number): { list: T[]; seed: number } {
  const list = items.slice();
  let s = seed;
  for (let i = list.length - 1; i > 0; i--) {
    const r = nextSeededInt(s);
    s = r.seed;
    const j = Math.floor(r.value * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return { list, seed: s };
}

function cloneState(state: GameSnapshot): GameSnapshot {
  return structuredClone(state);
}

export function createEmptyMatchStats(): MatchPlayerStats {
  return {
    powerCardsUsed: 0,
    attacksBlocked: 0,
    attacksReflected: 0,
    cardsStolen: 0,
    cardsForcedOnOthers: 0,
    peakHandSize: 0,
    timesBetrayed: 0,
    chaosCallsMade: 0,
    chaosCatchesMade: 0,
    turnsTaken: 0,
    fastMoves: 0,
  };
}

export function buildDeck(options?: { includePowerCards?: boolean; excludeKinds?: readonly CardKind[] }): GameCard[] {
  const includePowerCards = options?.includePowerCards ?? true;
  const deck: GameCard[] = [];
  let idx = 0;
  const makeId = (prefix: string) => `c_${prefix}_${idx++}`;

  // 76 Number cards (19 per color * 4)
  for (const color of PLAYABLE_COLORS) {
    deck.push({ id: makeId(`${color}_0`), color, kind: 'number', value: 0 });
    for (let v = 1; v <= 9; v++) {
      deck.push({ id: makeId(`${color}_${v}`), color, kind: 'number', value: v });
      deck.push({ id: makeId(`${color}_${v}`), color, kind: 'number', value: v });
    }
  }

  // 24 Basic action cards
  for (const color of PLAYABLE_COLORS) {
    for (let i = 0; i < DECK_CONFIG.basicActionPerColor.skip; i++) {
      deck.push({ id: makeId(`${color}_skip`), color, kind: 'skip' });
    }
    for (let i = 0; i < DECK_CONFIG.basicActionPerColor.reverse; i++) {
      deck.push({ id: makeId(`${color}_rev`), color, kind: 'reverse' });
    }
    for (let i = 0; i < DECK_CONFIG.basicActionPerColor.draw2; i++) {
      deck.push({ id: makeId(`${color}_d2`), color, kind: 'draw2' });
    }
  }
  for (let i = 0; i < DECK_CONFIG.basicActionWild.wild; i++) {
    deck.push({ id: makeId('wild'), color: 'wild', kind: 'wild' });
  }
  for (let i = 0; i < DECK_CONFIG.basicActionWild.inferno; i++) {
    deck.push({ id: makeId('inferno'), color: 'wild', kind: 'inferno' });
  }

  // 20 Advanced power cards
  if (includePowerCards) {
    (Object.entries(DECK_CONFIG.powerCards) as [PowerCardKind, number][]).forEach(
      ([kind, count]) => {
        if (options?.excludeKinds?.includes(kind)) return;
        for (let i = 0; i < count; i++) {
          deck.push({ id: makeId(kind), color: 'wild', kind });
        }
      },
    );
  }

  return deck;
}

function recordActionId(state: GameSnapshot, actionId?: string): boolean {
  if (!actionId) return true;
  if (state.processedActionIds.includes(actionId)) return false;
  state.processedActionIds.push(actionId);
  if (state.processedActionIds.length > 64) {
    state.processedActionIds.shift();
  }
  return true;
}

function pickQuip(state: GameSnapshot): string {
  return HUMOROUS_QUIPS[Math.floor(nextRng(state) * HUMOROUS_QUIPS.length)];
}

function emitEvent(
  state: GameSnapshot,
  type: FxEvent['type'],
  label: string,
  options?: { quip?: string; actorId?: string; targetId?: string; now?: number },
): void {
  const ev: FxEvent = {
    id: `ev_${state.turnCount}_${state.log.length}_${Math.floor(nextRng(state) * 10000)}`,
    type,
    label,
    quip: options?.quip,
    actorId: options?.actorId,
    targetId: options?.targetId,
    timestamp: options?.now ?? Date.now(),
  };
  state.lastEvent = ev;
  state.log.push(ev);
  if (state.log.length > 40) state.log.shift();
}

function activePlayerCount(state: GameSnapshot): number {
  return state.players.filter((p) => p.finishedOrder === null).length;
}

function getPlayer(state: GameSnapshot, id: string): PlayerState | undefined {
  return state.players.find((p) => p.id === id);
}

function getPlayerIndex(state: GameSnapshot, id: string): number {
  return state.players.findIndex((p) => p.id === id);
}

function findNextActiveIndex(state: GameSnapshot, fromIndex: number, step: 1 | -1): number {
  const n = state.players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (fromIndex + step * i + n * 4) % n;
    if (state.players[idx].finishedOrder === null) {
      return idx;
    }
  }
  return fromIndex;
}

function updatePeakHand(player: PlayerState): void {
  if (player.hand.length > player.stats.peakHandSize) {
    player.stats.peakHandSize = player.hand.length;
  }
  if (player.hand.length > 1) {
    player.chaosCalled = false;
  }
}

export function drawFromPile(state: GameSnapshot, count: number): GameCard[] {
  const drawn: GameCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      reshuffleDiscardIntoDraw(state);
    }
    const card = state.drawPile.pop();
    if (!card) break;
    drawn.push(card);
  }
  return drawn;
}

export function reshuffleDiscardIntoDraw(state: GameSnapshot): void {
  if (state.discardPile.length <= 1) return;
  const topCard = state.discardPile[state.discardPile.length - 1];
  const rest = state.discardPile.slice(0, state.discardPile.length - 1);
  const shuffled = shuffleWithSeed(rest, state.rngSeed);
  state.rngSeed = shuffled.seed;
  state.drawPile = shuffled.list;
  state.discardPile = [topCard];
}

function dealToPlayer(state: GameSnapshot, player: PlayerState, count: number): GameCard[] {
  const cards = drawFromPile(state, count);
  player.hand.push(...cards);
  updatePeakHand(player);
  return cards;
}

function getEligibleOpponents(state: GameSnapshot, actorId: string): PlayerState[] {
  const actor = getPlayer(state, actorId);
  if (!actor) return [];
  return state.players.filter((p) => {
    if (p.id === actorId || p.finishedOrder !== null) return false;
    if (state.settings.mode === 'team' && actor.teamId !== null && p.teamId === actor.teamId) {
      return false;
    }
    return true;
  });
}

function isPowerAttackDisabled(state: GameSnapshot, card: GameCard): boolean {
  if (state.silentRoundTurns <= 0) return false;
  const meta = CARD_META[card.kind];
  return meta.category === 'power' && Boolean(meta.isAttack);
}

export function getTopCard(state: GameSnapshot): GameCard {
  return state.discardPile[state.discardPile.length - 1];
}

export function isCardPlayableOnNormalTurn(state: GameSnapshot, card: GameCard): boolean {
  if (isPowerAttackDisabled(state, card)) return false;

  // Color lock restricts playable color unless card is wild
  if (state.colorLockTurns > 0 && state.colorLockColor) {
    if (card.color === 'wild') {
      // Allow wild/utility cards only if not blocked by silent round
      return true;
    }
    return card.color === state.colorLockColor;
  }

  const top = getTopCard(state);
  if (!top) return true;

  if (card.color === 'wild') return true;
  if (card.color === state.activeColor) return true;
  if (card.kind === 'number' && top.kind === 'number' && card.value === top.value) return true;
  if (card.kind !== 'number' && card.kind === top.kind) return true;
  return false;
}

export function getReactionCardIds(state: GameSnapshot, playerId: string): string[] {
  const pending = state.pendingAttack;
  if (!pending || pending.targetPlayerId !== playerId) return [];
  const player = getPlayer(state, playerId);
  if (!player) return [];

  const ids: string[] = [];
  for (const card of player.hand) {
    if (pending.canShield && card.kind === 'shield') ids.push(card.id);
    else if (pending.canMirror && card.kind === 'mirror' && pending.reflectionDepth < MAX_REFLECTION_DEPTH)
      ids.push(card.id);
    else if (pending.canGhost && card.kind === 'ghost') ids.push(card.id);
    else if (
      pending.canStack &&
      state.settings.stackingEnabled &&
      pending.drawCount < MAX_ATTACK_STACK
    ) {
      if (pending.kind === 'draw2' && (card.kind === 'draw2' || card.kind === 'inferno')) {
        ids.push(card.id);
      } else if (pending.kind === 'inferno' && card.kind === 'inferno') {
        ids.push(card.id);
      }
    }
  }
  return ids;
}

export function getLegalCardIds(state: GameSnapshot, playerId: string): string[] {
  if (state.phase !== 'playing') return [];
  if (state.pendingAttack) {
    return getReactionCardIds(state, playerId);
  }
  const current = state.players[state.currentTurnIndex];
  if (!current || current.id !== playerId || current.finishedOrder !== null) return [];

  if (state.pendingDrawCardId) {
    const drawn = current.hand.find((c) => c.id === state.pendingDrawCardId);
    if (drawn && isCardPlayableOnNormalTurn(state, drawn)) {
      return [drawn.id];
    }
    return [];
  }

  return current.hand.filter((c) => isCardPlayableOnNormalTurn(state, c)).map((c) => c.id);
}

export interface CreateMatchInput {
  id: string;
  settings: RoomSettings;
  players: Array<{
    id: string;
    nickname: string;
    avatarId: string;
    avatarColor: string;
    isBot: boolean;
    botDifficulty?: PlayerState['botDifficulty'];
    isHost: boolean;
    connected?: boolean;
    ready?: boolean;
    teamId?: 0 | 1 | null;
  }>;
  seed?: number;
  now?: number;
  /** Power cards the host has not unlocked. */
  excludeKinds?: readonly CardKind[];
}

export function createMatch(input: CreateMatchInput): GameSnapshot {
  const now = input.now ?? Date.now();
  const baseSeed = input.seed ?? Math.floor(Math.random() * 2147483647);
  const rawDeck = buildDeck({ includePowerCards: input.settings.powerCardsEnabled, excludeKinds: input.excludeKinds });
  const shuffled = shuffleWithSeed(rawDeck, baseSeed);
  const drawPile = shuffled.list;

  const players: PlayerState[] = input.players.map((p, idx) => ({
    id: p.id,
    nickname: p.nickname,
    avatarId: p.avatarId,
    avatarColor: p.avatarColor,
    isBot: p.isBot,
    botDifficulty: p.botDifficulty,
    isHost: p.isHost,
    connected: p.connected ?? true,
    ready: p.ready ?? true,
    teamId:
      input.settings.mode === 'team' ? (p.teamId ?? ((idx % 2) as 0 | 1)) : null,
    hand: [],
    finishedOrder: null,
    frozenTurns: 0,
    ghostProtected: false,
    chaosCalled: false,
    stats: createEmptyMatchStats(),
  }));

  const state: GameSnapshot = {
    id: input.id,
    phase: 'playing',
    settings: { ...input.settings },
    players,
    drawPile,
    discardPile: [],
    activeColor: 'red',
    direction: 1,
    currentTurnIndex: 0,
    turnCount: 1,
    completedTurnsSinceEvent: 0,
    turnStartedAt: now,
    turnDurationSec:
      input.settings.mode === 'speed' ? 5 : Math.max(5, Math.min(45, input.settings.turnDurationSec)),
    pendingAttack: null,
    pendingDrawCardId: null,
    activeBombs: [],
    colorLockTurns: 0,
    colorLockColor: null,
    speedMadnessTurns: 0,
    silentRoundTurns: 0,
    doubleTroubleActive: false,
    winnerPlayerIds: [],
    winnerTeamId: null,
    startedAt: now,
    endedAt: null,
    awards: [],
    lastEvent: null,
    log: [],
    processedActionIds: [],
    rngSeed: shuffled.seed,
  };

  // Deal starting cards
  for (const player of state.players) {
    dealToPlayer(state, player, input.settings.startingCards);
  }

  // Flip first non-wild number card onto discard pile
  let starterIdx = state.drawPile.findIndex((c) => c.kind === 'number');
  if (starterIdx === -1) starterIdx = state.drawPile.length - 1;
  const [starter] = state.drawPile.splice(starterIdx, 1);
  state.discardPile.push(starter);
  state.activeColor = starter.color === 'wild' ? 'red' : starter.color;

  emitEvent(state, 'chaos_event', `Match started! Top card is ${CARD_META[starter.kind].name} ${starter.value ?? ''}`.trim(), { now });
  return state;
}

function tickStartOfTurnEffects(state: GameSnapshot, now: number): void {
  // Handle ghost expiry, bombs, and frozen turns in a bounded loop to prevent infinite hangs
  let guard = 0;
  while (guard < state.players.length + 2 && state.phase === 'playing') {
    guard++;
    const current = state.players[state.currentTurnIndex];
    if (!current || current.finishedOrder !== null) {
      state.currentTurnIndex = findNextActiveIndex(state, state.currentTurnIndex, state.direction);
      continue;
    }

    // Tick time bombs attached to this player
    const remainingBombs: ActiveBomb[] = [];
    for (const bomb of state.activeBombs) {
      if (bomb.holderId === current.id) {
        const nextTicks = bomb.turnsLeft - 1;
        if (nextTicks <= 0) {
          dealToPlayer(state, current, 4);
          emitEvent(state, 'bomb_explode', `${current.nickname}'s Time Bomb exploded! +4 cards`, {
            quip: 'Absolute chaos!',
            targetId: current.id,
            now,
          });
        } else {
          remainingBombs.push({ ...bomb, turnsLeft: nextTicks });
        }
      } else {
        remainingBombs.push(bomb);
      }
    }
    state.activeBombs = remainingBombs;

    // Ghost expires once player's turn finishes normally; wait to expire at end of turn
    if (current.frozenTurns > 0) {
      current.frozenTurns -= 1;
      emitEvent(state, 'freeze', `${current.nickname} is frozen and skips this turn`, {
        quip: 'Cold-blooded.',
        targetId: current.id,
        now,
      });
      state.currentTurnIndex = findNextActiveIndex(state, state.currentTurnIndex, state.direction);
      continue;
    }

    break;
  }

  state.turnStartedAt = now;
  state.turnDurationSec =
    state.speedMadnessTurns > 0
      ? 5
      : state.settings.mode === 'speed'
        ? 5
        : Math.max(5, Math.min(45, state.settings.turnDurationSec));
}

function checkMatchVictory(state: GameSnapshot, now: number): boolean {
  // Mark any newly empty hands as finished
  const existingFinished = state.players.filter((p) => p.finishedOrder !== null).length;
  let nextOrder = existingFinished + 1;
  for (const p of state.players) {
    if (p.hand.length === 0 && p.finishedOrder === null) {
      p.finishedOrder = nextOrder++;
    }
  }

  if (state.settings.mode === 'team') {
    for (const teamId of [0, 1] as const) {
      const members = state.players.filter((p) => p.teamId === teamId);
      if (members.length > 0 && members.every((m) => m.finishedOrder !== null)) {
        state.phase = 'finished';
        state.endedAt = now;
        state.winnerTeamId = teamId;
        state.winnerPlayerIds = members.map((m) => m.id);
        state.awards = computeMatchAwards(state);
        emitEvent(state, 'victory', `Team ${teamId + 1} wins!`, {
          quip: 'Absolute chaos!',
          actorId: members[0].id,
          now,
        });
        return true;
      }
    }
    return false;
  }

  const winner = state.players.find((p) => p.finishedOrder === 1);
  if (winner) {
    state.phase = 'finished';
    state.endedAt = now;
    state.winnerPlayerIds = [winner.id];
    state.awards = computeMatchAwards(state);
    emitEvent(state, 'victory', `${winner.nickname} wins the match!`, {
      quip: 'Friendship temporarily suspended.',
      actorId: winner.id,
      now,
    });
    return true;
  }
  return false;
}

function decrementRoundEffects(state: GameSnapshot): void {
  if (state.colorLockTurns > 0) {
    state.colorLockTurns -= 1;
    if (state.colorLockTurns === 0) state.colorLockColor = null;
  }
  if (state.speedMadnessTurns > 0) state.speedMadnessTurns -= 1;
  if (state.silentRoundTurns > 0) state.silentRoundTurns -= 1;
}

function advanceTurn(state: GameSnapshot, skipCount: number, now: number, overrideNextIdx?: number): void {
  // Ghost expires after the acting player completes their turn
  const prevPlayer = state.players[state.currentTurnIndex];
  if (prevPlayer && prevPlayer.ghostProtected && !state.pendingAttack) {
    prevPlayer.ghostProtected = false;
  }

  state.pendingDrawCardId = null;
  decrementRoundEffects(state);

  if (checkMatchVictory(state, now)) return;

  if (overrideNextIdx !== undefined && state.players[overrideNextIdx]?.finishedOrder === null) {
    state.currentTurnIndex = overrideNextIdx;
  } else {
    let idx = state.currentTurnIndex;
    for (let i = 0; i < 1 + skipCount; i++) {
      idx = findNextActiveIndex(state, idx, state.direction);
    }
    state.currentTurnIndex = idx;
  }

  state.turnCount += 1;
  state.completedTurnsSinceEvent += 1;

  // Trigger random chaos event in Extreme Chaos mode when safe (no pending attack)
  if (
    state.settings.chaosEventsEnabled &&
    !state.pendingAttack &&
    state.settings.chaosEventEveryTurns > 0 &&
    state.completedTurnsSinceEvent >= state.settings.chaosEventEveryTurns
  ) {
    state.completedTurnsSinceEvent = 0;
    const pool: ChaosEventType[] = [
      'card_rain',
      'color_lock',
      'speed_madness',
      'hand_tornado',
      'double_trouble',
      'silent_round',
      'reverse_reality',
      'card_tax',
    ];
    const picked = pool[Math.floor(nextRng(state) * pool.length)];
    applyChaosEvent(state, picked, now);
    if (checkMatchVictory(state, now)) return;
  }

  tickStartOfTurnEffects(state, now);
}

function rotateHands(state: GameSnapshot, now: number, label = 'Hand Tornado! All hands rotated'): void {
  const active = state.players.filter((p) => p.finishedOrder === null);
  if (active.length < 2) return;
  const hands = active.map((p) => p.hand);
  for (let i = 0; i < active.length; i++) {
    const srcIdx = state.direction === 1 ? (i - 1 + active.length) % active.length : (i + 1) % active.length;
    active[i].hand = hands[srcIdx];
    updatePeakHand(active[i]);
  }
  emitEvent(state, 'tornado', label, { quip: 'Trust nobody.', now });
}

function equalizeHands(state: GameSnapshot, now: number): void {
  const active = state.players.filter((p) => p.finishedOrder === null);
  if (active.length < 2) return;
  const pool: GameCard[] = [];
  for (const p of active) {
    pool.push(...p.hand);
    p.hand = [];
  }
  const shuffled = shuffleWithSeed(pool, state.rngSeed);
  state.rngSeed = shuffled.seed;
  shuffled.list.forEach((card, i) => {
    active[i % active.length].hand.push(card);
  });
  for (const p of active) updatePeakHand(p);
  emitEvent(state, 'equalizer', 'Equalizer! Every hand redistributed evenly', {
    quip: 'That was personal.',
    now,
  });
}

export function applyChaosEvent(state: GameSnapshot, eventType: ChaosEventType, now = Date.now()): void {
  const active = state.players.filter((p) => p.finishedOrder === null);
  switch (eventType) {
    case 'card_rain':
      for (const p of active) dealToPlayer(state, p, 2);
      emitEvent(state, 'chaos_event', 'Card Rain! Everyone draws 2 cards', { quip: 'Absolute chaos!', now });
      break;
    case 'color_lock': {
      const color = PLAYABLE_COLORS[Math.floor(nextRng(state) * PLAYABLE_COLORS.length)];
      state.colorLockColor = color;
      state.colorLockTurns = active.length;
      state.activeColor = color;
      emitEvent(state, 'chaos_event', `Color Lock! Only ${color.toUpperCase()} for a round`, { now });
      break;
    }
    case 'speed_madness':
      state.speedMadnessTurns = Math.max(4, active.length);
      state.turnDurationSec = 5;
      emitEvent(state, 'chaos_event', 'Speed Madness! 5-second turn timers active', { now });
      break;
    case 'hand_tornado':
      rotateHands(state, now, 'Chaos Tornado! Every hand rotated');
      break;
    case 'double_trouble':
      state.doubleTroubleActive = true;
      emitEvent(state, 'chaos_event', 'Double Trouble! Next draw attack is doubled', { now });
      break;
    case 'silent_round':
      state.silentRoundTurns = Math.max(4, active.length);
      emitEvent(state, 'chaos_event', 'Silent Round! Power attacks paused briefly', { now });
      break;
    case 'reverse_reality':
      state.direction = state.direction === 1 ? -1 : 1;
      emitEvent(state, 'chaos_event', 'Reverse Reality! Table direction flipped', { now });
      break;
    case 'card_tax': {
      let richest = active[0];
      for (const p of active) {
        if (p.hand.length > richest.hand.length) richest = p;
      }
      if (richest) {
        dealToPlayer(state, richest, 1);
        emitEvent(state, 'chaos_event', `Card Tax! ${richest.nickname} drew +1 card`, {
          targetId: richest.id,
          now,
        });
      }
      break;
    }
  }
}

function executeImmediateAttack(
  state: GameSnapshot,
  attack: PendingAttack,
  now: number,
): void {
  const target = getPlayer(state, attack.targetPlayerId);
  const source = getPlayer(state, attack.sourcePlayerId);
  if (!target || target.finishedOrder !== null) return;

  if (attack.kind === 'draw2' || attack.kind === 'inferno') {
    const count = Math.min(MAX_ATTACK_STACK, attack.drawCount);
    dealToPlayer(state, target, count);
    if (source) source.stats.cardsForcedOnOthers += count;
    target.stats.timesBetrayed += 1;
    emitEvent(state, attack.kind === 'inferno' ? 'inferno' : 'draw', `${source ? `${source.nickname} hit ` : ''}${target.nickname} with +${count} cards!`, {
      quip: `${target.nickname} forced to draw ${count} cards & loses turn.`,
      actorId: source?.id,
      targetId: target.id,
      now,
    });
    // Victim loses turn
    state.currentTurnIndex = getPlayerIndex(state, target.id);
    state.pendingAttack = null;
    advanceTurn(state, 0, now);
    return;
  }

  if (attack.kind === 'freeze') {
    target.frozenTurns += 1;
    target.stats.timesBetrayed += 1;
    emitEvent(state, 'freeze', `${source ? `${source.nickname} froze ` : ''}${target.nickname}!`, {
      quip: `${target.nickname} is frozen solid & skips their next turn.`,
      actorId: source?.id,
      targetId: target.id,
      now,
    });
    state.pendingAttack = null;
    if (source) state.currentTurnIndex = getPlayerIndex(state, source.id);
    advanceTurn(state, 0, now);
    return;
  }

  if (attack.kind === 'steal') {
    if (source && target.hand.length > 0) {
      const idx = Math.floor(nextRng(state) * target.hand.length);
      const [stolen] = target.hand.splice(idx, 1);
      source.hand.push(stolen);
      source.stats.cardsStolen += 1;
      target.stats.timesBetrayed += 1;
      updatePeakHand(source);
      emitEvent(state, 'steal', `${source.nickname} stole a card from ${target.nickname}!`, {
        quip: `1 random card snatched from ${target.nickname}'s hand.`,
        actorId: source.id,
        targetId: target.id,
        now,
      });
    }
    state.pendingAttack = null;
    if (source) state.currentTurnIndex = getPlayerIndex(state, source.id);
    advanceTurn(state, 0, now);
    return;
  }

  if (attack.kind === 'swap') {
    if (source) {
      const temp = source.hand;
      source.hand = target.hand;
      target.hand = temp;
      updatePeakHand(source);
      updatePeakHand(target);
      target.stats.timesBetrayed += 1;
      emitEvent(state, 'swap', `${source.nickname} swapped hands with ${target.nickname}!`, {
        quip: `${source.nickname} (${source.hand.length}) traded entire hand with ${target.nickname} (${target.hand.length}).`,
        actorId: source.id,
        targetId: target.id,
        now,
      });
    }
    state.pendingAttack = null;
    if (source) state.currentTurnIndex = getPlayerIndex(state, source.id);
    advanceTurn(state, 0, now);
    return;
  }

  if (attack.kind === 'time_bomb') {
    state.activeBombs.push({
      holderId: target.id,
      plantedById: source?.id ?? target.id,
      turnsLeft: TIME_BOMB_TICKS,
    });
    target.stats.timesBetrayed += 1;
    emitEvent(state, 'time_bomb', `${source ? `${source.nickname} bombed ` : ''}${target.nickname}!`, {
      quip: `Time Bomb ticks down (${TIME_BOMB_TICKS} turns) — explodes for +4 cards!`,
      actorId: source?.id,
      targetId: target.id,
      now,
    });
    state.pendingAttack = null;
    if (source) state.currentTurnIndex = getPlayerIndex(state, source.id);
    advanceTurn(state, 0, now);
  }
}

function shouldOpenReactionWindow(state: GameSnapshot, target: PlayerState, kind: PendingAttack['kind']): boolean {
  if (target.ghostProtected) return true;
  if (target.hand.some((c) => c.kind === 'shield' || c.kind === 'mirror' || c.kind === 'ghost')) {
    return true;
  }
  if (state.settings.stackingEnabled) {
    if (kind === 'draw2' && target.hand.some((c) => c.kind === 'draw2' || c.kind === 'inferno')) {
      return true;
    }
    if (kind === 'inferno' && target.hand.some((c) => c.kind === 'inferno')) {
      return true;
    }
  }
  return false;
}

function queueOrResolveAttack(
  state: GameSnapshot,
  attack: PendingAttack,
  now: number,
): void {
  const target = getPlayer(state, attack.targetPlayerId);
  if (!target || target.finishedOrder !== null) {
    state.pendingAttack = null;
    advanceTurn(state, 0, now);
    return;
  }

  // Automatic Ghost passive consumption if already active
  if (target.ghostProtected) {
    target.ghostProtected = false;
    target.stats.attacksBlocked += 1;
    emitEvent(state, 'ghost', `${target.nickname}'s Ghost blocked the attack!`, {
      quip: 'Not today!',
      targetId: target.id,
      now,
    });
    state.pendingAttack = null;
    const srcIdx = getPlayerIndex(state, attack.sourcePlayerId);
    if (srcIdx >= 0) state.currentTurnIndex = srcIdx;
    advanceTurn(state, 0, now);
    return;
  }

  if (shouldOpenReactionWindow(state, target, attack.kind)) {
    state.pendingAttack = attack;
    state.turnStartedAt = now;
    state.turnDurationSec = Math.min(12, state.settings.turnDurationSec);
    return;
  }

  executeImmediateAttack(state, attack, now);
}

export interface PlayCardParams {
  playerId: string;
  cardId: string;
  chosenColor?: PlayableColor;
  targetPlayerId?: string;
  passBombToId?: string;
  actionId?: string;
  now?: number;
}

export function playCard(inputState: GameSnapshot, params: PlayCardParams): EngineActionResult {
  const state = cloneState(inputState);
  const now = params.now ?? Date.now();

  if (state.phase !== 'playing') {
    return { ok: false, error: 'Match already finished', state: inputState };
  }
  if (!recordActionId(state, params.actionId)) {
    return { ok: false, error: 'Duplicate action ignored', state: inputState };
  }

  // If a reaction window is open, delegate to respondToAttack
  if (state.pendingAttack) {
    if (state.pendingAttack.targetPlayerId !== params.playerId) {
      return { ok: false, error: 'Waiting for opponent defense reaction', state: inputState };
    }
    const actor = getPlayer(state, params.playerId);
    const card = actor?.hand.find((c) => c.id === params.cardId);
    if (!card) return { ok: false, error: 'Card not in hand', state: inputState };
    if (card.kind === 'shield') {
      return respondToAttack(inputState, {
        playerId: params.playerId,
        response: 'shield',
        cardId: card.id,
        actionId: params.actionId,
        now,
      });
    }
    if (card.kind === 'mirror') {
      return respondToAttack(inputState, {
        playerId: params.playerId,
        response: 'mirror',
        cardId: card.id,
        actionId: params.actionId,
        now,
      });
    }
    if (card.kind === 'ghost') {
      return respondToAttack(inputState, {
        playerId: params.playerId,
        response: 'ghost',
        cardId: card.id,
        actionId: params.actionId,
        now,
      });
    }
    if (card.kind === 'draw2' || card.kind === 'inferno') {
      return respondToAttack(inputState, {
        playerId: params.playerId,
        response: 'stack',
        cardId: card.id,
        chosenColor: params.chosenColor,
        actionId: params.actionId,
        now,
      });
    }
    return { ok: false, error: 'That card cannot answer the incoming attack', state: inputState };
  }

  const current = state.players[state.currentTurnIndex];
  if (!current || current.id !== params.playerId) {
    return { ok: false, error: 'Not your turn', state: inputState };
  }

  const cardIdx = current.hand.findIndex((c) => c.id === params.cardId);
  if (cardIdx === -1) {
    return { ok: false, error: 'Card not found in hand', state: inputState };
  }
  const card = current.hand[cardIdx];

  if (state.pendingDrawCardId && state.pendingDrawCardId !== card.id) {
    return { ok: false, error: 'Play the newly drawn card or pass', state: inputState };
  }

  if (!isCardPlayableOnNormalTurn(state, card)) {
    return { ok: false, error: 'Illegal card play', state: inputState };
  }

  // Track fast moves for Speed Demon award
  if (now - state.turnStartedAt < 4000) current.stats.fastMoves += 1;
  current.stats.turnsTaken += 1;

  const meta = CARD_META[card.kind];
  if (meta.category === 'power') current.stats.powerCardsUsed += 1;

  // Validate target when required
  const eligibleOpponents = getEligibleOpponents(state, current.id);
  let target: PlayerState | undefined;
  if (meta.needsTarget) {
    if (params.targetPlayerId) {
      target = eligibleOpponents.find((p) => p.id === params.targetPlayerId);
    }
    if (!target && eligibleOpponents.length > 0) {
      target = eligibleOpponents[0];
    }
  }

  // Remove card from hand and place on discard pile
  current.hand.splice(cardIdx, 1);
  state.discardPile.push(card);
  state.pendingDrawCardId = null;

  // Update active color
  if (card.color === 'wild') {
    if (params.chosenColor && PLAYABLE_COLORS.includes(params.chosenColor)) {
      state.activeColor = params.chosenColor;
    }
  } else {
    state.activeColor = card.color;
  }

  // Allow passing an attached Time Bomb to a targeted opponent
  if (params.passBombToId) {
    const bomb = state.activeBombs.find((b) => b.holderId === current.id);
    const bombTarget = eligibleOpponents.find((p) => p.id === params.passBombToId);
    if (bomb && bombTarget) {
      bomb.holderId = bombTarget.id;
      emitEvent(state, 'time_bomb', `${current.nickname} passed the Time Bomb to ${bombTarget.nickname}!`, {
        actorId: current.id,
        targetId: bombTarget.id,
        now,
      });
    }
  }

  // If the player just emptied their hand on a non-attack winning card, resolve effects first
  switch (card.kind) {
    case 'number':
      advanceTurn(state, 0, now);
      break;

    case 'skip': {
      const nextIdx = findNextActiveIndex(state, state.currentTurnIndex, state.direction);
      const skipped = state.players[nextIdx];
      emitEvent(state, 'chaos_event', `${current.nickname} skipped ${skipped.nickname}!`, {
        quip: `${skipped.nickname} loses their turn.`,
        actorId: current.id,
        targetId: skipped.id,
        now,
      });
      advanceTurn(state, 1, now);
      break;
    }

    case 'reverse': {
      state.direction = state.direction === 1 ? -1 : 1;
      if (activePlayerCount(state) === 2) {
        emitEvent(state, 'chaos_event', `${current.nickname} reversed (acts as Skip!)`, {
          quip: 'Opponent loses their turn.',
          actorId: current.id,
          now,
        });
        advanceTurn(state, 1, now);
      } else {
        emitEvent(state, 'chaos_event', `Direction flipped by ${current.nickname}!`, {
          quip: state.direction === 1 ? 'Turn order is now Clockwise.' : 'Turn order is now Counter-Clockwise.',
          actorId: current.id,
          now,
        });
        advanceTurn(state, 0, now);
      }
      break;
    }

    case 'draw2': {
      const victimIdx = findNextActiveIndex(state, state.currentTurnIndex, state.direction);
      const victim = state.players[victimIdx];
      let amount = 2;
      if (state.doubleTroubleActive) {
        amount *= 2;
        state.doubleTroubleActive = false;
      }
      emitEvent(state, 'draw', `${current.nickname} hit ${victim.nickname} with Draw +${amount}!`, {
        quip: `${victim.nickname} must draw ${amount} cards unless blocked or stacked.`,
        actorId: current.id,
        targetId: victim.id,
        now,
      });
      queueOrResolveAttack(
        state,
        {
          sourcePlayerId: current.id,
          targetPlayerId: victim.id,
          drawCount: amount,
          kind: 'draw2',
          reflectionDepth: 0,
          canStack: state.settings.stackingEnabled,
          canShield: true,
          canMirror: true,
          canGhost: true,
        },
        now,
      );
      break;
    }

    case 'wild':
      emitEvent(state, 'chaos_event', `${current.nickname} picked ${state.activeColor.toUpperCase()}`, {
        actorId: current.id,
        now,
      });
      advanceTurn(state, 0, now);
      break;

    case 'inferno': {
      const victimIdx = findNextActiveIndex(state, state.currentTurnIndex, state.direction);
      const victim = state.players[victimIdx];
      let amount = 4;
      if (state.doubleTroubleActive) {
        amount *= 2;
        state.doubleTroubleActive = false;
      }
      emitEvent(state, 'inferno', `${current.nickname} unleashed INFERNO (+${amount}) on ${victim.nickname}!`, {
        quip: `${victim.nickname} takes +${amount} cards unless Shielded, Mirrored, or Stacked!`,
        actorId: current.id,
        targetId: victim.id,
        now,
      });
      queueOrResolveAttack(
        state,
        {
          sourcePlayerId: current.id,
          targetPlayerId: victim.id,
          drawCount: amount,
          kind: 'inferno',
          reflectionDepth: 0,
          canStack: state.settings.stackingEnabled,
          canShield: true,
          canMirror: true,
          canGhost: true,
        },
        now,
      );
      break;
    }

    case 'freeze':
      if (!target) {
        advanceTurn(state, 0, now);
      } else {
        queueOrResolveAttack(
          state,
          {
            sourcePlayerId: current.id,
            targetPlayerId: target.id,
            drawCount: 0,
            kind: 'freeze',
            reflectionDepth: 0,
            canStack: false,
            canShield: true,
            canMirror: true,
            canGhost: true,
          },
          now,
        );
      }
      break;

    case 'steal':
      if (!target) {
        advanceTurn(state, 0, now);
      } else {
        queueOrResolveAttack(
          state,
          {
            sourcePlayerId: current.id,
            targetPlayerId: target.id,
            drawCount: 0,
            kind: 'steal',
            reflectionDepth: 0,
            canStack: false,
            canShield: true,
            canMirror: true,
            canGhost: true,
          },
          now,
        );
      }
      break;

    case 'swap':
      if (!target) {
        advanceTurn(state, 0, now);
      } else {
        queueOrResolveAttack(
          state,
          {
            sourcePlayerId: current.id,
            targetPlayerId: target.id,
            drawCount: 0,
            kind: 'swap',
            reflectionDepth: 0,
            canStack: false,
            canShield: true,
            canMirror: true,
            canGhost: true,
          },
          now,
        );
      }
      break;

    case 'shield':
      // Played proactively: grants one Ghost-like shield charge
      current.ghostProtected = true;
      emitEvent(state, 'shield', `${current.nickname} armed a Shield!`, {
        quip: 'Blocks the next incoming attack automatically.',
        actorId: current.id,
        now,
      });
      advanceTurn(state, 0, now);
      break;

    case 'mirror':
      emitEvent(state, 'mirror', `${current.nickname} flashed a Mirror`, {
        quip: 'Keep Mirror in hand to bounce attacks right back!',
        actorId: current.id,
        now,
      });
      advanceTurn(state, 0, now);
      break;

    case 'time_bomb':
      if (!target) {
        advanceTurn(state, 0, now);
      } else {
        queueOrResolveAttack(
          state,
          {
            sourcePlayerId: current.id,
            targetPlayerId: target.id,
            drawCount: 0,
            kind: 'time_bomb',
            reflectionDepth: 0,
            canStack: false,
            canShield: true,
            canMirror: true,
            canGhost: true,
          },
          now,
        );
      }
      break;

    case 'ghost':
      current.ghostProtected = true;
      emitEvent(state, 'ghost', `${current.nickname} turned Ghost!`, {
        quip: 'Untargetable & immune to attacks until next turn.',
        actorId: current.id,
        now,
      });
      advanceTurn(state, 0, now);
      break;

    case 'roulette': {
      const outcome = Math.floor(nextRng(state) * 5);
      if (outcome === 0) {
        current.ghostProtected = true;
        emitEvent(state, 'ghost', `Roulette: ${current.nickname} won Shield protection!`, {
          actorId: current.id,
          now,
        });
      } else if (outcome === 1) {
        const opp = eligibleOpponents[Math.floor(nextRng(state) * eligibleOpponents.length)];
        if (opp && opp.hand.length > 0) {
          const idx = Math.floor(nextRng(state) * opp.hand.length);
          const [cardSteal] = opp.hand.splice(idx, 1);
          current.hand.push(cardSteal);
          current.stats.cardsStolen += 1;
          updatePeakHand(current);
          emitEvent(state, 'steal', `Roulette: ${current.nickname} snatched a card from ${opp.nickname}!`, {
            actorId: current.id,
            targetId: opp.id,
            now,
          });
        }
      } else if (outcome === 2) {
        dealToPlayer(state, current, 2);
        emitEvent(state, 'draw', `Roulette backfired! ${current.nickname} draws 2`, {
          actorId: current.id,
          now,
        });
      } else if (outcome === 3) {
        rotateHands(state, now, 'Roulette Tornado! Hands rotated');
      } else {
        applyChaosEvent(state, 'card_tax', now);
      }
      advanceTurn(state, 0, now);
      break;
    }

    case 'magnet': {
      let grabbed = 0;
      for (const opp of eligibleOpponents) {
        if (opp.hand.length > 0 && !opp.ghostProtected) {
          const idx = Math.floor(nextRng(state) * opp.hand.length);
          const [taken] = opp.hand.splice(idx, 1);
          current.hand.push(taken);
          grabbed += 1;
        }
      }
      current.stats.cardsStolen += grabbed;
      updatePeakHand(current);
      emitEvent(state, 'magnet', `${current.nickname} magnetized ${grabbed} card${grabbed === 1 ? '' : 's'}!`, {
        quip: grabbed > 0 ? 'Pulled 1 random card from every unprotected opponent.' : 'Opponents were protected or empty!',
        actorId: current.id,
        now,
      });
      advanceTurn(state, 0, now);
      break;
    }

    case 'equalizer':
      equalizeHands(state, now);
      advanceTurn(state, 0, now);
      break;

    case 'dictator':
      if (target) {
        const nextIdx = getPlayerIndex(state, target.id);
        emitEvent(state, 'chaos_event', `Dictator! ${current.nickname} commanded ${target.nickname}!`, {
          quip: `${target.nickname} is forced to take the very next turn.`,
          actorId: current.id,
          targetId: target.id,
          now,
        });
        advanceTurn(state, 0, now, nextIdx);
      } else {
        advanceTurn(state, 0, now);
      }
      break;

    case 'tornado':
      rotateHands(state, now, `${current.nickname} unleashed a Tornado!`);
      advanceTurn(state, 0, now);
      break;

    case 'chaos_king': {
      const majorEvents: ChaosEventType[] = ['card_rain', 'hand_tornado', 'double_trouble', 'color_lock', 'reverse_reality'];
      const picked = majorEvents[Math.floor(nextRng(state) * majorEvents.length)];
      emitEvent(state, 'chaos_king', `${current.nickname} summoned CHAOS KING!`, {
        quip: 'Unleashed a major table-wide chaos effect on everyone!',
        actorId: current.id,
        now,
      });
      applyChaosEvent(state, picked, now);
      advanceTurn(state, 0, now);
      break;
    }
  }

  // Re-check victory in case a power card emptied someone's hand (e.g., Steal/Magnet/Equalizer)
  if (state.phase === 'playing') {
    checkMatchVictory(state, now);
  }

  return { ok: true, state };
}

export interface RespondAttackParams {
  playerId: string;
  response: 'accept' | 'stack' | 'shield' | 'mirror' | 'ghost';
  cardId?: string;
  chosenColor?: PlayableColor;
  actionId?: string;
  now?: number;
}

export function respondToAttack(
  inputState: GameSnapshot,
  params: RespondAttackParams,
): EngineActionResult {
  const state = cloneState(inputState);
  const now = params.now ?? Date.now();
  const pending = state.pendingAttack;

  if (!pending) return { ok: false, error: 'No pending attack', state: inputState };
  if (pending.targetPlayerId !== params.playerId) {
    return { ok: false, error: 'Not the target of this attack', state: inputState };
  }
  if (!recordActionId(state, params.actionId)) {
    return { ok: false, error: 'Duplicate action ignored', state: inputState };
  }

  const target = getPlayer(state, params.playerId);
  if (!target) return { ok: false, error: 'Player not found', state: inputState };

  if (params.response === 'accept') {
    executeImmediateAttack(state, pending, now);
    checkMatchVictory(state, now);
    return { ok: true, state };
  }

  const cardIdx = target.hand.findIndex((c) => c.id === params.cardId);
  if (cardIdx === -1) return { ok: false, error: 'Defense card missing', state: inputState };
  const card = target.hand[cardIdx];

  if (params.response === 'shield' && card.kind === 'shield' && pending.canShield) {
    target.hand.splice(cardIdx, 1);
    state.discardPile.push(card);
    target.stats.attacksBlocked += 1;
    target.stats.powerCardsUsed += 1;
    emitEvent(state, 'shield', `${target.nickname} blocked ${getPlayer(state, pending.sourcePlayerId)?.nickname ?? 'attack'} with Shield!`, {
      quip: 'Incoming attack canceled completely — zero cards drawn.',
      actorId: target.id,
      targetId: pending.sourcePlayerId,
      now,
    });
    state.pendingAttack = null;
    state.currentTurnIndex = getPlayerIndex(state, target.id);
    advanceTurn(state, 0, now);
    return { ok: true, state };
  }

  if (params.response === 'ghost' && card.kind === 'ghost' && pending.canGhost) {
    target.hand.splice(cardIdx, 1);
    state.discardPile.push(card);
    target.stats.attacksBlocked += 1;
    target.stats.powerCardsUsed += 1;
    emitEvent(state, 'ghost', `${target.nickname} dodged with Ghost!`, {
      quip: 'Phased right through the attack — zero damage taken.',
      actorId: target.id,
      targetId: pending.sourcePlayerId,
      now,
    });
    state.pendingAttack = null;
    state.currentTurnIndex = getPlayerIndex(state, target.id);
    advanceTurn(state, 0, now);
    return { ok: true, state };
  }

  if (
    params.response === 'mirror' &&
    card.kind === 'mirror' &&
    pending.canMirror &&
    pending.reflectionDepth < MAX_REFLECTION_DEPTH
  ) {
    target.hand.splice(cardIdx, 1);
    state.discardPile.push(card);
    target.stats.attacksReflected += 1;
    target.stats.powerCardsUsed += 1;
    const reflected: PendingAttack = {
      ...pending,
      sourcePlayerId: target.id,
      targetPlayerId: pending.sourcePlayerId,
      reflectionDepth: pending.reflectionDepth + 1,
    };
    emitEvent(state, 'mirror', `${target.nickname} reflected attack back to ${getPlayer(state, reflected.targetPlayerId)?.nickname ?? 'attacker'}!`, {
      quip: 'Mirror bounced the full attack right back to its sender!',
      actorId: target.id,
      targetId: reflected.targetPlayerId,
      now,
    });
    state.pendingAttack = null;
    queueOrResolveAttack(state, reflected, now);
    return { ok: true, state };
  }

  if (params.response === 'stack' && state.settings.stackingEnabled && pending.drawCount < MAX_ATTACK_STACK) {
    const validStack =
      (pending.kind === 'draw2' && (card.kind === 'draw2' || card.kind === 'inferno')) ||
      (pending.kind === 'inferno' && card.kind === 'inferno');
    if (!validStack) {
      return { ok: false, error: 'Cannot stack that card here', state: inputState };
    }
    target.hand.splice(cardIdx, 1);
    state.discardPile.push(card);
    if (card.color === 'wild' && params.chosenColor) {
      state.activeColor = params.chosenColor;
    } else if (card.color !== 'wild') {
      state.activeColor = card.color;
    }

    const added = card.kind === 'inferno' ? 4 : 2;
    const targetIdx = getPlayerIndex(state, target.id);
    const nextIdx = findNextActiveIndex(state, targetIdx, state.direction);
    const nextVictim = state.players[nextIdx];
    const stackedAttack: PendingAttack = {
      sourcePlayerId: target.id,
      targetPlayerId: nextVictim.id,
      drawCount: Math.min(MAX_ATTACK_STACK, pending.drawCount + added),
      kind: card.kind === 'inferno' ? 'inferno' : 'draw2',
      reflectionDepth: pending.reflectionDepth,
      canStack: true,
      canShield: true,
      canMirror: true,
      canGhost: true,
    };
    emitEvent(state, card.kind === 'inferno' ? 'inferno' : 'draw', `${target.nickname} stacked +${stackedAttack.drawCount} onto ${nextVictim.nickname}!`, {
      quip: `Attack snowballed to +${stackedAttack.drawCount} cards!`,
      actorId: target.id,
      targetId: nextVictim.id,
      now,
    });
    state.pendingAttack = null;
    queueOrResolveAttack(state, stackedAttack, now);
    return { ok: true, state };
  }

  return { ok: false, error: 'Invalid defense reaction', state: inputState };
}

export function drawCard(
  inputState: GameSnapshot,
  params: { playerId: string; actionId?: string; now?: number },
): EngineActionResult {
  const state = cloneState(inputState);
  const now = params.now ?? Date.now();

  if (state.phase !== 'playing') return { ok: false, error: 'Match already finished', state: inputState };
  if (state.pendingAttack) return { ok: false, error: 'Respond to the incoming attack first', state: inputState };
  if (state.pendingDrawCardId) return { ok: false, error: 'Already drew this turn', state: inputState };
  if (!recordActionId(state, params.actionId)) return { ok: false, error: 'Duplicate action ignored', state: inputState };

  const current = state.players[state.currentTurnIndex];
  if (!current || current.id !== params.playerId) {
    return { ok: false, error: 'Not your turn', state: inputState };
  }

  const drawn = dealToPlayer(state, current, 1);
  if (drawn.length === 0) {
    advanceTurn(state, 0, now);
    return { ok: true, state };
  }

  const card = drawn[0];
  emitEvent(state, 'draw', `${current.nickname} drew a card`, { actorId: current.id, now });

  if (isCardPlayableOnNormalTurn(state, card)) {
    state.pendingDrawCardId = card.id;
    return { ok: true, state };
  }

  advanceTurn(state, 0, now);
  return { ok: true, state };
}

export function passAfterDraw(
  inputState: GameSnapshot,
  params: { playerId: string; actionId?: string; now?: number },
): EngineActionResult {
  const state = cloneState(inputState);
  const now = params.now ?? Date.now();

  if (state.phase !== 'playing') return { ok: false, error: 'Match already finished', state: inputState };
  const current = state.players[state.currentTurnIndex];
  if (!current || current.id !== params.playerId) {
    return { ok: false, error: 'Not your turn', state: inputState };
  }
  if (!state.pendingDrawCardId) {
    return { ok: false, error: 'Draw a card first', state: inputState };
  }
  if (!recordActionId(state, params.actionId)) return { ok: false, error: 'Duplicate action ignored', state: inputState };

  advanceTurn(state, 0, now);
  return { ok: true, state };
}

export function callChaos(
  inputState: GameSnapshot,
  params: { playerId: string; now?: number },
): EngineActionResult {
  const state = cloneState(inputState);
  const player = getPlayer(state, params.playerId);
  if (!player || player.finishedOrder !== null) {
    return { ok: false, error: 'Player unavailable', state: inputState };
  }
  if (player.hand.length > 2) {
    return { ok: false, error: 'Call CHAOS when you have 1 card left', state: inputState };
  }
  player.chaosCalled = true;
  player.stats.chaosCallsMade += 1;
  emitEvent(state, 'chaos_call', `${player.nickname} called CHAOS!`, {
    actorId: player.id,
    now: params.now ?? Date.now(),
  });
  return { ok: true, state };
}

export function catchChaos(
  inputState: GameSnapshot,
  params: { catcherId: string; targetId: string; now?: number },
): EngineActionResult {
  const state = cloneState(inputState);
  const catcher = getPlayer(state, params.catcherId);
  const target = getPlayer(state, params.targetId);
  if (!catcher || !target || catcher.id === target.id) {
    return { ok: false, error: 'Invalid target', state: inputState };
  }
  if (target.finishedOrder !== null || target.hand.length !== 1 || target.chaosCalled) {
    return { ok: false, error: 'Target is safe', state: inputState };
  }

  dealToPlayer(state, target, 2);
  target.chaosCalled = false;
  catcher.stats.chaosCatchesMade += 1;
  emitEvent(state, 'chaos_catch', `${catcher.nickname} caught ${target.nickname}! +2 penalty`, {
    quip: 'Betrayal detected!',
    actorId: catcher.id,
    targetId: target.id,
    now: params.now ?? Date.now(),
  });
  return { ok: true, state };
}

export function resolveTimerExpiry(
  inputState: GameSnapshot,
  now = Date.now(),
): EngineActionResult {
  if (inputState.phase !== 'playing') return { ok: false, error: 'Match finished', state: inputState };
  if (inputState.pendingAttack) {
    return respondToAttack(inputState, {
      playerId: inputState.pendingAttack.targetPlayerId,
      response: 'accept',
      now,
    });
  }

  const current = inputState.players[inputState.currentTurnIndex];
  if (!current) return { ok: false, error: 'No active player', state: inputState };

  // In Speed Rush, auto-play a legal card if one exists, otherwise draw
  if (inputState.settings.mode === 'speed' || inputState.speedMadnessTurns > 0) {
    const legal = getLegalCardIds(inputState, current.id);
    if (legal.length > 0) {
      const card = current.hand.find((c) => c.id === legal[0])!;
      const chosenColor = card.color === 'wild' ? PLAYABLE_COLORS[0] : undefined;
      return playCard(inputState, {
        playerId: current.id,
        cardId: card.id,
        chosenColor,
        now,
      });
    }
  }

  if (inputState.pendingDrawCardId) {
    return passAfterDraw(inputState, { playerId: current.id, now });
  }
  return drawCard(inputState, { playerId: current.id, now });
}

export function computeMatchAwards(state: GameSnapshot): MatchAward[] {
  const awards: MatchAward[] = [];
  const players = state.players;
  if (players.length === 0) return awards;

  const by = (fn: (p: PlayerState) => number) =>
    [...players].sort((a, b) => fn(b) - fn(a))[0];

  const chaosKing = by((p) => p.stats.powerCardsUsed);
  if (chaosKing.stats.powerCardsUsed > 0) {
    awards.push({
      id: 'chaos_king',
      title: 'Chaos King',
      playerId: chaosKing.id,
      playerName: chaosKing.nickname,
      detail: `${chaosKing.stats.powerCardsUsed} power cards unleashed`,
    });
  }

  const betrayer = by((p) => p.stats.cardsForcedOnOthers + p.stats.cardsStolen * 2);
  if (betrayer.stats.cardsForcedOnOthers + betrayer.stats.cardsStolen > 0) {
    awards.push({
      id: 'biggest_betrayer',
      title: 'Biggest Betrayer',
      playerId: betrayer.id,
      playerName: betrayer.nickname,
      detail: `${betrayer.stats.cardsStolen} stolen · ${betrayer.stats.cardsForcedOnOthers} forced`,
    });
  }

  const shield = by((p) => p.stats.attacksBlocked + p.stats.attacksReflected);
  if (shield.stats.attacksBlocked + shield.stats.attacksReflected > 0) {
    awards.push({
      id: 'human_shield',
      title: 'Human Shield',
      playerId: shield.id,
      playerName: shield.nickname,
      detail: `${shield.stats.attacksBlocked + shield.stats.attacksReflected} attacks deflected`,
    });
  }

  const collector = by((p) => p.stats.peakHandSize);
  awards.push({
    id: 'card_collector',
    title: 'Card Collector',
    playerId: collector.id,
    playerName: collector.nickname,
    detail: `Peak hand of ${collector.stats.peakHandSize} cards`,
  });

  const unlucky = by((p) => p.stats.timesBetrayed);
  if (unlucky.stats.timesBetrayed > 0) {
    awards.push({
      id: 'unluckiest',
      title: 'Unluckiest Player',
      playerId: unlucky.id,
      playerName: unlucky.nickname,
      detail: `Targeted ${unlucky.stats.timesBetrayed} times`,
    });
  }

  const speed = by((p) => p.stats.fastMoves);
  if (speed.stats.fastMoves > 0) {
    awards.push({
      id: 'speed_demon',
      title: 'Speed Demon',
      playerId: speed.id,
      playerName: speed.nickname,
      detail: `${speed.stats.fastMoves} lightning plays`,
    });
  }

  return awards.slice(0, 5);
}

/**
 * Privacy-safe client projection: NEVER exposes opponents' hidden hand cards.
 */
export function buildClientView(state: GameSnapshot, viewerId: string): ClientGameView {
  const viewer = getPlayer(state, viewerId);
  const publicPlayers: PublicPlayerView[] = state.players.map((p) => ({
    id: p.id,
    nickname: p.nickname,
    avatarId: p.avatarId,
    avatarColor: p.avatarColor,
    isBot: p.isBot,
    isHost: p.isHost,
    connected: p.connected,
    ready: p.ready,
    teamId: p.teamId,
    handCount: p.hand.length,
    finishedOrder: p.finishedOrder,
    frozenTurns: p.frozenTurns,
    ghostProtected: p.ghostProtected,
    chaosCalled: p.chaosCalled,
    needsChaosCall: p.finishedOrder === null && p.hand.length === 1 && !p.chaosCalled,
    stats: { ...p.stats },
  }));

  const currentPlayer = state.players[state.currentTurnIndex];
  const legalCardIds = getLegalCardIds(state, viewerId);
  const reactionCardIds = getReactionCardIds(state, viewerId);
  const canCallChaos = Boolean(
    viewer && viewer.finishedOrder === null && viewer.hand.length <= 2 && !viewer.chaosCalled,
  );
  const catchablePlayerIds = state.players
    .filter((p) => p.id !== viewerId && p.finishedOrder === null && p.hand.length === 1 && !p.chaosCalled)
    .map((p) => p.id);

  return {
    id: state.id,
    phase: state.phase,
    settings: { ...state.settings },
    selfId: viewerId,
    myHand: viewer ? viewer.hand.map((c) => ({ ...c })) : [],
    players: publicPlayers,
    topCard: { ...getTopCard(state) },
    drawPileCount: state.drawPile.length,
    discardPileCount: state.discardPile.length,
    activeColor: state.activeColor,
    direction: state.direction,
    currentTurnPlayerId: currentPlayer?.id ?? '',
    turnCount: state.turnCount,
    turnStartedAt: state.turnStartedAt,
    turnDurationSec: state.turnDurationSec,
    pendingAttack: state.pendingAttack ? { ...state.pendingAttack } : null,
    pendingDrawCardId: state.pendingDrawCardId,
    activeBombs: state.activeBombs.map((b) => ({ ...b })),
    colorLockTurns: state.colorLockTurns,
    colorLockColor: state.colorLockColor,
    speedMadnessTurns: state.speedMadnessTurns,
    silentRoundTurns: state.silentRoundTurns,
    doubleTroubleActive: state.doubleTroubleActive,
    legalCardIds,
    reactionCardIds,
    canCallChaos,
    catchablePlayerIds,
    winnerPlayerIds: [...state.winnerPlayerIds],
    winnerTeamId: state.winnerTeamId,
    startedAt: state.startedAt,
    endedAt: state.endedAt,
    awards: state.awards.map((a) => ({ ...a })),
    lastEvent: state.lastEvent ? { ...state.lastEvent } : null,
    log: state.log.slice(-8).map((l) => ({ ...l })),
  };
}
