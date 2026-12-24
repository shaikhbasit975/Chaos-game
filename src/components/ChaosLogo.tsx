export function ChaosLogo({
  size = 'lg',
  showTagline = false,
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  className?: string;
}) {
  const scaleClass =
    size === 'xl'
      ? 'scale-100 sm:scale-105'
      : size === 'lg'
        ? 'scale-[0.88] sm:scale-95'
        : size === 'md'
          ? 'scale-[0.68]'
          : 'scale-[0.5]';

  const cardSize = 'w-[54px] h-[78px] sm:w-[62px] sm:h-[88px]';

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <div
        className={`relative flex flex-col items-center origin-center ${scaleClass}`}
        style={{ width: 290, height: 236 }}
      >
        {/* Ambient radial purple/gold glow behind the real card fan */}
        <div
          className="absolute inset-x-4 top-1 bottom-4 rounded-full blur-2xl pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(255,212,38,0.34) 0%, rgba(168,85,247,0.52) 48%, transparent 76%)',
          }}
          aria-hidden="true"
        />

        {/* Real high-res Chaos Cards fanned cleanly above the logo wordmark */}
        <div className="relative z-10 w-full h-[120px] flex items-end justify-center pointer-events-none -translate-y-1">
          {/* Card 1: Wild (left) */}
          <div
            className={`${cardSize} rounded-xl overflow-hidden border-[2.5px] border-[#E879F9] bg-[#16092B] shadow-[0_8px_18px_rgba(0,0,0,0.65),0_0_14px_rgba(232,121,249,0.55)] -mr-4 mb-2`}
            style={{ transform: 'rotate(-24deg) translateY(4px)' }}
          >
            <img
              src="/assets/cards/wild.jpg"
              alt="Wild Chaos card"
              className="w-full h-full object-fill select-none pointer-events-none"
              draggable={false}
            />
          </div>

          {/* Card 2: Fire Inferno */}
          <div
            className={`${cardSize} rounded-xl overflow-hidden border-[2.5px] border-[#FF6B4A] bg-[#16092B] shadow-[0_10px_22px_rgba(0,0,0,0.7),0_0_16px_rgba(255,92,51,0.6)] -mr-3 mb-1 z-10`}
            style={{ transform: 'rotate(-9deg) translateY(-8px)' }}
          >
            <img
              src="/assets/cards/inferno.jpg"
              alt="Fire Inferno card"
              className="w-full h-full object-fill select-none pointer-events-none"
              draggable={false}
            />
          </div>

          {/* Card 3: Ice Freeze */}
          <div
            className={`${cardSize} rounded-xl overflow-hidden border-[2.5px] border-[#38BDF8] bg-[#16092B] shadow-[0_10px_22px_rgba(0,0,0,0.7),0_0_16px_rgba(56,189,248,0.6)] -mr-4 mb-1 z-10`}
            style={{ transform: 'rotate(9deg) translateY(-8px)' }}
          >
            <img
              src="/assets/cards/freeze.jpg"
              alt="Ice Freeze card"
              className="w-full h-full object-fill select-none pointer-events-none"
              draggable={false}
            />
          </div>

          {/* Card 4: Toxic Reverse (right) */}
          <div
            className={`${cardSize} rounded-xl overflow-hidden border-[2.5px] border-[#84CC16] bg-[#16092B] shadow-[0_8px_18px_rgba(0,0,0,0.65),0_0_14px_rgba(132,204,22,0.55)] mb-2`}
            style={{ transform: 'rotate(24deg) translateY(4px)' }}
          >
            <img
              src="/assets/cards/reverse.jpg"
              alt="Toxic Reverse card"
              className="w-full h-full object-fill select-none pointer-events-none"
              draggable={false}
            />
          </div>

          {/* Golden Crown perched center above wordmark */}
          <svg
            viewBox="0 0 80 54"
            className="absolute bottom-[-10px] left-1/2 -translate-x-1/2 w-[58px] h-[40px] z-30 drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="chaosCrownGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFF685" />
                <stop offset="52%" stopColor="#FFD426" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            <path
              d="M10 46L4 16L25 28L40 4L55 28L76 16L70 46Z"
              fill="url(#chaosCrownGrad)"
              stroke="#240A42"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <rect
              x="11"
              y="38"
              width="58"
              height="8"
              rx="3"
              fill="#B45309"
              opacity="0.45"
            />
            <circle cx="40" cy="27" r="4.8" fill="#FF477E" stroke="#240A42" strokeWidth="2.2" />
            <circle cx="22" cy="31" r="3" fill="#38BDF8" stroke="#240A42" strokeWidth="1.8" />
            <circle cx="58" cy="31" r="3" fill="#84CC16" stroke="#240A42" strokeWidth="1.8" />
          </svg>
        </div>

        {/* Crisp Vector Arcade Wordmark — ZERO jagged edges or dark box artifacts */}
        <svg
          viewBox="0 0 360 150"
          className="relative z-20 -mt-5 w-[310px] h-auto overflow-visible drop-shadow-[0_10px_22px_rgba(12,4,26,0.9)]"
          role="img"
          aria-label="Chaos Cards"
        >
          <defs>
            <linearGradient id="chaosTopGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="48%" stopColor="#E9D5FF" />
              <stop offset="100%" stopColor="#A78BFA" />
            </linearGradient>
            <linearGradient id="chaosBotGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF78A" />
              <stop offset="46%" stopColor="#FFD426" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <linearGradient id="chaosBurstGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C084FC" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
            <filter id="chaosHardShadow" x="-10%" y="-10%" width="125%" height="135%">
              <feDropShadow dx="0" dy="6" stdDeviation="0" floodColor="#190830" floodOpacity="1" />
            </filter>
          </defs>

          {/* Energetic jagged comic burst ribbon behind text */}
          <path
            d="M28 52 L14 34 L58 38 L78 16 L180 24 L282 14 L302 36 L346 28 L330 60 L352 84 L318 96 L334 128 L272 122 L202 142 L152 128 L76 140 L48 114 L18 118 L34 88 L8 72 Z"
            fill="url(#chaosBurstGrad)"
            stroke="#1A0930"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path
            d="M40 58 L28 45 L66 48 L84 28 L180 34 L274 26 L292 46 L330 40 L316 66 L334 82 L304 92 L316 116 L266 112 L200 129 L154 118 L86 128 L60 105 L34 108 L48 85 L26 73 Z"
            fill="#28104B"
          />

          {/* Hot pink speed slash below CARDS */}
          <path
            d="M66 130 L306 110 L282 124 L318 122 L120 144 L144 132 Z"
            fill="#FF477E"
            stroke="#1A0930"
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* CHAOS title */}
          <g transform="rotate(-4 180 56)" filter="url(#chaosHardShadow)">
            <text
              x="180"
              y="72"
              textAnchor="middle"
              fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize="74"
              letterSpacing="-1.5"
              stroke="#1A0930"
              strokeWidth="15"
              strokeLinejoin="round"
              paintOrder="stroke fill"
              fill="url(#chaosTopGrad)"
            >
              CHAOS
            </text>
          </g>

          {/* CARDS title */}
          <g transform="rotate(-5 186 114)" filter="url(#chaosHardShadow)">
            <text
              x="184"
              y="124"
              textAnchor="middle"
              fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize="58"
              letterSpacing="1"
              stroke="#1A0930"
              strokeWidth="14"
              strokeLinejoin="round"
              paintOrder="stroke fill"
              fill="url(#chaosBotGrad)"
            >
              CARDS
            </text>
          </g>
        </svg>
      </div>

      {showTagline && (
        <span
          className={`text-xs sm:text-sm font-display font-extrabold tracking-[0.12em] uppercase text-[#FDE047] drop-shadow-[0_2px_0_#1D0839] ${
            size === 'sm' ? '-mt-10' : size === 'md' ? '-mt-6' : '-mt-1'
          }`}
        >
          Play Smart. Trust Nobody.
        </span>
      )}
    </div>
  );
}
