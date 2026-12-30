import { PREMIUM_POWERS } from './deckConfig';
import { addRound } from '../utils/score';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChaosEvent,
  buildClientView,
  buildDeck,
  callChaos,
  catchChaos,
  createMatch,
  drawCard,
  playCard,
  reshuffleDiscardIntoDraw,
  respondToAttack,
  resolveTimerExpiry,
} from './gameEngine';
import { chooseBotDecision } from './botEngine';
import { DEFAULT_ROOM_SETTINGS, MAX_REFLECTION_DEPTH } from './deckConfig';
import type { GameCard, GameSnapshot, RoomSettings } from './types';

function makePlayers(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    nickname: `Player ${i + 1}`,
    avatarId: 'chaos_cat',
    avatarColor: '#8B5CF6',
    isBot: i > 0,
    botDifficulty: 'medium' as const,
    isHost: i === 0,
  }));
}

function makeSettings(overrides: Partial<RoomSettings> = {}): RoomSettings {
  return { ...DEFAULT_ROOM_SETTINGS, chaosEventsEnabled: false, ...overrides };
}

test('exact 120-card balanced deck composition', () => {
  const deck = buildDeck({ includePowerCards: true });
  assert.equal(deck.length, 120);

  const numbers = deck.filter((c) => c.kind === 'number');
  const basic = deck.filter((c) =>
    ['skip', 'reverse', 'draw2', 'wild', 'inferno'].includes(c.kind),
  );
  const power = deck.filter(
    (c) => !['number', 'skip', 'reverse', 'draw2', 'wild', 'inferno'].includes(c.kind),
  );

  assert.equal(numbers.length, 76);
  assert.equal(basic.length, 24);
  assert.equal(power.length, 20);
});

test('two-player Reverse acts as Skip and keeps turn on actor', () => {
  const state = createMatch({
    id: 'm_rev',
    settings: makeSettings({ maxPlayers: 2 }),
    players: makePlayers(2),
    seed: 42,
  });
  state.discardPile = [{ id: 'top', color: 'red', kind: 'number', value: 5 }];
  state.activeColor = 'red';
  const rev: GameCard = { id: 'rev1', color: 'red', kind: 'reverse' };
  state.players[0].hand = [rev, { id: 'n1', color: 'blue', kind: 'number', value: 1 }];
  state.players[1].hand = [{ id: 'n2', color: 'red', kind: 'number', value: 2 }];

  const res = playCard(state, { playerId: 'p1', cardId: 'rev1' });
  assert.equal(res.ok, true);
  assert.equal(res.state.currentTurnIndex, 0);
});

test('Shield blocks incoming Inferno attack and Mirror reflects with loop guard', () => {
  const state = createMatch({
    id: 'm_def',
    settings: makeSettings({ maxPlayers: 2 }),
    players: makePlayers(2),
    seed: 99,
  });
  state.discardPile = [{ id: 'top', color: 'blue', kind: 'number', value: 3 }];
  state.activeColor = 'blue';
  state.players[0].hand = [
    { id: 'inf1', color: 'wild', kind: 'inferno' },
    { id: 'sh1', color: 'wild', kind: 'shield' },
    { id: 'keep1', color: 'red', kind: 'number', value: 1 },
  ];
  state.players[1].hand = [
    { id: 'mir1', color: 'wild', kind: 'mirror' },
    { id: 'keep2', color: 'red', kind: 'number', value: 2 },
  ];

  // p1 plays Inferno -> p2 gets reaction window
  const r1 = playCard(state, { playerId: 'p1', cardId: 'inf1', chosenColor: 'red' });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.pendingAttack?.targetPlayerId, 'p2');

  // p2 reflects with Mirror -> bounces back to p1
  const r2 = respondToAttack(r1.state, {
    playerId: 'p2',
    response: 'mirror',
    cardId: 'mir1',
  });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.pendingAttack?.targetPlayerId, 'p1');
  assert.equal(r2.state.pendingAttack?.reflectionDepth, 1);

  // p1 blocks reflected attack with Shield
  const r3 = respondToAttack(r2.state, {
    playerId: 'p1',
    response: 'shield',
    cardId: 'sh1',
  });
  assert.equal(r3.ok, true);
  assert.equal(r3.state.pendingAttack, null);
  assert.equal(r3.state.players[0].hand.length, 1);
  assert.equal(r3.state.players[0].stats.attacksBlocked, 1);
});

