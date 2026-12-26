/** Power-card spectacle: a projectile from attacker to victim, an effect on the victim and a title banner. */
import { Ban, Bomb, Crown, FlipHorizontal2, Flame, Ghost, Hand, Magnet, Megaphone, RotateCw, Scale, Shield, Snowflake, Sparkles, Tornado, ArrowLeftRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Crown3D } from '../components/Art3D';
import type { FxEvent } from '../engine/types';

export type PowerKind =
  | 'freeze' | 'fire' | 'shield' | 'ghost' | 'mirror' | 'bomb' | 'boom' | 'steal' | 'swap' | 'tornado'
  | 'equalizer' | 'magnet' | 'king' | 'skip' | 'reverse' | 'chaos' | 'caught' | 'event';

export interface PowerItem { id: string; kind: PowerKind; actorId?: string; targetId?: string; text: string }
export interface Rect { x: number; y: number; w: number; h: number }

const META: Record<PowerKind, { title: string; color: string; Icon: typeof Ban }> = {
  freeze: { title: 'FREEZE!', color: '#8BE9FF', Icon: Snowflake },
  fire: { title: 'ATTACK!', color: '#FF8A2A', Icon: Flame },
  shield: { title: 'SHIELD!', color: '#5CC8FF', Icon: Shield },
  ghost: { title: 'GHOST!', color: '#D8CCFF', Icon: Ghost },
  mirror: { title: 'REFLECT!', color: '#E9B8FF', Icon: FlipHorizontal2 },
  bomb: { title: 'TIME BOMB!', color: '#FF4D78', Icon: Bomb },
  boom: { title: 'BOOM!', color: '#FF5A36', Icon: Bomb },
  steal: { title: 'STOLEN!', color: '#C98BFF', Icon: Hand },
  swap: { title: 'HAND SWAP!', color: '#D6FF43', Icon: ArrowLeftRight },
  tornado: { title: 'TORNADO!', color: '#63F5E8', Icon: Tornado },
  equalizer: { title: 'EQUALIZER!', color: '#FDE047', Icon: Scale },
  magnet: { title: 'MAGNET!', color: '#FF6B8B', Icon: Magnet },
  king: { title: 'CHAOS KING!', color: '#FFD426', Icon: Crown },
  skip: { title: 'SKIPPED!', color: '#FFD426', Icon: Ban },
  reverse: { title: 'REVERSE!', color: '#7CF29C', Icon: RotateCw },
  chaos: { title: 'CHAOS!', color: '#FFE659', Icon: Megaphone },
  caught: { title: 'CAUGHT!', color: '#FF477E', Icon: Megaphone },
  event: { title: 'CHAOS EVENT!', color: '#FF9BE0', Icon: Sparkles },
};

export function toPowerItem(ev: FxEvent): PowerItem | null {
  const label = ev.label;
  const l = label.toLowerCase();
  const make = (kind: PowerKind): PowerItem => ({ id: ev.id, kind, actorId: ev.actorId, targetId: ev.targetId, text: label });
  switch (ev.type) {
    case 'freeze': return make('freeze');
    case 'inferno': return make('fire');
    case 'draw': return ev.targetId ? make('fire') : null;
    case 'shield': return make('shield');
    case 'ghost': return make('ghost');
    case 'mirror': return make('mirror');
    case 'time_bomb': return make('bomb');
    case 'bomb_explode': return make('boom');
    case 'steal': return make('steal');
    case 'swap': return make('swap');
    case 'tornado': return make('tornado');
    case 'equalizer': return make('equalizer');
    case 'magnet': return make('magnet');
    case 'chaos_king': return make('king');
    case 'chaos_call': return make('chaos');
    case 'chaos_catch': return make('caught');
    case 'chaos_event':
      if (l.startsWith('match started') || l.includes(' picked ')) return null;
      if (l.includes('skip')) return make('skip');
      if (l.includes('revers') || l.includes('direction')) return make('reverse');
      return make('event');
    default: return null;
  }
}

const PARTICLES = Array.from({ length: 10 }, (_, i) => i);
const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const AIMED: PowerKind[] = ['freeze', 'fire', 'bomb', 'skip'];

function Impact({ item, rect, delayed }: { item: PowerItem; rect: Rect; delayed: boolean }) {
  const { color, Icon } = META[item.kind];
  return (
    <div className={`fx-impact fx-${item.kind}`} style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, '--fx': color, '--fx-delay': delayed ? '.45s' : '0s' } as CSSProperties}>
      <div className="fx-aura" />
      {item.kind === 'king' ? <Crown3D size={74} className="fx-glyph !h-auto" /> : <Icon className="fx-glyph" />}
      {PARTICLES.map((i) => (
        <span key={i} className="fx-bit" style={{ '--i': i, left: `${6 + ((i * 29) % 86)}%` } as CSSProperties} />
      ))}
    </div>
  );
}

export function PowerFx({ items, rectOf, width, height }: { items: PowerItem[]; rectOf: (id: string) => Rect | null; width: number; height: number }) {
  const latest = items[items.length - 1];
  return (
    <div className="power-layer" aria-hidden="true">
      {items.map((item) => {
        const victimId = item.targetId ?? item.actorId;
        const victim = victimId ? rectOf(victimId) : null;
        const attacker = item.actorId && item.actorId !== victimId ? rectOf(item.actorId) : null;
        const shot = victim && attacker && AIMED.includes(item.kind);
        const { color, Icon } = META[item.kind];
        const from = attacker ? center(attacker) : null;
        const to = victim ? center(victim) : null;
        return (
          <div key={item.id}>
            {shot && from && to && (
              <div className="fx-shot" style={{ '--fx': color, '--x0': `${from.x}px`, '--y0': `${from.y}px`, '--x1': `${to.x}px`, '--y1': `${to.y}px` } as CSSProperties}>
                <Icon />
              </div>
            )}
            {victim && <Impact item={item} rect={victim} delayed={Boolean(shot)} />}
          </div>
        );
      })}
      {latest && (() => {
        const { title, color, Icon } = META[latest.kind];
        return (
          <div key={latest.id} className="fx-banner" style={{ left: width / 2 - 170, top: height / 2 - 112, '--fx': color } as CSSProperties}>
            <div className="fx-medal"><span className="fx-medal-rays" />{latest.kind === 'king' ? <Crown3D size={64} /> : <Icon />}</div>
            <div className="fx-banner-ribbon"><b>{title}</b></div>
            <div className="fx-banner-sub">{latest.text}</div>
          </div>
        );
      })()}
    </div>
  );
}
