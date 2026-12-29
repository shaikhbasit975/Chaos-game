/** Imperative card-flight and particle effects, drawn in stage coordinates. */
import { getCardArtPath, CARD_SIZE } from '../components/PlayingCard';
import type { GameCard } from '../engine/types';

export interface Point { x: number; y: number; scale?: number; rot?: number }

const BACK = '/assets/cards/card_back.jpg';
const W = CARD_SIZE.lg.w;
const H = CARD_SIZE.lg.h;

function face(src: string): HTMLDivElement {
  const d = document.createElement('div');
  d.style.cssText = `position:absolute;inset:0;border-radius:14px;overflow:hidden;background:#fff;backface-visibility:hidden;box-shadow:0 10px 18px rgba(0,0,0,.45)`;
  const img = document.createElement('img');
  img.src = src;
  img.style.cssText = 'width:100%;height:100%;object-fit:fill';
  d.appendChild(img);
  return d;
}

const at = (p: Point, extra = '') =>
  `translate3d(${p.x - W / 2}px, ${p.y - H / 2}px, 0) rotate(${p.rot ?? 0}deg) scale(${p.scale ?? 1}) ${extra}`;

interface FlyOptions {
  layer: HTMLElement;
  from: Point;
  to: Point;
  card?: GameCard;          // omitted = face-down
  flip?: boolean;           // start face-down, reveal on the way
  delay?: number;
  duration?: number;
  lift?: number;
  spin?: number;
  /** Pause here, enlarged and face-up, before travelling on (used when picking up a card). */
  showcase?: Point;
  onDone?: () => void;
}

export function flyCard(o: FlyOptions): void {
  const { layer, from, to, delay = 0, duration = 560, lift = 90, spin = 0 } = o;
  const mid: Point = {
    x: (from.x + to.x) / 2,
    y: Math.max(H * 0.6, Math.min(from.y, to.y) - lift),
    scale: Math.max(from.scale ?? 1, to.scale ?? 1) * 1.22,
    rot: ((from.rot ?? 0) + (to.rot ?? 0)) / 2 + spin / 2,
  };
  const end = { ...to, rot: (to.rot ?? 0) + spin };

  const el = document.createElement('div');
  el.className = 'fx-item';
  el.style.width = `${W}px`;
  el.style.height = `${H}px`;
  const inner = document.createElement('div');
  inner.style.cssText = 'position:absolute;inset:0;transform-style:preserve-3d';
  if (o.card) inner.appendChild(face(getCardArtPath(o.card)));
  if (!o.card || o.flip) {
    const back = face(BACK);
    if (o.flip) back.style.transform = 'rotateY(180deg)';
    inner.appendChild(back);
  }
  el.appendChild(inner);
  const timing: KeyframeAnimationOptions = { duration, delay, fill: 'both', easing: 'cubic-bezier(.33,.05,.2,1)' };
  const show = o.showcase;

  const start = () => {
    layer.appendChild(el);
    const anim = el.animate(
      show
        ? [
            { transform: at(from) },
            { transform: at({ x: from.x, y: from.y - 26, scale: (from.scale ?? 1) * 1.12, rot: -6 }), offset: 0.14 },
            { transform: at(show), offset: 0.42 },
            { transform: at({ ...show, y: show.y - 8, scale: (show.scale ?? 1) * 1.04 }), offset: 0.68 },
            { transform: at(end) },
          ]
        : [{ transform: at(from) }, { transform: at(mid), offset: 0.52 }, { transform: at(end) }],
      timing,
    );
    if (o.flip) {
      inner.animate(
        show
          ? [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.14 }, { transform: 'rotateY(0deg)', offset: 0.4 }, { transform: 'rotateY(0deg)' }]
          : [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0deg)' }],
        timing,
      );
    }
    anim.onfinish = () => {
      o.onDone?.();
      // keep the flying copy until the real card has painted, so nothing blinks
      requestAnimationFrame(() => requestAnimationFrame(() => el.remove()));
    };
  };

  // never animate a picture that is still decoding (that is what made the first throws stutter)
  const images = Array.from(el.querySelectorAll('img'));
  Promise.all(images.map((i) => i.decode().catch(() => {}))).then(start);
}

