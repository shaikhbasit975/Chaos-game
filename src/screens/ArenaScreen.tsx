import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  Check,
  Info,
  RotateCcw,
  RotateCw,
  Shield,
  Smile,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { CharacterAvatar } from '../components/CharacterAvatar';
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
  const [shakeKey, setShakeKey] = useState(0);
  const [bannerEvId, setBannerEvId] = useState<string | null>(null);
  const [flights, setFlights] = useState<FlyingCard[]>([]);
  const [impactBurst, setImpactBurst] = useState<{ id: number; color: string } | null>(null);
  const [lastThrowActorId, setLastThrowActorId] = useState<string | null>(null);
  const dragStartY = useRef<number | null>(null);
  const wasMustDrawRef = useRef(false);

  const drawPileRef = useRef<HTMLButtonElement | null>(null);
  const discardPileRef = useRef<HTMLDivElement | null>(null);
  const selfHandRef = useRef<HTMLDivElement | null>(null);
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

  const spawnFlight = (flight: Omit<FlyingCard, 'id'>) => {
    if (settings.reducedMotion) return;
    const id = `fly_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setFlights((prev) => [...prev.slice(-10), { ...flight, id }]);
    window.setTimeout(() => {
      setFlights((prev) => prev.filter((f) => f.id !== id));
    }, 960 + flight.delayMs);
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
    const cardW = vw >= 640 ? 112 : 84;
    const cardH = vw >= 640 ? 160 : 124;
    const drawCenter = getCenter(drawPileRef.current, vw * 0.38, vh * 0.48);
    const discardCenter = getCenter(discardPileRef.current, vw * 0.62, vh * 0.48);
    const selfCenter = getCenter(selfHandRef.current, vw * 0.5, vh * 0.85);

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
      window.setTimeout(() => {
        setLastThrowActorId((curr) => (curr === actorId ? null : curr));
      }, 1150);

      spawnFlight({
        kind: 'throw',
        card: view.topCard,
        left: discardCenter.x - cardW / 2,
        top: discardCenter.y - cardH / 2,
        startX: sourcePt.x - discardCenter.x,
        startY: sourcePt.y - discardCenter.y,
        endX: 0,
        endY: 0,
        startRot: fromSelf ? -16 : 20,
        midRot: fromSelf ? 9 : -12,
        endRot: 4,
        delayMs: 0,
      });

      if (!settings.reducedMotion) {
        const burstId = Date.now();
        const burstColor = COLOR_META[view.activeColor].bg;
        setImpactBurst({ id: burstId, color: burstColor });
        window.setTimeout(() => {
          setImpactBurst((curr) => (curr && curr.id === burstId ? null : curr));
        }, 840);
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

  // Trigger brief impact shake + banner drop on dramatic events
  useEffect(() => {
    if (!view.lastEvent) return;
    setBannerEvId(view.lastEvent.id);
    if (
      ['inferno', 'bomb_explode', 'chaos_king', 'tornado', 'steal', 'swap', 'mirror', 'chaos_catch'].includes(
        view.lastEvent.type,
      )
    ) {
      setShakeKey((k) => k + 1);
    }
  }, [view.lastEvent?.id]);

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

  return (
    <div
      key={shakeKey > 0 ? `arena_${shakeKey}` : 'arena'}
      className={`relative h-[100dvh] w-full flex flex-col justify-between overflow-hidden select-none ${
        shakeKey > 0 && !settings.reducedMotion ? 'animate-shake-impact' : ''
      }`}
    >
      <ArenaBackdrop themeId={arenaTheme} />

      {/* TOP BAR & CIRCULAR OPPONENT CHIPS */}
      <header className="relative z-20 safe-top px-3 sm:px-5 pb-1 flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => {
            sound.select();
            onExit();
          }}
          aria-label="Leave match"
          className="tactile-btn h-11 w-11 rounded-2xl bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#241046] border-2 border-[#D8B4FE] shadow-[0_4px_0_#120821,0_0_14px_rgba(168,85,247,0.35)] flex items-center justify-center text-white hover:border-[#FFD426] hover:text-[#FFD426] shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.8]" />
        </button>

        {/* Opponent circular avatar chips */}
        <div className="flex-1 flex items-start justify-center gap-3 sm:gap-5 overflow-x-auto no-scrollbar pt-2 pb-1">
          {opponents.map((opp) => {
            const isTurn = view.currentTurnPlayerId === opp.id;
            const isTarget = view.pendingAttack?.targetPlayerId === opp.id;
            const justThrew = lastThrowActorId === opp.id;
            const bomb = view.activeBombs.find((b) => b.holderId === opp.id);
            const catchable = view.catchablePlayerIds.includes(opp.id);
            const emote = recentEmotes.find((e) => e.playerId === opp.id);

            return (
              <div
                key={opp.id}
                ref={(el) => {
                  oppRefs.current[opp.id] = el;
                }}
                className={`relative flex flex-col items-center shrink-0 min-w-[68px] sm:min-w-[82px] md:min-w-[94px] transition-transform duration-200 ${
                  justThrew ? 'scale-110 z-20' : isTurn || isTarget ? 'scale-105' : ''
                } ${opp.finishedOrder !== null ? 'opacity-50' : ''}`}
              >
                {justThrew && (
                  <div
                    className="pointer-events-none absolute -inset-1.5 rounded-2xl border-2 border-[#34D8FF] bg-[#34D8FF]/12 shadow-[0_0_22px_rgba(52,216,255,0.65)] animate-pulse"
                    aria-hidden="true"
                  />
                )}

                {emote && (
                  <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-lg bg-[#FFD426] text-[#16092B] text-[10px] font-display font-extrabold whitespace-nowrap z-30 border-2 border-[#16092B]">
                    {emote.label}
                  </div>
                )}

                <CharacterAvatar
                  avatarId={opp.avatarId}
                  color={opp.avatarColor}
                  size={44}
                  frozen={opp.frozenTurns > 0}
                  ghost={opp.ghostProtected}
                  bombTicks={bomb?.turnsLeft}
                  activeTurn={isTurn || isTarget || justThrew}
                  isCrown={opp.isHost}
                  timerPct={isTurn || isTarget ? timerPct : undefined}
                  remainingSec={isTurn || isTarget ? remainingSec : undefined}
                />

                <div className="mt-1 text-[11px] font-display font-bold text-white max-w-[76px] truncate leading-tight drop-shadow-[0_1px_0_#120821]">
                  {opp.nickname}
                </div>

                <div className="mt-0.5 px-2.5 py-0.5 rounded-full bg-[#120821]/92 border border-[#7C3AED] text-[10px] font-mono font-bold text-white tabular-nums leading-none flex items-center gap-1">
                  <span>{opp.finishedOrder !== null ? `#${opp.finishedOrder}` : `${opp.handCount} Cards`}</span>
                  {opp.teamId !== null && (
                    <span style={{ color: opp.teamId === 0 ? '#38BDF8' : '#FF477E' }}>
                      T{opp.teamId + 1}
                    </span>
                  )}
                </div>

                {justThrew ? (
                  <span className="mt-1 px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#67E8F9] to-[#0284C7] text-[#082F49] text-[9px] font-display font-extrabold tracking-wide leading-none shadow-[0_0_10px_rgba(52,216,255,0.7)]">
                    PLAYED!
                  </span>
                ) : (isTurn || isTarget) && (
                  <span className="mt-1 px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#FFE659] to-[#F59E0B] text-[#16092B] text-[9px] font-display font-extrabold tracking-wide leading-none">
                    {isTarget ? 'TARGET' : 'TURN'}
                  </span>
                )}

                {catchable && (
                  <button
                    type="button"
                    onClick={() => onCatchChaos(opp.id)}
                    className="tactile-btn absolute -top-2 inset-x-0 h-7 px-2 rounded-full bg-[#FF477E] text-white border-2 border-white font-display font-extrabold text-[10px] shadow-[0_3px_0_#881337] cursor-pointer z-20"
                  >
                    CATCH!
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label="Toggle sound"
          className="tactile-btn h-11 w-11 rounded-2xl bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#241046] border-2 border-[#D8B4FE] shadow-[0_4px_0_#120821,0_0_14px_rgba(168,85,247,0.35)] flex items-center justify-center text-white hover:border-[#FFD426] hover:text-[#FFD426] shrink-0 cursor-pointer"
        >
          {settings.sfxVolume > 0 ? <Volume2 className="w-5 h-5 stroke-[2.4]" /> : <VolumeX className="w-5 h-5 text-[#FF477E] stroke-[2.4]" />}
        </button>
      </header>

      {/* Non-blocking dramatic event announcement banner */}
      {bannerEvId && view.lastEvent && (
        <div
          key={bannerEvId}
          className="animate-banner-drop fixed top-[116px] sm:top-[128px] left-1/2 z-40 pointer-events-none px-4 py-2 rounded-2xl bg-[#16092B]/95 border-2 border-[#FFD426] shadow-[0_6px_0_rgba(0,0,0,0.45)] text-center max-w-[90vw]"
        >
          <div className="font-display font-extrabold text-xs sm:text-sm text-[#FFD426] leading-tight">
            {view.lastEvent.label}
          </div>
          {view.lastEvent.quip && (
            <div className="text-[11px] font-semibold text-white/85">
              {view.lastEvent.quip}
            </div>
          )}
        </div>
      )}

      {/* CENTER PLAYABLE TABLE */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 gap-3 min-h-0">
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
          className="relative flex items-center justify-center gap-7 sm:gap-12 py-4 px-4"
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
        <div className="relative z-10 flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#16092B]/90 border-2 border-[#8B5CF6] text-xs sm:text-sm font-display font-extrabold">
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
      </main>

      {/* BOTTOM PLAYER DOCK: Self profile (with timer ring) + Sort + CALL CHAOS! + Emote */}
      <footer className="relative z-20 w-full safe-bottom pt-2 bg-gradient-to-t from-[#0E091A]/95 via-[#0E091A]/85 to-transparent">
        {/* Controls row: roomy 44px-class mobile buttons, single sleek row on tablet/desktop */}
        <div className="max-w-5xl mx-auto px-3 sm:px-6 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 mb-1">
          {/* Left: Self avatar with integrated countdown timer ring + comfortable sort pills */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {selfPlayer && (
              <div className="flex items-center gap-2">
                <CharacterAvatar
                  avatarId={selfPlayer.avatarId}
                  color={selfPlayer.avatarColor}
                  size={42}
                  frozen={selfPlayer.frozenTurns > 0}
                  ghost={selfPlayer.ghostProtected}
                  bombTicks={activeBombSelf?.turnsLeft}
                  activeTurn={isMyTurn || isReactionTarget}
                  isCrown={selfPlayer.isHost}
                  timerPct={isMyTurn || isReactionTarget ? timerPct : undefined}
                  remainingSec={isMyTurn || isReactionTarget ? remainingSec : undefined}
                />
                <div className="hidden md:flex flex-col leading-tight">
                  <span className="font-display font-bold text-xs text-white max-w-[96px] truncate">
                    {selfPlayer.nickname}
                  </span>
                  <span className="text-[11px] font-mono text-[#FFD426] tabular-nums">
                    {view.myHand.length} Cards
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-1 bg-[#16092B]/92 p-1 rounded-2xl border-2 border-[#7C3AED] shadow-[0_3px_0_#0B0417] shrink-0">
              {(['color', 'number', 'power'] as SortMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    sound.select();
                    setSortMode(m);
                  }}
                  className={`h-9 px-3 sm:px-3.5 rounded-xl text-xs font-display font-extrabold capitalize whitespace-nowrap cursor-pointer transition-colors ${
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

          {/* Center hexagonal CALL CHAOS! button + comfortable action helpers */}
          <div className="flex items-center gap-2 shrink-0 ml-auto sm:ml-0">
            {activeBombSelf && (
              <span className="h-9 px-3 flex items-center rounded-full bg-[#FF477E] text-white font-mono text-xs font-bold border-2 border-white whitespace-nowrap">
                BOMB: {activeBombSelf.turnsLeft}
              </span>
            )}

            {isMyTurn && view.pendingDrawCardId && (
              <button
                type="button"
                onClick={() => {
                  sound.select();
                  onPassAfterDraw();
                }}
                className="tactile-btn h-11 px-5 rounded-full bg-gradient-to-b from-[#2E1A5C] to-[#170C33] text-white border-2 border-[#38BDF8] shadow-[0_3px_0_#0C4A6E] font-display font-extrabold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
              >
                Pass
              </button>
            )}

            {selectedCard && (
              <button
                type="button"
                onClick={() => initiateCardPlay(selectedCard)}
                className="tactile-btn btn-gloss-cyan h-11 px-4 sm:px-5 rounded-full font-display font-extrabold italic text-xs sm:text-sm whitespace-nowrap cursor-pointer"
              >
                PLAY {CARD_META[selectedCard.kind].shortLabel}
              </button>
            )}

            <button
              type="button"
              onClick={onCallChaos}
              disabled={!view.canCallChaos}
              className={`tactile-btn h-11 sm:h-12 px-5 sm:px-8 font-display font-extrabold italic text-xs sm:text-base tracking-wide whitespace-nowrap shrink-0 cursor-pointer ${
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
                className="tactile-btn h-11 w-11 rounded-full bg-gradient-to-b from-[#A855F7] to-[#581C87] border-2 border-[#E9D5FF] shadow-[0_4px_0_#120821] flex items-center justify-center text-white cursor-pointer"
              >
                <Smile className="w-5 h-5" />
              </button>
              {showEmotes && (
                <div className="absolute bottom-14 right-0 p-2.5 rounded-2xl bg-[#16092B] border-2 border-[#A855F7] shadow-2xl grid grid-cols-2 gap-2 w-44 z-40 animate-modal-pop">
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

        {/* Curved scrollable player hand fan with grounded contact shadow */}
        <div
          ref={selfHandRef}
          className="relative w-full overflow-x-auto no-scrollbar px-4 pt-5 sm:pt-6 pb-3"
          style={{ WebkitOverflowScrolling: 'touch', perspective: '900px' }}
        >
          <div
            className="pointer-events-none absolute inset-x-10 bottom-1 h-6 rounded-full bg-black/75 blur-xl"
            aria-hidden="true"
          />
          <div className="relative z-10 flex items-end justify-start sm:justify-center min-w-max mx-auto px-2 sm:px-4">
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
      </footer>

      {/* Upgraded Power-Themed Color & Target Picker Popup */}
      {pickerCard && (() => {
        const pt = getPowerTheme(pickerCard.kind);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-md p-4 safe-top safe-bottom"
            onClick={() => setPickerCard(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-modal-pop relative w-full max-w-md panel-arcade rounded-[2rem] border-[3px] p-5 sm:p-6 space-y-5 overflow-hidden"
              style={{
                borderColor: pt.border,
                boxShadow: `0 12px 0 #0B0417, 0 0 46px ${pt.glow}`,
              }}
            >
              {/* Power-themed glowing top aura */}
              <div
                className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full blur-3xl opacity-50"
                style={{ background: pt.headerBg }}
                aria-hidden="true"
              />

              {/* Header with real played card preview */}
              <div className="relative flex items-center gap-4">
                <div className="shrink-0 -rotate-3 drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
                  <PlayingCard
                    card={pickerCard}
                    size="sm"
                    colorblindPatterns={settings.colorblindPatterns}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <span
                    className="inline-block px-2.5 py-0.5 rounded-full font-display font-extrabold text-[10px] tracking-wider uppercase mb-1 shadow-[0_2px_0_rgba(0,0,0,0.45)]"
                    style={{ background: pt.badgeGrad, color: pt.badgeInk }}
                  >
                    {pt.actionTag}
                  </span>
                  <h2 className="font-display font-extrabold italic text-xl sm:text-2xl text-white leading-tight truncate">
                    {CARD_META[pickerCard.kind].name}
                  </h2>
                  <p className="mt-1 text-xs text-[#E9D5FF]/85 leading-snug">
                    {CARD_META[pickerCard.kind].description}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Cancel card"
                  onClick={() => {
                    sound.select();
                    setPickerCard(null);
                  }}
                  className="tactile-btn self-start h-10 w-10 rounded-xl bg-[#100821] border-2 hover:brightness-125 flex items-center justify-center text-white cursor-pointer shrink-0 shadow-[0_3px_0_#090412]"
                  style={{ borderColor: pt.border }}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {CARD_META[pickerCard.kind].needsColor && (
                <div className="relative space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span
                      className="text-xs font-display font-extrabold tracking-wider uppercase"
                      style={{ color: pt.accent }}
                    >
                      Pick Active Element
                    </span>
                    <span className="text-[11px] font-semibold text-[#C4B5FD]/80">
                      Tap to activate
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {PLAYABLE_COLORS.map((c) => {
                      const meta = COLOR_META[c];
                      const active = chosenColor === c;
                      const theme =
                        c === 'red'
                          ? {
                              grad: 'linear-gradient(145deg, #FF6B4A 0%, #DC2626 52%, #7F1D1D 100%)',
                              lip: '#450A0A',
                              rim: '#FECACA',
                              glow: 'rgba(255, 87, 51, 0.55)',
                              sub: 'FIRE SUIT',
                            }
                          : c === 'blue'
                            ? {
                                grad: 'linear-gradient(145deg, #67E8F9 0%, #0284C7 52%, #0C4A6E 100%)',
                                lip: '#082F49',
                                rim: '#BAE6FD',
                                glow: 'rgba(56, 189, 248, 0.55)',
                                sub: 'ICE SUIT',
                              }
                            : c === 'green'
                              ? {
                                  grad: 'linear-gradient(145deg, #BEF264 0%, #16A34A 52%, #052E16 100%)',
                                  lip: '#052E16',
                                  rim: '#D9F99D',
                                  glow: 'rgba(132, 204, 22, 0.52)',
                                  sub: 'TOXIC SUIT',
                                }
                              : {
                                  grad: 'linear-gradient(145deg, #FFF57A 0%, #F59E0B 56%, #92400E 100%)',
                                  lip: '#451A03',
                                  rim: '#FEF9C3',
                                  glow: 'rgba(255, 212, 38, 0.62)',
                                  sub: 'ELECTRIC SUIT',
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
                            } else if (!CARD_META[pickerCard.kind].needsTarget || eligibleTargets.length <= 1) {
                              onPlayCard({
                                cardId: pickerCard.id,
                                chosenColor: c,
                                targetPlayerId: eligibleTargets[0]?.id,
                              });
                              setPickerCard(null);
                            } else {
                              setChosenColor(c);
                            }
                          }}
                          className={`tactile-btn relative min-h-[94px] sm:min-h-[104px] p-3 rounded-2xl border-[3px] flex flex-col items-center justify-center gap-1.5 cursor-pointer overflow-hidden ${
                            active ? 'ring-[3px] ring-[#FFF7B2] scale-[1.03]' : ''
                          }`}
                          style={{
                            background: theme.grad,
                            borderColor: active ? '#FFFFFF' : theme.rim,
                            boxShadow: `0 5px 0 ${theme.lip}, 0 0 22px ${theme.glow}, inset 0 2px 0 rgba(255,255,255,0.58)`,
                          }}
                        >
                          <div
                            className="absolute inset-0 pointer-events-none card-25d-sheen opacity-70"
                            aria-hidden="true"
                          />
                          {active && (
                            <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white text-[#16092B] flex items-center justify-center shadow">
                              <Check className="w-3.5 h-3.5 stroke-[3.2]" />
                            </span>
                          )}
                          <CardFamilyMedallion color={c} size={38} className="relative z-10" />
                          <span
                            className="relative z-10 font-display font-extrabold italic text-base sm:text-lg tracking-wide drop-shadow-[0_2px_0_rgba(0,0,0,0.45)]"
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

              {CARD_META[pickerCard.kind].needsTarget && eligibleTargets.length > 0 && (
                <div className="relative space-y-2.5 pt-2 border-t border-white/15">
                  <span
                    className="block text-xs font-display font-extrabold tracking-wider uppercase"
                    style={{ color: pt.accent }}
                  >
                    Choose Target Opponent
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                        className="tactile-btn min-h-[68px] p-2.5 rounded-2xl bg-gradient-to-b from-[#2A1752] to-[#120821] border-2 hover:brightness-115 flex items-center gap-2.5 text-left cursor-pointer"
                        style={{
                          borderColor: pt.border,
                          boxShadow: `0 4px 0 #0B0417, 0 0 14px ${pt.glow}55`,
                        }}
                      >
                        <CharacterAvatar avatarId={opp.avatarId} color={opp.avatarColor} size={42} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-display font-extrabold text-white truncate">
                            {opp.nickname}
                          </div>
                          <div className="text-[11px] font-mono font-bold text-[#E9D5FF]/85 tabular-nums">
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

              <button
                type="button"
                onClick={() => {
                  sound.select();
                  setPickerCard(null);
                }}
                className="relative tactile-btn w-full h-11 rounded-full bg-[#120821] border-2 text-xs font-display font-extrabold tracking-wider uppercase text-white/85 hover:text-white cursor-pointer"
                style={{ borderColor: `${pt.border}88` }}
              >
                Cancel
              </button>
            </div>
          </div>
        );
      })()}

      {/* Power-Themed Card Inspector Modal */}
      {inspectedCard && (() => {
        const pt = getPowerTheme(inspectedCard.kind);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-md p-4 safe-top safe-bottom"
            onClick={() => setInspectedCard(null)}
          >
            <div
              className="animate-modal-pop relative w-full max-w-xs panel-arcade rounded-3xl border-[3px] p-6 flex flex-col items-center text-center gap-3.5 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              style={{
                borderColor: pt.border,
                boxShadow: `0 10px 0 #0B0417, 0 0 38px ${pt.glow}`,
              }}
            >
              <div
                className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-32 rounded-full blur-3xl opacity-45"
                style={{ background: pt.headerBg }}
                aria-hidden="true"
              />
              <span
                className="relative px-3 py-0.5 rounded-full font-display font-extrabold text-[10px] tracking-wider uppercase shadow"
                style={{ background: pt.badgeGrad, color: pt.badgeInk }}
              >
                {pt.actionTag}
              </span>
              <div className="relative">
                <PlayingCard card={inspectedCard} size="lg" colorblindPatterns={settings.colorblindPatterns} />
              </div>
              <div className="relative flex items-center gap-1.5 font-display font-extrabold italic text-xl text-white">
                <Info className="w-5 h-5" style={{ color: pt.accent }} />
                <span>{CARD_META[inspectedCard.kind].name}</span>
              </div>
              <p className="relative text-sm text-[#E9D5FF]/90 leading-relaxed">
                {CARD_META[inspectedCard.kind].description}
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.select();
                  setInspectedCard(null);
                }}
                className="relative tactile-btn w-full h-12 rounded-full font-display font-extrabold italic text-base tracking-wide border-2 border-white/60 cursor-pointer"
                style={{
                  background: pt.btnGrad,
                  color: pt.btnInk,
                  boxShadow: `0 4px 0 ${pt.btnLip}, 0 0 18px ${pt.glow}`,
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
              '--fly-ry': f.startY > 0 ? '-14deg' : '16deg',
            } as React.CSSProperties;

            return (
              <div key={f.id}>
                {f.kind === 'throw' && f.card && (
                  <div
                    className="animate-card-trail blur-[1.5px]"
                    style={{ ...styleVars, animationDelay: `${f.delayMs + 42}ms` }}
                  >
                    <PlayingCard
                      card={f.card}
                      size="lg"
                      colorblindPatterns={settings.colorblindPatterns}
                    />
                  </div>
                )}
                <div
                  className={f.kind === 'throw' ? 'animate-card-throw' : 'animate-card-draw'}
                  style={styleVars}
                >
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
            );
          })}
        </div>
      )}
    </div>
  );
}
