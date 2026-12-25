export function ChaosLogo({
  size = 'lg',
  showTagline = false,
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  className?: string;
}) {
  // Single clean scale — avoid stacking inner + outer CSS scale() so layouts never clip!
  const scaleClass =
    size === 'xl'
      ? ''
      : size === 'lg'
        ? 'scale-[0.86]'
        : size === 'md'
          ? 'scale-[0.68]'
          : 'scale-[0.5]';

  // Exact 4 iconic cards spaced cleanly so ZERO text ("WILD", "INFERNO", "FREEZE", "REVERSE") is cropped
  const showcaseCards = [
    {
      src: '/assets/cards/wild.jpg',
      alt: 'Wild Chaos card',
      border: '#E879F9',
      glow: 'rgba(232,121,249,0.62)',
      rot: -13,
      y: 12,
      z: 10,
    },
    {
      src: '/assets/cards/inferno.jpg',
      alt: 'Fire Inferno card',
      border: '#FF6B4A',
      glow: 'rgba(255,92,51,0.66)',
      rot: -4.5,
      y: 0,
      z: 20,
    },
    {
      src: '/assets/cards/freeze.jpg',
      alt: 'Ice Freeze card',
      border: '#38BDF8',
      glow: 'rgba(56,189,248,0.66)',
      rot: 4.5,
      y: 0,
      z: 20,
    },
    {
      src: '/assets/cards/reverse.jpg',
      alt: 'Toxic Reverse card',
      border: '#84CC16',
      glow: 'rgba(132,204,22,0.62)',
      rot: 13,
      y: 12,
      z: 10,
    },
  ];

  return (
    <div className={`inline-flex flex-col items-center select-none overflow-visible ${className}`}>
      <div
        className={`relative flex flex-col items-center justify-center origin-center overflow-visible px-5 pt-4 pb-2 ${scaleClass}`}
        style={{ width: 388 }}
      >
        {/* Ambient radial purple/gold spotlight behind logo */}
        <div
          className="absolute inset-x-6 top-2 bottom-2 rounded-full blur-2xl pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(255,212,38,0.34) 0%, rgba(168,85,247,0.52) 48%, transparent 76%)',
          }}
          aria-hidden="true"
        />

        {/* 4 Uncropped High-Resolution Cards fanned cleanly with generous outer margins */}
        <div className="relative z-10 w-full flex items-end justify-center gap-2.5 px-2 pb-2 pointer-events-none overflow-visible">
          {showcaseCards.map((c) => (
            <div
              key={c.alt}
              className="relative aspect-[140/208] w-[68px] sm:w-[72px] rounded-xl overflow-hidden border-[2.5px] bg-[#140826] shrink-0"
              style={{
                borderColor: c.border,
                transform: `translate3d(0, ${c.y}px, 0) rotate(${c.rot}deg)`,
                zIndex: c.z,
                boxShadow: `0 5px 0 #120821, 0 14px 24px rgba(0,0,0,0.7), 0 0 18px ${c.glow}`,
              }}
            >
              <img
                src={c.src}
                alt={c.alt}
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover object-center select-none pointer-events-none block"
                draggable={false}
              />
              <div
                className="absolute inset-0 pointer-events-none card-25d-sheen opacity-55"
                aria-hidden="true"
              />
              <div
                className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white/85 to-transparent pointer-events-none"
                aria-hidden="true"
              />
            </div>
          ))}
        </div>

        {/* Sculpted 3D Royal Golden Crown bridging cards & wordmark without obscuring card text */}
        <div className="relative z-30 -mt-2 -mb-6 pointer-events-none flex items-center justify-center">
          <div
            className="absolute w-16 h-10 rounded-full blur-xl pointer-events-none"
            style={{ background: 'rgba(255, 212, 38, 0.55)' }}
            aria-hidden="true"
          />
          <img
            src="/assets/ui/crown_3d.png"
            alt="Golden crown"
            loading="eager"
            decoding="async"
            className="relative w-[78px] h-auto object-contain select-none pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
            draggable={false}
          />
        </div>

        {/* Crisp Vector Arcade Wordmark with extra-generous viewBox so NO burst edge or stroke ever clips */}
        <svg
          viewBox="-24 -10 408 178"
          className="relative z-20 w-[348px] h-auto overflow-visible drop-shadow-[0_10px_22px_rgba(12,4,26,0.94)]"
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
            <filter id="chaosHardShadow" x="-20%" y="-20%" width="140%" height="150%">
              <feDropShadow dx="0" dy="6" stdDeviation="0" floodColor="#190830" floodOpacity="1" />
            </filter>
          </defs>

          {/* Energetic comic burst ribbon cleanly framed inside wide viewBox */}
          <path
            d="M32 54 L16 36 L60 40 L80 18 L180 26 L280 16 L300 38 L344 30 L328 62 L348 86 L316 98 L330 130 L270 124 L200 144 L152 130 L76 142 L48 116 L18 120 L34 90 L10 74 Z"
            fill="url(#chaosBurstGrad)"
            stroke="#1A0930"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path
            d="M44 60 L32 47 L68 50 L86 30 L180 36 L272 28 L290 48 L328 42 L314 68 L330 84 L302 94 L314 118 L264 114 L198 131 L154 120 L86 130 L60 107 L34 110 L48 87 L28 75 Z"
            fill="#28104B"
          />

          {/* Hot pink speed slash below CARDS */}
          <path
            d="M66 132 L306 112 L282 126 L318 124 L120 146 L144 134 Z"
            fill="#FF477E"
            stroke="#1A0930"
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* CHAOS title */}
          <g transform="rotate(-3.5 180 58)" filter="url(#chaosHardShadow)">
            <text
              x="180"
              y="74"
              textAnchor="middle"
              fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize="72"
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
          <g transform="rotate(-4.5 184 116)" filter="url(#chaosHardShadow)">
            <text
              x="184"
              y="126"
              textAnchor="middle"
              fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize="56"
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
          className={`text-xs sm:text-sm font-display font-extrabold tracking-[0.12em] uppercase text-[#FDE047] drop-shadow-[0_2px_0_#1D0839] whitespace-nowrap ${
            size === 'sm' ? '-mt-8' : size === 'md' ? '-mt-4' : '-mt-0.5'
          }`}
        >
          Play Smart. Trust Nobody.
        </span>
      )}
    </div>
  );
}