/** Shockwave ring plus flying sparks where a card slams down. */
export function burst(layer: HTMLElement, x: number, y: number, color: string, power = 1): void {
  const ring = document.createElement('div');
  ring.className = 'fx-item';
  ring.style.cssText = `width:120px;height:120px;border-radius:50%;border:6px solid ${color};`;
  layer.appendChild(ring);
  const c = `translate3d(${x - 60}px, ${y - 60}px, 0)`;
  ring.animate(
    [{ transform: `${c} scale(.35)`, opacity: 1 }, { transform: `${c} scale(${1.7 * power})`, opacity: 0 }],
    { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' },
  ).onfinish = () => ring.remove();

  const count = Math.round(12 * power);
  for (let i = 0; i < count; i++) {
    const s = document.createElement('div');
    const size = 5 + (i % 3) * 3;
    s.className = 'fx-item';
    s.style.cssText = `width:${size}px;height:${size}px;border-radius:${i % 2 ? 50 : 2}px;background:${i % 4 === 0 ? '#fff' : color}`;
    layer.appendChild(s);
    const a = (i / count) * Math.PI * 2;
    const d = (60 + (i % 5) * 18) * power;
    s.animate(
      [
        { transform: `translate3d(${x}px, ${y}px, 0) scale(1.3)`, opacity: 1 },
        { transform: `translate3d(${x + Math.cos(a) * d}px, ${y + Math.sin(a) * d + 26}px, 0) scale(.2) rotate(240deg)`, opacity: 0 },
      ],
      { duration: 560 + (i % 4) * 90, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' },
    ).onfinish = () => s.remove();
  }
}

/** Confetti and card shower for the winning moment. */
export function celebrate(layer: HTMLElement, w: number, h: number): void {
  const colors = ['#FFD426', '#FF477E', '#34D8FF', '#D6FF43', '#FB516D', '#FF8736', '#FFFFFF'];
  for (let i = 0; i < 48; i++) {
    const s = document.createElement('div');
    s.className = 'fx-item';
    s.style.cssText = `width:${6 + (i % 3) * 3}px;height:${9 + (i % 4) * 4}px;border-radius:2px;background:${colors[i % colors.length]}`;
    layer.appendChild(s);
    const x = (i * 97) % w;
    const drift = ((i % 7) - 3) * 30;
    s.animate(
      [
        { transform: `translate3d(${x}px, -30px, 0) rotate(0deg) rotateX(0deg)` },
        { transform: `translate3d(${x + drift}px, ${h + 30}px, 0) rotate(${360 + i * 20}deg) rotateX(720deg)` },
      ],
      { duration: 1700 + (i % 6) * 250, delay: (i % 15) * 90, fill: 'both' },
    ).onfinish = () => s.remove();
  }
  for (let i = 0; i < 8; i++) {
    const left = i % 2 === 0;
    flyCard({
      layer,
      from: { x: left ? -70 : w + 70, y: h - 60, rot: left ? -40 : 40, scale: 0.7 },
      to: { x: left ? 60 + i * 34 : w - 60 - i * 34, y: h + 110, rot: 0, scale: 0.8 },
      delay: 150 + i * 130,
      duration: 1500,
      lift: h * 0.75,
      spin: left ? 540 : -540,
    });
  }
  [[0.2, 0.3], [0.8, 0.25], [0.5, 0.18], [0.14, 0.62], [0.86, 0.6]].forEach(([fx, fy], i) => {
    window.setTimeout(() => layer.isConnected && burst(layer, w * fx, h * fy, colors[i], 1.3), 200 + i * 380);
  });
}

/** A "+2" style number that pops up and floats away. */
export function floatText(layer: HTMLElement, x: number, y: number, text: string, delay = 0): void {
  const d = document.createElement('div');
  d.className = 'fx-item float-num';
  d.textContent = text;
  layer.appendChild(d);
  const c = `translate3d(${x - 30}px, ${y - 18}px, 0)`;
  d.animate(
    [
      { transform: `${c} scale(.3)`, opacity: 0 },
      { transform: `${c} scale(1.35)`, opacity: 1, offset: 0.18 },
      { transform: `${c} translateY(-10px) scale(1)`, opacity: 1, offset: 0.7 },
      { transform: `${c} translateY(-42px) scale(.9)`, opacity: 0 },
    ],
    { duration: 1100, delay, fill: 'both' },
  ).onfinish = () => d.remove();
}

const warm: HTMLImageElement[] = [];
/** Download and decode every card face once, before the first throw. */
export function preloadCards(paths: string[]): void {
  if (warm.length) return;
  for (const src of [BACK, ...paths]) {
    const img = new Image();
    img.src = src;
    void img.decode().catch(() => {});
    warm.push(img);
  }
}
