import { useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Lock,
  Play,
  Shield,
  Users,
} from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import {
  DEFAULT_ROOM_SETTINGS,
  MODE_META,
  estimateMatchDurationMinutes,
} from '../engine/deckConfig';
import type { ArenaThemeId, BotDifficulty, GameMode, RoomSettings } from '../engine/types';

import {
  getEnvServerUrl,
  getSavedServerUrl,
  isNativeRuntime,
} from '../network/wsClient';

interface CreateRoomScreenProps {
  arenaTheme: ArenaThemeId;
  initialMode?: GameMode;
  isOfflineBotMode?: boolean;
  isConnecting?: boolean;
  error?: string | null;
  onBack: () => void;
  onConfirm: (settings: RoomSettings, serverUrl?: string) => void;
}

const MODE_VISUALS: Record<
  GameMode,
  { grad: string; border: string; range: string; icon: 'crown' | 'skull' | 'bolt' | 'flag' | 'bot' }
> = {
  classic: {
    grad: 'linear-gradient(90deg, #1E3A8A 0%, #2563EB 60%, #1D4ED8 100%)',
    border: '#93C5FD',
    range: '2–8',
    icon: 'crown',
  },
  extreme: {
    grad: 'linear-gradient(90deg, #7F1D1D 0%, #DC2626 55%, #EA580C 100%)',
    border: '#FDBA74',
    range: '2–8',
    icon: 'skull',
  },
  speed: {
    grad: 'linear-gradient(90deg, #3B0764 0%, #6D28D9 60%, #7C3AED 100%)',
    border: '#D8B4FE',
    range: '2–8',
    icon: 'bolt',
  },
  team: {
    grad: 'linear-gradient(90deg, #0C4A6E 0%, #0284C7 60%, #0891B2 100%)',
    border: '#7DD3FC',
    range: '4–8',
    icon: 'flag',
  },
  bot: {
    grad: 'linear-gradient(90deg, #164E63 0%, #0891B2 60%, #06B6D4 100%)',
    border: '#A5F3FC',
    range: '1–4',
    icon: 'bot',
  },
};

const MODE_3D_IMG: Record<'crown' | 'skull' | 'bolt' | 'flag' | 'bot', { src: string; rim: string; lip: string }> = {
  crown: { src: '/assets/ui/mode_3d_classic.jpg', rim: '#BFDBFE', lip: '#172554' },
  skull: { src: '/assets/ui/mode_3d_extreme.jpg', rim: '#FED7AA', lip: '#450A0A' },
  bolt: { src: '/assets/ui/mode_3d_speed.jpg', rim: '#E9D5FF', lip: '#2E1065' },
  flag: { src: '/assets/ui/mode_3d_team.jpg', rim: '#BAE6FD', lip: '#082F49' },
  bot: { src: '/assets/ui/mode_3d_bot.jpg', rim: '#A5F3FC', lip: '#083344' },
};

