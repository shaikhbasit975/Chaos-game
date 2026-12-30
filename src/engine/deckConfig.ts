import type {
  ArenaThemeId,
  CardBackId,
  CardKind,
  GameMode,
  PlayableColor,
  PowerCardKind,
  RoomSettings,
} from './types';

export const PROTOCOL_VERSION = 1;

export const PLAYABLE_COLORS: PlayableColor[] = ['red', 'blue', 'green', 'yellow'];

export interface ColorMeta {
  id: PlayableColor;
  name: string;
  family: string;
  bg: string;
  bgDark: string;
  ink: string;
  accent: string;
  symbol: 'flame' | 'ice' | 'toxic' | 'volt';
}

export const COLOR_META: Record<PlayableColor, ColorMeta> = {
  red: {
    id: 'red',
    name: 'Red',
    family: 'Fire',
    bg: '#E8252D',
    bgDark: '#A70F18',
    ink: '#FFFFFF',
    accent: '#FFD1DF',
    symbol: 'flame',
  },
  blue: {
    id: 'blue',
    name: 'Blue',
    family: 'Ice',
    bg: '#1670E0',
    bgDark: '#0A4AAE',
    ink: '#FFFFFF',
    accent: '#D6F7FF',
    symbol: 'ice',
  },
  green: {
    id: 'green',
    name: 'Green',
    family: 'Toxic',
    bg: '#1FA343',
    bgDark: '#0F7A2C',
    ink: '#FFFFFF',
    accent: '#F0FFBF',
    symbol: 'toxic',
  },
  yellow: {
    id: 'yellow',
    name: 'Yellow',
    family: 'Electric',
    bg: '#FFC400',
    bgDark: '#D18E00',
    ink: '#241500',
    accent: '#FFE0C7',
    symbol: 'volt',
  },
};

export interface CardMeta {
  kind: CardKind;
  name: string;
  shortLabel: string;
  description: string;
  category: 'number' | 'basic_action' | 'power';
  isWild?: boolean;
  needsColor?: boolean;
  needsTarget?: boolean;
  isAttack?: boolean;
  isReaction?: boolean;
}

