import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  Check,
  Info,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Shield,
  Smile,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { CharacterAvatar, type AvatarPowerEffect } from '../components/CharacterAvatar';
import { CardBackView, CardFamilyMedallion, PlayingCard } from '../components/PlayingCard';
import {
  CARD_META,
  COLOR_META,
  PLAYABLE_COLORS,
  QUICK_EMOTES,
} from '../engine/deckConfig';
import type {
  ArenaThemeId,
  CardBackId,
  CardKind,
  ClientGameView,
  FxEvent,
  GameCard,
  GameSettings,
  PlayableColor,
  PublicPlayerView,
  QuickEmoteEvent,
} from '../engine/types';
import { sound } from '../utils/sound';

type SortMode = 'none' | 'color' | 'number' | 'power';

interface FlyingCard {
  id: string;
  kind: 'throw' | 'draw';
  card?: GameCard;
  left: number;
  top: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  startRot: number;
  midRot: number;
  endRot: number;
  delayMs: number;
}

interface ArenaScreenProps {
  view: ClientGameView;
  arenaTheme: ArenaThemeId;
  cardBack: CardBackId;
  settings: GameSettings;
  recentEmotes: QuickEmoteEvent[];
  onPlayCard: (params: { cardId: string; chosenColor?: PlayableColor; targetPlayerId?: string }) => void;
  onDrawCard: () => void;
  onPassAfterDraw: () => void;
  onRespondAttack: (params: {
    response: 'accept' | 'stack' | 'shield' | 'mirror' | 'ghost';
    cardId?: string;
    chosenColor?: PlayableColor;
  }) => void;
  onCallChaos: () => void;
  onCatchChaos: (targetId: string) => void;
  onSendEmote: (emoteId: string) => void;
  onToggleMute: () => void;
  onExit: () => void;
}

const COLOR_ORDER: Record<string, number> = {
  red: 0,
  blue: 1,
  green: 2,
  yellow: 3,
  wild: 4,
};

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
    actionTag: 'INFERNO +4',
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

function getPowerTheme(kind: CardKind): PowerModalTheme {
  return POWER_MODAL_THEME[kind] ?? DEFAULT_POWER_THEME;
}

interface SeatPowerFx {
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
  if (m) return `+${m[1]} CARDS`;
  return '+DRAW';
}

function buildSeatFxUpdates(ev: FxEvent, allPlayerIds: string[]): SeatFxUpdate[] {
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
        makeSeatFx(id, 'fire', 'INFERNO +4', '#FF8A65', '#FFFFFF', '#FF5722', 'rgba(255,87,34,0.88)'),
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
        makeSeatFx(id, 'bomb', 'BOOM +4!', '#EF4444', '#FFFFFF', '#FCA5A5', 'rgba(239,68,68,0.95)'),
      );
      break;
    case 'steal':
      push(
        ev.targetId,
        makeSeatFx(id, 'purple', 'STOLEN!', '#C084FC', '#FFFFFF', '#A855F7', 'rgba(168,85,247,0.86)'),
      );
      push(
        ev.actorId,
        makeSeatFx(id, 'purple', '+1 CARD', '#D8B4FE', '#16092B', '#C084FC', 'rgba(192,132,252,0.75)'),
      );
      break;
    case 'swap':
      push(
        ev.actorId,
        makeSeatFx(id, 'lime', 'SWAPPED!', '#D6FF43', '#16092B', '#A3E635', 'rgba(214,255,67,0.82)'),
      );
      if (ev.targetId && ev.targetId !== ev.actorId) {
        push(
          ev.targetId,
          makeSeatFx(id, 'lime', 'SWAPPED!', '#D6FF43', '#16092B', '#A3E635', 'rgba(214,255,67,0.82)'),
        );
      }
      break;
    case 'shield':
      push(
        ev.actorId,
        makeSeatFx(id, 'shield', 'BLOCKED!', '#BAE6FD', '#082F49', '#38BDF8', 'rgba(56,189,248,0.84)'),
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
        makeSeatFx(id, 'purple', 'REFLECT!', '#E9D5FF', '#16092B', '#C084FC', 'rgba(192,132,252,0.86)'),
      );
      if (ev.targetId && ev.targetId !== ev.actorId) {
        push(
          ev.targetId,
          makeSeatFx(id, 'purple', 'BOUNCED!', '#D8B4FE', '#16092B', '#A855F7', 'rgba(168,85,247,0.84)'),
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
        makeSeatFx(id, 'gold', 'CHAOS KING!', '#FFF176', '#16092B', '#FFD426', 'rgba(255,212,38,0.92)'),
      );
      break;
    case 'chaos_catch':
      push(
        ev.targetId,
        makeSeatFx(id, 'bomb', 'CAUGHT +2!', '#FF477E', '#FFFFFF', '#FDE047', 'rgba(255,71,126,0.9)'),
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
          makeSeatFx(id, 'skip', 'SKIPPED!', '#FDE047', '#16092B', '#FACC15', 'rgba(250,204,21,0.85)'),
        );
      }
      break;
    case 'equalizer':
      for (const pid of allPlayerIds) {
        push(
          pid,
          makeSeatFx(id, 'lime', 'BALANCED!', '#D6FF43', '#16092B', '#A3E635', 'rgba(214,255,67,0.72)'),
          2800,
        );
      }
      break;
    case 'tornado':
      for (const pid of allPlayerIds) {
        push(
          pid,
          makeSeatFx(id, 'shield', 'SHUFFLED!', '#A5F3FC', '#082F49', '#22D3EE', 'rgba(34,211,238,0.78)'),
          2800,
        );
      }
      break;
    default:
      break;
  }

  return updates;
}

