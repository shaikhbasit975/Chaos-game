import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Bot,
  ChevronRight,
  Gamepad2,
  Home,
  Palette,
  Settings,
  Trophy,
  User,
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
  onOpenCollection: () => void;
  onOpenHowToPlay: () => void;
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
  onOpenCollection,
  onOpenHowToPlay,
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
      className="relative min-h-full w-full flex flex-col justify-between overflow-x-clip"
    >
      <ArenaBackdrop themeId={arenaTheme} />

      {/* Top utility row: circular profile chip + glossy square icon buttons */}
      <header className="relative z-20 safe-top flex items-center justify-between px-4 sm:px-8 pb-1">
        <button
          type="button"
          onClick={onOpenProfile}
          className="tactile-btn flex items-center gap-3 pr-4 pl-1.5 py-1.5 rounded-full bg-[#1C1036]/92 border-2 border-[#A855F7] shadow-[0_4px_0_#120821] hover:border-[#FFD426] cursor-pointer"
        >
          <CharacterAvatar
            avatarId={profile.avatarId}
            color={profile.avatarColor}
            size={42}
            activeTurn
          />
          <div className="flex flex-col items-start text-left">
            <span className="font-display font-extrabold text-sm leading-tight text-white max-w-[130px] sm:max-w-[160px] truncate">
              {profile.nickname}
            </span>
            <span className="text-[11px] font-mono font-bold text-[#FFD426] tabular-nums">
              Lv {levelInfo.level} · {xp} XP
            </span>
          </div>
        </button>

        {/* Glossy icon cluster matching Misc UI Elements */}
        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenCollection}
            aria-label="Arenas and card backs"
            className="tactile-btn h-11 w-11 rounded-2xl bg-gradient-to-b from-[#0EA5E9] via-[#0284C7] to-[#0C4A6E] border-2 border-[#BAE6FD] shadow-[0_4px_0_#082F49,0_0_14px_rgba(52,216,255,0.4)] flex items-center justify-center text-white hover:brightness-110 cursor-pointer"
          >
            <Palette className="w-5 h-5 stroke-[2.3]" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="tactile-btn h-11 w-11 rounded-2xl bg-gradient-to-b from-[#C084FC] via-[#7C3AED] to-[#4C1D95] border-2 border-[#F3E8FF] shadow-[0_4px_0_#2E1065,0_0_14px_rgba(168,85,247,0.45)] flex items-center justify-center text-white hover:brightness-110 cursor-pointer"
          >
            <Settings className="w-5 h-5 stroke-[2.3]" />
          </button>
        </div>
      </header>

      {/* Main hero layout */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-2 sm:py-4 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6 items-center">
        {/* Left: Logo + Signature Glossy Pill Buttons */}
        <section className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left">
          <ChaosLogo size="xl" showTagline className="items-center lg:items-start scale-[0.9] sm:scale-100 -my-3 sm:my-0" />

          <div className="mt-3 sm:mt-6 w-full max-w-sm flex flex-col gap-2.5 sm:gap-3.5">
            <button
              type="button"
              data-start="true"
              onClick={onCreateRoom}
              className="tactile-btn btn-gloss-gold w-full h-13 sm:h-14 px-6 rounded-full font-display font-extrabold italic text-lg sm:text-xl tracking-wide flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Gamepad2 className="w-6 h-6 stroke-[2.5]" />
                <span>CREATE ROOM</span>
              </span>
              <ChevronRight className="w-6 h-6 stroke-[3]" />
            </button>

            <button
              type="button"
              onClick={onJoinRoom}
              className="tactile-btn btn-gloss-purple w-full h-13 sm:h-14 px-6 rounded-full font-display font-extrabold italic text-base sm:text-lg tracking-wide flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Users className="w-6 h-6 stroke-[2.4]" />
                <span>JOIN ROOM</span>
              </span>
              <ChevronRight className="w-6 h-6 stroke-[3]" />
            </button>

            <button
              type="button"
              onClick={onPlayBots}
              className="tactile-btn btn-gloss-cyan w-full h-12 px-6 rounded-full font-display font-extrabold italic text-base tracking-wide flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Bot className="w-5 h-5 stroke-[2.4]" />
                <span>BOT BATTLE</span>
              </span>
              <ChevronRight className="w-5 h-5 stroke-[3]" />
            </button>
          </div>
        </section>

        {/* Right: Fanned Elemental Illustrated Cards matching card art sheet */}
        <section
          aria-hidden="true"
          className="lg:col-span-6 relative h-[220px] sm:h-[340px] lg:h-[430px] flex items-center justify-center select-none pointer-events-none scale-[0.82] sm:scale-100"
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

      {/* Upgraded Glossy Arcade Dock Nav */}
      <footer className="relative z-20 safe-bottom px-3 sm:px-6 pt-2">
        <div className="mx-auto w-full max-w-xl grid grid-cols-5 gap-2 sm:gap-2.5 p-2 rounded-[1.6rem] bg-[#160A2E]/88 border-2 border-[#7C3AED]/85 shadow-[0_6px_0_#0B0417,0_0_24px_rgba(139,92,246,0.3)] backdrop-blur-md">
          {[
            {
              label: 'Home',
              icon: Home,
              active: true,
              grad: 'linear-gradient(180deg, #FFF176 0%, #FFD426 48%, #F59E0B 100%)',
              border: '#FFF7B2',
              lip: '#92400E',
              ink: '#16092B',
              onClick: () => {},
            },
            {
              label: 'Stats',
              icon: BarChart3,
              active: false,
              grad: 'linear-gradient(180deg, #67E8F9 0%, #0284C7 60%, #0C4A6E 100%)',
              border: '#BAE6FD',
              lip: '#082F49',
              ink: '#FFFFFF',
              onClick: onOpenProfile,
            },
            {
              label: 'Profile',
              icon: User,
              active: false,
              grad: 'linear-gradient(180deg, #F472B6 0%, #DB2777 60%, #831843 100%)',
              border: '#FBCFE8',
              lip: '#500724',
              ink: '#FFFFFF',
              onClick: onOpenProfile,
            },
            {
              label: 'Rules',
              icon: BookOpen,
              active: false,
              grad: 'linear-gradient(180deg, #D6FF43 0%, #65A30D 62%, #365314 100%)',
              border: '#ECFCCB',
              lip: '#1A2E05',
              ink: '#16092B',
              onClick: onOpenHowToPlay,
            },
            {
              label: 'Themes',
              icon: Trophy,
              active: false,
              grad: 'linear-gradient(180deg, #C084FC 0%, #7C3AED 58%, #4C1D95 100%)',
              border: '#E9D5FF',
              lip: '#2E1065',
              ink: '#FFFFFF',
              onClick: onOpenCollection,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                aria-label={item.label}
                className={`tactile-btn h-14 sm:h-12 px-1 sm:px-3 rounded-2xl border-2 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-[10px] sm:text-xs font-display font-extrabold tracking-wide cursor-pointer ${
                  item.active ? 'scale-[1.03]' : 'hover:brightness-110'
                }`}
                style={{
                  background: item.grad,
                  borderColor: item.border,
                  color: item.ink,
                  boxShadow: `0 4px 0 ${item.lip}, inset 0 1.5px 0 rgba(255,255,255,0.45)`,
                }}
              >
                <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0 stroke-[2.6]" />
                <span className="leading-none truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
}
