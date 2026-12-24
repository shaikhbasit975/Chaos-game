import { useState } from 'react';
import {
  Bot,
  ChevronRight,
  Gamepad2,
  Settings,
  Users,
} from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { ChaosLogo } from '../components/ChaosLogo';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { CardBackView, PlayingCard } from '../components/PlayingCard';
import { PWAInstallButton } from '../components/PWAInstallButton';
import type { ArenaThemeId, CardBackId, PlayerProfile } from '../engine/types';
import { levelFromXp } from '../utils/storage';

interface HomeScreenProps {
  profile: PlayerProfile;
  xp: number;
  arenaTheme: ArenaThemeId;
  cardBack: CardBackId;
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
  cardBack,
  onCreateRoom,
  onJoinRoom,
  onPlayBots,
  onOpenProfile,
  onOpenSettings,
}: HomeScreenProps) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const levelInfo = levelFromXp(xp);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 18;
    const ny = (e.clientY / window.innerHeight - 0.5) * 14;
    setParallax({ x: nx, y: ny });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-full [@media(max-height:520px)]:h-[100dvh] [@media(max-height:520px)]:overflow-hidden w-full flex flex-col justify-between overflow-x-clip"
    >
      <ArenaBackdrop themeId={arenaTheme} />

      {/* Top utility row: circular profile chip + prominent Settings button (holds Home, Stats, Profile, Rules, Themes) */}
      <header className="relative z-20 safe-top [@media(max-height:520px)]:pt-2 flex items-center justify-between px-4 sm:px-8 pb-1 [@media(max-height:520px)]:pb-0">
        <button
          type="button"
          onClick={onOpenProfile}
          className="tactile-btn flex items-center gap-2.5 pr-4 pl-1.5 py-1 rounded-full bg-[#1C1036]/92 border-2 border-[#A855F7] shadow-[0_4px_0_#120821] hover:border-[#FFD426] cursor-pointer"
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

      {/* Main hero layout: roomy 2-column horizontal arcade showcase */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 sm:py-6 [@media(max-height:520px)]:py-0 grid grid-cols-1 [@media(max-height:520px)]:grid-cols-12 lg:grid-cols-12 gap-4 sm:gap-6 [@media(max-height:520px)]:gap-3 items-center min-h-0">
        {/* Left: Logo + Signature Glossy Pill Buttons */}
        <section className="[@media(max-height:520px)]:col-span-6 lg:col-span-6 flex flex-col items-center [@media(max-height:520px)]:items-start lg:items-start text-center [@media(max-height:520px)]:text-left lg:text-left">
          <div className="[@media(max-height:520px)]:h-[120px] [@media(max-height:520px)]:flex [@media(max-height:520px)]:items-center [@media(max-height:520px)]:overflow-visible">
            <ChaosLogo
              size="xl"
              showTagline
              className="items-center [@media(max-height:520px)]:items-start lg:items-start scale-[0.92] sm:scale-100 [@media(max-height:520px)]:scale-[0.52] [@media(max-height:520px)]:origin-left -my-3 sm:my-0 [@media(max-height:520px)]:my-0"
            />
          </div>

          <div className="mt-4 sm:mt-6 [@media(max-height:520px)]:mt-2 w-full max-w-sm [@media(max-height:520px)]:max-w-[310px] flex flex-col gap-3 sm:gap-3.5 [@media(max-height:520px)]:gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onCreateRoom}
              className="tactile-btn btn-gloss-gold w-full h-13 sm:h-14 [@media(max-height:520px)]:h-11 px-6 [@media(max-height:520px)]:px-5 rounded-full font-display font-extrabold italic text-lg sm:text-xl [@media(max-height:520px)]:text-sm tracking-wide flex items-center justify-between cursor-pointer"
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
              className="tactile-btn btn-gloss-purple w-full h-13 sm:h-14 [@media(max-height:520px)]:h-11 px-6 [@media(max-height:520px)]:px-5 rounded-full font-display font-extrabold italic text-base sm:text-lg [@media(max-height:520px)]:text-sm tracking-wide flex items-center justify-between cursor-pointer"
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
              className="tactile-btn btn-gloss-cyan w-full h-12 sm:h-13 [@media(max-height:520px)]:h-10 px-6 [@media(max-height:520px)]:px-5 rounded-full font-display font-extrabold italic text-base [@media(max-height:520px)]:text-sm tracking-wide flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3 [@media(max-height:520px)]:gap-2.5">
                <Bot className="w-5 h-5 [@media(max-height:520px)]:w-4 [@media(max-height:520px)]:h-4 stroke-[2.4]" />
                <span>BOT BATTLE</span>
              </span>
              <ChevronRight className="w-5 h-5 [@media(max-height:520px)]:w-4 [@media(max-height:520px)]:h-4 stroke-[3]" />
            </button>
          </div>
        </section>

        {/* Right: Fanned Elemental Illustrated Cards matching card art sheet */}
        <section
          aria-hidden="true"
          className="[@media(max-height:520px)]:col-span-6 lg:col-span-6 relative h-[220px] sm:h-[340px] lg:h-[430px] [@media(max-height:520px)]:h-[250px] flex items-center justify-center select-none pointer-events-none scale-[0.82] sm:scale-100 [@media(max-height:520px)]:scale-[0.76]"
        >
          {/* Stacked crown back far left */}
          <div
            className="absolute"
            style={{
              transform: `translate3d(${-138 + parallax.x * -0.5}px, ${22 + parallax.y * -0.4}px, 0)`,
            }}
          >
            <div className="animate-float-alt" style={{ '--card-rot': '-24deg' } as React.CSSProperties}>
              <CardBackView cardBackId={cardBack} size="lg" stacked />
            </div>
          </div>

          {/* Fire 7 */}
          <div
            className="absolute z-10"
            style={{
              transform: `translate3d(${-76 + parallax.x * 0.4}px, ${-32 + parallax.y * 0.35}px, 0)`,
            }}
          >
            <div className="animate-float-slow" style={{ '--card-rot': '-12deg' } as React.CSSProperties}>
              <PlayingCard card={{ id: 'hero_fire7', color: 'red', kind: 'number', value: 7 }} size="lg" />
            </div>
          </div>

          {/* Toxic Reverse */}
          <div
            className="absolute z-10"
            style={{
              transform: `translate3d(${90 + parallax.x * 0.75}px, ${-24 + parallax.y * 0.6}px, 0)`,
            }}
          >
            <div className="animate-float-alt" style={{ '--card-rot': '14deg' } as React.CSSProperties}>
              <PlayingCard card={{ id: 'hero_rev', color: 'green', kind: 'reverse' }} size="lg" />
            </div>
          </div>

          {/* Freeze lower right */}
          <div
            className="absolute z-15 hidden sm:block"
            style={{
              transform: `translate3d(${134 + parallax.x * 0.55}px, ${60 + parallax.y * 0.5}px, 0)`,
            }}
          >
            <div className="animate-float-slow" style={{ '--card-rot': '22deg' } as React.CSSProperties}>
              <PlayingCard card={{ id: 'hero_frz', color: 'wild', kind: 'freeze' }} size="md" />
            </div>
          </div>

          {/* Chaos King centerpiece */}
          <div
            className="relative z-20"
            style={{
              transform: `translate3d(${parallax.x * 1.05}px, ${parallax.y * 1.05}px, 0)`,
            }}
          >
            <div className="animate-float-slow" style={{ '--card-rot': '1deg' } as React.CSSProperties}>
              <PlayingCard
                card={{ id: 'hero_king', color: 'wild', kind: 'chaos_king' }}
                size="lg"
                className="scale-110 sm:scale-125"
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
