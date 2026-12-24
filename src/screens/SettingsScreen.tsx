import { ArrowLeft, Music, RotateCcw, Smartphone, Sparkles, Volume2 } from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import type { ArenaThemeId, GameSettings } from '../engine/types';

interface SettingsScreenProps {
  arenaTheme: ArenaThemeId;
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onResetAll: () => void;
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
  onBack,
}: SettingsScreenProps) {
  return (
    <div className="relative min-h-full w-full flex flex-col">
      <ArenaBackdrop themeId={arenaTheme} />

      <header className="relative z-10 safe-top flex items-center justify-between px-4 sm:px-8 pb-2 max-w-2xl w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="tactile-btn h-11 px-4 rounded-2xl bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#241046] border-2 border-[#D8B4FE] shadow-[0_4px_0_#120821,0_0_14px_rgba(168,85,247,0.35)] flex items-center gap-2 text-sm font-display font-extrabold text-white hover:border-[#FFD426] hover:text-[#FFD426] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
          <span>Back</span>
        </button>
        <h1 className="font-display font-extrabold italic text-xl sm:text-2xl text-white drop-shadow-[0_2px_0_#120821]">
          SETTINGS
        </h1>
        <div className="w-20" />
      </header>

      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 sm:px-8 py-6 pb-10 space-y-6">
        <div className="relative panel-arcade rounded-3xl p-5 pt-7 space-y-5">
          <div className="section-tab absolute -top-3.5 left-5">
            <span>SETTINGS CONTROLS</span>
          </div>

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

          <div className="border-t border-white/10 pt-3 space-y-3.5">
            <div className="flex items-center justify-between gap-4 min-h-[40px]">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-[#C4B5FD]" />
                <span className="text-sm font-bold text-white">Vibration</span>
              </div>
              <GoldSwitch
                label="Toggle vibration"
                checked={settings.haptics}
                onChange={(val) => onUpdate({ ...settings, haptics: val })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 min-h-[40px]">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#C4B5FD]" />
                <span className="text-sm font-bold text-white">Reduced Motion</span>
              </div>
              <GoldSwitch
                label="Toggle reduced motion"
                checked={settings.reducedMotion}
                onChange={(val) => onUpdate({ ...settings, reducedMotion: val })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 min-h-[40px]">
              <span className="text-sm font-bold text-white pl-6">Colorblind Patterns</span>
              <GoldSwitch
                label="Toggle colorblind patterns"
                checked={settings.colorblindPatterns}
                onChange={(val) => onUpdate({ ...settings, colorblindPatterns: val })}
              />
            </div>
          </div>
        </div>

        <div className="panel-arcade rounded-3xl p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">Reset Local Profile</div>
            <div className="text-xs text-[#C4B5FD]/75">
              Clears nickname, XP, stats, and preferences on this device.
            </div>
          </div>
          <button
            type="button"
            onClick={onResetAll}
            className="tactile-btn h-11 px-5 rounded-full bg-[#FF477E]/25 border-2 border-[#FF477E] text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        </div>

        <p className="text-xs text-[#C4B5FD]/60 leading-relaxed px-1">
          Privacy: Profile, stats, and preferences stay locally on your device. No accounts or external tracking are used.
        </p>
      </main>
    </div>
  );
}
