/** Power-card popup colours and per-seat effect mapping. */
import type { AvatarPowerEffect } from '../components/CharacterAvatar';
import type { CardKind, FxEvent } from '../engine/types';

interface PowerModalTheme {
  accent: string;
  border: string;
  glow: string;
  badgeGrad: string;
  badgeInk: string;
  btnGrad: string;
  btnLip: string;
  btnInk: string;
  actionTag: string;
  targetAction: string;
  headerBg: string;
}

const DEFAULT_POWER_THEME: PowerModalTheme = {
  accent: '#FFD426',
  border: '#FFD426',
  glow: 'rgba(139, 92, 246, 0.52)',
  badgeGrad: 'linear-gradient(180deg, #FFF176 0%, #F59E0B 100%)',
  badgeInk: '#16092B',
  btnGrad: 'linear-gradient(180deg, #FFF176 0%, #FFD426 48%, #F59E0B 100%)',
  btnLip: '#92400E',
  btnInk: '#16092B',
  actionTag: 'POWER CARD',
  targetAction: 'SELECT',
  headerBg: 'radial-gradient(circle, #FFD426 0%, #A855F7 55%, transparent 78%)',
};

const POWER_MODAL_THEME: Partial<Record<CardKind, PowerModalTheme>> = {
  inferno: {
    accent: '#FF8736',
    border: '#FF5722',
    glow: 'rgba(255, 87, 34, 0.65)',
    badgeGrad: 'linear-gradient(180deg, #FFB74D 0%, #DC2626 100%)',
    badgeInk: '#FFFFFF',
    btnGrad: 'linear-gradient(180deg, #FF8A65 0%, #EA580C 50%, #991B1B 100%)',
    btnLip: '#450A0A',
    btnInk: '#FFFFFF',
    actionTag: '+4 FIRE',
    targetAction: 'BURN',
    headerBg: 'radial-gradient(circle, #FF8736 0%, #DC2626 55%, transparent 78%)',
  },
  wild: {
    accent: '#FFD426',
    border: '#E879F9',
    glow: 'rgba(232, 121, 249, 0.55)',
    badgeGrad: 'linear-gradient(90deg, #FF477E 0%, #FFD426 50%, #34D8FF 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #F0ABFC 0%, #A855F7 52%, #6D28D9 100%)',
    btnLip: '#2E1065',
    btnInk: '#FFFFFF',
    actionTag: 'WILD ELEMENT',
    targetAction: 'PICK',
    headerBg: 'radial-gradient(circle, #E879F9 0%, #38BDF8 55%, transparent 78%)',
  },
  freeze: {
    accent: '#67E8F9',
    border: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.65)',
    badgeGrad: 'linear-gradient(180deg, #A5F3FC 0%, #0284C7 100%)',
    badgeInk: '#082F49',
    btnGrad: 'linear-gradient(180deg, #67E8F9 0%, #0284C7 55%, #075985 100%)',
    btnLip: '#082F49',
    btnInk: '#FFFFFF',
    actionTag: 'FREEZE TURN',
    targetAction: 'FREEZE',
    headerBg: 'radial-gradient(circle, #67E8F9 0%, #0284C7 55%, transparent 78%)',
  },
  steal: {
    accent: '#C084FC',
    border: '#A855F7',
    glow: 'rgba(168, 85, 247, 0.65)',
    badgeGrad: 'linear-gradient(180deg, #D8B4FE 0%, #7E22CE 100%)',
    badgeInk: '#FFFFFF',
    btnGrad: 'linear-gradient(180deg, #C084FC 0%, #7E22CE 55%, #4C1D95 100%)',
    btnLip: '#2E1065',
    btnInk: '#FFFFFF',
    actionTag: 'STEAL CARD',
    targetAction: 'STEAL',
    headerBg: 'radial-gradient(circle, #C084FC 0%, #6D28D9 55%, transparent 78%)',
  },
  swap: {
    accent: '#D6FF43',
    border: '#A3E635',
    glow: 'rgba(214, 255, 67, 0.55)',
    badgeGrad: 'linear-gradient(180deg, #E9FF70 0%, #65A30D 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #D6FF43 0%, #84CC16 55%, #3F6212 100%)',
    btnLip: '#1A2E05',
    btnInk: '#16092B',
    actionTag: 'SWAP HANDS',
    targetAction: 'SWAP',
    headerBg: 'radial-gradient(circle, #D6FF43 0%, #16A34A 55%, transparent 78%)',
  },
  time_bomb: {
    accent: '#FB7185',
    border: '#FF477E',
    glow: 'rgba(255, 71, 126, 0.68)',
    badgeGrad: 'linear-gradient(180deg, #FF8A65 0%, #E11D48 100%)',
    badgeInk: '#FFFFFF',
    btnGrad: 'linear-gradient(180deg, #FF6B8B 0%, #E11D48 52%, #881337 100%)',
    btnLip: '#4C0519',
    btnInk: '#FFFFFF',
    actionTag: 'PLANT BOMB',
    targetAction: 'BOMB!',
    headerBg: 'radial-gradient(circle, #FF477E 0%, #EA580C 55%, transparent 78%)',
  },
  dictator: {
    accent: '#FDE047',
    border: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.62)',
    badgeGrad: 'linear-gradient(180deg, #FDE047 0%, #B45309 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #FDE047 0%, #D97706 55%, #92400E 100%)',
    btnLip: '#451A03',
    btnInk: '#16092B',
    actionTag: 'FORCE TURN',
    targetAction: 'COMMAND',
    headerBg: 'radial-gradient(circle, #FFD426 0%, #B45309 55%, transparent 78%)',
  },
  roulette: {
    accent: '#34D8FF',
    border: '#F472B6',
    glow: 'rgba(244, 114, 182, 0.6)',
    badgeGrad: 'linear-gradient(90deg, #FF477E 0%, #FFD426 50%, #D6FF43 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #F472B6 0%, #9333EA 55%, #4C1D95 100%)',
    btnLip: '#2E1065',
    btnInk: '#FFFFFF',
    actionTag: 'LUCKY SPIN',
    targetAction: 'SPIN',
    headerBg: 'radial-gradient(circle, #F472B6 0%, #34D8FF 55%, transparent 78%)',
  },
  chaos_king: {
    accent: '#FFD426',
    border: '#FFD426',
    glow: 'rgba(255, 212, 38, 0.72)',
    badgeGrad: 'linear-gradient(180deg, #FFF57A 0%, #D97706 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #FFF176 0%, #F59E0B 48%, #B45309 100%)',
    btnLip: '#451A03',
    btnInk: '#16092B',
    actionTag: 'ROYAL CHAOS',
    targetAction: 'DECREE',
    headerBg: 'radial-gradient(circle, #FFD426 0%, #9333EA 55%, transparent 78%)',
  },
  shield: {
    accent: '#67E8F9',
    border: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.58)',
    badgeGrad: 'linear-gradient(180deg, #BAE6FD 0%, #0284C7 100%)',
    badgeInk: '#082F49',
    btnGrad: 'linear-gradient(180deg, #7DD3FC 0%, #0284C7 55%, #0C4A6E 100%)',
    btnLip: '#082F49',
    btnInk: '#FFFFFF',
    actionTag: 'DEFENSE',
    targetAction: 'BLOCK',
    headerBg: 'radial-gradient(circle, #7DD3FC 0%, #1D4ED8 55%, transparent 78%)',
  },
  mirror: {
    accent: '#E9D5FF',
    border: '#C084FC',
    glow: 'rgba(192, 132, 252, 0.6)',
    badgeGrad: 'linear-gradient(180deg, #F3E8FF 0%, #7C3AED 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #D8B4FE 0%, #7C3AED 55%, #4C1D95 100%)',
    btnLip: '#2E1065',
    btnInk: '#FFFFFF',
    actionTag: 'REFLECT',
    targetAction: 'BOUNCE',
    headerBg: 'radial-gradient(circle, #E9D5FF 0%, #7C3AED 55%, transparent 78%)',
  },
  ghost: {
    accent: '#DDD6FE',
    border: '#A78BFA',
    glow: 'rgba(167, 139, 250, 0.58)',
    badgeGrad: 'linear-gradient(180deg, #EDE9FE 0%, #6D28D9 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #C4B5FD 0%, #6D28D9 55%, #3B0764 100%)',
    btnLip: '#1E1B4B',
    btnInk: '#FFFFFF',
    actionTag: 'UNTARGETABLE',
    targetAction: 'PHASE',
    headerBg: 'radial-gradient(circle, #EDE9FE 0%, #5B21B6 55%, transparent 78%)',
  },
  magnet: {
    accent: '#FB7185',
    border: '#34D8FF',
    glow: 'rgba(255, 71, 126, 0.55)',
    badgeGrad: 'linear-gradient(90deg, #FF477E 0%, #34D8FF 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #67E8F9 0%, #2563EB 55%, #1E3A8A 100%)',
    btnLip: '#172554',
    btnInk: '#FFFFFF',
    actionTag: 'PULL CARD',
    targetAction: 'PULL',
    headerBg: 'radial-gradient(circle, #FF477E 0%, #34D8FF 55%, transparent 78%)',
  },
  equalizer: {
    accent: '#FDE047',
    border: '#D6FF43',
    glow: 'rgba(214, 255, 67, 0.5)',
    badgeGrad: 'linear-gradient(180deg, #FDE047 0%, #65A30D 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #FDE047 0%, #84CC16 55%, #365314 100%)',
    btnLip: '#1A2E05',
    btnInk: '#16092B',
    actionTag: 'BALANCE ALL',
    targetAction: 'BALANCE',
    headerBg: 'radial-gradient(circle, #FDE047 0%, #65A30D 55%, transparent 78%)',
  },
  tornado: {
    accent: '#67E8F9',
    border: '#22D3EE',
    glow: 'rgba(34, 211, 238, 0.6)',
    badgeGrad: 'linear-gradient(180deg, #A5F3FC 0%, #7C3AED 100%)',
    badgeInk: '#16092B',
    btnGrad: 'linear-gradient(180deg, #67E8F9 0%, #0891B2 52%, #581C87 100%)',
    btnLip: '#164E63',
    btnInk: '#FFFFFF',
    actionTag: 'SHUFFLE ALL',
    targetAction: 'SPIN',
    headerBg: 'radial-gradient(circle, #22D3EE 0%, #9333EA 55%, transparent 78%)',
  },
};