export const CARD_META: Record<CardKind, CardMeta> = {
  number: {
    kind: 'number',
    name: 'Number',
    shortLabel: '',
    description: 'Match the active color or number.',
    category: 'number',
  },
  skip: {
    kind: 'skip',
    name: 'Skip',
    shortLabel: 'SKIP',
    description: 'Next player loses their turn.',
    category: 'basic_action',
  },
  reverse: {
    kind: 'reverse',
    name: 'Reverse',
    shortLabel: 'REV',
    description: 'Flip turn direction. Acts as Skip in 2-player.',
    category: 'basic_action',
  },
  draw2: {
    kind: 'draw2',
    name: 'Draw Two',
    shortLabel: '+2',
    description: 'Next player draws 2 cards unless countered.',
    category: 'basic_action',
    isAttack: true,
  },
  wild: {
    kind: 'wild',
    name: 'Wild',
    shortLabel: 'WILD',
    description: 'Choose the next active color.',
    category: 'basic_action',
    isWild: true,
    needsColor: true,
  },
  inferno: {
    kind: 'inferno',
    name: 'Inferno',
    shortLabel: '+4',
    description: 'Choose a color and force next player to draw 4.',
    category: 'basic_action',
    isWild: true,
    needsColor: true,
    isAttack: true,
  },
  freeze: {
    kind: 'freeze',
    name: 'Freeze',
    shortLabel: 'FRZ',
    description: 'Choose an opponent to skip their next turn.',
    category: 'power',
    isWild: true,
    needsTarget: true,
    isAttack: true,
  },
  steal: {
    kind: 'steal',
    name: 'Steal',
    shortLabel: 'STEAL',
    description: 'Snatch one random card from an opponent.',
    category: 'power',
    isWild: true,
    needsTarget: true,
    isAttack: true,
  },
  swap: {
    kind: 'swap',
    name: 'Swap',
    shortLabel: 'SWAP',
    description: 'Trade your entire hand with an opponent.',
    category: 'power',
    isWild: true,
    needsTarget: true,
    isAttack: true,
  },
  shield: {
    kind: 'shield',
    name: 'Shield',
    shortLabel: 'SHLD',
    description: 'Block one eligible incoming attack.',
    category: 'power',
    isWild: true,
    isReaction: true,
  },
  mirror: {
    kind: 'mirror',
    name: 'Mirror',
    shortLabel: 'MIRR',
    description: 'Reflect an incoming attack back at its sender.',
    category: 'power',
    isWild: true,
    isReaction: true,
  },
  time_bomb: {
    kind: 'time_bomb',
    name: 'Time Bomb',
    shortLabel: 'BOMB',
    description: 'Attach a bomb. After 3 affected turns, holder draws 4.',
    category: 'power',
    isWild: true,
    needsTarget: true,
    isAttack: true,
  },
  ghost: {
    kind: 'ghost',
    name: 'Ghost',
    shortLabel: 'GHST',
    description: 'Block the next targeted attack until your next turn.',
    category: 'power',
    isWild: true,
    isReaction: true,
  },
  roulette: {
    kind: 'roulette',
    name: 'Roulette',
    shortLabel: 'ROUL',
    description: 'Spin a balanced surprise effect from the chaos pool.',
    category: 'power',
    isWild: true,
    needsColor: true,
  },
  magnet: {
    kind: 'magnet',
    name: 'Magnet',
    shortLabel: 'MAGN',
    description: 'Pull one random card from each opponent.',
    category: 'power',
    isWild: true,
  },
  equalizer: {
    kind: 'equalizer',
    name: 'Equalizer',
    shortLabel: 'EQLZ',
    description: 'Redistribute all hand cards evenly across players.',
    category: 'power',
    isWild: true,
  },
  dictator: {
    kind: 'dictator',
    name: 'Dictator',
    shortLabel: 'DICT',
    description: 'Pick exactly which opponent takes the next turn.',
    category: 'power',
    isWild: true,
    needsTarget: true,
  },
  tornado: {
    kind: 'tornado',
    name: 'Tornado',
    shortLabel: 'TORN',
    description: 'Rotate every remaining player hand around the table.',
    category: 'power',
    isWild: true,
  },
  chaos_king: {
    kind: 'chaos_king',
    name: 'Chaos King',
    shortLabel: 'KING',
    description: 'Trigger a dramatic table-wide chaos event.',
    category: 'power',
    isWild: true,
    needsColor: true,
  },
};

/**
 * Exact 120-card balanced deck configuration:
 *  - 76 number cards (4 colors * [1x0 + 2x(1..9)] = 76)
 *  - 24 basic action cards (4 colors * [2 skip + 1 reverse + 1 draw2] + 4 wild + 4 inferno = 24)
 *  - 20 advanced power cards
 */
export const DECK_CONFIG = {
  totalCards: 120,
  numberCardsPerColor: { zero: 1, oneToNine: 2 },
  basicActionPerColor: {
    skip: 2,
    reverse: 1,
    draw2: 1,
  },
  basicActionWild: {
    wild: 4,
    inferno: 4,
  },
  powerCards: {
    freeze: 2,
    steal: 2,
    swap: 2,
    shield: 2,
    mirror: 2,
    time_bomb: 2,
    ghost: 2,
    roulette: 1,
    magnet: 1,
    equalizer: 1,
    dictator: 1,
    tornado: 1,
    chaos_king: 1,
  } as Record<PowerCardKind, number>,
};

/** Power cards that stay out of the deck until the host unlocks Premium. */
export const PREMIUM_POWERS: PowerCardKind[] = ['swap', 'magnet', 'equalizer', 'dictator', 'tornado', 'chaos_king'];

export const MAX_ATTACK_STACK = 16;
export const MAX_REFLECTION_DEPTH = 3;
export const TIME_BOMB_TICKS = 3;

export const HUMOROUS_QUIPS = [
  'Betrayal detected!',
  'That was personal.',
  'Not today!',
  'Trust nobody.',
  'Revenge unlocked.',
  'Absolute chaos!',
  'You just made an enemy.',
  'Friendship temporarily suspended.',
  'Cold-blooded.',
  'Clean robbery.',
];

export const MODE_META: Record<
  GameMode,
  { id: GameMode; name: string; tagline: string; defaultTimer: number; color: string }
