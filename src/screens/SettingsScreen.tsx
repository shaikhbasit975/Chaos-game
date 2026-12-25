import { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  Home,
  Layers,
  Music,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trophy,
  User,
  Volume2,
  Zap,
} from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import type { ArenaThemeId, GameSettings } from '../engine/types';
import { CARD_SNAP_PACKS, POWER_FX_PACKS, sound } from '../utils/sound';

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

type SettingsTab = 'general' | 'sound_packs';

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
  const [tab, setTab] = useState<SettingsTab>('general');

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
    <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden">
      <ArenaBackdrop themeId={arenaTheme} />

      <header className="relative z-10 safe-top [@media(max-height:520px)]:pt-1.5 flex items-center justify-between px-4 sm:px-8 pb-1.5 [@media(max-height:520px)]:pb-1 max-w-3xl w-full mx-auto shrink-0">
        <button
          type="button"
          onClick={() => {
            sound.select();
            onBack();
          }}
          className="tactile-btn h-10 [@media(max-height:520px)]:h-8.5 px-3.5 rounded-2xl bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#241046] border-2 border-[#D8B4FE] shadow-[0_4px_0_#120821,0_0_14px_rgba(168,85,247,0.35)] flex items-center gap-1.5 text-xs sm:text-sm font-display font-extrabold text-white hover:border-[#FFD426] hover:text-[#FFD426] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2">
          <img
            src="/pwa-192x192.png"
            alt="Chaos Cards app icon"
            className="w-8 h-8 [@media(max-height:520px)]:w-7 [@media(max-height:520px)]:h-7 rounded-xl border-2 border-[#FFD426] shadow-[0_3px_0_#120821]"
          />
          <h1 className="font-display font-extrabold italic text-lg sm:text-2xl [@media(max-height:520px)]:text-base text-white drop-shadow-[0_2px_0_#120821]">
            SETTINGS
          </h1>
        </div>

        {/* Compact Segmented Tab Switcher */}
        <div className="flex items-center gap-1 bg-[#120821]/90 p-1 rounded-2xl border-2 border-[#7C3AED] shadow-[0_3px_0_#0B0417]">
          <button
            type="button"
            onClick={() => {
              sound.select();
              setTab('general');
            }}
            className={`h-8 [@media(max-height:520px)]:h-7 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-[11px] sm:text-xs font-display font-extrabold cursor-pointer transition-colors ${
              tab === 'general'
                ? 'bg-gradient-to-b from-[#FFE659] to-[#F59E0B] text-[#16092B] shadow-[0_2px_0_#92400E]'
                : 'text-[#E9D5FF]/85 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>General</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.select();
              setTab('sound_packs');
            }}
            className={`h-8 [@media(max-height:520px)]:h-7 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-[11px] sm:text-xs font-display font-extrabold cursor-pointer transition-colors ${
              tab === 'sound_packs'
                ? 'bg-gradient-to-b from-[#67E8F9] to-[#0284C7] text-[#082F49] shadow-[0_2px_0_#0C4A6E]'
                : 'text-[#E9D5FF]/85 hover:text-white'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Sound Packs</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col justify-center w-full max-w-3xl mx-auto px-4 sm:px-8 pt-4 pb-3 [@media(max-height:520px)]:pt-3 [@media(max-height:520px)]:pb-2">
        {tab === 'general' ? (
          <div className="space-y-3.5 [@media(max-height:520px)]:space-y-2.5">
            {/* Game Menu Hub inside Settings */}
            <div className="relative panel-arcade rounded-3xl p-3.5 sm:p-4 pt-6 [@media(max-height:520px)]:p-2.5 [@media(max-height:520px)]:pt-4.5">
              <div className="section-tab absolute -top-3 left-5">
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
                      className="tactile-btn h-12 sm:h-14 [@media(max-height:520px)]:h-10.5 px-1 sm:px-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-xs font-display font-extrabold tracking-wide cursor-pointer hover:brightness-110"
                      style={{
                        background: item.grad,
                        borderColor: item.border,
                        color: item.ink,
                        boxShadow: `0 3px 0 ${item.lip}, inset 0 1.5px 0 rgba(255,255,255,0.45)`,
                      }}
                    >
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 stroke-[2.6]" />
                      <span className="leading-none truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative panel-arcade rounded-3xl p-4 pt-6 [@media(max-height:520px)]:p-3 [@media(max-height:520px)]:pt-5 space-y-3 [@media(max-height:520px)]:space-y-2">
              <div className="section-tab absolute -top-3 left-5">
                <span>AUDIO &amp; CONTROLS</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs sm:text-sm font-bold text-white">
                    <span className="flex items-center gap-1.5">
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
                    className="w-full accent-[#FFD426] h-5 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs sm:text-sm font-bold text-white">
                    <span className="flex items-center gap-1.5">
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
                    className="w-full accent-[#FFD426] h-5 cursor-pointer"
                  />
                </div>
              </div>

              <div className="border-t border-white/10 pt-2.5 grid grid-cols-3 gap-2.5">
                <div className="flex items-center justify-between gap-2 min-h-[38px] px-2.5 rounded-2xl bg-[#120821]/60 border border-[#7C3AED]/45">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Smartphone className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-white truncate">Vibrate</span>
                  </div>
                  <GoldSwitch
                    label="Toggle vibration"
                    checked={settings.haptics}
                    onChange={(val) => onUpdate({ ...settings, haptics: val })}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 min-h-[38px] px-2.5 rounded-2xl bg-[#120821]/60 border border-[#7C3AED]/45">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-white truncate">Low FX</span>
                  </div>
                  <GoldSwitch
                    label="Toggle reduced motion"
                    checked={settings.reducedMotion}
                    onChange={(val) => onUpdate({ ...settings, reducedMotion: val })}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 min-h-[38px] px-2.5 rounded-2xl bg-[#120821]/60 border border-[#7C3AED]/45">
                  <span className="text-[11px] sm:text-xs font-bold text-white truncate">Patterns</span>
                  <GoldSwitch
                    label="Toggle colorblind patterns"
                    checked={settings.colorblindPatterns}
                    onChange={(val) => onUpdate({ ...settings, colorblindPatterns: val })}
                  />
                </div>
              </div>
            </div>

            <div className="panel-arcade rounded-3xl px-4 py-3 [@media(max-height:520px)]:py-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt="Chaos Cards logo icon"
                  className="w-10 h-10 [@media(max-height:520px)]:w-8 [@media(max-height:520px)]:h-8 rounded-xl border-2 border-[#FFD426] shadow-[0_3px_0_#120821] shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-display font-extrabold text-white truncate">
                    Chaos Cards
                  </div>
                  <div className="text-[10px] sm:text-xs text-[#C4B5FD]/80 truncate">
                    Landscape Arcade Edition · All data saved locally
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onResetAll}
                className="tactile-btn h-9 sm:h-10 px-4 rounded-full bg-[#FF477E]/25 border-2 border-[#FF477E] text-[11px] sm:text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer shrink-0 hover:bg-[#FF477E]/40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Data</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5 [@media(max-height:520px)]:space-y-3.5">
            {/* Card Snap SFX Packs */}
            <div className="relative panel-arcade rounded-3xl p-4 pt-6 [@media(max-height:520px)]:p-2.5 [@media(max-height:520px)]:pt-4.5">
              <div className="section-tab absolute -top-3 left-5">
                <span className="flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  CARD SNAP PACK
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 [@media(max-height:520px)]:gap-2 sm:gap-3">
                {CARD_SNAP_PACKS.map((pack) => {
                  const active = settings.cardSnapPack === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => {
                        onUpdate({ ...settings, cardSnapPack: pack.id });
                        sound.previewCardSnap(pack.id);
                      }}
                      className={`tactile-btn relative px-3.5 py-3 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1.5 rounded-2xl border-2 flex items-center justify-between gap-2 text-left cursor-pointer transition-all ${
                        active
                          ? 'bg-gradient-to-br from-[#4C1D95] via-[#2E1065] to-[#1E1B4B] border-[#FFD426] shadow-[0_4px_0_#92400E,0_0_18px_rgba(255,212,38,0.35)]'
                          : 'bg-[#120821]/85 border-[#6D28D9]/70 hover:border-[#A855F7] shadow-[0_3px_0_#0A0415]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-extrabold text-xs sm:text-sm text-white truncate">
                            {pack.name}
                          </span>
                          {active && (
                            <span className="w-4 h-4 rounded-full bg-[#FFD426] text-[#16092B] flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3.2]" />
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-[#C4B5FD]/80 truncate mt-0.5 [@media(max-height:520px)]:mt-0">
                          {pack.desc}
                        </div>
                      </div>
                      <span
                        className={`w-8 h-8 [@media(max-height:520px)]:w-6.5 [@media(max-height:520px)]:h-6.5 rounded-xl border flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[#FFD426] border-[#FFF7B2] text-[#16092B]'
                            : 'bg-[#2E1065] border-[#7C3AED] text-[#E9D5FF]'
                        }`}
                        aria-hidden="true"
                      >
                        <Play className="w-3.5 h-3.5 [@media(max-height:520px)]:w-3 [@media(max-height:520px)]:h-3 fill-current ml-0.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Power Activation SFX Packs */}
            <div className="relative panel-arcade rounded-3xl p-4 pt-6 [@media(max-height:520px)]:p-2.5 [@media(max-height:520px)]:pt-4.5">
              <div className="section-tab absolute -top-3 left-5">
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3" />
                  POWER FX PACK
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 [@media(max-height:520px)]:gap-2 sm:gap-3">
                {POWER_FX_PACKS.map((pack) => {
                  const active = settings.powerFxPack === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => {
                        onUpdate({ ...settings, powerFxPack: pack.id });
                        sound.previewPowerFx(pack.id);
                      }}
                      className={`tactile-btn relative px-3.5 py-3 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1.5 rounded-2xl border-2 flex items-center justify-between gap-2 text-left cursor-pointer transition-all ${
                        active
                          ? 'bg-gradient-to-br from-[#0C4A6E] via-[#1E1B4B] to-[#3B0764] border-[#67E8F9] shadow-[0_4px_0_#082F49,0_0_18px_rgba(56,189,248,0.4)]'
                          : 'bg-[#120821]/85 border-[#6D28D9]/70 hover:border-[#38BDF8] shadow-[0_3px_0_#0A0415]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-extrabold text-xs sm:text-sm text-white truncate">
                            {pack.name}
                          </span>
                          {active && (
                            <span className="w-4 h-4 rounded-full bg-[#67E8F9] text-[#082F49] flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3.2]" />
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-[#C4B5FD]/80 truncate mt-0.5 [@media(max-height:520px)]:mt-0">
                          {pack.desc}
                        </div>
                      </div>
                      <span
                        className={`w-8 h-8 [@media(max-height:520px)]:w-6.5 [@media(max-height:520px)]:h-6.5 rounded-xl border flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[#67E8F9] border-[#E0F2FE] text-[#082F49]'
                            : 'bg-[#2E1065] border-[#7C3AED] text-[#E9D5FF]'
                        }`}
                        aria-hidden="true"
                      >
                        <Play className="w-3.5 h-3.5 [@media(max-height:520px)]:w-3 [@media(max-height:520px)]:h-3 fill-current ml-0.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
