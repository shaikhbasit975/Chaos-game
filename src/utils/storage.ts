import type {
  ArenaThemeId,
  CardBackId,
  GameSettings,
  PlayerProfile,
  PlayerStats,
} from '../engine/types';

const KEYS = {
  profile: 'chaos_cards_profile_v1',
  stats: 'chaos_cards_stats_v1',
  settings: 'chaos_cards_settings_v1',
  cosmetics: 'chaos_cards_cosmetics_v1',
};

export interface CosmeticsState {
  arenaTheme: ArenaThemeId;
  cardBack: CardBackId;
}

export const DEFAULT_PROFILE: PlayerProfile = {
  nickname: 'Wildcard',
  avatarId: 'chaos_cat',
  avatarColor: '#8B5CF6',
};

export const DEFAULT_STATS: PlayerStats = {
  matchesPlayed: 0,
  wins: 0,
  losses: 0,
  currentStreak: 0,
  bestStreak: 0,
  powerCardsUsed: {},
  attacksBlocked: 0,
  attacksReflected: 0,
  swapsUsed: 0,
  chaosKingUsed: 0,
  speedWins: 0,
  comebackWins: 0,
  xp: 0,
};

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.25,
  sfxVolume: 0.65,
  cardSnapPack: 'classic',
  powerFxPack: 'arcade',
  haptics: true,
  reducedMotion: false,
  colorblindPatterns: true,
  graphicsQuality: 'high',
  language: 'en',
};

export const DEFAULT_COSMETICS: CosmeticsState = {
  arenaTheme: 'neon_underground',
  cardBack: 'chaos_crown',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

export const storage = {
  loadProfile: (): PlayerProfile => readJson(KEYS.profile, DEFAULT_PROFILE),
  saveProfile: (p: PlayerProfile) => writeJson(KEYS.profile, p),

  loadStats: (): PlayerStats => readJson(KEYS.stats, DEFAULT_STATS),
  saveStats: (s: PlayerStats) => writeJson(KEYS.stats, s),

  loadSettings: (): GameSettings => readJson(KEYS.settings, DEFAULT_SETTINGS),
  saveSettings: (s: GameSettings) => writeJson(KEYS.settings, s),

  loadCosmetics: (): CosmeticsState => readJson(KEYS.cosmetics, DEFAULT_COSMETICS),
  saveCosmetics: (c: CosmeticsState) => writeJson(KEYS.cosmetics, c),

  resetAll: () => {
    try {
      Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore
    }
  },
};

export function levelFromXp(xp: number): { level: number; progress: number; nextLevelXp: number } {
  const level = Math.max(1, Math.floor(xp / 250) + 1);
  const currentBase = (level - 1) * 250;
  const nextLevelXp = level * 250;
  return {
    level,
    progress: Math.min(1, (xp - currentBase) / 250),
    nextLevelXp,
  };
}
