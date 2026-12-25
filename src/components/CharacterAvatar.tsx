export type AvatarPowerEffect =
  | 'freeze'
  | 'fire'
  | 'shield'
  | 'ghost'
  | 'bomb'
  | 'lime'
  | 'purple'
  | 'gold'
  | 'skip';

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
  /** Live transient power effect glowing directly on this player's portrait */
  powerEffect?: AvatarPowerEffect | null;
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

const POWER_AVATAR_STYLE: Record<
  AvatarPowerEffect,
  { border: string; glow: string; overlay: string }
> = {
  freeze: {
    border: '#7DD3FC',
    glow: '0 0 22px rgba(56, 189, 248, 0.92), inset 0 0 18px rgba(186, 230, 253, 0.65)',
    overlay:
      'linear-gradient(135deg, rgba(186,230,253,0.68) 0%, rgba(56,189,248,0.42) 48%, rgba(2,132,199,0.58) 100%)',
  },
  fire: {
    border: '#FF8A65',
    glow: '0 0 22px rgba(255, 87, 34, 0.9), inset 0 0 16px rgba(255, 138, 101, 0.5)',
    overlay:
      'radial-gradient(circle at 50% 85%, rgba(255,140,0,0.58) 0%, rgba(220,38,38,0.28) 60%, transparent 100%)',
  },
  shield: {
    border: '#67E8F9',
    glow: '0 0 22px rgba(56, 189, 248, 0.88), inset 0 0 14px rgba(186, 230, 253, 0.45)',
    overlay:
      'radial-gradient(circle at 35% 28%, rgba(186,230,253,0.55) 0%, rgba(14,165,233,0.22) 65%, transparent 100%)',
  },
  ghost: {
    border: '#DDD6FE',
    glow: '0 0 22px rgba(167, 139, 250, 0.85)',
    overlay:
      'linear-gradient(180deg, rgba(237,233,254,0.35) 0%, rgba(109,40,217,0.38) 100%)',
  },
  bomb: {
    border: '#FF477E',
    glow: '0 0 24px rgba(255, 71, 126, 0.95)',
    overlay:
      'radial-gradient(circle, rgba(255,71,126,0.48) 0%, rgba(153,27,27,0.32) 70%, transparent 100%)',
  },
  lime: {
    border: '#D6FF43',
    glow: '0 0 22px rgba(214, 255, 67, 0.82)',
    overlay:
      'radial-gradient(circle, rgba(214,255,67,0.34) 0%, rgba(101,163,13,0.25) 70%, transparent 100%)',
  },
  purple: {
    border: '#D8B4FE',
    glow: '0 0 22px rgba(168, 85, 247, 0.9)',
    overlay:
      'radial-gradient(circle, rgba(216,180,254,0.35) 0%, rgba(126,34,206,0.35) 75%, transparent 100%)',
  },
  gold: {
    border: '#FFF176',
    glow: '0 0 24px rgba(255, 212, 38, 0.92)',
    overlay:
      'radial-gradient(circle, rgba(255,241,118,0.38) 0%, rgba(245,158,11,0.26) 72%, transparent 100%)',
  },
  skip: {
    border: '#FDE047',
    glow: '0 0 20px rgba(250, 204, 21, 0.82)',
    overlay:
      'linear-gradient(135deg, rgba(253,224,71,0.32) 0%, rgba(180,83,9,0.26) 100%)',
  },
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
  powerEffect = null,
  timerPct,
  remainingSec,
}: CharacterAvatarProps) {
  const src = AVATAR_IMAGE_MAP[avatarId] ?? '/assets/avatars/ace.jpg';
  const showTimerRing = activeTurn && typeof timerPct === 'number';
  const clampedPct = Math.max(0, Math.min(100, timerPct ?? 0));
  const strokeW = Math.max(3, Math.round(size * 0.08));
  const ringSize = size + strokeW * 2 + 4;
  const rx = Math.round(size * 0.24);
  const ringRx = Math.round(ringSize * 0.24);
  const rectSide = ringSize - strokeW;
  const rectPerimeter = 4 * (rectSide - 2 * ringRx) + 2 * Math.PI * ringRx;
  const dashOffset = rectPerimeter * (1 - clampedPct / 100);
  const ringColor = clampedPct < 28 ? '#FF477E' : clampedPct < 55 ? '#FF8736' : '#FFD426';

  const isFrozenVisual = frozen || powerEffect === 'freeze';
  const isGhostVisual = ghost || powerEffect === 'ghost';
  const activePower = isFrozenVisual
    ? POWER_AVATAR_STYLE.freeze
    : powerEffect
      ? POWER_AVATAR_STYLE[powerEffect]
      : null;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: showTimerRing ? ringSize : size, height: showTimerRing ? ringSize : size }}
    >
      {/* Squircle countdown progress ring around the active player's profile chip */}
      {showTimerRing && (
        <svg
          width={ringSize}
          height={ringSize}
          viewBox={`0 0 ${ringSize} ${ringSize}`}
          className="absolute inset-0 pointer-events-none z-10 drop-shadow-[0_0_8px_rgba(255,212,38,0.55)]"
          aria-hidden="true"
        >
          <rect
            x={strokeW / 2}
            y={strokeW / 2}
            width={rectSide}
            height={rectSide}
            rx={ringRx}
            ry={ringRx}
            fill="none"
            stroke="rgba(18, 8, 33, 0.85)"
            strokeWidth={strokeW + 1}
          />
          <rect
            x={strokeW / 2}
            y={strokeW / 2}
            width={rectSide}
            height={rectSide}
            rx={ringRx}
            ry={ringRx}
            fill="none"
            stroke={ringColor}
            strokeWidth={strokeW}
            strokeLinecap="round"
            strokeDasharray={rectPerimeter}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 150ms linear, stroke 200ms ease' }}
          />
        </svg>
      )}

      <div
        className={`relative flex items-center justify-center overflow-hidden border-[2.5px] transition-all duration-300 ${
          isFrozenVisual ? 'animate-seat-freeze' : powerEffect === 'fire' || powerEffect === 'bomb' ? 'animate-seat-ember' : ''
        }`}
        style={{
          width: size,
          height: size,
          borderRadius: rx,
          borderColor: activePower ? activePower.border : activeTurn ? '#FFE659' : '#E9D5FF',
          background: `radial-gradient(circle at 50% 25%, ${color}77 0%, ${color}28 45%, #120624 95%)`,
          boxShadow: activePower
            ? `${activePower.glow}, 0 ${Math.max(3, Math.round(size * 0.08))}px 0 #0B0417`
            : activeTurn
              ? `0 ${Math.max(3, Math.round(size * 0.08))}px 0 #78350F, 0 6px 16px rgba(0,0,0,0.6), 0 0 18px rgba(255, 212, 38, 0.7), inset 0 2px 0 rgba(255,255,255,0.6)`
              : `0 ${Math.max(3, Math.round(size * 0.08))}px 0 #0E051E, 0 6px 14px rgba(0,0,0,0.55), 0 0 12px ${color}44, inset 0 2px 0 rgba(255,255,255,0.42)`,
          opacity: isGhostVisual ? 0.62 : 1,
        }}
      >
        <img
          src={src}
          alt={avatarId}
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-center scale-[1.22] select-none pointer-events-none block"
          style={
            isFrozenVisual
              ? { filter: 'saturate(0.35) brightness(1.18) hue-rotate(172deg)' }
              : { filter: 'contrast(1.08) saturate(1.14)' }
          }
          draggable={false}
        />

        {/* Sculpted 3D inner pedestal depth ring + bottom ambient bounce glow */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            borderRadius: Math.max(4, rx - 2),
            boxShadow: `inset 0 -5px 10px rgba(0,0,0,0.52), inset 0 1px 4px ${color}66`,
          }}
          aria-hidden="true"
        />

        {/* Curved glossy 3D glass-dome specular highlight across upper rim */}
        <div
          className="pointer-events-none absolute inset-x-[6%] top-[3%] h-[36%] rounded-t-[inherit] rounded-b-[60%] bg-gradient-to-b from-white/38 via-white/10 to-transparent"
          aria-hidden="true"
        />

        {/* Elemental power tint directly over the portrait */}
        {activePower && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ borderRadius: Math.max(4, rx - 2), background: activePower.overlay }}
            aria-hidden="true"
          />
        )}

        {/* Crystalline ice shatter facets when frozen */}
        {isFrozenVisual && (
          <svg
            viewBox="0 0 64 64"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M12 18 L28 30 L22 46 M46 10 L36 28 L52 38 M32 6 L32 22 M10 38 L22 36"
              stroke="rgba(224,242,254,0.9)"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
            <polygon points="10,12 18,16 14,24" fill="rgba(224,242,254,0.5)" />
            <polygon points="54,22 48,28 56,34" fill="rgba(186,230,253,0.48)" />
            <polygon points="24,52 34,48 30,58" fill="rgba(224,242,254,0.45)" />
          </svg>
        )}
      </div>

      {isCrown && (
        <img
          src="/assets/ui/crown_3d.png"
          alt="Host crown"
          loading="eager"
          decoding="async"
          width={Math.max(20, Math.round(size * 0.56))}
          className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 object-contain select-none pointer-events-none drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)]"
          style={{ width: Math.max(20, Math.round(size * 0.56)) }}
          draggable={false}
        />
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

      {isGhostVisual && !isFrozenVisual && (
        <span className="absolute -bottom-1 left-0 z-20 text-[8px] font-extrabold font-mono bg-[#16092B] text-[#DDD6FE] px-1 rounded-full border border-[#A78BFA]">
          GHOST
        </span>
      )}

      {bombTicks !== undefined && bombTicks > 0 && (
        <span className="absolute -top-1 -right-1 z-20 text-[9px] font-extrabold font-mono bg-[#FF477E] text-white px-1.5 rounded-full border border-white animate-pulse">
          B{bombTicks}
        </span>
      )}
    </div>
  );
}
