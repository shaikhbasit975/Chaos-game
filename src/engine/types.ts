export type CardColor = 'red' | 'blue' | 'green' | 'yellow' | 'wild';
export type PlayableColor = Exclude<CardColor, 'wild'>;

export type BasicActionKind = 'skip' | 'reverse' | 'draw2' | 'wild' | 'inferno';

export type PowerCardKind =
  | 'freeze'
  | 'steal'
  | 'swap'
  | 'shield'
  | 'mirror'
  | 'time_bomb'
  | 'ghost'
  | 'roulette'
  | 'magnet'
  | 'equalizer'
  | 'dictator'
  | 'tornado'
  | 'chaos_king';

export type CardKind = 'number' | BasicActionKind | PowerCardKind;

export interface GameCard {
  id: string;
  color: CardColor;
  kind: CardKind;
  value?: number; // 0-9 for number cards
}

export type GameMode = 'classic' | 'extreme' | 'speed' | 'team' | 'bot';
export type BotDifficulty = 'easy' | 'medium' | 'hard';
export type ArenaThemeId =
  | 'neon_underground'
  | 'toxic_lab'
  | 'frozen_kingdom'
  | 'pirate_hideout'
  | 'space_madness'
  | 'midnight_casino';
export type CardBackId = 'chaos_crown' | 'electric_grid' | 'acid_hazard' | 'royal_obsidian';

export interface RoomSettings {
  roomName: string;
  maxPlayers: number; // 2-8
  mode: GameMode;
  startingCards: 5 | 7 | 10;
  turnDurationSec: number; // 5-45
  powerCardsEnabled: boolean;
  stackingEnabled: boolean;
  chaosEventsEnabled: boolean;
  chaosEventEveryTurns: number;
  isPrivate: boolean;
  pin: string; // 4-digit optional PIN
  botCount: number;
  botDifficulty: BotDifficulty;
}

export interface PlayerProfile {
  nickname: string;
  avatarId: string;
  avatarColor: string;
}

export interface PlayerStats {
  matchesPlayed: number;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  powerCardsUsed: Record<string, number>;
  attacksBlocked: number;
  attacksReflected: number;
  swapsUsed: number;
  chaosKingUsed: number;
  speedWins: number;
  comebackWins: number;
  xp: number;
}

export type CardSnapPack = 'classic' | 'wooden' | 'crisp_foil' | 'arcade_pop';
export type PowerFxPack = 'arcade' | 'cosmic' | 'cinematic' | 'retro_8bit';

export interface GameSettings {
  musicVolume: number; // 0-1
  sfxVolume: number; // 0-1
  cardSnapPack: CardSnapPack;
  powerFxPack: PowerFxPack;
  haptics: boolean;
  reducedMotion: boolean;
  colorblindPatterns: boolean;
  graphicsQuality: 'high' | 'low';
  language: 'en';
}

export interface MatchPlayerStats {
  powerCardsUsed: number;
  attacksBlocked: number;
  attacksReflected: number;
  cardsStolen: number;
  cardsForcedOnOthers: number;
  peakHandSize: number;
  timesBetrayed: number;
  chaosCallsMade: number;
  chaosCatchesMade: number;
  turnsTaken: number;
  fastMoves: number;
}

export interface PlayerState {
  id: string;
  nickname: string;
  avatarId: string;
  avatarColor: string;
  isBot: boolean;
  botDifficulty?: BotDifficulty;
  isHost: boolean;
  connected: boolean;
  ready: boolean;
  teamId: 0 | 1 | null;
  hand: GameCard[];
  finishedOrder: number | null;
  frozenTurns: number;
  ghostProtected: boolean; // expires after next completed turn
  chaosCalled: boolean;
  stats: MatchPlayerStats;
}

export interface PublicPlayerView {
  id: string;
  nickname: string;
  avatarId: string;
  avatarColor: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  ready: boolean;
  teamId: 0 | 1 | null;
  handCount: number;
  finishedOrder: number | null;
  frozenTurns: number;
  ghostProtected: boolean;
  hasShieldInHand?: never; // explicitly never leaked
  chaosCalled: boolean;
  needsChaosCall: boolean;
  stats: MatchPlayerStats;
}

export interface ActiveBomb {
  holderId: string;
  plantedById: string;
  turnsLeft: number; // explodes at 0 -> holder draws 4
}

export type ChaosEventType =
  | 'card_rain'
  | 'color_lock'
  | 'speed_madness'
  | 'hand_tornado'
  | 'double_trouble'
  | 'silent_round'
  | 'reverse_reality'
  | 'card_tax';