test('Mirror reflection depth guard prevents infinite loop', () => {
  const state = createMatch({
    id: 'm_loop',
    settings: makeSettings({ maxPlayers: 2 }),
    players: makePlayers(2),
    seed: 123,
  });
  state.pendingAttack = {
    sourcePlayerId: 'p1',
    targetPlayerId: 'p2',
    drawCount: 4,
    kind: 'inferno',
    reflectionDepth: MAX_REFLECTION_DEPTH,
    canStack: false,
    canShield: true,
    canMirror: true,
    canGhost: false,
  };
  state.players[1].hand = [{ id: 'm_max', color: 'wild', kind: 'mirror' }];
  const view = buildClientView(state, 'p2');
  assert.equal(view.reactionCardIds.includes('m_max'), false);
});

test('Time Bomb ticks down 3 turns and explodes for +4 cards', () => {
  const state = createMatch({
    id: 'm_bomb',
    settings: makeSettings({ maxPlayers: 2 }),
    players: makePlayers(2),
    seed: 7,
  });
  state.discardPile = [{ id: 't', color: 'green', kind: 'number', value: 1 }];
  state.activeColor = 'green';
  state.players[0].hand = [
    { id: 'bomb1', color: 'wild', kind: 'time_bomb' },
    { id: 'a1', color: 'green', kind: 'number', value: 2 },
    { id: 'a2', color: 'green', kind: 'number', value: 3 },
    { id: 'a3', color: 'green', kind: 'number', value: 4 },
  ];
  state.players[1].hand = [
    { id: 'b1', color: 'green', kind: 'number', value: 5 },
    { id: 'b2', color: 'green', kind: 'number', value: 6 },
    { id: 'b3', color: 'green', kind: 'number', value: 7 },
    { id: 'b4', color: 'green', kind: 'number', value: 8 },
  ];

  // Plant bomb on p2 -> turn advances to p2, ticks 3 -> 2
  let s = playCard(state, { playerId: 'p1', cardId: 'bomb1', targetPlayerId: 'p2' }).state;
  assert.equal(s.activeBombs.length, 1);
  assert.equal(s.activeBombs[0].turnsLeft, 2);

  // p2 plays, p1 plays -> bomb ticks 2 -> 1
  s = playCard(s, { playerId: 'p2', cardId: 'b1' }).state;
  s = playCard(s, { playerId: 'p1', cardId: 'a1' }).state;
  assert.equal(s.activeBombs[0].turnsLeft, 1);

  // p2 plays, p1 plays -> bomb ticks 1 -> 0 -> explodes +4 cards on p2
  s = playCard(s, { playerId: 'p2', cardId: 'b2' }).state;
  const p2CountBefore = s.players[1].hand.length;
  s = playCard(s, { playerId: 'p1', cardId: 'a2' }).state;
  assert.equal(s.activeBombs.length, 0);
  assert.equal(s.players[1].hand.length, p2CountBefore + 4);
});

test('Chaos Call and Catch penalty work accurately', () => {
  const state = createMatch({
    id: 'm_chaos',
    settings: makeSettings({ maxPlayers: 2 }),
    players: makePlayers(2),
    seed: 11,
  });
  state.players[0].hand = [{ id: 'last1', color: 'red', kind: 'number', value: 9 }];
  state.players[0].chaosCalled = false;

  const view = buildClientView(state, 'p2');
  assert.deepEqual(view.catchablePlayerIds, ['p1']);

  const caught = catchChaos(state, { catcherId: 'p2', targetId: 'p1' });
  assert.equal(caught.ok, true);
  assert.equal(caught.state.players[0].hand.length, 3);

  // Calling chaos protects player from catch
  state.players[0].chaosCalled = false;
  const called = callChaos(state, { playerId: 'p1' });
  assert.equal(called.ok, true);
  const safeCatch = catchChaos(called.state, { catcherId: 'p2', targetId: 'p1' });
  assert.equal(safeCatch.ok, false);
});

