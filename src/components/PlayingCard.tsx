import { useEffect, useState } from 'react';
import { CARD_BACKS, CARD_META, COLOR_META } from '../engine/deckConfig';
import type { CardBackId, CardKind, GameCard, PlayableColor } from '../engine/types';

export function ColorEmblem({
  color,
  size = 16,
  className = '',
}: {
  color: PlayableColor | 'wild';
  size?: number;
  className?: string;
}) {
  if (color === 'wild') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M4 18L2.5 8L8.5 12.5L12 5L15.5 12.5L21.5 8L20 18Z"
          fill="#FFD426"
          stroke="#4C1D95"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="14" r="2.2" fill="#FF477E" />
      </svg>
    );
  }
  switch (COLOR_META[color].symbol) {
    case 'flame':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 1.8C13.4 6.6 6.8 8.8 6.8 14.8a5.2 5.2 0 0 0 10.4 0c0-2.6-1.3-4.6-2.5-5.8 0 2.1-1.1 3.1-2.1 3.1 1-3 0-7.2-.6-10.3Z"
            fill="#FF5722"
            stroke="#7F1D1D"
            strokeWidth="1.3"
          />
          <path
            d="M12 10.2c1 2.2-1 3.6-1 5.4a2.1 2.1 0 0 0 4.2 0c0-1.4-1.2-2.7-3.2-5.4Z"
            fill="#FEF08A"
          />
        </svg>
      );
    case 'ice':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2L14.5 7.5L20.5 6.5L16.5 12L20.5 17.5L14.5 16.5L12 22L9.5 16.5L3.5 17.5L7.5 12L3.5 6.5L9.5 7.5Z"
            fill="#7DD3FC"
            stroke="#0C4A6E"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.6" fill="#FFFFFF" />
        </svg>
      );
    case 'toxic':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3a6 6 0 0 0-5.2 3l3.1 1.8a2.4 2.4 0 0 1 4.2 0L17.2 6A6 6 0 0 0 12 3ZM4.2 16.4a6 6 0 0 0 5.2 3v-3.6a2.4 2.4 0 0 1-2.1-3.6L4.2 10.4a6 6 0 0 0 0 6ZM19.8 10.4l-3.1 1.8a2.4 2.4 0 0 1-2.1 3.6v3.6a6 6 0 0 0 5.2-9Z"
            fill="#A3E635"
            stroke="#14532D"
            strokeWidth="1.1"
          />
          <circle cx="12" cy="12" r="2.3" fill="#14532D" />
          <circle cx="12" cy="12" r="1.2" fill="#ECFCCB" />
        </svg>
      );
    case 'volt':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M13.8 1.8L3.8 13.6H11L9.2 22.2L20.4 9.6H13L13.8 1.8Z"
            fill="#FEF08A"
            stroke="#78350F"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

const FAMILY_MEDALLION_BG: Record<PlayableColor | 'wild', { bg: string; ring: string }> = {
  red: { bg: 'linear-gradient(145deg, #991B1B 0%, #450A0A 100%)', ring: '#FCA5A5' },
  blue: { bg: 'linear-gradient(145deg, #0369A1 0%, #082F49 100%)', ring: '#BAE6FD' },
  green: { bg: 'linear-gradient(145deg, #166534 0%, #052E16 100%)', ring: '#BEF264' },
  yellow: { bg: 'linear-gradient(145deg, #A16207 0%, #451A03 100%)', ring: '#FEF08A' },
  wild: { bg: 'linear-gradient(145deg, #7E22CE 0%, #2E1065 100%)', ring: '#F5D0FE' },
};

