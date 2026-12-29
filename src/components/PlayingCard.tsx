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
  if (card.color !== 'wild' && (card.kind === 'skip' || card.kind === 'reverse' || card.kind === 'draw2')) {
    return `/assets/cards/${card.color}_${card.kind}.jpg`;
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

export const CARD_SIZE = {
  xs: { w: 40, h: 58 },
  sm: { w: 58, h: 84 },
  md: { w: 72, h: 104 },
  lg: { w: 84, h: 122 },
} as const;

const CARD_SIZE_CLASS = {
  xs: 'w-10 h-[58px] rounded-lg',
  sm: 'w-[58px] h-[84px] rounded-lg',
  md: 'w-[72px] h-[104px] rounded-xl',
  lg: 'w-[84px] h-[122px] rounded-2xl',
} as const;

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
  const dims = CARD_SIZE_CLASS[size];

  const imgSrc = cardBackId !== 'chaos_crown' && meta.image ? meta.image : '/assets/cards/card_back.jpg';

  return (
    <div
      className={`relative overflow-hidden shrink-0 ${dims} ${
        stacked ? 'deck-stack-shadow' : 'card-surface'
      } ${className}`}
    >
      <img
        src={imgSrc}
        alt="Chaos Cards deck back"
        className="w-full h-full object-fill select-none pointer-events-none"
        draggable={false}
      />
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
  const meta = CARD_META[card.kind];
  const artSrc = getCardArtPath(card);
  const InteractiveTag = onClick ? 'button' : 'div';
  const colorName = isWild ? 'Wild' : COLOR_META[card.color as PlayableColor].name;
  const ariaLabel = `${colorName} ${meta.name}${card.kind === 'number' ? ` ${card.value}` : ''}`;

  return (
    <InteractiveTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
      aria-label={onClick ? ariaLabel : undefined}
      className={[
        'card-face relative block overflow-hidden select-none shrink-0 bg-white',
        CARD_SIZE_CLASS[size],
        selected ? 'card-selected' : playable && onClick ? 'card-playable cursor-pointer' : '',
        dimmed ? 'card-dimmed' : '',
        className,
      ].join(' ')}
    >
      <img src={artSrc} alt={ariaLabel} className="w-full h-full object-fill select-none pointer-events-none block" draggable={false} />
      {(size === 'md' || size === 'lg' || colorblindPatterns) && (
        <span className="absolute top-1 right-1 pointer-events-none">
          <CardFamilyMedallion color={isWild ? 'wild' : (card.color as PlayableColor)} size={size === 'lg' ? 20 : 17} />
        </span>
      )}
    </InteractiveTag>
  );
}