export function ArenaScreen({
  view,
  arenaTheme,
  cardBack,
  settings,
  recentEmotes,
  onPlayCard,
  onDrawCard,
  onPassAfterDraw,
  onRespondAttack,
  onCallChaos,
  onCatchChaos,
  onSendEmote,
  onToggleMute,
  onExit,
}: ArenaScreenProps) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('color');
  const [pickerCard, setPickerCard] = useState<GameCard | null>(null);
  const [chosenColor, setChosenColor] = useState<PlayableColor | null>(null);
  const [inspectedCard, setInspectedCard] = useState<GameCard | null>(null);
  const [showEmotes, setShowEmotes] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number>(view.turnDurationSec);
  const [isShaking, setIsShaking] = useState(false);
  const [pickerStep, setPickerStep] = useState<'color' | 'target'>('color');
  const [seatFxMap, setSeatFxMap] = useState<Record<string, SeatPowerFx>>({});
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );
  const [flights, setFlights] = useState<FlyingCard[]>([]);
  const [impactBurst, setImpactBurst] = useState<{ id: number; color: string } | null>(null);
  const [lastThrowActorId, setLastThrowActorId] = useState<string | null>(null);
  const dragStartY = useRef<number | null>(null);
  const wasMustDrawRef = useRef(false);
  const seatFxTimersRef = useRef<Record<string, number>>({});
  const transientTimersRef = useRef<number[]>([]);
  const shakeTimerRef = useRef<number | null>(null);

  const drawPileRef = useRef<HTMLButtonElement | null>(null);
  const discardPileRef = useRef<HTMLDivElement | null>(null);
  const selfHandRef = useRef<HTMLDivElement | null>(null);
  const selfSeatRef = useRef<HTMLDivElement | null>(null);
  const oppRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const prevSnapshotRef = useRef<{
    matchId: string;
    topCardId: string;
    lastEventId: string | null;
    myHandCount: number;
    oppCounts: Record<string, number>;
    lastActorId: string;
  } | null>(null);
  const lastTickSecRef = useRef<number | null>(null);

  const scheduleTimer = (fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      transientTimersRef.current = transientTimersRef.current.filter((id) => id !== t);
      fn();
    }, ms);
    transientTimersRef.current.push(t);
    return t;
  };

  const spawnFlight = (flight: Omit<FlyingCard, 'id'>) => {
    if (settings.reducedMotion) return;
    const id = `fly_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setFlights((prev) => [...prev.slice(-6), { ...flight, id }]);
    scheduleTimer(() => {
      setFlights((prev) => prev.filter((f) => f.id !== id));
    }, 760 + flight.delayMs);
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    sound.select();
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      } else {
        await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' } as FullscreenOptions);
        const orient = screen.orientation as unknown as { lock?: (mode: string) => Promise<void> };
        await orient?.lock?.('landscape').catch(() => {});
      }
    } catch {
      // Fullscreen may be blocked in embedded previews or unsupported browsers
    }
  };

  const getCenter = (el: HTMLElement | null, fallbackX: number, fallbackY: number) => {
    if (!el) return { x: fallbackX, y: fallbackY };
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  const isMyTurn = view.currentTurnPlayerId === view.selfId && !view.pendingAttack;
  const isReactionTarget = Boolean(
    view.pendingAttack && view.pendingAttack.targetPlayerId === view.selfId,
  );
  const legalSet = useMemo(() => new Set(view.legalCardIds), [view.legalCardIds]);
  const mustDraw = isMyTurn && !view.pendingDrawCardId && legalSet.size === 0;
  const selfPlayer = view.players.find((p) => p.id === view.selfId);
  const opponents = view.players.filter((p) => p.id !== view.selfId);

  const activeBombSelf = view.activeBombs.find((b) => b.holderId === view.selfId);

  // Subtle haptic vibration when player MUST draw from Draw Pile
  useEffect(() => {
    if (mustDraw && !wasMustDrawRef.current) {
      sound.vibrate([20, 30, 20]);
    }
    wasMustDrawRef.current = mustDraw;
  }, [mustDraw]);

  // Detect card throws and draws to animate real flying cards between players & piles
  useEffect(() => {
    const oppCounts: Record<string, number> = {};
    for (const o of opponents) oppCounts[o.id] = o.handCount;

    const prev = prevSnapshotRef.current;
    if (!prev || prev.matchId !== view.id) {
      prevSnapshotRef.current = {
        matchId: view.id,
        topCardId: view.topCard.id,
        lastEventId: view.lastEvent?.id ?? null,
        myHandCount: view.myHand.length,
        oppCounts,
        lastActorId: view.currentTurnPlayerId,
      };
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = vw >= 640 ? 122 : 108;
    const cardH = vw >= 640 ? 181 : 160;
    const drawCenter = getCenter(drawPileRef.current, vw * 0.38, vh * 0.48);
    const discardCenter = getCenter(discardPileRef.current, vw * 0.62, vh * 0.48);
    const selfCenter = getCenter(selfSeatRef.current ?? selfHandRef.current, vw * 0.5, vh * 0.88);

    // 1. Card throw animation when the active discard card changes
    if (view.topCard.id !== prev.topCardId) {
      const isNewEvent = Boolean(view.lastEvent?.id && view.lastEvent.id !== prev.lastEventId);
      const shrunkOpp = opponents.find((o) => o.handCount < (prev.oppCounts[o.id] ?? o.handCount));
      const selfShrunk = view.myHand.length < prev.myHandCount;
      const actorId = selfShrunk
        ? view.selfId
        : shrunkOpp
          ? shrunkOpp.id
          : isNewEvent && view.lastEvent?.actorId
            ? view.lastEvent.actorId
            : prev.lastActorId;
      const fromSelf = actorId === view.selfId;
      const sourcePt = fromSelf
        ? selfCenter
        : getCenter(oppRefs.current[actorId] ?? null, vw * 0.5, vh * 0.14);

      setLastThrowActorId(actorId);
      scheduleTimer(() => {
        setLastThrowActorId((curr) => (curr === actorId ? null : curr));
      }, 860);

      spawnFlight({
        kind: 'throw',
        card: view.topCard,
        left: discardCenter.x - cardW / 2,
        top: discardCenter.y - cardH / 2,
        startX: sourcePt.x - discardCenter.x,
        startY: sourcePt.y - discardCenter.y,
        endX: 0,
        endY: 0,
        startRot: fromSelf ? -14 : 18,
        midRot: fromSelf ? 8 : -10,
        endRot: 4,
        delayMs: 0,
      });

      if (!settings.reducedMotion) {
        const burstId = Date.now();
        const burstColor = COLOR_META[view.activeColor].bg;
        setImpactBurst({ id: burstId, color: burstColor });
        scheduleTimer(() => {
          setImpactBurst((curr) => (curr && curr.id === burstId ? null : curr));
        }, 660);
      }
    }

    // 2. Card draw animation when self draws card(s)
    const selfDiff = view.myHand.length - prev.myHandCount;
    if (selfDiff > 0) {
      const count = Math.min(4, selfDiff);
      for (let i = 0; i < count; i++) {
        spawnFlight({
          kind: 'draw',
          left: drawCenter.x - cardW / 2,
          top: drawCenter.y - cardH / 2,
          startX: 0,
          startY: 0,
          endX: selfCenter.x - drawCenter.x + (i - (count - 1) / 2) * 18,
          endY: selfCenter.y - drawCenter.y,
          startRot: 0,
          midRot: -12 + i * 6,
          endRot: (i - (count - 1) / 2) * 8,
          delayMs: i * 85,
        });
      }
    }

    // 3. Card draw animation when opponent(s) draw card(s)
    for (const o of opponents) {
      const diff = o.handCount - (prev.oppCounts[o.id] ?? o.handCount);
      if (diff > 0) {
        const oppCenter = getCenter(oppRefs.current[o.id] ?? null, vw * 0.5, vh * 0.14);
        const count = Math.min(3, diff);
        for (let i = 0; i < count; i++) {
          spawnFlight({
            kind: 'draw',
            left: drawCenter.x - cardW / 2,
            top: drawCenter.y - cardH / 2,
            startX: 0,
            startY: 0,
            endX: oppCenter.x - drawCenter.x,
            endY: oppCenter.y - drawCenter.y,
            startRot: 0,
            midRot: 12 - i * 8,
            endRot: 18,
            delayMs: i * 80,
          });
        }
      }
    }

    prevSnapshotRef.current = {
      matchId: view.id,
      topCardId: view.topCard.id,
      lastEventId: view.lastEvent?.id ?? null,
      myHandCount: view.myHand.length,
      oppCounts,
      lastActorId: view.currentTurnPlayerId,
    };
  }, [view.id, view.topCard.id, view.myHand.length, view.lastEvent?.id, view.currentTurnPlayerId]);

  // Apply diegetic power effects directly onto affected players' profile seats (no floating popup!)
  useEffect(() => {
    const ev = view.lastEvent;
    if (!ev) return;

    const isMatchStart = ev.label.toLowerCase().startsWith('match started');
    if (!isMatchStart) {
      const activeIds = view.players.filter((p) => p.finishedOrder === null).map((p) => p.id);
      const updates = buildSeatFxUpdates(ev, activeIds);
      if (updates.length > 0) {
        setSeatFxMap((prev) => {
          const next = { ...prev };
          for (const u of updates) next[u.playerId] = u.fx;
          return next;
        });
        for (const u of updates) {
          const existing = seatFxTimersRef.current[u.playerId];
          if (existing) window.clearTimeout(existing);
          seatFxTimersRef.current[u.playerId] = window.setTimeout(() => {
            setSeatFxMap((curr) => {
              if (curr[u.playerId]?.id !== u.fx.id) return curr;
              const copy = { ...curr };
              delete copy[u.playerId];
              return copy;
            });
            delete seatFxTimersRef.current[u.playerId];
          }, u.durationMs);
        }
      }
    }

    if (
      !settings.reducedMotion &&
      ['inferno', 'bomb_explode', 'chaos_king', 'tornado', 'steal', 'swap', 'mirror', 'chaos_catch'].includes(
        ev.type,
      )
    ) {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      setIsShaking(false);
      window.requestAnimationFrame(() => {
        setIsShaking(true);
        shakeTimerRef.current = window.setTimeout(() => {
          setIsShaking(false);
          shakeTimerRef.current = null;
        }, 360);
      });
    }
  }, [view.lastEvent?.id, settings.reducedMotion]);

  useEffect(() => {
    return () => {
      for (const timer of Object.values(seatFxTimersRef.current)) {
        window.clearTimeout(timer);
      }
      seatFxTimersRef.current = {};
      for (const timer of transientTimersRef.current) {
        window.clearTimeout(timer);
      }
      transientTimersRef.current = [];
      if (shakeTimerRef.current) {
        window.clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = null;
      }
    };
  }, []);

  // Clear selection whenever turn changes or card disappears
  useEffect(() => {
    if (selectedCardId && !view.myHand.some((c) => c.id === selectedCardId)) {
      setSelectedCardId(null);
    }
  }, [view.myHand, selectedCardId]);

  // Smooth countdown timer + urgent tick audio at <= 5s on your turn
  useEffect(() => {
    lastTickSecRef.current = null;
    const tick = () => {
      const elapsed = (Date.now() - view.turnStartedAt) / 1000;
      const left = Math.max(0, view.turnDurationSec - elapsed);
      setRemainingSec(left);
      if (isMyTurn || isReactionTarget) {
        const secInt = Math.ceil(left);
        if (secInt > 0 && secInt <= 5 && secInt !== lastTickSecRef.current) {
          lastTickSecRef.current = secInt;
          sound.tick(secInt <= 2);
        }
      }
    };
    tick();
    const id = window.setInterval(tick, 150);
    return () => window.clearInterval(id);
  }, [view.turnStartedAt, view.turnDurationSec, isMyTurn, isReactionTarget]);

  const sortedHand = useMemo(() => {
    const list = [...view.myHand];
    if (sortMode === 'color') {
      list.sort(
        (a, b) =>
          (COLOR_ORDER[a.color] ?? 5) - (COLOR_ORDER[b.color] ?? 5) ||
          (a.value ?? 99) - (b.value ?? 99) ||
          a.kind.localeCompare(b.kind),
      );
    } else if (sortMode === 'number') {
      list.sort(
        (a, b) =>
          (a.kind === 'number' ? a.value ?? 0 : 99) -
            (b.kind === 'number' ? b.value ?? 0 : 99) ||
          (COLOR_ORDER[a.color] ?? 5) - (COLOR_ORDER[b.color] ?? 5),
      );
    } else if (sortMode === 'power') {
      const rank = (k: GameCard['kind']) =>
        CARD_META[k].category === 'power' ? 0 : CARD_META[k].category === 'basic_action' ? 1 : 2;
      list.sort((a, b) => rank(a.kind) - rank(b.kind) || (COLOR_ORDER[a.color] ?? 5) - (COLOR_ORDER[b.color] ?? 5));
    }
    return list;
  }, [view.myHand, sortMode]);

  const eligibleTargets: PublicPlayerView[] = useMemo(() => {
    return opponents.filter((p) => {
      if (p.finishedOrder !== null) return false;
      if (
        view.settings.mode === 'team' &&
        selfPlayer?.teamId !== null &&
        p.teamId === selfPlayer?.teamId
      ) {
        return false;
      }
      return true;
    });
  }, [opponents, view.settings.mode, selfPlayer?.teamId]);

  const initiateCardPlay = (card: GameCard) => {
    if (isReactionTarget) {
      if (!view.reactionCardIds.includes(card.id)) return;
      if (card.kind === 'shield') {
        onRespondAttack({ response: 'shield', cardId: card.id });
      } else if (card.kind === 'mirror') {
        onRespondAttack({ response: 'mirror', cardId: card.id });
      } else if (card.kind === 'ghost') {
        onRespondAttack({ response: 'ghost', cardId: card.id });
      } else if (card.kind === 'draw2' || card.kind === 'inferno') {
        if (card.color === 'wild') {
          setPickerCard(card);
          setChosenColor(null);
          setPickerStep('color');
        } else {
          onRespondAttack({ response: 'stack', cardId: card.id });
        }
      }
      setSelectedCardId(null);
      return;
    }

    if (!isMyTurn || !legalSet.has(card.id)) return;
    const meta = CARD_META[card.kind];
    if (meta.needsColor || (meta.needsTarget && eligibleTargets.length > 1)) {
      setPickerCard(card);
      setChosenColor(meta.needsColor ? null : view.activeColor);
      setPickerStep(meta.needsColor ? 'color' : 'target');
      setSelectedCardId(null);
      return;
    }
    onPlayCard({
      cardId: card.id,
      chosenColor: meta.needsColor ? view.activeColor : undefined,
      targetPlayerId: meta.needsTarget ? eligibleTargets[0]?.id : undefined,
    });
    setSelectedCardId(null);
  };

  const handleCardTap = (card: GameCard) => {
    const playable = legalSet.has(card.id);
    if (!playable) {
      sound.invalid();
      setInspectedCard(card);
      return;
    }
    // Single tap plays the card immediately (or opens color/target picker when required)
    initiateCardPlay(card);
  };

  const selectedCard = selectedCardId
    ? view.myHand.find((c) => c.id === selectedCardId) ?? null
    : null;

  const timerPct = Math.max(0, Math.min(100, (remainingSec / Math.max(1, view.turnDurationSec)) * 100));
  const activeColorMeta = COLOR_META[view.activeColor];
  const selfSeatFx = selfPlayer ? seatFxMap[selfPlayer.id] ?? null : null;
  const selfIsFrozen = Boolean((selfPlayer && selfPlayer.frozenTurns > 0) || selfSeatFx?.effect === 'freeze');
  const selfIsGhost = Boolean(selfPlayer?.ghostProtected || selfSeatFx?.effect === 'ghost');
  const selfJustThrew = lastThrowActorId === view.selfId;

  // Partition opponents cleanly around the left, top, and right sides of the table
  const { leftOpps, topOpps, rightOpps } = useMemo(() => {
    const n = opponents.length;
    if (n === 0) return { leftOpps: [] as PublicPlayerView[], topOpps: [] as PublicPlayerView[], rightOpps: [] as PublicPlayerView[] };
    if (n === 1) return { leftOpps: [] as PublicPlayerView[], topOpps: opponents, rightOpps: [] as PublicPlayerView[] };
    if (n === 2) return { leftOpps: [opponents[0]], topOpps: [] as PublicPlayerView[], rightOpps: [opponents[1]] };
    if (n === 3) return { leftOpps: [opponents[0]], topOpps: [opponents[1]], rightOpps: [opponents[2]] };
    const sideCount = n >= 6 ? 2 : 1;
    return {
      leftOpps: opponents.slice(0, sideCount),
      topOpps: opponents.slice(sideCount, n - sideCount),
      rightOpps: opponents.slice(n - sideCount),
    };
  }, [opponents]);

  const renderOpponentSeat = (opp: PublicPlayerView, side: 'top' | 'left' | 'right') => {
    const isTurn = view.currentTurnPlayerId === opp.id;
    const isTarget = view.pendingAttack?.targetPlayerId === opp.id;
    const justThrew = lastThrowActorId === opp.id;
    const fx = seatFxMap[opp.id] ?? null;
    const isFrozen = opp.frozenTurns > 0 || fx?.effect === 'freeze';
    const isGhost = opp.ghostProtected || fx?.effect === 'ghost';
    const isEmber = fx?.effect === 'fire' || fx?.effect === 'bomb';
    const bomb = view.activeBombs.find((b) => b.holderId === opp.id);
    const catchable = view.catchablePlayerIds.includes(opp.id);
    const emote = recentEmotes.find((e) => e.playerId === opp.id);

    const borderColor = fx
      ? fx.border
      : isFrozen
        ? '#7DD3FC'
        : justThrew
          ? '#34D8FF'
          : isTarget
            ? '#FF477E'
            : isTurn
              ? '#FFD426'
              : 'rgba(139,92,246,0.55)';

    const seatGlow = fx
      ? `0 4px 0 #0A0318, 0 0 24px ${fx.glow}`
      : isFrozen
        ? '0 4px 0 #082F49, 0 0 20px rgba(56,189,248,0.75)'
        : justThrew
          ? '0 4px 0 #082F49, 0 0 20px rgba(52,216,255,0.68)'
          : isTurn || isTarget
            ? '0 4px 0 #0A0318, 0 0 18px rgba(255,212,38,0.45)'
            : '0 4px 0 #0A0318';

    const seatAnimClass =
      !settings.reducedMotion && isFrozen
        ? 'animate-seat-freeze'
        : !settings.reducedMotion && isEmber
          ? 'animate-seat-ember'
          : '';

    const emotePos =
      side === 'top'
        ? '-bottom-5 left-1/2 -translate-x-1/2'
        : side === 'left'
          ? '-top-3 left-full ml-1.5'
          : '-top-3 right-full mr-1.5';

    return (
      <div
        key={opp.id}
        ref={(el) => {
          oppRefs.current[opp.id] = el;
        }}
        className={`relative flex flex-col items-center shrink-0 transition-transform duration-200 rounded-2xl border-2 backdrop-blur-md ${
          side === 'top'
            ? 'px-2.5 py-1 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-2 [@media(max-height:500px)]:px-2.5 [@media(max-height:500px)]:py-0.5 min-w-[78px] sm:min-w-[96px]'
            : 'px-2 py-1.5 sm:px-3 sm:py-2 [@media(max-height:500px)]:px-1.5 [@media(max-height:500px)]:py-1 min-w-[76px] sm:min-w-[98px]'
        } ${fx || justThrew ? 'scale-[1.06] z-20' : isTurn || isTarget ? 'scale-[1.03] z-10' : ''} ${
          opp.finishedOrder !== null ? 'opacity-50' : ''
        } ${seatAnimClass}`}
        style={{
          borderColor,
          boxShadow: seatGlow,
          background: isFrozen
            ? 'linear-gradient(145deg, rgba(186,230,253,0.28) 0%, rgba(14,116,144,0.48) 55%, rgba(8,47,73,0.78) 100%)'
            : 'linear-gradient(180deg, rgba(35,14,68,0.88) 0%, rgba(16,6,34,0.92) 100%)',
        }}
      >
        {/* Diegetic power badge popping directly on the affected player's seat */}
        {fx && (
          <div
            key={`${fx.id}_${opp.id}`}
            className="animate-seat-badge pointer-events-none absolute -top-3.5 left-1/2 z-30 px-2.5 py-0.5 rounded-full border border-white/80 font-display font-extrabold text-[9px] sm:text-[10px] tracking-wide whitespace-nowrap uppercase shadow-[0_3px_0_rgba(0,0,0,0.55)]"
            style={{ backgroundColor: fx.badgeBg, color: fx.badgeInk }}
          >
            {fx.badge}
          </div>
        )}

        {emote && (
          <div
            className={`absolute ${emotePos} px-2.5 py-0.5 rounded-lg bg-[#FFD426] text-[#16092B] text-[10px] font-display font-extrabold whitespace-nowrap z-30 border-2 border-[#16092B] shadow`}
          >
            {emote.label}
          </div>
        )}

        <CharacterAvatar
          avatarId={opp.avatarId}
          color={opp.avatarColor}
          size={side === 'top' ? 38 : 42}
          frozen={isFrozen}
          ghost={isGhost}
          powerEffect={fx?.effect ?? null}
          bombTicks={bomb?.turnsLeft}
          activeTurn={isTurn || isTarget || justThrew || Boolean(fx)}
          isCrown={opp.isHost}
          timerPct={isTurn || isTarget ? timerPct : undefined}
          remainingSec={isTurn || isTarget ? remainingSec : undefined}
        />

        <div className={`flex flex-col ${side === 'top' ? 'items-center [@media(max-height:500px)]:items-start' : 'items-center'}`}>
          <div className="mt-0.5 [@media(max-height:500px)]:mt-0 text-[11px] [@media(max-height:500px)]:text-[10px] font-display font-bold text-white max-w-[76px] sm:max-w-[90px] truncate leading-tight drop-shadow-[0_1px_0_#120821]">
            {opp.nickname}
          </div>

          <div className="mt-0.5 px-2 py-0.5 rounded-full bg-[#120821]/92 border border-[#7C3AED]/80 text-[9px] font-mono font-bold text-white tabular-nums leading-none flex items-center gap-1 whitespace-nowrap">
            <span>{opp.finishedOrder !== null ? `#${opp.finishedOrder}` : `${opp.handCount} Cards`}</span>
            {opp.teamId !== null && (
              <span style={{ color: opp.teamId === 0 ? '#38BDF8' : '#FF477E' }}>T{opp.teamId + 1}</span>
            )}
          </div>
        </div>

        {!fx && isFrozen ? (
          <span className="mt-0.5 px-2 py-0.5 rounded-full bg-gradient-to-b from-[#A5F3FC] to-[#0284C7] text-[#082F49] text-[8px] font-display font-extrabold tracking-wide leading-none">
            FROZEN
          </span>
        ) : !fx && justThrew ? (
          <span className="mt-0.5 px-2 py-0.5 rounded-full bg-gradient-to-b from-[#67E8F9] to-[#0284C7] text-[#082F49] text-[8px] font-display font-extrabold tracking-wide leading-none shadow-[0_0_10px_rgba(52,216,255,0.7)]">
            PLAYED!
          </span>
        ) : !fx && (isTurn || isTarget) ? (
          <span className="mt-0.5 px-2 py-0.5 rounded-full bg-gradient-to-b from-[#FFE659] to-[#F59E0B] text-[#16092B] text-[8px] font-display font-extrabold tracking-wide leading-none">
            {isTarget ? 'TARGET' : 'TURN'}
          </span>
        ) : null}

        {catchable && (
          <button
            type="button"
            onClick={() => onCatchChaos(opp.id)}
            className="tactile-btn absolute -top-2 inset-x-1 h-7 px-2 rounded-full bg-[#FF477E] text-white border-2 border-white font-display font-extrabold text-[10px] shadow-[0_3px_0_#881337] cursor-pointer z-30"
          >
            CATCH!
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className={`relative h-[100dvh] w-full flex flex-col justify-between overflow-hidden select-none ${
        isShaking && !settings.reducedMotion ? 'animate-shake-impact' : ''
      }`}
    >
      <ArenaBackdrop themeId={arenaTheme} />

      {/* TOP BAR: Back + Top-Side Opponents + Fullscreen & Sound */}
      <header className="relative z-20 safe-top [@media(max-height:500px)]:pt-1 px-3 sm:px-5 pb-0.5 [@media(max-height:500px)]:pb-0 grid grid-cols-[auto_1fr_auto] items-start gap-2">
        <button
          type="button"
          onClick={() => {
            sound.select();
            onExit();
          }}
          aria-label="Leave match"
          className="tactile-btn h-11 w-11 [@media(max-height:500px)]:h-9 [@media(max-height:500px)]:w-9 rounded-2xl bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#241046] border-2 border-[#D8B4FE] shadow-[0_4px_0_#120821,0_0_14px_rgba(168,85,247,0.35)] flex items-center justify-center text-white hover:border-[#FFD426] hover:text-[#FFD426] shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 [@media(max-height:500px)]:w-4 [@media(max-height:500px)]:h-4 stroke-[2.8]" />
        </button>

        {/* Top-side opponent seat(s) */}
        <div className="flex items-start justify-center gap-3 sm:gap-6 pt-1 [@media(max-height:500px)]:pt-0 min-h-[1px]">
          {topOpps.map((opp) => renderOpponentSeat(opp, 'top'))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="tactile-btn h-11 w-11 [@media(max-height:500px)]:h-9 [@media(max-height:500px)]:w-9 rounded-2xl bg-gradient-to-b from-[#0EA5E9] via-[#0284C7] to-[#0C4A6E] border-2 border-[#BAE6FD] shadow-[0_4px_0_#082F49,0_0_14px_rgba(56,189,248,0.35)] flex items-center justify-center text-white hover:border-[#FFD426] hover:text-[#FFD426] shrink-0 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-5 h-5 [@media(max-height:500px)]:w-4 [@media(max-height:500px)]:h-4 stroke-[2.4]" />
            ) : (
              <Maximize2 className="w-5 h-5 [@media(max-height:500px)]:w-4 [@media(max-height:500px)]:h-4 stroke-[2.4]" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Toggle sound"
            className="tactile-btn h-11 w-11 [@media(max-height:500px)]:h-9 [@media(max-height:500px)]:w-9 rounded-2xl bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#241046] border-2 border-[#D8B4FE] shadow-[0_4px_0_#120821,0_0_14px_rgba(168,85,247,0.35)] flex items-center justify-center text-white hover:border-[#FFD426] hover:text-[#FFD426] shrink-0 cursor-pointer"
          >
            {settings.sfxVolume > 0 ? (
              <Volume2 className="w-5 h-5 [@media(max-height:500px)]:w-4 [@media(max-height:500px)]:h-4 stroke-[2.4]" />
            ) : (
              <VolumeX className="w-5 h-5 [@media(max-height:500px)]:w-4 [@media(max-height:500px)]:h-4 text-[#FF477E] stroke-[2.4]" />
            )}
          </button>
        </div>
      </header>

      {/* CENTER PLAYABLE TABLE: Left Opponents | Piles & Status | Right Opponents */}
      <main className="relative z-10 flex-1 grid grid-cols-[auto_1fr_auto] items-center px-2.5 sm:px-6 gap-2 sm:gap-5 min-h-0">
        {/* Left-side opponent seat(s) */}
        <div className="flex flex-col items-center justify-center gap-3 min-w-[78px] sm:min-w-[104px]">
          {leftOpps.map((opp) => renderOpponentSeat(opp, 'left'))}
        </div>

        {/* Center arena: Chaos modifiers + Draw/Active cards + Turn badge */}
        <div className="flex flex-col items-center justify-center gap-2 [@media(max-height:500px)]:gap-1 min-w-0">
        {/* Global Chaos Modifiers Row */}
        {(view.colorLockTurns > 0 ||
          view.doubleTroubleActive ||
          view.silentRoundTurns > 0 ||
          view.speedMadnessTurns > 0) && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono font-bold">
            {view.colorLockTurns > 0 && view.colorLockColor && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#16092B]/90 border border-[#FFD426] text-[#FFD426]">
                COLOR LOCK: {COLOR_META[view.colorLockColor].name.toUpperCase()}
              </span>
            )}
            {view.doubleTroubleActive && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FF477E] text-white border border-white">
                2X NEXT ATTACK
              </span>
            )}
            {view.silentRoundTurns > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#8B5CF6] text-white border border-white/70">
                SILENT ROUND ({view.silentRoundTurns})
              </span>
            )}
            {view.speedMadnessTurns > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#F97316] text-white border border-[#FEF08A]">
                5S SPEED MADNESS
              </span>
            )}
          </div>
        )}

        {/* Stacked Draw Pile + Active Card + Flow indicator */}
        <div
          className="relative flex items-center justify-center gap-7 sm:gap-12 py-3 [@media(max-height:500px)]:py-0 [@media(max-height:500px)]:scale-[0.52] [@media(max-height:500px)]:-my-12 px-4"
          style={{ perspective: '960px' }}
        >
          {/* Ambient active-suit spotlight aura underneath the center cards */}
          <div
            className={`absolute w-64 h-44 sm:w-92 sm:h-54 rounded-full blur-3xl pointer-events-none ${
              settings.reducedMotion ? 'opacity-45' : 'animate-card-glow'
            }`}
            style={{
              background: `radial-gradient(circle, ${activeColorMeta.bg}90 0%, rgba(139,92,246,0.24) 55%, transparent 78%)`,
            }}
            aria-hidden="true"
          />

          {/* 3D Stacked Draw Pile (vibrates & glows with TAP TO DRAW arrow when player must pick up!) */}
          <button
            ref={drawPileRef}
            type="button"
            onClick={isMyTurn && !view.pendingDrawCardId ? onDrawCard : undefined}
            disabled={!isMyTurn || Boolean(view.pendingDrawCardId)}
            aria-label={`Draw card (${view.drawPileCount} remaining)${mustDraw ? ' — Tap to draw' : ''}`}
            className={`relative z-10 tactile-btn focus-visible:outline-2 focus-visible:outline-[#FFD426] rounded-2xl ${
              isMyTurn && !view.pendingDrawCardId
                ? 'cursor-pointer hover:-translate-y-2 hover:scale-[1.04]'
                : 'opacity-85 cursor-default'
            }`}
          >
            {mustDraw && (
              <div
                className="animate-draw-arrow absolute -top-11 left-1/2 z-30 flex flex-col items-center pointer-events-none"
                aria-hidden="true"
              >
                <span className="px-3 py-1 rounded-full bg-gradient-to-b from-[#FFF176] to-[#F59E0B] border-2 border-[#16092B] shadow-[0_3px_0_#78350F,0_0_16px_rgba(255,212,38,0.8)] font-display font-extrabold text-[10px] tracking-wide text-[#16092B] whitespace-nowrap">
                  TAP TO DRAW
                </span>
                <ArrowDown className="w-4 h-4 text-[#FFD426] stroke-[3] drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)] -mt-0.5" />
              </div>
            )}

            <div className={`relative ${mustDraw && !settings.reducedMotion ? 'animate-draw-shake' : ''}`}>
              {/* Glowing beacon ring when player must draw */}
              {mustDraw && (
                <div
                  className="absolute -inset-2.5 rounded-3xl border-[3px] border-[#FFD426] shadow-[0_0_26px_rgba(255,212,38,0.85),inset_0_0_16px_rgba(56,189,248,0.45)] animate-pulse pointer-events-none z-0"
                  aria-hidden="true"
                />
              )}
              {/* Grounded contact shadow ellipse */}
              <div
                className="absolute -bottom-3 inset-x-2 h-5 rounded-full bg-black/75 blur-md pointer-events-none"
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 translate-y-2 -translate-x-1 -rotate-[4deg] rounded-2xl bg-[#1D0C3A] border-2 border-[#7C3AED]/70 pointer-events-none"
                aria-hidden="true"
              />
              <CardBackView cardBackId={cardBack} size="lg" stacked className="relative z-10" />
            </div>
            <span
              className={`mt-4 block mx-auto w-fit px-3.5 py-1 rounded-full border-2 shadow-[0_3px_0_#0B0417] font-display text-[10px] sm:text-[11px] font-extrabold tracking-wider tabular-nums ${
                mustDraw
                  ? 'bg-[#FFD426] border-[#FFF7B2] text-[#16092B]'
                  : 'bg-[#16092B]/95 border-[#A855F7] text-white'
              }`}
            >
              DRAW · {view.drawPileCount}
            </span>
          </button>

          {/* Tilted Glowing Active Discard Pile (2.5D physical stack + impact shockwave ring) */}
          <div ref={discardPileRef} className="relative z-10 flex flex-col items-center">
            <div className="relative">
              {/* Impact shockwave ring when a thrown card slams down */}
              {impactBurst && (
                <div
                  key={impactBurst.id}
                  className="animate-impact-ring absolute top-1/2 left-1/2 w-36 h-36 rounded-full pointer-events-none z-30"
                  style={{
                    borderColor: impactBurst.color,
                    borderStyle: 'solid',
                    boxShadow: `0 0 28px ${impactBurst.color}`,
                  }}
                  aria-hidden="true"
                />
              )}
              {/* Grounded contact shadow ellipse */}
              <div
                className="absolute -bottom-3 inset-x-1 h-6 rounded-full bg-black/80 blur-md pointer-events-none"
                aria-hidden="true"
              />
              {/* Under-card layers simulating a real stack of played cards */}
              <div
                className="absolute inset-0 translate-y-1.5 -translate-x-2 -rotate-[8deg] rounded-2xl border-2 border-white/25 bg-[#1B0D33]/90 shadow-[0_12px_20px_rgba(0,0,0,0.65)] pointer-events-none"
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 translate-y-1 translate-x-1.5 rotate-[9deg] rounded-2xl border-2 pointer-events-none"
                style={{
                  borderColor: `${activeColorMeta.bg}aa`,
                  backgroundColor: '#16092B',
                }}
                aria-hidden="true"
              />

              <div key={view.topCard.id} className="relative z-10 animate-card-play rotate-[4deg]">
                <PlayingCard
                  card={view.topCard}
                  size="lg"
                  colorblindPatterns={settings.colorblindPatterns}
                />
              </div>
            </div>

            <div
              className="absolute -top-4 -right-4 sm:-top-3.5 sm:-right-3.5 flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border-2 border-white shadow-[0_4px_0_#16092B,0_0_12px_rgba(0,0,0,0.5)] font-display font-extrabold text-[10px] z-20"
              style={{ backgroundColor: activeColorMeta.bg, color: activeColorMeta.ink }}
            >
              <CardFamilyMedallion color={view.activeColor} size={18} />
              <span>{activeColorMeta.name}</span>
            </div>

            <span className="mt-4 px-3.5 py-1 rounded-full bg-[#16092B]/95 border-2 border-[#FFD426] shadow-[0_3px_0_#0B0417] font-display text-[10px] sm:text-[11px] font-extrabold text-[#FFD426] tracking-wider">
              ACTIVE CARD
            </span>
          </div>

          {/* Compact Flow Direction Indicator (timer lives on active player's profile chip) */}
          <div className="hidden md:flex flex-col items-center gap-1 pl-1">
            <div
              className={`w-11 h-11 rounded-full border-[3px] flex items-center justify-center ${
                view.direction === 1
                  ? 'border-[#38BDF8] bg-[#082F49]/85 text-[#38BDF8] shadow-[0_0_14px_rgba(56,189,248,0.5)]'
                  : 'border-[#EC4899] bg-[#500724]/85 text-[#F472B6] shadow-[0_0_14px_rgba(236,72,153,0.5)]'
              }`}
            >
              {view.direction === 1 ? (
                <RotateCw className="w-5 h-5 stroke-[2.6]" />
              ) : (
                <RotateCcw className="w-5 h-5 stroke-[2.6]" />
              )}
            </div>
            <span className="text-[10px] font-mono font-bold text-white/85">
              {view.direction === 1 ? 'CW' : 'CCW'}
            </span>
          </div>
        </div>

        {/* Turn status badge */}
        <div className="relative z-10 flex items-center gap-2 px-4 py-1.5 [@media(max-height:500px)]:px-3 [@media(max-height:500px)]:py-0.5 rounded-full bg-[#16092B]/90 border-2 border-[#8B5CF6] text-xs sm:text-sm [@media(max-height:500px)]:text-[11px] font-display font-extrabold">
          {isReactionTarget ? (
            <span className="text-[#FF477E] flex items-center gap-1.5">
              <Shield className="w-4 h-4" />
              Incoming attack! Block, reflect, stack, or take hit.
            </span>
          ) : isMyTurn ? (
            <span className={mustDraw ? 'text-[#38BDF8]' : 'text-[#FFD426]'}>
              {view.pendingDrawCardId
                ? 'Play drawn card or Pass'
                : mustDraw
                  ? 'No match! Tap the Draw Pile'
                  : 'YOUR TURN! Tap a card to play'}
            </span>
          ) : (
            <span className="text-[#E9D5FF]">
              {view.players.find((p) => p.id === view.currentTurnPlayerId)?.nickname ?? 'Opponent'}&apos;s turn
            </span>
          )}
          <span className="md:hidden font-mono text-[10px] text-[#38BDF8]">
            {view.direction === 1 ? 'CW' : 'CCW'}
          </span>
        </div>

        {/* Reaction Prompt Bar */}
        {isReactionTarget && view.pendingAttack && (
          <div className="relative z-20 flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#16092B]/95 border-[3px] border-[#FF477E] shadow-[0_6px_0_rgba(0,0,0,0.45)]">
            <span className="text-xs font-bold text-white">
              {view.pendingAttack.drawCount > 0
                ? `+${view.pendingAttack.drawCount} cards incoming`
                : `${CARD_META[view.pendingAttack.kind].name} targeting you`}
            </span>
            <button
              type="button"
              onClick={() => onRespondAttack({ response: 'accept' })}
              className="tactile-btn h-9 px-4 rounded-full bg-[#FF477E] text-white border-2 border-white font-display font-extrabold text-xs cursor-pointer"
            >
              Take Hit
            </button>
          </div>
        )}
        </div>

        {/* Right-side opponent seat(s) */}
        <div className="flex flex-col items-center justify-center gap-3 min-w-[78px] sm:min-w-[104px]">
          {rightOpps.map((opp) => renderOpponentSeat(opp, 'right'))}
        </div>
      </main>

      {/* BOTTOM PLAYER AREA: Curved hand fan DIRECTLY ABOVE YOUR centered profile seat */}
      <footer className="relative z-20 w-full safe-bottom [@media(max-height:500px)]:pb-1 pt-0.5 bg-gradient-to-t from-[#0E091A]/95 via-[#0E091A]/75 to-transparent">
        {/* Row 1: Curved scrollable player hand fan right above your profile seat */}
        <div
          ref={selfHandRef}
          className="relative w-full overflow-x-auto no-scrollbar px-4 pt-6 [@media(min-height:501px)]:sm:pt-7 [@media(max-height:500px)]:pt-2 pb-1.5 [@media(max-height:500px)]:pb-0 [@media(max-height:500px)]:h-[96px] [@media(max-height:500px)]:flex [@media(max-height:500px)]:items-end"
          style={{ WebkitOverflowScrolling: 'touch', perspective: '900px' }}
        >
          <div
            className="pointer-events-none absolute inset-x-10 bottom-0 h-5 rounded-full bg-black/70 blur-xl"
            aria-hidden="true"
          />
          <div className="relative z-10 flex items-end justify-start sm:justify-center min-w-max mx-auto px-2 sm:px-4 [@media(max-height:500px)]:scale-[0.58] [@media(max-height:500px)]:origin-bottom [@media(max-height:500px)]:pb-1">
            {sortedHand.map((card, i) => {
              const total = sortedHand.length;
              const center = (total - 1) / 2;
              const offset = i - center;
              const rot = settings.reducedMotion ? 0 : Math.max(-10, Math.min(10, offset * 2.2));
              const arcY = settings.reducedMotion ? 0 : Math.min(18, Math.abs(offset) * 3.2);
              const playable = legalSet.has(card.id);
              const isSelected = selectedCardId === card.id;
              const overlap = total > 9 ? -22 : total > 6 ? -14 : -6;

              return (
                <div
                  key={card.id}
                  style={{
                    marginLeft: i === 0 ? 0 : `${overlap}px`,
                    transform: isSelected
                      ? 'translate3d(0, -14px, 0) rotate(0deg)'
                      : `translate3d(0, ${playable ? arcY - 8 : arcY}px, 0) rotate(${rot}deg)`,
                    zIndex: isSelected ? 40 : i + 1,
                    transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  onPointerDown={(e) => {
                    dragStartY.current = e.clientY;
                  }}
                  onPointerUp={(e) => {
                    if (dragStartY.current !== null && dragStartY.current - e.clientY > 56 && playable) {
                      initiateCardPlay(card);
                    }
                    dragStartY.current = null;
                  }}
                >
                  <PlayingCard
                    card={card}
                    size={total > 10 ? 'sm' : 'md'}
                    playable={playable}
                    dimmed={!playable && (isMyTurn || isReactionTarget)}
                    selected={isSelected}
                    colorblindPatterns={settings.colorblindPatterns}
                    onClick={() => handleCardTap(card)}
                    onDoubleClick={() => {
                      if (playable) initiateCardPlay(card);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setInspectedCard(card);
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Row 2: Sort pills (left) | YOUR centered Profile Seat pedestal | Actions & CALL CHAOS! (right) */}
        <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-1 [@media(max-height:500px)]:pt-0.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {/* Left: Sort pills */}
          <div className="flex items-center justify-start min-w-0">
            <div className="flex items-center gap-1 bg-[#16092B]/92 p-1 rounded-2xl border-2 border-[#7C3AED] shadow-[0_3px_0_#0B0417] shrink-0">
              {(['color', 'number', 'power'] as SortMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    sound.select();
                    setSortMode(m);
                  }}
                  className={`h-8 sm:h-9 [@media(max-height:500px)]:h-7 px-2.5 sm:px-3.5 [@media(max-height:500px)]:px-2 rounded-xl text-[11px] sm:text-xs font-display font-extrabold capitalize whitespace-nowrap cursor-pointer transition-colors ${
                    sortMode === m
                      ? 'bg-gradient-to-b from-[#FFE659] to-[#F59E0B] text-[#16092B] shadow-[0_2px_0_#92400E]'
                      : 'text-[#E9D5FF]/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Center: YOUR Profile Seat Pedestal directly under your cards */}
          <div
            ref={selfSeatRef}
            className={`relative flex items-center gap-2 sm:gap-2.5 px-3 sm:px-4 py-1.5 [@media(max-height:500px)]:px-2.5 [@media(max-height:500px)]:py-1 rounded-2xl border-2 backdrop-blur-md transition-transform duration-200 ${
              selfSeatFx || selfJustThrew ? 'scale-[1.06] z-20' : isMyTurn || isReactionTarget ? 'scale-[1.03] z-10' : ''
            } ${
              !settings.reducedMotion && selfIsFrozen
                ? 'animate-seat-freeze'
                : !settings.reducedMotion && (selfSeatFx?.effect === 'fire' || selfSeatFx?.effect === 'bomb')
                  ? 'animate-seat-ember'
                  : ''
            }`}
            style={{
              borderColor: selfSeatFx
                ? selfSeatFx.border
                : selfIsFrozen
                  ? '#7DD3FC'
                  : selfJustThrew
                    ? '#34D8FF'
                    : isReactionTarget
                      ? '#FF477E'
                      : isMyTurn
                        ? '#FFD426'
                        : 'rgba(139,92,246,0.75)',
              boxShadow: selfSeatFx
                ? `0 4px 0 #0A0318, 0 0 26px ${selfSeatFx.glow}`
                : selfIsFrozen
                  ? '0 4px 0 #082F49, 0 0 22px rgba(56,189,248,0.82)'
                  : isMyTurn
                    ? '0 4px 0 #0A0318, 0 0 20px rgba(255,212,38,0.55)'
                    : '0 4px 0 #0A0318',
              background: selfIsFrozen
                ? 'linear-gradient(145deg, rgba(186,230,253,0.32) 0%, rgba(14,116,144,0.5) 55%, rgba(8,47,73,0.82) 100%)'
                : 'linear-gradient(180deg, rgba(44,18,88,0.92) 0%, rgba(18,7,38,0.96) 100%)',
            }}
          >
            {/* Diegetic power badge popping directly on YOUR profile seat */}
            {selfSeatFx && (
              <div
                key={`${selfSeatFx.id}_self`}
                className="animate-seat-badge pointer-events-none absolute -top-3.5 left-1/2 z-30 px-2.5 py-0.5 rounded-full border border-white/80 font-display font-extrabold text-[9px] sm:text-[10px] tracking-wide whitespace-nowrap uppercase shadow-[0_3px_0_rgba(0,0,0,0.55)]"
                style={{ backgroundColor: selfSeatFx.badgeBg, color: selfSeatFx.badgeInk }}
              >
                {selfSeatFx.badge}
              </div>
            )}

            {selfPlayer && (
              <>
                <CharacterAvatar
                  avatarId={selfPlayer.avatarId}
                  color={selfPlayer.avatarColor}
                  size={36}
                  frozen={selfIsFrozen}
                  ghost={selfIsGhost}
                  powerEffect={selfSeatFx?.effect ?? null}
                  bombTicks={activeBombSelf?.turnsLeft}
                  activeTurn={isMyTurn || isReactionTarget || selfJustThrew || Boolean(selfSeatFx)}
                  isCrown={selfPlayer.isHost}
                  timerPct={isMyTurn || isReactionTarget ? timerPct : undefined}
                  remainingSec={isMyTurn || isReactionTarget ? remainingSec : undefined}
                />
                <div className="flex flex-col leading-tight min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display font-extrabold text-xs sm:text-sm [@media(max-height:500px)]:text-[11px] text-white max-w-[84px] sm:max-w-[116px] truncate">
                      {selfPlayer.nickname}
                    </span>
                    {!selfSeatFx && selfIsFrozen && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#67E8F9] text-[#082F49] text-[8px] font-display font-extrabold leading-none">
                        FROZEN
                      </span>
                    )}
                    {!selfSeatFx && !selfIsFrozen && selfJustThrew && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#67E8F9] text-[#082F49] text-[8px] font-display font-extrabold leading-none">
                        PLAYED!
                      </span>
                    )}
                    {!selfSeatFx && !selfIsFrozen && !selfJustThrew && isMyTurn && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#FFD426] text-[#16092B] text-[8px] font-display font-extrabold leading-none">
                        YOU
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] sm:text-[11px] font-mono font-bold text-[#FFD426] tabular-nums">
                      {view.myHand.length} Cards
                    </span>
                    {activeBombSelf && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#FF477E] text-white font-mono text-[8px] font-bold leading-none animate-pulse">
                        BOMB {activeBombSelf.turnsLeft}
                      </span>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right: Pass / Play + CALL CHAOS! + Emote */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 min-w-0">
            {isMyTurn && view.pendingDrawCardId && (
              <button
                type="button"
                onClick={() => {
                  sound.select();
                  onPassAfterDraw();
                }}
                className="tactile-btn h-9 sm:h-10 [@media(max-height:500px)]:h-8 px-3 sm:px-4 rounded-full bg-gradient-to-b from-[#2E1A5C] to-[#170C33] text-white border-2 border-[#38BDF8] shadow-[0_3px_0_#0C4A6E] font-display font-extrabold text-[11px] sm:text-xs whitespace-nowrap cursor-pointer"
              >
                Pass
              </button>
            )}

            {selectedCard && (
              <button
                type="button"
                onClick={() => initiateCardPlay(selectedCard)}
                className="tactile-btn btn-gloss-cyan h-9 sm:h-10 [@media(max-height:500px)]:h-8 px-3 sm:px-4 rounded-full font-display font-extrabold italic text-[11px] sm:text-xs whitespace-nowrap cursor-pointer"
              >
                PLAY {CARD_META[selectedCard.kind].shortLabel}
              </button>
            )}

            <button
              type="button"
              onClick={onCallChaos}
              disabled={!view.canCallChaos}
              className={`tactile-btn h-10 sm:h-11 [@media(max-height:500px)]:h-8.5 px-4 sm:px-6 [@media(max-height:500px)]:px-3.5 font-display font-extrabold italic text-xs sm:text-sm [@media(max-height:500px)]:text-[11px] tracking-wide whitespace-nowrap shrink-0 cursor-pointer ${
                view.canCallChaos
                  ? 'btn-call-chaos'
                  : 'btn-call-chaos-disabled cursor-not-allowed'
              }`}
            >
              CALL CHAOS!
            </button>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.select();
                  setShowEmotes((v) => !v);
                }}
                aria-label="Send emote"
                className="tactile-btn h-10 w-10 sm:h-11 sm:w-11 [@media(max-height:500px)]:h-8.5 [@media(max-height:500px)]:w-8.5 rounded-full bg-gradient-to-b from-[#A855F7] to-[#581C87] border-2 border-[#E9D5FF] shadow-[0_4px_0_#120821] flex items-center justify-center text-white cursor-pointer"
              >
                <Smile className="w-5 h-5 [@media(max-height:500px)]:w-4 [@media(max-height:500px)]:h-4" />
              </button>
              {showEmotes && (
                <div className="absolute bottom-13 right-0 p-2.5 rounded-2xl bg-[#16092B] border-2 border-[#A855F7] shadow-2xl grid grid-cols-2 gap-2 w-44 z-40 animate-modal-pop">
                  {QUICK_EMOTES.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => {
                        sound.select();
                        onSendEmote(e.id);
                        setShowEmotes(false);
                      }}
                      className="tactile-btn h-10 px-2 rounded-xl bg-[#2E1065] text-xs font-display font-bold text-white hover:bg-[#FFD426] hover:text-[#16092B] cursor-pointer"
                    >
                      {e.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Upgraded Power-Themed Color & Target Picker Popup (Landscape-safe 2-step flow) */}
      {pickerCard && (() => {
        const pt = getPowerTheme(pickerCard.kind);
        const cardMeta = CARD_META[pickerCard.kind];
        const needsColor = cardMeta.needsColor;
        const needsTarget = cardMeta.needsTarget && !isReactionTarget && eligibleTargets.length > 1;
        const showColorStep = needsColor && (!needsTarget || pickerStep === 'color');
        const showTargetStep = needsTarget && (!needsColor || pickerStep === 'target');
        const isTwoStep = needsColor && needsTarget;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 safe-top safe-bottom"
            onClick={() => setPickerCard(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-modal-pop relative w-full max-w-lg max-h-[90dvh] overflow-y-auto no-scrollbar rounded-[1.75rem] border-[3px] p-4 sm:p-5 space-y-3.5"
              style={{
                background: 'linear-gradient(165deg, #27124C 0%, #140829 65%, #0D051B 100%)',
                borderColor: pt.border,
                boxShadow: `0 10px 0 #090312, 0 0 40px ${pt.glow}`,
              }}
            >
              {/* Crisp top accent bar */}
              <div
                className="pointer-events-none absolute top-0 inset-x-0 h-1.5"
                style={{ background: pt.badgeGrad }}
                aria-hidden="true"
              />

              {/* Compact Header with card preview */}
              <div className="relative flex items-center gap-3.5 pt-1">
                <div className="relative shrink-0">
                  <div
                    className="pointer-events-none absolute -inset-2 rounded-2xl opacity-55"
                    style={{ background: pt.headerBg }}
                    aria-hidden="true"
                  />
                  <div className="relative -rotate-3 drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
                    <PlayingCard
                      card={pickerCard}
                      size="sm"
                      colorblindPatterns={settings.colorblindPatterns}
                    />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span
                      className="inline-block px-2.5 py-0.5 rounded-full font-display font-extrabold text-[10px] tracking-wider uppercase shadow-[0_2px_0_rgba(0,0,0,0.45)]"
                      style={{ background: pt.badgeGrad, color: pt.badgeInk }}
                    >
                      {pt.actionTag}
                    </span>
                    {isTwoStep && (
                      <div className="flex items-center gap-1 text-[10px] font-display font-extrabold">
                        <button
                          type="button"
                          onClick={() => setPickerStep('color')}
                          className={`px-2 py-0.5 rounded-full border cursor-pointer ${
                            pickerStep === 'color'
                              ? 'bg-[#FFD426] text-[#16092B] border-white'
                              : 'bg-[#1B0E36] text-[#C4B5FD] border-[#6D28D9]'
                          }`}
                        >
                          1. Suit
                        </button>
                        <button
                          type="button"
                          disabled={!chosenColor}
                          onClick={() => {
                            if (chosenColor) setPickerStep('target');
                          }}
                          className={`px-2 py-0.5 rounded-full border ${
                            pickerStep === 'target'
                              ? 'bg-[#FFD426] text-[#16092B] border-white cursor-pointer'
                              : 'bg-[#1B0E36] text-[#C4B5FD]/70 border-[#6D28D9] disabled:opacity-45'
                          }`}
                        >
                          2. Target
                        </button>
                      </div>
                    )}
                  </div>
                  <h2 className="font-display font-extrabold italic text-lg sm:text-2xl text-white leading-tight truncate">
                    {cardMeta.name}
                  </h2>
                  <p className="mt-0.5 text-[11px] sm:text-xs text-[#E9D5FF]/85 leading-snug line-clamp-2">
                    {cardMeta.description}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Cancel card"
                  onClick={() => {
                    sound.select();
                    setPickerCard(null);
                  }}
                  className="tactile-btn self-start h-9 w-9 rounded-xl bg-[#100821] border-2 hover:brightness-125 flex items-center justify-center text-white cursor-pointer shrink-0 shadow-[0_3px_0_#090412]"
                  style={{ borderColor: pt.border }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {showColorStep && (
                <div className="relative space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[11px] font-display font-extrabold tracking-wider uppercase"
                      style={{ color: pt.accent }}
                    >
                      {isTwoStep ? 'Step 1 — Pick Element Suit' : 'Pick Active Element'}
                    </span>
                    <span className="text-[10px] font-semibold text-[#C4B5FD]/80">
                      Tap to {isTwoStep ? 'continue' : 'cast'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                    {PLAYABLE_COLORS.map((c) => {
                      const meta = COLOR_META[c];
                      const active = chosenColor === c;
                      const theme =
                        c === 'red'
                          ? {
                              grad: 'linear-gradient(155deg, #FF6B4A 0%, #DC2626 55%, #7F1D1D 100%)',
                              lip: '#450A0A',
                              rim: '#FECACA',
                              glow: 'rgba(255, 87, 51, 0.5)',
                              sub: 'FIRE',
                            }
                          : c === 'blue'
                            ? {
                                grad: 'linear-gradient(155deg, #67E8F9 0%, #0284C7 55%, #0C4A6E 100%)',
                                lip: '#082F49',
                                rim: '#BAE6FD',
                                glow: 'rgba(56, 189, 248, 0.5)',
                                sub: 'ICE',
                              }
                            : c === 'green'
                              ? {
                                  grad: 'linear-gradient(155deg, #BEF264 0%, #16A34A 55%, #052E16 100%)',
                                  lip: '#052E16',
                                  rim: '#D9F99D',
                                  glow: 'rgba(132, 204, 22, 0.45)',
                                  sub: 'TOXIC',
                                }
                              : {
                                  grad: 'linear-gradient(155deg, #FFF57A 0%, #F59E0B 58%, #92400E 100%)',
                                  lip: '#451A03',
                                  rim: '#FEF9C3',
                                  glow: 'rgba(255, 212, 38, 0.55)',
                                  sub: 'VOLT',
                                };
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            sound.select();
                            if (isReactionTarget) {
                              onRespondAttack({
                                response: 'stack',
                                cardId: pickerCard.id,
                                chosenColor: c,
                              });
                              setPickerCard(null);
                            } else if (!needsTarget) {
                              onPlayCard({
                                cardId: pickerCard.id,
                                chosenColor: c,
                                targetPlayerId: eligibleTargets[0]?.id,
                              });
                              setPickerCard(null);
                            } else {
                              setChosenColor(c);
                              setPickerStep('target');
                            }
                          }}
                          className={`tactile-btn relative min-h-[92px] sm:min-h-[106px] p-2 rounded-2xl border-[3px] flex flex-col items-center justify-center gap-1 cursor-pointer overflow-hidden ${
                            active ? 'ring-[3px] ring-[#FFF7B2] scale-[1.03]' : ''
                          }`}
                          style={{
                            background: theme.grad,
                            borderColor: active ? '#FFFFFF' : theme.rim,
                            boxShadow: `0 4px 0 ${theme.lip}, 0 0 18px ${theme.glow}, inset 0 2px 0 rgba(255,255,255,0.52)`,
                          }}
                        >
                          {active && (
                            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white text-[#16092B] flex items-center justify-center shadow">
                              <Check className="w-3 h-3 stroke-[3.2]" />
                            </span>
                          )}
                          <CardFamilyMedallion color={c} size={34} className="relative z-10" />
                          <span
                            className="relative z-10 font-display font-extrabold italic text-xs sm:text-sm tracking-wide drop-shadow-[0_1px_0_rgba(0,0,0,0.4)] leading-tight"
                            style={{ color: c === 'yellow' ? '#1A0B2E' : '#FFFFFF' }}
                          >
                            {meta.name.toUpperCase()}
                          </span>
                          <span
                            className="relative z-10 text-[9px] font-mono font-bold tracking-widest opacity-90"
                            style={{ color: c === 'yellow' ? '#451A03' : '#FFFFFF' }}
                          >
                            {theme.sub}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {showTargetStep && eligibleTargets.length > 0 && (
                <div className="relative space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className="block text-[11px] font-display font-extrabold tracking-wider uppercase"
                      style={{ color: pt.accent }}
                    >
                      {isTwoStep ? 'Step 2 — Choose Target Opponent' : 'Choose Target Opponent'}
                    </span>
                    {isTwoStep && chosenColor && (
                      <span
                        className="px-2 py-0.5 rounded-full text-[9px] font-display font-extrabold uppercase border border-white/70"
                        style={{
                          backgroundColor: COLOR_META[chosenColor].bg,
                          color: COLOR_META[chosenColor].ink,
                        }}
                      >
                        {COLOR_META[chosenColor].name}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {eligibleTargets.map((opp) => (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => {
                          sound.select();
                          onPlayCard({
                            cardId: pickerCard.id,
                            chosenColor: chosenColor ?? view.activeColor,
                            targetPlayerId: opp.id,
                          });
                          setPickerCard(null);
                        }}
                        className="tactile-btn min-h-[60px] p-2 rounded-2xl bg-gradient-to-b from-[#2A1752] to-[#120821] border-2 hover:brightness-115 flex items-center gap-2.5 text-left cursor-pointer"
                        style={{
                          borderColor: pt.border,
                          boxShadow: `0 4px 0 #0B0417, 0 0 12px ${pt.glow}55`,
                        }}
                      >
                        <CharacterAvatar avatarId={opp.avatarId} color={opp.avatarColor} size={40} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-display font-extrabold text-white truncate">
                            {opp.nickname}
                          </div>
                          <div className="text-[10px] font-mono font-bold text-[#E9D5FF]/85 tabular-nums">
                            {opp.handCount} cards
                          </div>
                        </div>
                        <span
                          className="shrink-0 px-2.5 py-1 rounded-full font-display font-extrabold text-[10px] tracking-wide uppercase shadow-[0_2px_0_rgba(0,0,0,0.45)]"
                          style={{ background: pt.btnGrad, color: pt.btnInk }}
                        >
                          {pt.targetAction}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                {isTwoStep && pickerStep === 'target' && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.select();
                      setPickerStep('color');
                    }}
                    className="tactile-btn flex-1 h-10 rounded-full bg-[#241046] border-2 border-[#A855F7] text-[11px] font-display font-extrabold tracking-wider uppercase text-white cursor-pointer"
                  >
                    Change Suit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sound.select();
                    setPickerCard(null);
                  }}
                  className="tactile-btn flex-1 h-10 rounded-full bg-[#120821] border-2 text-[11px] font-display font-extrabold tracking-wider uppercase text-white/85 hover:text-white cursor-pointer"
                  style={{ borderColor: `${pt.border}88` }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Power-Themed Card Inspector Modal */}
      {inspectedCard && (() => {
        const pt = getPowerTheme(inspectedCard.kind);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 safe-top safe-bottom"
            onClick={() => setInspectedCard(null)}
          >
            <div
              className="animate-modal-pop relative w-full max-w-xs max-h-[90dvh] overflow-y-auto no-scrollbar rounded-3xl border-[3px] p-5 flex flex-col items-center text-center gap-3"
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'linear-gradient(165deg, #27124C 0%, #140829 70%, #0D051B 100%)',
                borderColor: pt.border,
                boxShadow: `0 10px 0 #090312, 0 0 34px ${pt.glow}`,
              }}
            >
              <span
                className="relative px-3 py-0.5 rounded-full font-display font-extrabold text-[10px] tracking-wider uppercase shadow"
                style={{ background: pt.badgeGrad, color: pt.badgeInk }}
              >
                {pt.actionTag}
              </span>
              <div className="relative">
                <PlayingCard card={inspectedCard} size="md" colorblindPatterns={settings.colorblindPatterns} />
              </div>
              <div className="relative flex items-center gap-1.5 font-display font-extrabold italic text-lg sm:text-xl text-white">
                <Info className="w-4 h-4" style={{ color: pt.accent }} />
                <span>{CARD_META[inspectedCard.kind].name}</span>
              </div>
              <p className="relative text-xs sm:text-sm text-[#E9D5FF]/90 leading-relaxed">
                {CARD_META[inspectedCard.kind].description}
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.select();
                  setInspectedCard(null);
                }}
                className="relative tactile-btn w-full h-11 rounded-full font-display font-extrabold italic text-sm tracking-wide border-2 border-white/60 cursor-pointer"
                style={{
                  background: pt.btnGrad,
                  color: pt.btnInk,
                  boxShadow: `0 4px 0 ${pt.btnLip}, 0 0 16px ${pt.glow}`,
                }}
              >
                GOT IT
              </button>
            </div>
          </div>
        );
      })()}
      {/* Transient GPU-composited card throw (with ghost trail) & card draw flight layer */}
      {flights.length > 0 && (
        <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden" aria-hidden="true">
          {flights.map((f) => {
            const styleVars = {
              position: 'fixed',
              left: `${f.left}px`,
              top: `${f.top}px`,
              animationDelay: `${f.delayMs}ms`,
              '--fly-sx': `${f.startX}px`,
              '--fly-sy': `${f.startY}px`,
              '--fly-ex': `${f.endX}px`,
              '--fly-ey': `${f.endY}px`,
              '--fly-srot': `${f.startRot}deg`,
              '--fly-mrot': `${f.midRot}deg`,
              '--fly-erot': `${f.endRot}deg`,
              '--fly-ry': f.startY > 0 ? '-12deg' : '14deg',
            } as React.CSSProperties;

            return (
              <div key={f.id}>
                {f.kind === 'throw' && f.card && (
                  <div
                    className="animate-card-trail"
                    style={{ ...styleVars, animationDelay: `${f.delayMs + 36}ms` }}
                  >
                    <div className="[@media(max-height:500px)]:scale-[0.56]">
                      <PlayingCard
                        card={f.card}
                        size="lg"
                        colorblindPatterns={settings.colorblindPatterns}
                      />
                    </div>
                  </div>
                )}
                <div
                  className={f.kind === 'throw' ? 'animate-card-throw' : 'animate-card-draw'}
                  style={styleVars}
                >
                  <div className="[@media(max-height:500px)]:scale-[0.56]">
                    {f.kind === 'throw' && f.card ? (
                      <PlayingCard
                        card={f.card}
                        size="lg"
                        colorblindPatterns={settings.colorblindPatterns}
                      />
                    ) : (
                      <CardBackView cardBackId={cardBack} size="lg" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