test('duplicate actionId is rejected cleanly', () => {
  const state = createMatch({
    id: 'm_dup',
    settings: makeSettings({ maxPlayers: 2 }),
    players: makePlayers(2),
    seed: 55,
  });
  const first = drawCard(state, { playerId: 'p1', actionId: 'act_1' });
  assert.equal(first.ok, true);
  const dup = drawCard(first.state, { playerId: 'p1', actionId: 'act_1' });
  assert.equal(dup.ok, false);
});

test('hidden hands are NEVER leaked by buildClientView', () => {
  const state = createMatch({
    id: 'm_priv',
    settings: makeSettings({ maxPlayers: 4 }),
    players: makePlayers(4),
    seed: 88,
  });
  const view = buildClientView(state, 'p1');
  assert.equal(view.myHand.length, 7);
  for (const p of view.players) {
    assert.equal('hand' in p, false);
    assert.equal(p.handCount, 7);
  }
});

test('deck exhaustion reshuffles discard pile while preserving top card', () => {
  const state = createMatch({
    id: 'm_reshuf',
    settings: makeSettings({ maxPlayers: 2 }),
    players: makePlayers(2),
    seed: 12,
  });
  const topCard = state.discardPile[state.discardPile.length - 1];
  state.discardPile = [
    ...state.drawPile.splice(0, 10),
    topCard,
  ];
  state.drawPile = [];
  reshuffleDiscardIntoDraw(state);
  assert.equal(state.drawPile.length, 10);
  assert.equal(state.discardPile.length, 1);
  assert.equal(state.discardPile[0].id, topCard.id);
});

test('Team Battle only declares victory when ALL team members empty hands', () => {
  const state = createMatch({
    id: 'm_team',
    settings: makeSettings({ mode: 'team', maxPlayers: 4 }),
    players: [
      { id: 't0a', nickname: 'A1', avatarId: 'chaos_cat', avatarColor: '#8B5CF6', isBot: false, isHost: true, teamId: 0 },
      { id: 't1a', nickname: 'B1', avatarId: 'sneaky_fox', avatarColor: '#FF477E', isBot: true, isHost: false, teamId: 1 },
      { id: 't0b', nickname: 'A2', avatarId: 'crazy_robot', avatarColor: '#34D8FF', isBot: true, isHost: false, teamId: 0 },
      { id: 't1b', nickname: 'B2', avatarId: 'angry_potato', avatarColor: '#FF8736', isBot: true, isHost: false, teamId: 1 },
    ],
    seed: 19,
  });
  state.discardPile = [{ id: 'top', color: 'red', kind: 'number', value: 1 }];
  state.activeColor = 'red';
  state.players[0].hand = [{ id: 'winA1', color: 'red', kind: 'number', value: 2 }];
  state.players[2].hand = [{ id: 'winA2', color: 'red', kind: 'number', value: 3 }];

  // First teammate finishes -> match must continue!
  let s = playCard(state, { playerId: 't0a', cardId: 'winA1' }).state;
  assert.equal(s.phase, 'playing');
  assert.equal(s.players[0].finishedOrder, 1);

  // Skip t1a turn
  s = resolveTimerExpiry(s).state;
  // Second teammate finishes -> Team 0 wins!
  s = playCard(s, { playerId: 't0b', cardId: 'winA2' }).state;
  assert.equal(s.phase, 'finished');
  assert.equal(s.winnerTeamId, 0);
});

