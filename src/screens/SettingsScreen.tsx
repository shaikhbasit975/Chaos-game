import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Home,
  Music,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trophy,
  User,
  Volume2,
} from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import type { ArenaThemeId, GameSettings } from '../engine/types';

interface SettingsScreenProps {
  arenaTheme: ArenaThemeId;
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onResetAll: () => void;
  onGoHome: () => void;
  onOpenStats: () => void;
  onOpenProfile: () => void;
  onOpenHowToPlay: () => void;
  onOpenCollection: () => void;
  onBack: () => void;
}

function GoldSwitch({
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

export function SettingsScreen({
  arenaTheme,
  settings,
  onUpdate,
  onResetAll,
  onGoHome,
  onOpenStats,
  onOpenProfile,
  onOpenHowToPlay,
  onOpenCollection,
  onBack,
}: SettingsScreenProps) {
  const navItems = [
    {
      label: 'Home',
      icon: Home,
      grad: 'linear-gradient(180deg, #FFF176 0%, #FFD426 48%, #F59E0B 100%)',
      border: '#FFF7B2',
      lip: '#92400E',
      ink: '#16092B',
      onClick: onGoHome,
    },
    {
      label: 'Stats',
      icon: BarChart3,
      grad: 'linear-gradient(180deg, #67E8F9 0%, #0284C7 60%, #0C4A6E 100%)',
      border: '#BAE6FD',
      lip: '#082F49',
      ink: '#FFFFFF',
      onClick: onOpenStats,
    },
    {
      label: 'Profile',
      icon: User,
      grad: 'linear-gradient(180deg, #F472B6 0%, #DB2777 60%, #831843 100%)',
      border: '#FBCFE8',
      lip: '#500724',
      ink: '#FFFFFF',
      onClick: onOpenProfile,
    },
    {
      label: 'Rules',
      icon: BookOpen,
      grad: 'linear-gradient(180deg, #D6FF43 0%, #65A30D 62%, #365314 100%)',
      border: '#ECFCCB',
      lip: '#1A2E05',
      ink: '#16092B',
      onClick: onOpenHowToPlay,
    },
    {
      label: 'Themes',
      icon: Trophy,
      grad: 'linear-gradient(180deg, #C084FC 0%, #7C3AED 58%, #4C1D95 100%)',
      border: '#E9D5FF',
      lip: '#2E1065',
      ink: '#FFFFFF',
      onClick: onOpenCollection,
    },
  ];

  return (
    <div className="relative min-h-full w-full flex flex-col">
      <ArenaBackdrop themeId={arenaTheme} />

      <header className="relative z-10 safe-top flex items-center justify-between px-4 sm:px-8 pb-2 max-w-3xl w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="tactile-btn h-11 px-4 rounded-2xl bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#241046] border-2 border-[#D8B4FE] shadow-[0_4px_0_#120821,0_0_14px_rgba(168,85,247,0.35)] flex items-center gap-2 text-sm font-display font-extrabold text-white hover:border-[#FFD426] hover:text-[#FFD426] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2.5">
          <img
            src="/pwa-192x192.png"
            alt="Chaos Cards app icon"
            className="w-9 h-9 rounded-xl border-2 border-[#FFD426] shadow-[0_3px_0_#120821]"
          />
          <h1 className="font-display font-extrabold italic text-xl sm:text-2xl text-white drop-shadow-[0_2px_0_#120821]">
            SETTINGS
          </h1>
        </div>
        <div className="w-20" />
      </header>

      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-4 sm:px-8 py-5 pb-10 space-y-6">
        {/* Game Menu Hub moved inside Settings */}
        <div className="relative panel-arcade rounded-3xl p-4 sm:p-5 pt-7">
          <div className="section-tab absolute -top-3.5 left-5">
            <span>GAME MENU</span>
          </div>

          <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  aria-label={item.label}
                  className="tactile-btn h-14 sm:h-16 px-1 sm:px-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 text-[10px] sm:text-xs font-display font-extrabold tracking-wide cursor-pointer hover:brightness-110"
                  style={{
                    background: item.grad,
                    borderColor: item.border,
                    color: item.ink,
                    boxShadow: `0 4px 0 ${item.lip}, inset 0 1.5px 0 rgba(255,255,255,0.45)`,
                  }}
                >
                  <Icon className="w-5 h-5 shrink-0 stroke-[2.6]" />
                  <span className="leading-none truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative panel-arcade rounded-3xl p-5 pt-7 space-y-5">
          <div className="section-tab absolute -top-3.5 left-5">
            <span>AUDIO &amp; CONTROLS</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-bold text-white">
                <span className="flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#FFD426]" />
                  Music
                </span>
                <span className="font-mono text-[#FFD426] tabular-nums">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Music volume"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => onUpdate({ ...settings, musicVolume: Number(e.target.value) })}
                className="w-full accent-[#FFD426] h-6 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm font-bold text-white">
                <span className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-[#FFD426]" />
                  SFX
                </span>
                <span className="font-mono text-[#FFD426] tabular-nums">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Sound effects volume"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => onUpdate({ ...settings, sfxVolume: Number(e.target.value) })}
                className="w-full accent-[#FFD426] h-6 cursor-pointer"
              />
            </div>
          </div>

          <div className="border-t border-white/10 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="flex items-center justify-between gap-3 min-h-[40px] px-3 rounded-2xl bg-[#120821]/60 border border-[#7C3AED]/45">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#C4B5FD]" />
                <span className="text-xs sm:text-sm font-bold text-white">Vibration</span>
              </div>
              <GoldSwitch
                label="Toggle vibration"
                checked={settings.haptics}
                onChange={(val) => onUpdate({ ...settings, haptics: val })}
              />
            </div>

            <div className="flex items-center justify-between gap-3 min-h-[40px] px-3 rounded-2xl bg-[#120821]/60 border border-[#7C3AED]/45">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C4B5FD]" />
                <span className="text-xs sm:text-sm font-bold text-white">Reduced Motion</span>
              </div>
              <GoldSwitch
                label="Toggle reduced motion"
                checked={settings.reducedMotion}
                onChange={(val) => onUpdate({ ...settings, reducedMotion: val })}
              />
            </div>

            <div className="flex items-center justify-between gap-3 min-h-[40px] px-3 rounded-2xl bg-[#120821]/60 border border-[#7C3AED]/45">
              <span className="text-xs sm:text-sm font-bold text-white">Patterns</span>
              <GoldSwitch
                label="Toggle colorblind patterns"
                checked={settings.colorblindPatterns}
                onChange={(val) => onUpdate({ ...settings, colorblindPatterns: val })}
              />
            </div>
          </div>
        </div>

        <div className="panel-arcade rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="Chaos Cards logo icon"
              className="w-14 h-14 rounded-2xl border-2 border-[#FFD426] shadow-[0_4px_0_#120821,0_0_16px_rgba(168,85,247,0.45)] shrink-0"
            />
            <div>
              <div className="text-sm font-display font-extrabold text-white">Chaos Cards</div>
              <div className="text-xs text-[#C4B5FD]/80">
                Landscape Arcade Edition · All data saved locally
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetAll}
            className="tactile-btn h-11 px-5 rounded-full bg-[#FF477E]/25 border-2 border-[#FF477E] text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer shrink-0 hover:bg-[#FF477E]/40"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Data</span>
          </button>
        </div>
      </main>
    </div>
  );
}
