import { CARD_META, PLAYABLE_COLORS } from './deckConfig';
import type {
  BotDifficulty,
  ClientGameView,
  GameCard,
  PlayableColor,
} from './types';

export type BotDecision =
  | { type: 'play'; cardId: string; chosenColor?: PlayableColor; targetPlayerId?: string }
  | { type: 'draw' }
  | { type: 'pass' }
  | { type: 'respond'; response: 'accept' | 'stack' | 'shield' | 'mirror' | 'ghost'; cardId?: string; chosenColor?: PlayableColor }
  | { type: 'call_chaos' }
  | { type: 'catch_chaos'; targetId: string };

function pickMostCommonColor(hand: GameCard[]): PlayableColor {
  const counts: Record<PlayableColor, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (const c of hand) {
    if (c.color !== 'wild') counts[c.color] += 1;
  }
  return PLAYABLE_COLORS.reduce((best, color) => (counts[color] > counts[best] ? color : best), 'red');
}

function pickBestTarget(view: ClientGameView, selfTeam: 0 | 1 | null, difficulty: BotDifficulty): string | undefined {
  const opponents = view.players.filter((p) => {
    if (p.id === view.selfId || p.finishedOrder !== null) return false;
    if (view.settings.mode === 'team' && selfTeam !== null && p.teamId === selfTeam) return false;
    return true;
  });
  if (opponents.length === 0) return undefined;
  if (difficulty === 'easy') {
    return opponents[0].id;
  }
  // Prefer the opponent closest to winning (fewest cards)
  opponents.sort((a, b) => a.handCount - b.handCount);
  return opponents[0].id;
}

function scoreCard(card: GameCard, difficulty: BotDifficulty, handSize: number): number {
  const meta = CARD_META[card.kind];
  if (difficulty === 'easy') return card.kind === 'number' ? 10 : 5;

  // Hard/medium save defensive cards unless hand is huge
  if (meta.isReaction) return handSize <= 2 ? 12 : -5;
  if (card.kind === 'inferno') return 22;
  if (card.kind === 'draw2') return 18;
  if (card.kind === 'skip' || card.kind === 'freeze') return 16;
  if (card.kind === 'swap' && handSize >= 5) return 24;
  if (card.kind === 'equalizer' && handSize >= 6) return 25;
  if (card.kind === 'steal' || card.kind === 'magnet') return 17;
  if (card.kind === 'reverse') return 12;
  if (card.kind === 'time_bomb') return 15;
  if (card.kind === 'chaos_king') return 14;
  if (card.kind === 'wild') return 6;
  if (card.kind === 'number') return 10 + (card.value ?? 0) * 0.1;
  return 8;
}

/**
 * Computes a legal bot move using ONLY the public ClientGameView.
 * Bots never receive or inspect opponents' hidden hand cards.
 */
export function chooseBotDecision(
  view: ClientGameView,
  difficulty: BotDifficulty = 'medium',
): BotDecision | null {
  if (view.phase !== 'playing') return null;

  const self = view.players.find((p) => p.id === view.selfId);
  if (!self || self.finishedOrder !== null) return null;

  // Catch careless opponents who forgot CHAOS (more likely on harder difficulties)
  if (view.catchablePlayerIds.length > 0 && difficulty !== 'easy') {
    return { type: 'catch_chaos', targetId: view.catchablePlayerIds[0] };
  }

  // Call CHAOS when down to 1 card
  if (view.canCallChaos && self.handCount === 1 && !self.chaosCalled) {
    return { type: 'call_chaos' };
  }

  // Handle pending attack defense window
  if (view.pendingAttack && view.pendingAttack.targetPlayerId === view.selfId) {
    const reactions = view.myHand.filter((c) => view.reactionCardIds.includes(c.id));
    if (reactions.length > 0 && difficulty !== 'easy') {
      const mirror = reactions.find((c) => c.kind === 'mirror');
      if (mirror) return { type: 'respond', response: 'mirror', cardId: mirror.id };
      const stack = reactions.find((c) => c.kind === 'draw2' || c.kind === 'inferno');
      if (stack) {
        return {
          type: 'respond',
          response: 'stack',
          cardId: stack.id,
          chosenColor: stack.color === 'wild' ? pickMostCommonColor(view.myHand) : undefined,
        };
      }
      const shield = reactions.find((c) => c.kind === 'shield');
      if (shield) return { type: 'respond', response: 'shield', cardId: shield.id };
      const ghost = reactions.find((c) => c.kind === 'ghost');
      if (ghost) return { type: 'respond', response: 'ghost', cardId: ghost.id };
    }
    return { type: 'respond', response: 'accept' };
  }

  if (view.currentTurnPlayerId !== view.selfId) return null;

  const legalCards = view.myHand.filter((c) => view.legalCardIds.includes(c.id));

  if (view.pendingDrawCardId) {
    if (legalCards.length > 0) {
      const card = legalCards[0];
      return {
        type: 'play',
        cardId: card.id,
        chosenColor: card.color === 'wild' ? pickMostCommonColor(view.myHand) : undefined,
        targetPlayerId: CARD_META[card.kind].needsTarget
          ? pickBestTarget(view, self.teamId, difficulty)
          : undefined,
      };
    }
    return { type: 'pass' };
  }

  if (legalCards.length === 0) {
    return { type: 'draw' };
  }

  const ranked = [...legalCards].sort(
    (a, b) => scoreCard(b, difficulty, view.myHand.length) - scoreCard(a, difficulty, view.myHand.length),
  );
  const chosen = ranked[0];
  return {
    type: 'play',
    cardId: chosen.id,
    chosenColor: chosen.color === 'wild' ? pickMostCommonColor(view.myHand) : undefined,
    targetPlayerId: CARD_META[chosen.kind].needsTarget
      ? pickBestTarget(view, self.teamId, difficulty)
      : undefined,
  };
}
