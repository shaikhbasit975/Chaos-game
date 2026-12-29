/** Square portrait with a countdown frame running around it on that player's turn. */
import { useEffect, useState } from 'react';
import { Crown3D } from './Art3D';

const AVATARS: Record<string, string> = {
  angry_potato: 'ace', chaos_cat: 'cat', evil_panda: 'panda', sneaky_fox: 'fox', crazy_robot: 'bot', sleepy_ghost: 'ghost',
  mischievous_alien: 'alien', angry_chicken: 'rooster', pirate_skull: 'skull', neon_frog: 'frog', grumpy_cactus: 'ninja', disco_bomb: 'bomb',
};

export interface TurnClock { startedAt: number; seconds: number }

function Countdown({ clock, size }: { clock: TurnClock; size: number }) {
  const left = () => Math.max(0, clock.seconds - (Date.now() - clock.startedAt) / 1000);
  const [seconds, setSeconds] = useState(() => Math.ceil(left()));
  const [elapsed] = useState(() => clock.seconds - left());
  useEffect(() => {
    const id = window.setInterval(() => setSeconds(Math.ceil(left())), 250);
    return () => clearInterval(id);
  }, [clock.startedAt, clock.seconds]);
  const box = size + 10;
  return (
    <>
      <svg className="tile-ring" width={box} height={box} viewBox={`0 0 ${box} ${box}`} aria-hidden="true">
        <rect x="3" y="3" width={box - 6} height={box - 6} rx="16" fill="none" stroke="rgba(40,14,4,.75)" strokeWidth="6" />
        <rect
          x="3" y="3" width={box - 6} height={box - 6} rx="16" fill="none" strokeWidth="6" strokeLinecap="round"
          pathLength={100} className="tile-ring-run"
          style={{ animationDuration: `${clock.seconds}s`, animationDelay: `-${elapsed}s` }}
        />
      </svg>
      <span className={`tile-secs ${seconds <= 5 ? 'tile-secs-low' : ''}`}>{seconds}</span>
    </>
  );
}

export function PlayerTile({ avatarId, size, clock, crown, tint, ghost, bombTicks }: {
  avatarId: string;
  size: number;
  clock?: TurnClock | null;
  crown?: boolean;
  /** colour of a power currently affecting this player */
  tint?: string | null;
  ghost?: boolean;
  bombTicks?: number;
}) {
  return (
    <div className={`tile ${clock ? 'tile-turn' : ''}`} style={{ width: size, height: size }}>
      <div className="tile-face" style={{ opacity: ghost ? 0.6 : 1 }}>
        <img src={`/assets/avatars/${AVATARS[avatarId] ?? 'ace'}.jpg`} alt="" draggable={false} />
        {tint && <span className="tile-tint" style={{ background: tint }} />}
      </div>
      {clock && <Countdown key={clock.startedAt} clock={clock} size={size} />}
      {crown && <Crown3D size={26} className="!absolute left-1/2 -translate-x-1/2 -top-[15px] z-10" />}
      {bombTicks ? <span className="tile-bomb">💣{bombTicks}</span> : null}
    </div>
  );
}