> = {
  classic: {
    id: 'classic',
    name: 'Classic Chaos',
    tagline: 'Numbers, actions & optional power twists.',
    defaultTimer: 20,
    color: '#34D8FF',
  },
  extreme: {
    id: 'extreme',
    name: 'Extreme Chaos',
    tagline: 'All 13 power cards & wild table events.',
    defaultTimer: 20,
    color: '#FF477E',
  },
  speed: {
    id: 'speed',
    name: 'Speed Rush',
    tagline: '5-second turns. Hesitate and draw.',
    defaultTimer: 5,
    color: '#D6FF43',
  },
  team: {
    id: 'team',
    name: 'Team Battle',
    tagline: '2v2, 3v3, or 4v4. Whole squad must finish.',
    defaultTimer: 20,
    color: '#8B5CF6',
  },
  bot: {
    id: 'bot',
    name: 'Bot Battle',
    tagline: 'Instant offline match vs smart bots.',
    defaultTimer: 20,
    color: '#FF8736',
  },
};

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  roomName: 'Midnight Chaos',
  maxPlayers: 4,
  mode: 'extreme',
  startingCards: 7,
  turnDurationSec: 20,
  powerCardsEnabled: true,
  stackingEnabled: true,
  chaosEventsEnabled: true,
  chaosEventEveryTurns: 8,
  isPrivate: false,
  pin: '',
  botCount: 3,
  botDifficulty: 'medium',
};

export interface AvatarDef {
  id: string;
  name: string;
  mood: string;
  defaultColor: string;
}

export const AVATAR_CATALOG: AvatarDef[] = [
  { id: 'angry_potato', name: 'Ace King', mood: 'Rules the table', defaultColor: '#FFD166' },
  { id: 'chaos_cat', name: 'Chaos Cat', mood: 'Knocks cups off', defaultColor: '#8B5CF6' },
  { id: 'evil_panda', name: 'Bandit Panda', mood: 'Plotting revenge', defaultColor: '#FF477E' },
  { id: 'sneaky_fox', name: 'Sly Fox', mood: 'Hiding wilds', defaultColor: '#FF8736' },
  { id: 'crazy_robot', name: 'Robo Vex', mood: 'Overclocked', defaultColor: '#34D8FF' },
  { id: 'sleepy_ghost', name: 'Chill Ghost', mood: 'Immune & unbothered', defaultColor: '#B8A9FF' },
  { id: 'mischievous_alien', name: 'Alien Gremlin', mood: 'Steals your best card', defaultColor: '#D6FF43' },
  { id: 'angry_chicken', name: 'DJ Rooster', mood: 'Always shouting', defaultColor: '#FFD166' },
  { id: 'pirate_skull', name: 'Pirate Skull', mood: 'Holds grudges', defaultColor: '#FF477E' },
  { id: 'neon_frog', name: 'Smug Frog', mood: 'Knows you have +4', defaultColor: '#7DFF9B' },
  { id: 'grumpy_cactus', name: 'Shadow Ninja', mood: 'Silent ambush', defaultColor: '#8B5CF6' },
  { id: 'disco_bomb', name: 'Ticking Bomb', mood: 'Short fuse', defaultColor: '#FF8736' },
];

export const AVATAR_COLORS = [
  '#FF477E',
  '#8B5CF6',
  '#34D8FF',
  '#D6FF43',
  '#FF8736',
  '#FFD166',
  '#7DFF9B',
  '#F8F7FC',
];

export const BOT_NAMES = [
  'Spud Lord',
  'Vex',
  'Jinx',
  'Mochi',
  'Byte',
  'Hex',
  'Pickles',
  'Bramble',
];

export const QUICK_EMOTES = [
  { id: 'laugh', label: 'Ha!' },
  { id: 'revenge', label: 'Payback!' },
  { id: 'oops', label: 'Oops!' },
  { id: 'nice', label: 'Rude!' },
  { id: 'hurry', label: 'Faster!' },
  { id: 'chaos', label: 'CHAOS!' },
];

export interface ArenaThemeMeta {
  id: ArenaThemeId;
  name: string;
  subtitle: string;
  image?: string;
  bgBase: string;
  accent: string;
  unlockLevel: number;
}

