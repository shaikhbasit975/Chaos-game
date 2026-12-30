/**
 * The game table. Everything has a reserved rectangle computed from the stage
 * size (seats, piles, status line, hand, corner controls), so nothing overlaps.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUpDown, Maximize2, Trophy, Megaphone, RotateCcw, RotateCw, Smile, Volume2, VolumeX, X } from 'lucide-react';
import { CrownSpin, Element3D } from '../components/Art3D';
import { CardFan } from '../components/CardFan';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { PlayerTile } from '../components/PlayerTile';
import { Scoreboard } from '../components/Scoreboard';
import { LastCardFinale } from '../fx/LastCardFinale';
import type { Scores } from '../utils/score';
import { TableScene, TurnArrows } from '../components/TableScene';
import { CARD_SIZE, CardBackView, CardFamilyMedallion, PlayingCard } from '../components/PlayingCard';
import { useStage } from '../components/Stage';
import { GameButton, IconButton } from '../components/ui';
import { CARD_META, COLOR_META, PLAYABLE_COLORS, QUICK_EMOTES } from '../engine/deckConfig';
import type {
  CardBackId, ClientGameView, GameCard, GameSettings, PlayableColor, PublicPlayerView, QuickEmoteEvent,
} from '../engine/types';
import { burst, celebrate, floatText, flyCard, type Point } from '../fx/effects';
import { PowerFx, toPowerItem, type PowerItem, type Rect } from '../fx/PowerFx';
import { sound } from '../utils/sound';
import { buildSeatFxUpdates, getPowerTheme, type SeatPowerFx } from './arenaTheme';

interface Props {
  view: ClientGameView;
  cardBack: CardBackId;
  settings: GameSettings;
  muted: boolean;
  recentEmotes: QuickEmoteEvent[];
  onPlayCard: (p: { cardId: string; chosenColor?: PlayableColor; targetPlayerId?: string }) => void;
  onDrawCard: () => void;
  onPassAfterDraw: () => void;
  onRespondAttack: (p: { response: 'accept' | 'stack' | 'shield' | 'mirror' | 'ghost'; cardId?: string; chosenColor?: PlayableColor }) => void;
  onCallChaos: () => void;
  onCatchChaos: (targetId: string) => void;
  onSendEmote: (emoteId: string) => void;
  onToggleMute: () => void;
  onExit: () => void;
  scores: Scores;
}

type SortMode = 'color' | 'number' | 'power';
const COLOR_ORDER: Record<string, number> = { red: 0, blue: 1, green: 2, yellow: 3, wild: 4 };
const SEAT_W = 128;
const SEAT_H = 118; // portrait, name, card fan
const HAND_CARD = CARD_SIZE.md;
const SIDE_ZONE = 150; // width reserved for bottom corner controls

const TOP_SEAT_W = SEAT_W + 116; // portrait beside the fan

/** A round table seen from the front; the piles sit in its middle. */
export function tableGeometry(w: number, h: number) {
  const cx = w / 2;
  const cy = Math.round(h * 0.5);
  const rx = Math.min(w * 0.43, h * 0.98);
  const ry = Math.min(h * 0.42, rx * 0.62);
  const pileY = Math.round(Math.min(cy - 8, h - 232));
  const pile = Math.max(0.86, Math.min(1.15, (pileY - 82) / 74, h / 440));
  return { cx, cy, rx, ry, pileY, pile };
}

interface Seat { x: number; y: number; wide: boolean }

/** Up to three opponents, clockwise from me: left, top, right. */
export function seatPositions(n: number, w: number, h: number): Seat[] {
  const { cx, rx, pileY } = tableGeometry(w, h);
  const sideX = Math.max(8, cx - rx - 20);
  const left = { x: sideX, y: pileY - SEAT_H / 2, wide: false };
  const top = { x: cx - SEAT_W / 2, y: 4, wide: true };
  const right = { x: w - sideX - SEAT_W, y: pileY - SEAT_H / 2, wide: false };
  return n <= 1 ? [top] : n === 2 ? [left, right] : [left, top, right];
}

/** Cards sit on a gentle arc, like a hand held in front of you. */
export function handLayout(count: number, w: number, h: number) {
  const avail = w - SIDE_ZONE * 2;
  const step = count > 1 ? Math.min(HAND_CARD.w - 14, (avail - HAND_CARD.w) / (count - 1)) : 0;
  const x0 = (w - HAND_CARD.w - step * Math.max(0, count - 1)) / 2;
  const spread = Math.min(1, (count - 1) / 5);
  const at = (i: number) => {
    const t = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
    return { x: x0 + i * step, y: h - HAND_CARD.h - 16 + t * t * 12 * spread, rot: t * 8 * spread };
  };
  return { step, at };
}