export function getPowerTheme(kind: CardKind): PowerModalTheme {
  return POWER_MODAL_THEME[kind] ?? DEFAULT_POWER_THEME;
}

export interface SeatPowerFx {
  id: string;
  effect: AvatarPowerEffect;
  badge: string;
  badgeBg: string;
  badgeInk: string;
  border: string;
  glow: string;
}

interface SeatFxUpdate {
  playerId: string;
  fx: SeatPowerFx;
  durationMs: number;
}

function makeSeatFx(
  id: string,
  effect: AvatarPowerEffect,
  badge: string,
  badgeBg: string,
  badgeInk: string,
  border: string,
  glow: string,
): SeatPowerFx {
  return { id, effect, badge, badgeBg, badgeInk, border, glow };
}

function extractDrawBadge(label: string): string {
  const m = label.match(/\+(\d+)/);
  if (m) return `+${m[1]}`;
  return '+DRAW';
}

export function buildSeatFxUpdates(ev: FxEvent, allPlayerIds: string[]): SeatFxUpdate[] {
  const id = ev.id;
  const updates: SeatFxUpdate[] = [];
  const push = (playerId: string | undefined, fx: SeatPowerFx, durationMs = 4200) => {
    if (!playerId) return;
    updates.push({ playerId, fx, durationMs });
  };

  switch (ev.type) {
    case 'freeze':
      push(
        ev.targetId,
        makeSeatFx(id, 'freeze', 'FROZEN!', '#67E8F9', '#082F49', '#7DD3FC', 'rgba(56,189,248,0.88)'),
      );
      break;
    case 'inferno':
      push(
        ev.targetId,
        makeSeatFx(id, 'fire', '+4 FIRE', '#FF8A65', '#FFFFFF', '#FF5722', 'rgba(255,87,34,0.88)'),
      );
      break;
    case 'draw':
      if (ev.targetId) {
        push(
          ev.targetId,
          makeSeatFx(
            id,
            'fire',
            extractDrawBadge(ev.label),
            '#FFB74D',
            '#16092B',
            '#FF8736',
            'rgba(255,135,54,0.82)',
          ),
        );
      }
      break;
    case 'time_bomb':
      push(
        ev.targetId,
        makeSeatFx(id, 'bomb', 'BOMB!', '#FF477E', '#FFFFFF', '#FB7185', 'rgba(255,71,126,0.92)'),
      );
      break;
    case 'bomb_explode':
      push(
        ev.targetId,
        makeSeatFx(id, 'bomb', 'BOOM!', '#EF4444', '#FFFFFF', '#FCA5A5', 'rgba(239,68,68,0.95)'),
      );
      break;
    case 'steal':
      push(
        ev.targetId,
        makeSeatFx(id, 'purple', 'ROBBED', '#C084FC', '#FFFFFF', '#A855F7', 'rgba(168,85,247,0.86)'),
      );
      push(
        ev.actorId,
        makeSeatFx(id, 'purple', '+1 CARD', '#D8B4FE', '#16092B', '#C084FC', 'rgba(192,132,252,0.75)'),
      );
      break;
    case 'swap':
      push(
        ev.actorId,
        makeSeatFx(id, 'lime', 'SWAP!', '#D6FF43', '#16092B', '#A3E635', 'rgba(214,255,67,0.82)'),
      );
      if (ev.targetId && ev.targetId !== ev.actorId) {
        push(
          ev.targetId,
          makeSeatFx(id, 'lime', 'SWAP!', '#D6FF43', '#16092B', '#A3E635', 'rgba(214,255,67,0.82)'),
        );
      }
      break;
    case 'shield':
      push(
        ev.actorId,
        makeSeatFx(id, 'shield', 'BLOCK!', '#BAE6FD', '#082F49', '#38BDF8', 'rgba(56,189,248,0.84)'),
      );
      break;
    case 'ghost':
      push(
        ev.actorId,
        makeSeatFx(id, 'ghost', 'DODGED!', '#EDE9FE', '#16092B', '#A78BFA', 'rgba(167,139,250,0.82)'),
      );
      break;
    case 'mirror':
      push(
        ev.actorId,
        makeSeatFx(id, 'purple', 'MIRROR', '#E9D5FF', '#16092B', '#C084FC', 'rgba(192,132,252,0.86)'),
      );
      if (ev.targetId && ev.targetId !== ev.actorId) {
        push(
          ev.targetId,
          makeSeatFx(id, 'purple', 'BOUNCE', '#D8B4FE', '#16092B', '#A855F7', 'rgba(168,85,247,0.84)'),
        );
      }
      break;
    case 'magnet':
      push(
        ev.actorId,
        makeSeatFx(id, 'shield', 'MAGNET!', '#67E8F9', '#082F49', '#34D8FF', 'rgba(52,216,255,0.84)'),
      );
      break;
    case 'chaos_king':
      push(
        ev.actorId,
        makeSeatFx(id, 'gold', 'KING!', '#FFF176', '#16092B', '#FFD426', 'rgba(255,212,38,0.92)'),
      );
      break;
    case 'chaos_catch':
      push(
        ev.targetId,
        makeSeatFx(id, 'bomb', '+2 OOPS', '#FF477E', '#FFFFFF', '#FDE047', 'rgba(255,71,126,0.9)'),
      );
      break;
    case 'chaos_call':
      push(
        ev.actorId,
        makeSeatFx(id, 'gold', 'CHAOS!', '#FFE659', '#16092B', '#FFD426', 'rgba(255,212,38,0.88)'),
      );
      break;
    case 'chaos_event':
      if (ev.label.toLowerCase().includes('skip') && ev.targetId) {
        push(
          ev.targetId,
          makeSeatFx(id, 'skip', 'SKIP!', '#FDE047', '#16092B', '#FACC15', 'rgba(250,204,21,0.85)'),
        );
      }
      break;
    case 'equalizer':
      for (const pid of allPlayerIds) {
        push(
          pid,
          makeSeatFx(id, 'lime', 'EVEN!', '#D6FF43', '#16092B', '#A3E635', 'rgba(214,255,67,0.72)'),
          2800,
        );
      }
      break;
    case 'tornado':
      for (const pid of allPlayerIds) {
        push(
          pid,
          makeSeatFx(id, 'shield', 'MIXED!', '#A5F3FC', '#082F49', '#22D3EE', 'rgba(34,211,238,0.78)'),
          2800,
        );
      }
      break;
    default:
      break;
  }

  return updates;
}