/** Glowing metallic crest medallion identifying the card's elemental/chaos family */
export function CardFamilyMedallion({
  color,
  size = 20,
  className = '',
}: {
  color: PlayableColor | 'wild';
  size?: number;
  className?: string;
}) {
  const pal = FAMILY_MEDALLION_BG[color];
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border-[1.5px] shadow-[0_2px_4px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.45)] ${className}`}
      style={{
        width: size,
        height: size,
        background: pal.bg,
        borderColor: pal.ring,
      }}
      aria-hidden="true"
    >
      <ColorEmblem color={color} size={Math.round(size * 0.64)} />
    </span>
  );
}

/** Map every game card to the exact sliced high-res artwork from the user's card sheet */
export function getCardArtPath(card: Pick<GameCard, 'color' | 'kind' | 'value'>): string {
  if (card.kind === 'number') {
    const c = card.color === 'wild' ? 'red' : card.color;
    const v = Math.max(0, Math.min(9, card.value ?? 0));
    return `/assets/cards/${c}_${v}.jpg`;
  }
  return `/assets/cards/${card.kind}.jpg`;
}

/** Compact illustrated preview icon for rules/legend views using real card artwork */
export function PowerCardIllustration({ kind, size = 56 }: { kind: CardKind; size?: number }) {
  return (
    <img
      src={`/assets/cards/${kind}.jpg`}
      alt={CARD_META[kind].name}
      style={{ width: size, height: Math.round(size * 1.38) }}
      className="object-cover rounded-lg border border-white/25 shadow-md select-none pointer-events-none"
      draggable={false}
    />
  );
}

const DEFAULT_ACTION_COLOR: Partial<Record<CardKind, PlayableColor>> = {
  skip: 'red',
  reverse: 'green',
  draw2: 'blue',
};

const SUIT_RING_HEX: Record<PlayableColor, string> = {
  red: '#FF4E42',
  blue: '#38BDF8',
  green: '#84CC16',
  yellow: '#FACC15',
};

export function CardBackView({
  cardBackId = 'chaos_crown',
  size = 'md',
  stacked = false,
  className = '',
}: {
  cardBackId?: CardBackId;
  size?: 'sm' | 'md' | 'lg';
  stacked?: boolean;
  className?: string;
}) {
  const meta = CARD_BACKS.find((b) => b.id === cardBackId) ?? CARD_BACKS[0];
  const dims =
    size === 'lg'
      ? 'w-24 h-36 sm:w-28 sm:h-42 rounded-2xl'
      : size === 'md'
        ? 'w-20 h-29 sm:w-24 sm:h-35 rounded-xl'
        : 'w-12 h-18 rounded-lg';

  const imgSrc = cardBackId !== 'chaos_crown' && meta.image ? meta.image : '/assets/cards/card_back.jpg';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imgSrc]);

  return (
    <div
      className={`relative overflow-hidden shrink-0 bg-gradient-to-br from-[#4C1D95] via-[#2E1065] to-[#120624] border-2 border-[#FFD426] ${dims} ${
        stacked ? 'deck-stack-shadow' : 'card-surface'
      } ${className}`}
    >
      {!imgFailed ? (
        <img
          src={imgSrc}
          alt="Chaos Cards deck back"
          loading="eager"
          decoding="async"
          fetchPriority={size === 'lg' ? 'high' : 'auto'}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center select-none pointer-events-none block"
          draggable={false}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <img
            src="/assets/ui/crown_3d.png"
            alt="Chaos crown"
            className="w-2/3 h-auto object-contain opacity-95"
            draggable={false}
          />
        </div>
      )}
    </div>
  );
}

export interface PlayingCardProps {
  card: GameCard;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  playable?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  colorblindPatterns?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  className?: string;
}

const SUIT_BORDER_STYLE: Record<
  PlayableColor | 'wild',
  { border: string; edge: string; glow: string; rim: string }
> = {
  red: {
    border: '#FF6B4A',
    edge: '#6B130B',
    glow: 'rgba(255, 92, 51, 0.68)',
    rim: 'rgba(255, 190, 148, 0.72)',
  },
  blue: {
    border: '#38BDF8',
    edge: '#0B3A5E',
    glow: 'rgba(56, 189, 248, 0.68)',
    rim: 'rgba(186, 230, 253, 0.76)',
  },
  green: {
    border: '#84CC16',
    edge: '#1C470D',
    glow: 'rgba(132, 204, 22, 0.65)',
    rim: 'rgba(217, 249, 157, 0.72)',
  },
  yellow: {
    border: '#FFD426',
    edge: '#6E4804',
    glow: 'rgba(255, 212, 38, 0.74)',
    rim: 'rgba(254, 249, 195, 0.8)',
  },
  wild: {
    border: '#E879F9',
    edge: '#2E1065',
    glow: 'rgba(192, 132, 252, 0.74)',
    rim: 'rgba(245, 208, 254, 0.78)',
  },
};

export function PlayingCard({
  card,
  size = 'md',
  playable = true,
  dimmed = false,
  selected = false,
  colorblindPatterns = false,
  onClick,
  onDoubleClick,
  onContextMenu,
  className = '',
}: PlayingCardProps) {
  const isWild = card.color === 'wild';
  const isNumber = card.kind === 'number';
  const meta = CARD_META[card.kind];
  const colorMeta = isWild ? null : COLOR_META[card.color as PlayableColor];
  const artSrc = getCardArtPath(card);
  const familyKey: PlayableColor | 'wild' = isWild ? 'wild' : (card.color as PlayableColor);
  const suitStyle = SUIT_BORDER_STYLE[familyKey];
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [artSrc]);

  // Colored basic action cards (Skip/Reverse/Draw2) share one artwork each; when
  // dealt in a different suit color, apply a subtle tint wash so players
  // immediately recognize the matching color alongside the family medallion.
  const needsSuitTint =
    !isWild && !isNumber && DEFAULT_ACTION_COLOR[card.kind] !== card.color;
  const suitColor = !isWild ? (card.color as PlayableColor) : null;

  const sizeClass =
    size === 'lg'
      ? 'w-[108px] h-[160px] sm:w-[122px] sm:h-[181px] rounded-2xl'
      : size === 'md'
        ? 'w-[84px] h-[125px] sm:w-[94px] sm:h-[140px] rounded-xl'
        : size === 'sm'
          ? 'w-[64px] h-[95px] rounded-xl'
          : 'w-[48px] h-[71px] rounded-lg';

  const InteractiveTag = onClick ? 'button' : 'div';
  const ariaLabel = `${isWild ? 'Wild' : colorMeta!.name} ${meta.name}${isNumber ? ` ${card.value}` : ''}`;

  const cssVars = {
    '--card-edge': suitStyle.edge,
    '--card-glow': playable && !dimmed ? suitStyle.glow : 'rgba(16, 8, 32, 0.35)',
    '--card-rim': playable && !dimmed ? suitStyle.rim : 'rgba(255, 255, 255, 0.2)',
    borderColor: selected ? '#FFD426' : suitStyle.border,
  } as React.CSSProperties;

  const medallionSize = size === 'lg' ? 24 : size === 'md' ? 19 : 16;

  return (
    <InteractiveTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
      aria-label={onClick ? ariaLabel : undefined}
      className={[
        'group relative block overflow-hidden select-none shrink-0 border-[2.5px] bg-[#140826]',
        sizeClass,
        selected
          ? '-translate-y-6 scale-105 z-30 ring-[2px] ring-[#FFF57A] card-surface-playable card-tactile-physics'
          : playable && onClick
            ? 'hover:-translate-y-3.5 hover:scale-[1.06] hover:z-20 cursor-pointer card-surface-playable card-tactile-physics'
            : dimmed
              ? 'card-surface opacity-45 grayscale-[38%] transition-opacity duration-150'
              : 'card-surface',
        onClick ? 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD426]' : '',
        className,
      ].join(' ')}
      style={cssVars}
    >
      {/* Full-bleed crisp aspect-matched illustrated card art with instant fallback */}
      {!imgFailed ? (
        <img
          src={artSrc}
          alt={ariaLabel}
          loading="eager"
          decoding="async"
          fetchPriority={size === 'lg' ? 'high' : 'auto'}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center select-none pointer-events-none block"
          draggable={false}
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center p-1.5 text-center gap-1"
          style={{
            background: isWild
              ? 'linear-gradient(155deg, #9333EA 0%, #3B0764 55%, #16092B 100%)'
              : `linear-gradient(155deg, ${SUIT_RING_HEX[card.color as PlayableColor]} 0%, ${suitStyle.edge} 85%)`,
          }}
        >
          <ColorEmblem color={familyKey} size={size === 'lg' ? 36 : size === 'md' ? 28 : 20} />
          <span className="font-display font-extrabold italic text-white leading-none drop-shadow-[0_2px_0_rgba(0,0,0,0.65)]" style={{ fontSize: isNumber ? (size === 'lg' ? 34 : 24) : 11 }}>
            {isNumber ? card.value : meta.shortLabel}
          </span>
        </div>
      )}

      {/* Suit color tint wash only when an action card is dealt in a non-default color */}
      {needsSuitTint && suitColor && (
        <div
          className="absolute inset-0 pointer-events-none mix-blend-color opacity-72"
          style={{ backgroundColor: SUIT_RING_HEX[suitColor] }}
          aria-hidden="true"
        />
      )}

      {/* Custom metallic card family emblem medallion (top-right corner) */}
      {(size === 'lg' || size === 'md' || needsSuitTint || colorblindPatterns) && size !== 'xs' && (
        <div className="absolute top-1.5 right-1.5 z-10 pointer-events-none">
          <CardFamilyMedallion color={familyKey} size={medallionSize} />
        </div>
      )}

      {/* Glossy 2.5D specular foil sheen + top bevel highlight + inner glowing rim */}
      {!dimmed && (
        <div
          className="absolute inset-0 pointer-events-none card-25d-sheen opacity-60 group-hover:opacity-92 transition-opacity duration-150"
          aria-hidden="true"
        />
      )}
      <div
        className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white/80 to-transparent pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/25 pointer-events-none"
        aria-hidden="true"
      />
    </InteractiveTag>
  );
}