export interface PendingAttack {
  sourcePlayerId: string;
  targetPlayerId: string;
  drawCount: number;
  kind: 'draw2' | 'inferno' | 'steal' | 'swap' | 'time_bomb' | 'freeze';
  reflectionDepth: number;
  canStack: boolean;
  canShield: boolean;
  canMirror: boolean;
  canGhost: boolean;
}

export interface PendingChoice {
  playerId: string;
  card: GameCard;
  needsColor: boolean;
  needsTarget: boolean;
  validTargetIds: string[];
}

export type FxType =
  | 'freeze'
  | 'inferno'
  | 'steal'
  | 'swap'
  | 'shield'
  | 'mirror'
  | 'time_bomb'
  | 'bomb_explode'
  | 'ghost'
  | 'tornado'
  | 'magnet'
  | 'equalizer'
  | 'chaos_king'
  | 'chaos_event'
  | 'draw'
  | 'chaos_call'
  | 'chaos_catch'
  | 'victory';

export interface FxEvent {
  id: string;
  type: FxType;
  label: string;
  quip?: string;
  actorId?: string;
  targetId?: string;
  timestamp: number;
}

export interface MatchAward {
  id: string;
  title: string;
  playerId: string;
  playerName: string;
  detail: string;
}

export interface GameSnapshot {
  id: string;
  phase: 'playing' | 'finished';
  settings: RoomSettings;
  players: PlayerState[];
  drawPile: GameCard[];
  discardPile: GameCard[];
  activeColor: PlayableColor;
  direction: 1 | -1;
  currentTurnIndex: number;
  turnCount: number;
  completedTurnsSinceEvent: number;
  turnStartedAt: number;
  turnDurationSec: number;
  pendingAttack: PendingAttack | null;
  pendingDrawCardId: string | null; // card newly drawn that can be played immediately
  activeBombs: ActiveBomb[];
  colorLockTurns: number;
  colorLockColor: PlayableColor | null;
  speedMadnessTurns: number;
  silentRoundTurns: number;
  doubleTroubleActive: boolean;
  winnerPlayerIds: string[];
  winnerTeamId: 0 | 1 | null;
  startedAt: number;
  endedAt: number | null;
  awards: MatchAward[];
  lastEvent: FxEvent | null;
  log: FxEvent[];
  processedActionIds: string[];
  rngSeed: number;
}

export interface ClientGameView {
  id: string;
  phase: 'playing' | 'finished';
  settings: RoomSettings;
  selfId: string;
  myHand: GameCard[];
  players: PublicPlayerView[];
  topCard: GameCard;
  drawPileCount: number;
  discardPileCount: number;
  activeColor: PlayableColor;
  direction: 1 | -1;
  currentTurnPlayerId: string;
  turnCount: number;
  turnStartedAt: number;
  turnDurationSec: number;
  pendingAttack: PendingAttack | null;
  pendingDrawCardId: string | null;
  activeBombs: ActiveBomb[];
  colorLockTurns: number;
  colorLockColor: PlayableColor | null;
  speedMadnessTurns: number;
  silentRoundTurns: number;
  doubleTroubleActive: boolean;
  legalCardIds: string[];
  reactionCardIds: string[];
  canCallChaos: boolean;
  catchablePlayerIds: string[];
  winnerPlayerIds: string[];
  winnerTeamId: 0 | 1 | null;
  startedAt: number;
  endedAt: number | null;
  awards: MatchAward[];
  lastEvent: FxEvent | null;
  log: FxEvent[];
}

export interface EngineActionResult {
  ok: boolean;
  error?: string;
  state: GameSnapshot;
}

export interface LobbyPlayerSummary {
  id: string;
  nickname: string;
  avatarId: string;
  avatarColor: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  ready: boolean;
  teamId: 0 | 1 | null;
}

export interface LobbyRoomView {
  code: string;
  settings: RoomSettings;
  players: LobbyPlayerSummary[];
  status: 'lobby' | 'playing' | 'finished';
  hostId: string;
  joinUrl?: string;
}

export interface PublicRoomListing {
  code: string;
  roomName: string;
  mode: GameMode;
  playerCount: number;
  maxPlayers: number;
  isPrivate: boolean;
  status: 'lobby' | 'playing' | 'finished';
  hostName: string;
}

export interface QuickEmoteEvent {
  id: string;
  playerId: string;
  playerName: string;
  emoteId: string;
  label: string;
  timestamp: number;
}
