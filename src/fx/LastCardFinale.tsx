/**
 * The winning card: the camera circles the table once while the card drops in
 * from above. Only transforms and opacity move, so it stays smooth on phones.
 */
import { useEffect, useRef } from 'react';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { PlayingCard } from '../components/PlayingCard';
import type { GameCard, PublicPlayerView } from '../engine/types';
import { sound } from '../utils/sound';

export const FINALE_MS = 3800;
const TILT = 56;
const LAND = 0.72;

export function LastCardFinale({ card, players, selfId, winnerId, size, onDone }: {
  card: GameCard;
  players: PublicPlayerView[];
  selfId: string;
  winnerId: string;
  size: number;
  onDone: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const selfAt = Math.max(0, players.findIndex((p) => p.id === selfId));

  useEffect(() => {
    const el = root.current!;
    const opts: KeyframeAnimationOptions = { duration: FINALE_MS - 500, easing: 'cubic-bezier(.4,.05,.3,1)', fill: 'both' };
    const one = <T extends Element>(q: string) => el.querySelector(q) as T & HTMLElement;
    // every layer shares the offsets, so counter-rotations stay locked to the camera
    const turn = (t: number) => -360 * t;
    const anims = [
      one('.finale-world').animate(
        [0, 0.25, 0.5, LAND, 1].map((t) => ({ offset: t, transform: `rotateX(${TILT}deg) rotateZ(${360 * t}deg) scale(${t < LAND ? 0.88 + t * 0.2 : 1.06})` })),
        opts,
      ),
      ...Array.from(el.querySelectorAll('.finale-face')).map((n) =>
        n.animate([0, 0.25, 0.5, LAND, 1].map((t) => ({ offset: t, transform: `rotateZ(${turn(t)}deg) rotateX(${-TILT}deg)` })), opts),
      ),
      one('.finale-card').animate(
        [
          { offset: 0, opacity: 0, transform: `translateZ(380px) rotateZ(${turn(0)}deg) rotateX(${-TILT}deg) rotateY(0deg) scale(1.7)` },
          { offset: 0.25, opacity: 1, transform: `translateZ(300px) rotateZ(${turn(0.25)}deg) rotateX(${-TILT}deg) rotateY(360deg) scale(1.7)` },
          { offset: 0.5, opacity: 1, transform: `translateZ(210px) rotateZ(${turn(0.5)}deg) rotateX(${-TILT}deg) rotateY(720deg) scale(1.6)` },
          { offset: LAND, opacity: 1, transform: `translateZ(6px) rotateZ(${turn(LAND)}deg) rotateX(0deg) rotateY(1080deg) scale(1.15)` },
          { offset: 1, opacity: 1, transform: `translateZ(6px) rotateZ(${turn(1)}deg) rotateX(0deg) rotateY(1080deg) scale(1.25)` },
        ],
        opts,
      ),
      one('.finale-ring').animate(
        [
          { offset: 0, opacity: 0, transform: 'scale(.2)' },
          { offset: LAND - 0.01, opacity: 0, transform: 'scale(.2)' },
          { offset: LAND, opacity: 1, transform: 'scale(.3)' },
          { offset: 1, opacity: 0, transform: 'scale(1.5)' },
        ],
        opts,
      ),
      one('.finale-title').animate(
        [
          { offset: 0, opacity: 0, transform: 'scale(.6)' },
          { offset: LAND, opacity: 0, transform: 'scale(2.2)' },
          { offset: LAND + 0.08, opacity: 1, transform: 'scale(1)' },
          { offset: 1, opacity: 1, transform: 'scale(1)' },
        ],
        opts,
      ),
    ];
    const hit = window.setTimeout(() => sound.block(), (FINALE_MS - 500) * 0.7);
    const end = window.setTimeout(() => done.current(), FINALE_MS);
    return () => {
      clearTimeout(hit);
      clearTimeout(end);
      anims.forEach((a) => a.cancel());
    };
  }, []);

  const r = size / 2;
  return (
    <div ref={root} data-testid="finale" className="finale" onClick={() => done.current()}>
      <div className="finale-world" style={{ width: size, height: size }}>
        <div className="finale-table" />
        <div className="finale-ring" />
        {players.map((p, i) => {
          const a = ((i - selfAt) / players.length) * Math.PI * 2 + Math.PI / 2;
          return (
            <div key={p.id} className="finale-seat" style={{ left: r + Math.cos(a) * r * 0.9, top: r + Math.sin(a) * r * 0.9 }}>
              <div className="finale-face">
                <CharacterAvatar avatarId={p.avatarId} color={p.avatarColor} size={52} activeTurn={p.id === winnerId} isCrown={p.id === winnerId} />
                <span>{p.nickname}</span>
              </div>
            </div>
          );
        })}
        <div className="finale-card">
          <PlayingCard card={card} size="lg" />
        </div>
      </div>
      <div className="finale-title game-title">LAST CARD!</div>
    </div>
  );
}
