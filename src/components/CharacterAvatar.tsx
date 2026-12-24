interface CharacterAvatarProps {
  avatarId: string;
  color?: string;
  size?: number;
  className?: string;
  frozen?: boolean;
  ghost?: boolean;
  bombTicks?: number;
  activeTurn?: boolean;
  isCrown?: boolean;
  /** Optional circular countdown timer progress (0–100) rendered directly around the profile ring */
  timerPct?: number;
  /** Optional remaining seconds badge displayed on the timer ring */
  remainingSec?: number;
}

const AVATAR_IMAGE_MAP: Record<string, string> = {
  angry_potato: '/assets/avatars/ace.jpg',
  chaos_cat: '/assets/avatars/cat.jpg',
  evil_panda: '/assets/avatars/panda.jpg',
  sneaky_fox: '/assets/avatars/fox.jpg',
  crazy_robot: '/assets/avatars/bot.jpg',
  sleepy_ghost: '/assets/avatars/ghost.jpg',
  mischievous_alien: '/assets/avatars/alien.jpg',
  angry_chicken: '/assets/avatars/rooster.jpg',
  pirate_skull: '/assets/avatars/skull.jpg',
  neon_frog: '/assets/avatars/frog.jpg',
  grumpy_cactus: '/assets/avatars/ninja.jpg',
  disco_bomb: '/assets/avatars/bomb.jpg',
};

export function CharacterAvatar({
  avatarId,
  color = '#8B5CF6',
  size = 48,
  className = '',
  frozen = false,
  ghost = false,
  bombTicks,
  activeTurn = false,
  isCrown = false,
  timerPct,
  remainingSec,
}: CharacterAvatarProps) {
  const src = AVATAR_IMAGE_MAP[avatarId] ?? '/assets/avatars/ace.jpg';
  const showTimerRing = activeTurn && typeof timerPct === 'number';
  const clampedPct = Math.max(0, Math.min(100, timerPct ?? 0));
  const strokeW = Math.max(3, Math.round(size * 0.08));
  const ringSize = size + strokeW * 2 + 4;
  const r = (ringSize - strokeW) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - clampedPct / 100);
  const ringColor = clampedPct < 28 ? '#FF477E' : clampedPct < 55 ? '#FF8736' : '#FFD426';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: showTimerRing ? ringSize : size, height: showTimerRing ? ringSize : size }}
    >
      {/* Circular countdown progress ring around the active player's profile chip */}
      {showTimerRing && (
        <svg
          width={ringSize}
          height={ringSize}
          viewBox={`0 0 ${ringSize} ${ringSize}`}
          className="absolute inset-0 -rotate-90 pointer-events-none z-10 drop-shadow-[0_0_8px_rgba(255,212,38,0.55)]"
          aria-hidden="true"
        >
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={r}
            fill="none"
            stroke="rgba(18, 8, 33, 0.85)"
            strokeWidth={strokeW + 1}
          />
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth={strokeW}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 150ms linear, stroke 200ms ease' }}
          />
        </svg>
      )}

      <div
        className="rounded-full flex items-center justify-center overflow-hidden border-[2.5px]"
        style={{
          width: size,
          height: size,
          borderColor: activeTurn ? '#FFD426' : '#F3E8FF',
          background: `radial-gradient(circle at 35% 28%, ${color}77 0%, #1E0F3B 72%, #130826 100%)`,
          boxShadow: activeTurn
            ? '0 0 16px rgba(255, 212, 38, 0.65)'
            : '0 3px 0 #120821, 0 0 10px rgba(139, 92, 246, 0.35)',
          opacity: ghost ? 0.68 : 1,
        }}
      >
        <img
          src={src}
          alt={avatarId}
          className="w-full h-full object-contain object-center select-none pointer-events-none"
          draggable={false}
        />

        {frozen && (
          <div
            className="absolute inset-0 bg-[#38BDF8]/35 border-2 border-[#7DD3FC] rounded-full pointer-events-none"
            aria-hidden="true"
          />
        )}
      </div>

      {isCrown && (
        <svg
          width={Math.max(16, size * 0.38)}
          height={Math.max(12, size * 0.28)}
          viewBox="0 0 32 24"
          fill="none"
          aria-hidden="true"
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_2px_0_#120821]"
        >
          <path d="M4 20L2 7L11 13L16 3L21 13L30 7L28 20Z" fill="#FFD426" stroke="#78350F" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      )}

      {/* Remaining seconds badge tucked neatly on the bottom-right rim of the profile chip */}
      {showTimerRing && typeof remainingSec === 'number' && (
        <span
          className="absolute -bottom-1 -right-1 z-20 px-1.5 py-0.5 rounded-full text-[9px] font-mono font-extrabold leading-none text-[#16092B] border border-[#16092B] tabular-nums shadow"
          style={{ backgroundColor: ringColor }}
        >
          {Math.ceil(remainingSec)}s
        </span>
      )}

      {ghost && (
        <span className="absolute -bottom-1 left-0 z-20 text-[8px] font-extrabold font-mono bg-[#16092B] text-[#FFD426] px-1 rounded-full border border-[#FFD426]">
          GHOST
        </span>
      )}

      {bombTicks !== undefined && bombTicks > 0 && (
        <span className="absolute -top-1 -right-1 z-20 text-[9px] font-extrabold font-mono bg-[#FF477E] text-white px-1.5 rounded-full border border-white">
          B{bombTicks}
        </span>
      )}
    </div>
  );
}
