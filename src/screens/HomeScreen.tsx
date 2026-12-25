import { Bot, ChevronRight, Gamepad2, Settings, Users } from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { ChaosLogo } from '../components/ChaosLogo';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { PWAInstallButton } from '../components/PWAInstallButton';
import type { ArenaThemeId, CardBackId, PlayerProfile } from '../engine/types';
import { levelFromXp } from '../utils/storage';

interface HomeScreenProps {
  profile: PlayerProfile;
  xp: number;
  arenaTheme: ArenaThemeId;
  cardBack?: CardBackId;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
  onPlayBots: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({
  profile,
  xp,
  arenaTheme,
  onCreateRoom,
  onJoinRoom,
  onPlayBots,
  onOpenProfile,
  onOpenSettings,
}: HomeScreenProps) {
  const levelInfo = levelFromXp(xp);

  return (
    <div className="relative h-[100dvh] w-full flex flex-col justify-between overflow-hidden">
      <ArenaBackdrop themeId={arenaTheme} />

      {/* Top utility row: uncropped squircle profile chip + prominent Settings button */}
      <header className="relative z-20 safe-top [@media(max-height:520px)]:pt-2 flex items-center justify-between px-4 sm:px-8 pb-1 [@media(max-height:520px)]:pb-0 shrink-0">
        <button
          type="button"
          onClick={onOpenProfile}
          className="tactile-btn flex items-center gap-2.5 pr-4 pl-1.5 py-1 rounded-2xl bg-[#1C1036]/92 border-2 border-[#A855F7] shadow-[0_4px_0_#120821] hover:border-[#FFD426] cursor-pointer"
        >
          <CharacterAvatar
            avatarId={profile.avatarId}
            color={profile.avatarColor}
            size={38}
            activeTurn
          />
          <div className="flex flex-col items-start text-left">
            <span className="font-display font-extrabold text-sm [@media(max-height:520px)]:text-xs leading-tight text-white max-w-[130px] sm:max-w-[160px] truncate">
              {profile.nickname}
            </span>
            <span className="text-[11px] [@media(max-height:520px)]:text-[10px] font-mono font-bold text-[#FFD426] tabular-nums">
              Lv {levelInfo.level} · {xp} XP
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="tactile-btn h-11 [@media(max-height:520px)]:h-10 px-4 rounded-2xl bg-gradient-to-b from-[#C084FC] via-[#7C3AED] to-[#4C1D95] border-2 border-[#F3E8FF] shadow-[0_4px_0_#2E1065,0_0_16px_rgba(168,85,247,0.5)] flex items-center gap-2 text-white hover:brightness-110 cursor-pointer"
          >
            <Settings className="w-5 h-5 [@media(max-height:520px)]:w-4 [@media(max-height:520px)]:h-4 stroke-[2.4]" />
            <span className="font-display font-extrabold text-xs sm:text-sm tracking-wide">
              Settings
            </span>
          </button>
        </div>
      </header>

      {/* Main balanced landscape hero: ONLY the ChaosLogo (with its 4 attached cards + 3D crown) + 3 glossy action pills */}
      <main className="relative z-10 flex-1 min-h-0 w-full max-w-6xl mx-auto px-4 sm:px-8 py-1 [@media(max-height:520px)]:py-0 flex flex-col md:flex-row [@media(max-height:520px)]:flex-row items-center justify-center gap-4 sm:gap-8 [@media(max-height:520px)]:gap-4 overflow-visible">
        {/* Left: Signature ChaosLogo with its 4 integrated cards & 3D crown */}
        <section className="flex-1 flex flex-col items-center justify-center text-center min-w-0 overflow-visible">
          <div className="relative flex items-center justify-center overflow-visible">
            <div
              className="pointer-events-none absolute -inset-6 rounded-full blur-3xl opacity-55"
              style={{
                background:
                  'radial-gradient(circle, rgba(168,85,247,0.55) 0%, rgba(255,212,38,0.18) 45%, transparent 72%)',
              }}
              aria-hidden="true"
            />
            <div className="relative animate-float-slow overflow-visible" style={{ '--card-rot': '0deg' } as React.CSSProperties}>
              <ChaosLogo
                size="xl"
                showTagline
                className="items-center scale-[0.76] sm:scale-[0.9] md:scale-[0.98] lg:scale-[1.06] [@media(max-height:520px)]:scale-[0.68]"
              />
            </div>
          </div>
        </section>

        {/* Right: Primary glossy pill buttons */}
        <section className="w-full max-w-xs sm:max-w-sm [@media(max-height:520px)]:max-w-[290px] flex flex-col gap-3 sm:gap-4 [@media(max-height:520px)]:gap-2.5 shrink-0">
          <button
            type="button"
            data-start="true"
            onClick={onCreateRoom}
            className="tactile-btn btn-gloss-gold w-full h-14 sm:h-15 [@media(max-height:520px)]:h-12 px-6 [@media(max-height:520px)]:px-5 rounded-full font-display font-extrabold italic text-lg sm:text-xl [@media(max-height:520px)]:text-base tracking-wide flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-3 [@media(max-height:520px)]:gap-2.5">
              <Gamepad2 className="w-6 h-6 [@media(max-height:520px)]:w-5 [@media(max-height:520px)]:h-5 stroke-[2.5]" />
              <span>CREATE ROOM</span>
            </span>
            <ChevronRight className="w-6 h-6 [@media(max-height:520px)]:w-5 [@media(max-height:520px)]:h-5 stroke-[3]" />
          </button>

          <button
            type="button"
            onClick={onJoinRoom}
            className="tactile-btn btn-gloss-purple w-full h-14 sm:h-15 [@media(max-height:520px)]:h-12 px-6 [@media(max-height:520px)]:px-5 rounded-full font-display font-extrabold italic text-base sm:text-lg [@media(max-height:520px)]:text-sm tracking-wide flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-3 [@media(max-height:520px)]:gap-2.5">
              <Users className="w-6 h-6 [@media(max-height:520px)]:w-5 [@media(max-height:520px)]:h-5 stroke-[2.4]" />
              <span>JOIN ROOM</span>
            </span>
            <ChevronRight className="w-6 h-6 [@media(max-height:520px)]:w-5 [@media(max-height:520px)]:h-5 stroke-[3]" />
          </button>

          <button
            type="button"
            onClick={onPlayBots}
            className="tactile-btn btn-gloss-cyan w-full h-13 sm:h-14 [@media(max-height:520px)]:h-11 px-6 [@media(max-height:520px)]:px-5 rounded-full font-display font-extrabold italic text-base [@media(max-height:520px)]:text-sm tracking-wide flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-3 [@media(max-height:520px)]:gap-2.5">
              <Bot className="w-5 h-5 [@media(max-height:520px)]:w-4 [@media(max-height:520px)]:h-4 stroke-[2.4]" />
              <span>BOT BATTLE</span>
            </span>
            <ChevronRight className="w-5 h-5 [@media(max-height:520px)]:w-4 [@media(max-height:520px)]:h-4 stroke-[3]" />
          </button>
        </section>
      </main>
    </div>
  );
}