export const ARENA_THEMES: ArenaThemeMeta[] = [
  {
    id: 'neon_underground',
    name: 'Royal Red',
    subtitle: 'Crimson velvet & golden lights.',
    image: '/assets/arena/neon_underground.jpg',
    bgBase: '#100D1C',
    accent: '#8B5CF6',
    unlockLevel: 1,
  },
  {
    id: 'toxic_lab',
    name: 'Toxic Laboratory',
    subtitle: 'Dark slate hex grid & acid rim.',
    image: '/assets/arena/toxic_lab.jpg',
    bgBase: '#0C1410',
    accent: '#D6FF43',
    unlockLevel: 1,
  },
  {
    id: 'frozen_kingdom',
    name: 'Frozen Kingdom',
    subtitle: 'Obsidian cavern & ice crystal frame.',
    image: '/assets/arena/frozen_kingdom.jpg',
    bgBase: '#0A1420',
    accent: '#34D8FF',
    unlockLevel: 1,
  },
  {
    id: 'pirate_hideout',
    name: 'Pirate Hideout',
    subtitle: 'Charred oak planks & amber lanterns.',
    bgBase: '#18100C',
    accent: '#FF8736',
    unlockLevel: 1,
  },
  {
    id: 'space_madness',
    name: 'Space Madness',
    subtitle: 'Deep nebula void & orbital rings.',
    bgBase: '#090B1A',
    accent: '#FF477E',
    unlockLevel: 1,
  },
  {
    id: 'midnight_casino',
    name: 'Midnight Casino',
    subtitle: 'High-stakes obsidian & brass trim.',
    bgBase: '#0E0B14',
    accent: '#FFD166',
    unlockLevel: 1,
  },
];

export interface CardBackMeta {
  id: CardBackId;
  name: string;
  image?: string;
  accent: string;
}

export const CARD_BACKS: CardBackMeta[] = [
  {
    id: 'chaos_crown',
    name: 'Chaos Crown',
    image: '/assets/cards/card_back.jpg',
    accent: '#D6FF43',
  },
  {
    id: 'electric_grid',
    name: 'Electric Grid',
    image: '/assets/cards/back_electric.jpg',
    accent: '#34D8FF',
  },
  {
    id: 'acid_hazard',
    name: 'Acid Hazard',
    image: '/assets/cards/back_acid.jpg',
    accent: '#D6FF43',
  },
  {
    id: 'royal_obsidian',
    name: 'Royal Obsidian',
    image: '/assets/cards/back_royal.jpg',
    accent: '#FF477E',
  },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  check: (stats: {
    wins: number;
    swapsUsed: number;
    attacksBlocked: number;
    comebackWins: number;
    speedWins: number;
    chaosKingUsed: number;
    matchesPlayed: number;
  }) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_blood',
    title: 'First Blood',
    description: 'Win your very first match.',
    check: (s) => s.wins >= 1,
  },
  {
    id: 'betrayal_master',
    title: 'Betrayal Master',
    description: 'Use Swap ten times.',
    check: (s) => s.swapsUsed >= 10,
  },
  {
    id: 'untouchable',
    title: 'Untouchable',
    description: 'Block attacks five times.',
    check: (s) => s.attacksBlocked >= 5,
  },
  {
    id: 'comeback_king',
    title: 'Comeback King',
    description: 'Win after holding the largest hand.',
    check: (s) => s.comebackWins >= 1,
  },
  {
    id: 'speed_demon',
    title: 'Speed Demon',
    description: 'Win a Speed Rush match.',
    check: (s) => s.speedWins >= 1,
  },
  {
    id: 'ultimate_chaos',
    title: 'Ultimate Chaos',
    description: 'Activate Chaos King ten times.',
    check: (s) => s.chaosKingUsed >= 10,
  },
  {
    id: 'regular',
    title: 'Table Regular',
    description: 'Play five matches.',
    check: (s) => s.matchesPlayed >= 5,
  },
];

export function estimateMatchDurationMinutes(settings: RoomSettings): string {
  const base = settings.startingCards * 0.65;
  const playerFactor = Math.max(1, settings.maxPlayers * 0.55);
  const timerFactor = settings.turnDurationSec <= 8 ? 0.6 : settings.turnDurationSec >= 30 ? 1.3 : 1;
  const modeFactor = settings.mode === 'extreme' ? 1.25 : settings.mode === 'speed' ? 0.55 : 1;
  const raw = Math.round(base * playerFactor * timerFactor * modeFactor);
  const low = Math.max(2, raw - 1);
  const high = Math.max(low + 2, raw + 3);
  return `${low}–${high} min`;
}