function ModeIcon({ type }: { type: 'crown' | 'skull' | 'bolt' | 'flag' | 'bot' }) {
  const cfg = MODE_3D_IMG[type];
  return (
    <div
      className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border-[2px] shrink-0 bg-[#120821]"
      style={{
        borderColor: cfg.rim,
        boxShadow: `0 4px 0 ${cfg.lip}, 0 6px 14px rgba(0,0,0,0.55), inset 0 1.5px 0 rgba(255,255,255,0.55)`,
      }}
    >
      <img
        src={cfg.src}
        alt={type}
        loading="eager"
        decoding="async"
        className="w-full h-full object-cover object-center select-none pointer-events-none block"
        draggable={false}
      />
      {/* Curved glossy 3D glass highlight across top edge */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-white/28 to-transparent rounded-b-[45%]"
        aria-hidden="true"
      />
    </div>
  );
}

function ArcadeToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-7 rounded-full border-2 transition-colors cursor-pointer shrink-0 ${
        checked
          ? 'bg-gradient-to-b from-[#FFE659] to-[#F59E0B] border-[#FFF7B2]'
          : 'bg-[#2E1E4A] border-[#6D28D9]'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

const SELECTABLE_MODES: GameMode[] = ['classic', 'extreme', 'speed', 'team', 'bot'];

export function CreateRoomScreen({
  arenaTheme,
  initialMode,
  isOfflineBotMode = false,
  isConnecting = false,
  error,
  onBack,
  onConfirm,
}: CreateRoomScreenProps) {
  const [settings, setSettings] = useState<RoomSettings>({
    ...DEFAULT_ROOM_SETTINGS,
    mode: isOfflineBotMode ? 'bot' : (initialMode ?? 'extreme'),
    roomName: isOfflineBotMode ? 'Bot Battle' : DEFAULT_ROOM_SETTINGS.roomName,
    botCount: isOfflineBotMode ? 3 : 0,
    maxPlayers: 4,
  });
  const [serverUrl, setServerUrl] = useState(() => getSavedServerUrl() || getEnvServerUrl());
  const nativeApp = isNativeRuntime();

  const update = <K extends keyof RoomSettings>(key: K, val: RoomSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const selectMode = (mode: GameMode) => {
    setSettings((prev) => ({
      ...prev,
      mode,
      turnDurationSec: mode === 'speed' ? 5 : 20,
      powerCardsEnabled: mode !== 'classic' ? true : prev.powerCardsEnabled,
      chaosEventsEnabled: mode === 'extreme',
      botCount: mode === 'bot' ? Math.max(1, prev.botCount || 3) : prev.botCount,
    }));
  };

  const estimated = estimateMatchDurationMinutes(settings);

  return (
    <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden">
      <ArenaBackdrop themeId={arenaTheme} />

      <header className="relative z-10 safe-top flex items-center justify-between px-4 sm:px-8 pb-2 max-w-4xl w-full mx-auto shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="tactile-btn h-11 px-4 rounded-2xl bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#241046] border-2 border-[#D8B4FE] shadow-[0_4px_0_#120821,0_0_14px_rgba(168,85,247,0.35)] flex items-center gap-2 text-sm font-display font-extrabold text-white hover:border-[#FFD426] hover:text-[#FFD426] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
          <span>Back</span>
        </button>
        <h1 className="font-display font-extrabold italic text-xl sm:text-2xl text-white drop-shadow-[0_3px_0_#120821]">
          {isOfflineBotMode ? 'BOT BATTLE' : 'CREATE ROOM'}
        </h1>
        <div className="text-xs font-mono font-bold text-[#FFD426] tabular-nums flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          <span>{estimated}</span>
        </div>
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar w-full max-w-4xl mx-auto px-4 sm:px-8 py-4 pb-10">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm(settings, isOfflineBotMode ? undefined : serverUrl.trim() || undefined);
          }}
          className="space-y-6"
        >
          {error && (
            <div className="p-3 rounded-xl bg-[#FF477E]/25 border-2 border-[#FF477E] text-sm font-semibold text-white">
              {error}
            </div>
          )}

          {/* Horizontal Game Modes panel matching reference sheet */}
          <section className="relative panel-arcade rounded-3xl p-4 pt-6 space-y-2.5">
            <div className="section-tab absolute -top-3.5 left-5">
              <span>GAME MODES</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {SELECTABLE_MODES.map((m, idx) => {
                const meta = MODE_META[m];
                const vis = MODE_VISUALS[m];
                const active = settings.mode === m;
                const isLastOdd = idx === SELECTABLE_MODES.length - 1;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => selectMode(m)}
                    className={`tactile-btn relative px-4 py-3 rounded-2xl border-[3px] flex items-center gap-3.5 text-left cursor-pointer ${
                      isLastOdd ? 'md:col-span-2' : ''
                    } ${
                      active ? 'scale-[1.01] shadow-[0_0_18px_rgba(255,212,38,0.5)]' : 'opacity-85 hover:opacity-100'
                    }`}
                    style={{
                      background: vis.grad,
                      borderColor: active ? '#FFD426' : vis.border,
                    }}
                  >
                    <ModeIcon type={vis.icon} />
                    <div className="flex-1 min-w-0">
                      <div className="font-display font-extrabold italic text-base sm:text-lg text-white leading-tight drop-shadow-[0_2px_0_rgba(0,0,0,0.45)]">
                        {meta.name.toUpperCase()}
                      </div>
                      <div className="text-[11px] font-medium text-white/85 truncate">
                        {meta.tagline}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 font-mono font-bold text-xs text-white/95 shrink-0">
                      <Users className="w-3.5 h-3.5" />
                      <span>{vis.range}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Settings grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 panel-arcade rounded-3xl p-5">
            {!isOfflineBotMode && (
              <div className="space-y-1.5">
                <label htmlFor="roomName" className="block text-xs font-bold text-[#E9D5FF]">
                  Room Name
                </label>
                <input
                  id="roomName"
                  type="text"
                  maxLength={26}
                  value={settings.roomName}
                  onChange={(e) => update('roomName', e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#100821] border-2 border-[#6D28D9] text-sm font-bold text-white focus:border-[#FFD426] focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#E9D5FF]">
                <span>Max Players</span>
                <span className="font-mono text-[#FFD426] tabular-nums">{settings.maxPlayers}</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      update('maxPlayers', n);
                      if (settings.botCount >= n) update('botCount', Math.max(0, n - 1));
                    }}
                    className={`h-10 rounded-xl font-mono font-extrabold text-sm border-2 cursor-pointer ${
                      settings.maxPlayers === n
                        ? 'bg-[#FFD426] text-[#16092B] border-[#FFF7B2]'
                        : 'bg-[#100821] text-white border-[#4C1D95] hover:border-[#A855F7]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-[#E9D5FF]">Starting Cards</span>
              <div className="grid grid-cols-3 gap-2">
                {([5, 7, 10] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => update('startingCards', n)}
                    className={`h-10 rounded-xl font-mono font-extrabold text-sm border-2 cursor-pointer ${
                      settings.startingCards === n
                        ? 'bg-[#38BDF8] text-[#082F49] border-[#E0F2FE]'
                        : 'bg-[#100821] text-white border-[#4C1D95]'
                    }`}
                  >
                    {n} cards
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#E9D5FF]">
                <label htmlFor="turnTimer">Turn Timer</label>
                <span className="font-mono text-[#FFD426] tabular-nums">
                  {settings.mode === 'speed' ? 5 : settings.turnDurationSec}s
                </span>
              </div>
              <input
                id="turnTimer"
                type="range"
                min={5}
                max={45}
                step={5}
                disabled={settings.mode === 'speed'}
                value={settings.mode === 'speed' ? 5 : settings.turnDurationSec}
                onChange={(e) => update('turnDurationSec', Number(e.target.value))}
                className="w-full accent-[#FFD426] h-10 cursor-pointer disabled:opacity-40"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#E9D5FF]">
                <span>Bot Opponents</span>
                <span className="font-mono text-[#38BDF8] tabular-nums">
                  {isOfflineBotMode ? Math.max(1, settings.botCount) : settings.botCount}
                </span>
              </div>
              <input
                type="range"
                aria-label="Bot opponents count"
                min={isOfflineBotMode ? 1 : 0}
                max={Math.max(1, settings.maxPlayers - 1)}
                value={isOfflineBotMode ? Math.max(1, settings.botCount) : settings.botCount}
                onChange={(e) => update('botCount', Number(e.target.value))}
                className="w-full accent-[#38BDF8] h-9 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-[#E9D5FF]">Bot Difficulty</span>
              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => update('botDifficulty', diff)}
                    className={`h-10 rounded-xl text-xs font-extrabold capitalize border-2 cursor-pointer ${
                      settings.botDifficulty === diff
                        ? 'bg-[#F97316] text-white border-[#FDBA74]'
                        : 'bg-[#100821] text-white border-[#4C1D95]'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Rules & Private PIN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="panel-arcade rounded-3xl p-4 space-y-3">
              {[
                { key: 'powerCardsEnabled' as const, label: 'Advanced Power Cards', desc: 'Freeze, Steal, Swap, Mirror & more' },
                { key: 'stackingEnabled' as const, label: 'Attack Stacking', desc: 'Stack +2 and +4 attacks onward' },
                { key: 'chaosEventsEnabled' as const, label: 'Random Chaos Events', desc: 'Table-wide twists every few turns' },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 min-h-[44px]"
                >
                  <div>
                    <div className="text-sm font-bold text-white">{item.label}</div>
                    <div className="text-xs text-[#C4B5FD]/75">{item.desc}</div>
                  </div>
                  <ArcadeToggle
                    label={item.label}
                    checked={settings[item.key]}
                    onChange={(val) => update(item.key, val)}
                  />
                </div>
              ))}
            </div>

            {!isOfflineBotMode ? (
              <div className="panel-arcade rounded-3xl p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-3 min-h-[44px]">
                  <div className="flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-[#FF477E]" />
                    <div>
                      <div className="text-sm font-bold text-white">Private Room PIN</div>
                      <div className="text-xs text-[#C4B5FD]/75">Require a 4-digit PIN to join</div>
                    </div>
                  </div>
                  <ArcadeToggle
                    label="Private Room PIN"
                    checked={settings.isPrivate}
                    onChange={(val) => update('isPrivate', val)}
                  />
                </div>

                {settings.isPrivate && (
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    aria-label="Room PIN"
                    value={settings.pin}
                    onChange={(e) => update('pin', e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4-digit PIN"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#100821] border-2 border-[#FF477E] font-mono text-base tracking-[0.25em] text-[#FFD426] focus:outline-none"
                  />
                )}

                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <label htmlFor="createServerUrl" className="block text-xs font-bold text-[#E9D5FF]">
                    Server Address {nativeApp ? '(Required in APK)' : '(Optional LAN / Remote)'}
                  </label>
                  <input
                    id="createServerUrl"
                    type="text"
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    placeholder="e.g. http://192.168.1.5:3000"
                    className="w-full h-10 px-3 rounded-xl bg-[#100821] border-2 border-[#6D28D9] font-mono text-xs text-[#34D8FF] focus:border-[#FFD426] focus:outline-none"
                  />
                </div>

                <div className="flex items-start gap-2 text-xs text-[#C4B5FD]/75">
                  <Shield className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>
                    {nativeApp
                      ? 'APK has no built-in server. Enter your host PC/Wi-Fi IP or live game server URL to play multiplayer.'
                      : 'Join via QR code, Room Code, or host address. Hidden hands stay private.'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="panel-arcade rounded-3xl p-5 flex flex-col justify-center gap-2">
                <div className="font-display font-extrabold italic text-lg text-[#FFD426]">
                  100% OFFLINE READY
                </div>
                <p className="text-sm text-[#E9D5FF]/85 leading-relaxed">
                  Smart bots use the same deterministic card engine as multiplayer rooms and never see your cards.
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isConnecting || (!isOfflineBotMode && settings.isPrivate && settings.pin.length < 4)}
            className="tactile-btn btn-gloss-gold w-full h-14 rounded-full font-display font-extrabold italic text-xl flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>
              {isConnecting
                ? 'OPENING ROOM...'
                : isOfflineBotMode
                  ? 'START BOT MATCH'
                  : 'OPEN MULTIPLAYER LOBBY'}
            </span>
          </button>
        </form>
      </main>
    </div>
  );
}