export function ArenaScreen(props: Props) {
  const { view, cardBack, settings, recentEmotes, muted } = props;
  const { w, h } = useStage();
  const calm = settings.reducedMotion;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('color');
  const [pickerCard, setPickerCard] = useState<GameCard | null>(null);
  const [chosenColor, setChosenColor] = useState<PlayableColor | null>(null);
  const [inspected, setInspected] = useState<GameCard | null>(null);
  const [showEmotes, setShowEmotes] = useState(false);
  const [showScores, setShowScores] = useState(false);
  const [finale, setFinale] = useState(false);
  const [seatFx, setSeatFx] = useState<Record<string, SeatPowerFx>>({});
  const [landedTop, setLandedTop] = useState<GameCard>(view.topCard);
  const [incoming, setIncoming] = useState<Set<string>>(new Set());
  const [shake, setShake] = useState(0);
  const [powers, setPowers] = useState<PowerItem[]>([]);
  const seenEvents = useRef<{ match: string; ids: Set<string> } | null>(null);

  const layer = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const prev = useRef<{ id: string; topId: string; hand: string[]; counts: Record<string, number>; turn: string } | null>(null);
  const handPos = useRef<Map<string, Point>>(new Map());
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const self = view.players.find((p) => p.id === view.selfId);
  const selfIndex = view.players.findIndex((p) => p.id === view.selfId);
  // opponents in turn order starting after me
  const opponents = useMemo(
    () => [...view.players.slice(selfIndex + 1), ...view.players.slice(0, selfIndex)],
    [view.players, selfIndex],
  );
  const seats = seatPositions(opponents.length, w, h);

  const finished = view.phase === 'finished';
  const isMyTurn = !finished && view.currentTurnPlayerId === view.selfId && !view.pendingAttack;
  const isTarget = !finished && view.pendingAttack?.targetPlayerId === view.selfId;
  const legal = useMemo(() => new Set(isTarget ? view.reactionCardIds : view.legalCardIds), [isTarget, view.reactionCardIds, view.legalCardIds]);
  const mustDraw = isMyTurn && !view.pendingDrawCardId && view.legalCardIds.length === 0;
  const canDraw = isMyTurn && !view.pendingDrawCardId;

  const sorted = useMemo(() => {
    const rank = (c: GameCard) => (CARD_META[c.kind].category === 'power' ? 0 : CARD_META[c.kind].category === 'basic_action' ? 1 : 2);
    return [...view.myHand].sort((a, b) => {
      const col = (COLOR_ORDER[a.color] ?? 5) - (COLOR_ORDER[b.color] ?? 5);
      const num = (a.value ?? 99) - (b.value ?? 99);
      if (sortMode === 'number') return num || col;
      if (sortMode === 'power') return rank(a) - rank(b) || col;
      return col || num || a.kind.localeCompare(b.kind);
    });
  }, [view.myHand, sortMode]);

  const hand = handLayout(sorted.length, w, h);
  const cardPoint = (i: number): Point => {
    const c = hand.at(i);
    return { x: c.x + HAND_CARD.w / 2, y: c.y + HAND_CARD.h / 2, rot: c.rot, scale: HAND_CARD.w / CARD_SIZE.lg.w };
  };

  const { cx, cy, rx, ry, pileY, pile } = tableGeometry(w, h);
  const drawPt = { x: cx - 148 * pile, y: pileY, scale: pile };
  const discardPt = { x: cx, y: pileY, scale: pile };
  const rectAt = (s: Seat) => ({ x: s.x, y: s.y, w: s.wide ? TOP_SEAT_W : SEAT_W, h: s.wide ? 80 : SEAT_H });
  const seatPoint = (id: string): Point => {
    if (id === view.selfId) return { x: cx, y: h - 56, scale: 0.6 };
    const s = seats[opponents.findIndex((o) => o.id === id)];
    return s ? { x: s.wide ? s.x + SEAT_W + 50 : s.x + SEAT_W / 2, y: s.wide ? s.y + 32 : s.y + 98, scale: 0.3 } : { x: cx, y: 30, scale: 0.34 };
  };

  /* ---------- turn every state change into motion ---------- */
  useLayoutEffect(() => {
    const counts: Record<string, number> = {};
    opponents.forEach((o) => (counts[o.id] = o.handCount));
    const ids = view.myHand.map((c) => c.id);
    const before = prev.current;
    prev.current = { id: view.id, topId: view.topCard.id, hand: ids, counts, turn: view.currentTurnPlayerId };
    const fx = layer.current;
    const fresh = !before || before.id !== view.id;
    if (!fx || calm) {
      setLandedTop(view.topCard);
      setIncoming(new Set());
      return;
    }

    const reveal = (id: string) =>
      setIncoming((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });

    if (fresh) {
      // opening deal (skipped when rejoining a match already in progress)
      setLandedTop(view.topCard);
      if (view.turnCount > 1) return;
      setIncoming(new Set(ids));
      sound.shuffle();
      const order = [view.selfId, ...opponents.map((o) => o.id)];
      const rounds = Math.min(10, view.settings.startingCards);
      const gap = Math.min(70, 1500 / (rounds * order.length));
      let n = 0;
      for (let r = 0; r < rounds; r++) {
        for (const pid of order) {
          const delay = 120 + n++ * gap;
          if (pid === view.selfId) {
            const card = sorted[r];
            if (!card) continue;
            flyCard({
              layer: fx, from: drawPt, to: cardPoint(r), card, flip: true, delay, lift: 40, duration: 520,
              onDone: () => {
                reveal(card.id);
                sound.drawCard();
              },
            });
          } else {
            flyCard({ layer: fx, from: drawPt, to: { ...seatPoint(pid), rot: 180 }, delay, lift: 30, duration: 440 });
          }
        }
      }
      return;
    }

    if (view.topCard.id !== before.topId) {
      const fromSelf = before.hand.includes(view.topCard.id);
      const shrunk = opponents.find((o) => o.handCount < (before.counts[o.id] ?? o.handCount));
      const actor = fromSelf ? view.selfId : (view.lastEvent?.actorId ?? shrunk?.id ?? before.turn);
      const card = view.topCard;
      const color = COLOR_META[view.activeColor].bg;
      const special = card.kind !== 'number';
      flyCard({
        layer: fx,
        from: (fromSelf && handPos.current.get(card.id)) || seatPoint(actor),
        to: { ...discardPt, rot: 4 },
        card,
        lift: special ? 120 : 80,
        spin: special ? (fromSelf ? 360 : -360) : 0,
        duration: special ? 620 : 440,
        onDone: () => {
          setLandedTop(card);
          sound.slam();
          sound.vibrate(special ? [30, 20, 40] : 18);
          const glow = special ? getPowerTheme(card.kind).accent : color;
          burst(fx, discardPt.x, discardPt.y, glow, special ? 1.6 : 1);
          if (special) setShake((k) => k + 1);
        },
      });
    }

    // drawn cards (mine flip face-up into their exact slot)
    const added = sorted.filter((c) => !before.hand.includes(c.id));
    if (added.length) {
      const shown = added.slice(0, 8);
      setIncoming((s) => new Set([...s, ...shown.map((c) => c.id)]));
      const gapX = Math.min(100, 420 / shown.length);
      floatText(fx, drawPt.x, drawPt.y - 40, `+${added.length}`);
      shown.forEach((card, i) => {
        flyCard({
          layer: fx, from: drawPt, to: cardPoint(sorted.indexOf(card)), card, flip: true,
          showcase: { x: cx + (i - (shown.length - 1) / 2) * gapX, y: cy - 10, scale: shown.length > 4 ? 1.05 : 1.45, rot: (i - (shown.length - 1) / 2) * 4 },
          delay: i * 110, duration: 1050,
          onDone: () => {
            reveal(card.id);
            sound.drawCard();
            const at = cardPoint(sorted.indexOf(card));
            burst(fx, at.x, at.y - 30, '#FFD426', 0.55);
          },
        });
      });
    }
    for (const o of opponents) {
      const diff = o.handCount - (before.counts[o.id] ?? o.handCount);
      if (diff > 0) {
        const at = seatPoint(o.id);
        floatText(fx, at.x, at.y - 8, `+${diff}`, 420);
      }
      for (let i = 0; i < Math.min(6, diff); i++) {
        flyCard({ layer: fx, from: drawPt, to: { ...seatPoint(o.id), rot: 200 }, delay: i * 110, duration: 560, lift: 60 });
      }
    }
  }, [view.id, view.topCard.id, view.myHand, view.players]);

  // remember where each card sits, so a throw starts from the exact spot
  useEffect(() => {
    const map = new Map<string, Point>();
    sorted.forEach((c, i) => map.set(c.id, cardPoint(i)));
    handPos.current = map;
  });

  // power effects shown inside the affected player's seat
  useEffect(() => {
    const ev = view.lastEvent;
    if (!ev || ev.label.toLowerCase().startsWith('match started')) return;
    const ids = view.players.filter((p) => p.finishedOrder === null).map((p) => p.id);
    for (const u of buildSeatFxUpdates(ev, ids)) {
      setSeatFx((m) => ({ ...m, [u.playerId]: u.fx }));
      later(() => {
        setSeatFx((m) => {
          if (m[u.playerId] !== u.fx) return m;
          const copy = { ...m };
          delete copy[u.playerId];
          return copy;
        });
      }, 2600);
    }
  }, [view.lastEvent?.id]);

  // every new power event becomes a full animation (several can arrive in one update)
  useEffect(() => {
    const seen = seenEvents.current;
    if (!seen || seen.match !== view.id) {
      seenEvents.current = { match: view.id, ids: new Set(view.log.map((e) => e.id)) };
      return;
    }
    const added = view.log.filter((e) => !seen.ids.has(e.id));
    added.forEach((e) => seen.ids.add(e.id));
    const items = added.map(toPowerItem).filter((x): x is PowerItem => x !== null);
    if (!items.length) return;
    setPowers((p) => [...p, ...items].slice(-4));
    later(() => setPowers((p) => p.filter((x) => !items.includes(x))), 2300);
    if (items.some((x) => x.kind === 'boom' || x.kind === 'fire' || x.kind === 'king')) setShake((k) => k + 1);
    const fx = layer.current;
    if (!fx || calm) return;
    // cards physically moving between players
    const move = (from: Point, to: Point, delay: number) => flyCard({ layer: fx, from, to: { ...to, rot: 360 }, delay, lift: 60, duration: 700 });
    const alive = view.players.filter((p) => p.finishedOrder === null).map((p) => p.id);
    const middle: Point = { x: cx, y: pileY, scale: 0.5 };
    for (const item of items) {
      const { actorId: a, targetId: t } = item;
      if (item.kind === 'steal' && a && t) for (let i = 0; i < 2; i++) move(seatPoint(t), seatPoint(a), 150 + i * 140);
      if (item.kind === 'swap' && a && t) for (let i = 0; i < 4; i++) {
        move(seatPoint(a), seatPoint(t), i * 110);
        move(seatPoint(t), seatPoint(a), i * 110 + 60);
      }
      if (item.kind === 'magnet' && a) alive.filter((id) => id !== a).forEach((id, i) => move(seatPoint(id), seatPoint(a), 120 + i * 90));
      if (item.kind === 'tornado' || item.kind === 'equalizer') alive.forEach((id, i) => {
        move(seatPoint(id), middle, i * 80);
        move(middle, seatPoint(alive[(i + 1) % alive.length]), 700 + i * 80);
      });
    }
  }, [view.id, view.log]);

  const rectOf = (id: string): Rect | null => {
    if (id === view.selfId) return { x: cx - 120, y: h - 116, w: 240, h: 108 };
    const p = seats[opponents.findIndex((o) => o.id === id)];
    return p ? rectAt(p) : null;
  };

  // winning moment: let the last card land first, so nothing flies across the victory screen
  const [showWin, setShowWin] = useState(false);
  const revealWin = () => {
    setFinale(false);
    setShowWin(true);
    setPowers([]);
    if (layer.current && !calm) {
      layer.current.replaceChildren();
      celebrate(layer.current, w, h);
    }
  };
  useEffect(() => {
    if (!finished) {
      setFinale(false);
      return setShowWin(false);
    }
    // a short beat, then the camera takes over
    const id = window.setTimeout(() => {
      if (calm) return revealWin();
      setSelectedId(null);
      setPickerCard(null);
      setInspected(null);
      setShowScores(false);
      setPowers([]);
      layer.current?.replaceChildren();
      setFinale(true);
    }, calm ? 0 : 250);
    return () => clearTimeout(id);
  }, [finished]);

  // shake without remounting anything
  useEffect(() => {
    const el = table.current;
    if (!el || !shake || calm) return;
    el.classList.remove('fx-shake');
    void el.offsetWidth;
    el.classList.add('fx-shake');
  }, [shake]);

  const clock = { startedAt: view.turnStartedAt, seconds: view.turnDurationSec };
  // warning ticks for the last five seconds of my turn
  useEffect(() => {
    if (!isMyTurn && !isTarget) return;
    const end = view.turnStartedAt + view.turnDurationSec * 1000;
    const ids = [5, 4, 3, 2, 1]
      .filter((s) => end - s * 1000 > Date.now())
      .map((s) => window.setTimeout(() => sound.tick(s <= 2), end - s * 1000 - Date.now()));
    return () => ids.forEach(clearTimeout);
  }, [view.turnStartedAt, view.turnDurationSec, isMyTurn, isTarget]);

  useEffect(() => {
    if (!isMyTurn && !isTarget) {
      setSelectedId(null);
      setPickerCard(null);
    }
  }, [isMyTurn, isTarget]);

  const targets = opponents.filter(
    (p) => p.finishedOrder === null && !(view.settings.mode === 'team' && self?.teamId !== null && p.teamId === self?.teamId),
  );

  const play = (card: GameCard) => {
    setSelectedId(null);
    if (isTarget) {
      if (card.kind === 'shield' || card.kind === 'mirror' || card.kind === 'ghost') {
        props.onRespondAttack({ response: card.kind, cardId: card.id });
      } else if (card.color === 'wild') {
        setPickerCard(card);
        setChosenColor(null);
      } else props.onRespondAttack({ response: 'stack', cardId: card.id });
      return;
    }
    const meta = CARD_META[card.kind];
    if (meta.needsColor || (meta.needsTarget && targets.length > 1)) {
      setPickerCard(card);
      setChosenColor(meta.needsColor ? null : view.activeColor);
      return;
    }
    props.onPlayCard({
      cardId: card.id,
      chosenColor: meta.needsColor ? view.activeColor : undefined,
      targetPlayerId: meta.needsTarget ? targets[0]?.id : undefined,
    });
  };

  const tap = (card: GameCard) => {
    if (!(isMyTurn || isTarget) || !legal.has(card.id)) {
      sound.invalid();
      setInspected(card);
      return;
    }
    // a tightly fanned hand lifts first so you can see what you are playing
    if (hand.step < 44 && selectedId !== card.id) {
      sound.select();
      setSelectedId(card.id);
      return;
    }
    play(card);
  };

  const pickColor = (c: PlayableColor) => {
    const card = pickerCard!;
    if (isTarget) props.onRespondAttack({ response: 'stack', cardId: card.id, chosenColor: c });
    else if (CARD_META[card.kind].needsTarget && targets.length > 1) return setChosenColor(c);
    else props.onPlayCard({ cardId: card.id, chosenColor: c, targetPlayerId: targets[0]?.id });
    setPickerCard(null);
  };

  const color = COLOR_META[view.activeColor];
  const currentName = view.players.find((p) => p.id === view.currentTurnPlayerId)?.nickname ?? '';
  const modifiers = [
    view.colorLockTurns > 0 && view.colorLockColor && `${COLOR_META[view.colorLockColor].name} lock`,
    view.doubleTroubleActive && '2× attack',
    view.silentRoundTurns > 0 && 'Silent',
    view.speedMadnessTurns > 0 && '5s speed',
  ].filter(Boolean).join(' · ');
  const status = finished ? 'Match over!'
    : isTarget ? (view.pendingAttack!.drawCount > 0 ? `+${view.pendingAttack!.drawCount} coming at you!` : `${CARD_META[view.pendingAttack!.kind].name} on you!`)
    : isMyTurn ? (view.pendingDrawCardId ? 'Play it or Pass' : mustDraw ? 'No match — draw!' : 'YOUR TURN')
    : `${currentName}'s turn`;

  const seat = (p: PublicPlayerView, i: number) => {
    const pos = seats[i];
    const fx = seatFx[p.id];
    const turn = !finished && (view.currentTurnPlayerId === p.id || view.pendingAttack?.targetPlayerId === p.id);
    const bomb = view.activeBombs.find((b) => b.holderId === p.id);
    const catchable = view.catchablePlayerIds.includes(p.id);
    const emote = recentEmotes.find((e) => e.playerId === p.id);
    return (
      <div key={p.id} data-zone="seat" className={`seat-wrap ${pos.wide ? 'seat-wide' : ''} ${p.finishedOrder !== null ? 'opacity-50' : ''}`} style={{ left: pos.x, top: pos.y }}>
        <div className="player">
          <PlayerTile
            avatarId={p.avatarId} size={58} crown={p.isHost} clock={turn ? clock : null}
            tint={p.frozenTurns > 0 ? 'rgba(120,210,255,.55)' : fx ? `${fx.border}66` : null}
            ghost={p.ghostProtected} bombTicks={bomb?.turnsLeft}
          />
          {fx ? (
            <div className="name-pill pop-in" style={{ background: fx.badgeBg, color: fx.badgeInk }}>{fx.badge}</div>
          ) : emote ? (
            <div className="name-pill pop-in !bg-[#FFD426] !text-[#2C080F]">{emote.label}</div>
          ) : (
            <div className="name-pill">
              <span className="truncate">{p.nickname}</span>
              {props.scores[p.id]?.wins ? <span className="text-[#FFD426]">🏆{props.scores[p.id].wins}</span> : null}
              <span className={`tag ${p.isBot ? 'tag-bot' : 'tag-player'}`}>{p.isBot ? 'BOT' : p.connected ? 'PLAYER' : 'OFF'}</span>
              {p.finishedOrder !== null && <span className="text-[#FFD426]">#{p.finishedOrder}</span>}
              {p.teamId !== null && <span style={{ color: p.teamId === 0 ? '#38BDF8' : '#FF8FB1' }}>T{p.teamId + 1}</span>}
            </div>
          )}
          {catchable && (
            <button type="button" onClick={() => props.onCatchChaos(p.id)} className="absolute inset-0 rounded-2xl bg-[#FF477E]/95 font-display font-extrabold text-sm pop-in z-20">
              CATCH!
            </button>
          )}
        </div>
        <CardFan count={p.handCount} cardBack={cardBack} />
        {p.frozenTurns > 0 && <div className="status-ice" />}
        {p.ghostProtected && <div className="status-bubble" />}
      </div>
    );
  };

  const selfFx = self ? seatFx[self.id] : undefined;
  const selfBomb = view.activeBombs.find((b) => b.holderId === view.selfId);
  const myEmote = recentEmotes.find((e) => e.playerId === view.selfId);

  return (
    <div ref={table} className="absolute inset-0">
      <TableScene w={w} h={h} cx={cx} cy={cy} rx={rx} ry={ry} />
      <TurnArrows x={discardPt.x} y={discardPt.y} color={color.bg} clockwise={view.direction === 1} />

      <IconButton label="Leave match" tone="dark" onClick={props.onExit} className="!absolute left-2 top-2">
        <ArrowLeft className="w-5 h-5" />
      </IconButton>
      <div className="absolute right-2 top-2 flex gap-2 z-30">
        <IconButton label="Sound on or off" tone="dark" onClick={props.onToggleMute}>
          {muted ? <VolumeX className="w-5 h-5 text-[#FF477E]" /> : <Volume2 className="w-5 h-5" />}
        </IconButton>
        <IconButton label="Fullscreen" tone="dark" onClick={() => {
          if (document.fullscreenElement) void document.exitFullscreen?.();
          else void document.documentElement.requestFullscreen?.().catch(() => {});
        }}>
          <Maximize2 className="w-5 h-5" />
        </IconButton>
        <IconButton label="Scoreboard" tone="dark" onClick={() => setShowScores(true)}>
          <Trophy className="w-5 h-5 text-[#FFD426]" />
        </IconButton>
        <IconButton label="Emotes" onClick={() => setShowEmotes((v) => !v)}>
          <Smile className="w-5 h-5" />
        </IconButton>
      </div>

      {opponents.map(seat)}

      {/* draw pile */}
      <button
        type="button" data-zone="draw" onClick={canDraw ? props.onDrawCard : undefined} disabled={!canDraw}
        aria-label={`Draw card, ${view.drawPileCount} left`}
        className={`absolute rounded-2xl ${mustDraw && !calm ? 'animate-draw-shake' : ''}`}
        style={{ left: drawPt.x - 48, top: drawPt.y - 70, scale: String(pile) }}
      >
        {[5, 4, 3, 2, 1].map((n) => (
          <span key={n} className="deck-layer" style={{ translate: `${n * 1.3}px ${n * 2.2}px` }} />
        ))}
        <div className="relative"><CardBackView cardBackId={cardBack} size="lg" /></div>
        {mustDraw && <span className="absolute -inset-2 rounded-3xl border-[3px] border-[#FFD426] shadow-[0_0_24px_#FFD426] animate-pulse" />}
        <span className={`absolute inset-x-1 bottom-1 rounded-lg py-0.5 text-[10px] font-display font-extrabold ${mustDraw ? 'bg-[#FFD426] text-[#2C080F]' : 'bg-black/80'}`}>
          {mustDraw ? <span className="flex items-center justify-center gap-0.5">TAP <ArrowDown className="w-3 h-3" /> DRAW</span> : `DRAW · ${view.drawPileCount}`}
        </span>
      </button>

      {/* discard pile */}
      <div data-zone="discard" className="absolute" style={{ left: discardPt.x - 48, top: discardPt.y - 70, scale: String(pile) }}>
        <div className="absolute inset-0 -rotate-[8deg] -translate-x-1 rounded-2xl bg-[#340C13] border-2 border-white/20" />
        <div className="absolute inset-0 rotate-[8deg] translate-x-1 rounded-2xl bg-[#2C080F] border-2" style={{ borderColor: color.bg }} />
        <div className="relative rotate-[4deg]">
          <PlayingCard card={landedTop} size="lg" colorblindPatterns={settings.colorblindPatterns} />
        </div>
      </div>

      {/* active colour, right of the pile */}
      <div data-zone="color" className="color-chip" style={{ left: cx + 118 * pile, top: pileY - 30, background: color.bg, color: color.ink }}>
        <b key={view.activeColor} className="pop-in">{color.name.toUpperCase()}</b>
        <small>{view.direction === 1 ? <RotateCw className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />} PLAY THIS</small>
      </div>

      {/* status line */}
      <div data-zone="status" className="absolute flex justify-center items-center gap-2 h-6" style={{ left: 150, right: 150, top: pileY + 61 * pile + 6 }}>
        <span key={status} className={`${isTarget ? 'alert-pulse' : 'pop-in'} px-3 h-6 leading-5 rounded-full border-2 bg-[#2C080F]/95 text-xs font-display font-extrabold whitespace-nowrap ${isTarget ? 'border-[#FF477E] text-[#FF7AA2]' : isMyTurn ? 'turn-pill' : 'border-[#FA5878] text-[#FFF0D5]'}`}>
          {status}{modifiers ? ` · ${modifiers}` : ''}
        </span>
        {isTarget && (
          <GameButton tone="red" className="h-6 px-3 text-[11px]" onClick={() => props.onRespondAttack({ response: 'accept' })}>Take Hit</GameButton>
        )}
      </div>

      {/* my hand */}
      {sorted.map((card, i) => {
        const playable = (isMyTurn || isTarget) && legal.has(card.id);
        const sel = selectedId === card.id;
        return (
          <div
            key={card.id} data-zone="hand" className={`hand-slot ${playable ? 'can-play' : ''}`}
            style={{
              transform: `translate3d(${hand.at(i).x}px, ${hand.at(i).y - (sel ? 22 : playable ? 12 : 0)}px, 0) rotate(${sel ? 0 : hand.at(i).rot}deg)`,
              zIndex: sel ? 40 : i + 1,
              visibility: incoming.has(card.id) ? 'hidden' : 'visible',
            }}
          >
            <PlayingCard
              card={card} size="md" playable={playable} selected={sel}
              dimmed={(isMyTurn || isTarget) && !playable}
              colorblindPatterns={settings.colorblindPatterns}
              onClick={() => tap(card)}
              onContextMenu={(e) => {
                e.preventDefault();
                setInspected(card);
              }}
            />
          </div>
        );
      })}

      {/* my corner: sort + profile */}
      <div data-zone="me" className="absolute left-2 bottom-2 flex flex-col gap-1.5" style={{ width: SEAT_W + 8 }}>
        <GameButton tone="dark" className="h-7 text-[11px] capitalize self-center px-3" onClick={() => setSortMode((m) => (m === 'color' ? 'number' : m === 'number' ? 'power' : 'color'))}>
          <ArrowUpDown className="w-3.5 h-3.5" /> {sortMode}
        </GameButton>
        {self && (
          <div className="player">
            <PlayerTile
              avatarId={self.avatarId} size={66} clock={isMyTurn || isTarget ? clock : null}
              tint={self.frozenTurns > 0 ? 'rgba(120,210,255,.55)' : selfFx ? `${selfFx.border}66` : null}
              ghost={self.ghostProtected} bombTicks={selfBomb?.turnsLeft}
            />
            {selfFx ? (
              <div className="name-pill pop-in" style={{ background: selfFx.badgeBg, color: selfFx.badgeInk }}>{selfFx.badge}</div>
            ) : myEmote ? (
              <div className="name-pill pop-in !bg-[#FFD426] !text-[#2C080F]">{myEmote.label}</div>
            ) : (
              <div className="name-pill"><span className="truncate">{self.nickname}</span><span className="tag tag-you">YOU</span></div>
            )}
          </div>
        )}
      </div>

      {/* action corner */}
      <div data-zone="actions" className="absolute right-2 bottom-2 flex flex-col gap-2 items-center" style={{ width: SEAT_W + 8 }}>
        {isMyTurn && view.pendingDrawCardId && (
          <GameButton tone="cyan" className="h-9 w-24 text-sm pop-in" onClick={props.onPassAfterDraw}>PASS</GameButton>
        )}
        <button
          type="button" aria-label="Call Chaos" disabled={!view.canCallChaos} onClick={props.onCallChaos}
          className={`chaos-btn ${view.canCallChaos ? 'chaos-btn-ready' : ''} ${self?.chaosCalled ? 'chaos-btn-done' : ''}`}
        >
          <Megaphone className="w-6 h-6" />
          <span className="text-[10px] font-display font-extrabold leading-none">CALL</span>
          <b>CHAOS!</b>
          <small>{self?.chaosCalled ? 'CALLED ✓' : view.canCallChaos ? 'TAP NOW' : 'AT 2 CARDS'}</small>
        </button>
      </div>

      <div ref={layer} className="fx-layer" aria-hidden="true" />
      <PowerFx items={showWin || finale ? [] : powers} rectOf={rectOf} width={w} height={h} />

      {showScores && (
        <div className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center" onClick={() => setShowScores(false)}>
          <div className="hud-panel pop-in w-[360px]" onClick={(e) => e.stopPropagation()}>
            <h3 className="hud-title text-center">Scoreboard</h3>
            <Scoreboard players={view.players} scores={props.scores} selfId={view.selfId} />
            <GameButton tone="gold" className="h-9 px-5 text-sm mx-auto mt-2" onClick={() => setShowScores(false)}>Close</GameButton>
          </div>
        </div>
      )}

      {finale && (
        <LastCardFinale
          card={view.topCard} players={view.players} selfId={view.selfId} winnerId={view.winnerPlayerIds[0]}
          size={Math.min(370, h - 60)} onDone={revealWin}
        />
      )}

      {showEmotes && (
        <div className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center" onClick={() => setShowEmotes(false)}>
          <div className="hud-panel pop-in w-80 grid grid-cols-2 gap-3" onClick={(e) => e.stopPropagation()}>
            {QUICK_EMOTES.map((e) => (
              <GameButton key={e.id} tone="dark" className="h-11 text-sm" onClick={() => {
                props.onSendEmote(e.id);
                setShowEmotes(false);
              }}>{e.label}</GameButton>
            ))}
          </div>
        </div>
      )}

      {pickerCard && (() => {
        const meta = CARD_META[pickerCard.kind];
        const theme = getPowerTheme(pickerCard.kind);
        const askTarget = meta.needsTarget && !isTarget;
        return (
          <div className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center" onClick={() => setPickerCard(null)}>
            <div className="power-modal pop-in" style={{ '--p': theme.border } as React.CSSProperties} onClick={(e) => e.stopPropagation()}>
              <div className="power-ribbon" style={{ background: theme.badgeGrad, color: theme.badgeInk }}>{meta.name}</div>
              <div className="flex gap-5 pt-6">
                <div className="w-36 shrink-0 flex flex-col items-center gap-2 text-center">
                  <div className="power-card-stage"><PlayingCard card={pickerCard} size="lg" /></div>
                  <p className="text-[11px] text-[#FFE9C7] leading-snug">{meta.description}</p>
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center gap-3">
                  {meta.needsColor && (
                    <div>
                      <h3 className="hud-title text-center !mb-3">Choose a colour</h3>
                      <div className="flex justify-center gap-3">
                        {PLAYABLE_COLORS.map((c) => (
                          <button
                            key={c} type="button" onClick={() => {
                              sound.select();
                              pickColor(c);
                            }}
                            className={`element-btn element-${c} ${chosenColor === c ? 'element-on' : ''}`}
                            style={{ '--g': COLOR_META[c].bg } as React.CSSProperties}
                          >
                            <span className="element-orb">
                              <Element3D color={c} size={62} className="element-art" />
                            </span>
                            <b>{COLOR_META[c].name.toUpperCase()}</b>
                            <small>{(() => {
                              const n = view.myHand.filter((x) => x.color === c && x.id !== pickerCard.id).length;
                              return n === 1 ? '1 card' : `${n} cards`;
                            })()}</small>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {askTarget && (
                    <div>
                      <h3 className="hud-title text-center">Who gets it?</h3>
                      <div className="flex justify-center gap-3">
                        {targets.map((o) => (
                          <button
                            key={o.id} type="button" className="target-tile"
                            onClick={() => {
                              sound.select();
                              props.onPlayCard({ cardId: pickerCard.id, chosenColor: chosenColor ?? view.activeColor, targetPlayerId: o.id });
                              setPickerCard(null);
                            }}
                          >
                            <CharacterAvatar avatarId={o.avatarId} color={o.avatarColor} size={46} />
                            <span className="w-full truncate text-xs font-display font-extrabold">{o.nickname}</span>
                            <span className={`tag ${o.isBot ? 'tag-bot' : 'tag-player'}`}>{o.isBot ? 'BOT' : 'PLAYER'}</span>
                            <span className="text-[10px] font-mono font-bold text-[#FFD426]">{o.handCount} cards</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <GameButton tone="dark" className="h-9 px-6 text-xs self-center" onClick={() => setPickerCard(null)}>CANCEL</GameButton>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {inspected && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center" onClick={() => setInspected(null)}>
          <div className="hud-panel pop-in w-80 flex gap-3 items-center" onClick={(e) => e.stopPropagation()}>
            <PlayingCard card={inspected} size="lg" />
            <div className="flex-1 min-w-0 space-y-2">
              <b className="font-display text-lg block">{CARD_META[inspected.kind].name}{inspected.value !== undefined ? ` ${inspected.value}` : ''}</b>
              <p className="text-xs text-[#FFF0D5]/90">{CARD_META[inspected.kind].description}</p>
              <GameButton tone="gold" className="h-9 px-5 text-sm" onClick={() => setInspected(null)}><X className="w-4 h-4" /> Close</GameButton>
            </div>
          </div>
        </div>
      )}

      {showWin && (
        <div className="absolute inset-0 z-40 overflow-hidden bg-black/75 flex flex-col items-center justify-center gap-3">
          {view.winnerPlayerIds.includes(view.selfId) && <div className="win-rays" />}
          {(() => {
            const winner = view.players.find((p) => p.id === view.winnerPlayerIds[0]) ?? view.players[0];
            const won = view.winnerPlayerIds.includes(view.selfId);
            return (
              <>
                <div className="relative pop-in"><CrownSpin className="-mb-5" /></div>
                <div className="relative pop-in" style={{ animationDelay: '.15s' }}>
                  <CharacterAvatar avatarId={winner.avatarId} color={winner.avatarColor} size={120} activeTurn />
                </div>
                <div className="relative pop-in font-display font-extrabold italic text-5xl game-title" style={{ animationDelay: '.3s' }}>
                  {won ? 'VICTORY!' : `${view.winnerTeamId !== null ? `TEAM ${view.winnerTeamId + 1}` : winner.nickname} WINS`}
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