test('simulated full matches (2p, 4p Extreme, 8p Bot Battle) complete cleanly without loops or negative counts', () => {
  const configs: Array<{ label: string; count: number; settings: Partial<RoomSettings>; seed: number }> = [
    { label: '2p classic', count: 2, settings: { mode: 'classic', powerCardsEnabled: false, chaosEventsEnabled: false }, seed: 101 },
    { label: '4p extreme', count: 4, settings: { mode: 'extreme', powerCardsEnabled: true, chaosEventsEnabled: true, chaosEventEveryTurns: 5 }, seed: 202 },
    { label: '8p extreme', count: 8, settings: { mode: 'bot', maxPlayers: 8, powerCardsEnabled: true, chaosEventsEnabled: true, chaosEventEveryTurns: 6 }, seed: 303 },
    { label: '4p speed', count: 4, settings: { mode: 'speed', turnDurationSec: 5, powerCardsEnabled: true }, seed: 404 },
  ];

  for (const cfg of configs) {
    let s: GameSnapshot = createMatch({
      id: `sim_${cfg.label}`,
      settings: makeSettings({ maxPlayers: cfg.count, ...cfg.settings }),
      players: makePlayers(cfg.count),
      seed: cfg.seed,
    });

    let steps = 0;
    const maxSteps = 2000;
    while (s.phase === 'playing' && steps < maxSteps) {
      steps++;
      const actorId = s.pendingAttack
        ? s.pendingAttack.targetPlayerId
        : s.players[s.currentTurnIndex].id;
      const view = buildClientView(s, actorId);
      const decision = chooseBotDecision(view, 'hard');
      assert.ok(decision, `Bot failed to choose move in ${cfg.label} at step ${steps}`);

      if (decision.type === 'play') {
        const res = playCard(s, {
          playerId: actorId,
          cardId: decision.cardId,
          chosenColor: decision.chosenColor,
          targetPlayerId: decision.targetPlayerId,
        });
        assert.equal(res.ok, true, res.error);
        s = res.state;
      } else if (decision.type === 'respond') {
        const res = respondToAttack(s, {
          playerId: actorId,
          response: decision.response,
          cardId: decision.cardId,
          chosenColor: decision.chosenColor,
        });
        assert.equal(res.ok, true, res.error);
        s = res.state;
      } else if (decision.type === 'draw') {
        const res = drawCard(s, { playerId: actorId });
        assert.equal(res.ok, true, res.error);
        s = res.state;
      } else if (decision.type === 'pass') {
        const res = resolveTimerExpiry(s);
        assert.equal(res.ok, true, res.error);
        s = res.state;
      } else if (decision.type === 'call_chaos') {
        s = callChaos(s, { playerId: actorId }).state;
      } else if (decision.type === 'catch_chaos') {
        s = catchChaos(s, { catcherId: actorId, targetId: decision.targetId }).state;
      }

      // Sanity invariants on every step
      for (const p of s.players) {
        assert.ok(p.hand.length >= 0);
      }
      assert.ok(s.discardPile.length >= 1);
      assert.ok(s.drawPile.length >= 0);
    }

    assert.equal(s.phase, 'finished', `${cfg.label} did not finish within ${maxSteps} steps`);
    assert.ok(s.winnerPlayerIds.length >= 1);
    // Sanity check chaos event direct call
    if (cfg.count === 4) {
      applyChaosEvent(s, 'card_rain');
    }
  }
});

test('locked premium powers never enter the deck', () => {
  const full = buildDeck();
  const free = buildDeck({ excludeKinds: PREMIUM_POWERS });
  assert.equal(free.filter((c) => PREMIUM_POWERS.includes(c.kind as never)).length, 0);
  assert.equal(full.length - free.length, 7);
});

test('session score gives winners a win and 10 points per card left with the others', () => {
  const players = [{ id: 'a', cards: 0 }, { id: 'b', cards: 3 }, { id: 'c', cards: 2 }];
  const once = addRound({}, players, ['a']);
  assert.deepEqual(once, { a: { wins: 1, points: 50 } });
  assert.deepEqual(addRound(once, players, ['a']).a, { wins: 2, points: 100 });
});
