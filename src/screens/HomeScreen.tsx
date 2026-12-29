import { Bot, Crown, Gamepad2, Settings, Users } from 'lucide-react';
import { ChaosLogo } from '../components/ChaosLogo';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { CardBackView, PlayingCard } from '../components/PlayingCard';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { GameButton } from '../components/ui';
import type { CardBackId, GameCard, PlayerProfile } from '../engine/types';
import { levelFromXp } from '../utils/storage';

const FAN: GameCard[] = [
  { id: 'h1', color: 'red', kind: 'number', value: 7 },
  { id: 'h2', color: 'blue', kind: 'draw2' },
  { id: 'h3', color: 'wild', kind: 'chaos_king' },
  { id: 'h4', color: 'green', kind: 'reverse' },
  { id: 'h5', color: 'wild', kind: 'freeze' },
];

export function HomeScreen(p: {
  profile: PlayerProfile;
  xp: number;
  cardBack: CardBackId;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
  onPlayBots: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenPremium: () => void;
}) {
  const lvl = levelFromXp(p.xp);
  return (
    <div className="absolute inset-0 screen-in">
      <button type="button" onClick={p.onOpenProfile} className="absolute left-4 top-3 flex items-center gap-2 pl-1 pr-4 h-12 rounded-full bg-[#B32C48]/95 border-2 border-[#FFD426] shadow-[0_4px_0_#22070C]">
        <CharacterAvatar avatarId={p.profile.avatarId} color={p.profile.avatarColor} size={38} activeTurn />
        <span className="text-left leading-tight">
          <span className="block font-display font-extrabold text-sm max-w-[140px] truncate">{p.profile.nickname}</span>
          <span className="block text-[11px] font-mono font-bold text-[#FFD426]">Lv {lvl.level} · {p.xp} XP</span>
        </span>
      </button>

      <div className="absolute right-4 top-3 flex gap-2">
        <PWAInstallButton />
        <GameButton tone="gold" onClick={p.onOpenPremium} className="h-11 px-4 text-sm !rounded-2xl">
          <Crown className="w-5 h-5" /> Powers
        </GameButton>
        <GameButton onClick={p.onOpenSettings} className="h-11 px-4 text-sm !rounded-2xl">
          <Settings className="w-5 h-5" /> Settings
        </GameButton>
      </div>

      <div className="absolute inset-x-0 bottom-0 top-16 flex items-center justify-center gap-10 px-6">
        <div className="w-[320px] flex flex-col items-center">
          <div className="h-[140px] flex items-center justify-center">
            <ChaosLogo size="md" />
          </div>
          <p className="font-display font-extrabold text-xs tracking-[0.12em] uppercase text-[#FDE047] whitespace-nowrap">Play Smart. Trust Nobody.</p>
          <div className="w-full flex flex-col gap-2.5 mt-2">
            <GameButton tone="gold" onClick={p.onCreateRoom} className="gbtn-shine h-14 text-xl italic slide-up">
              <Gamepad2 className="w-6 h-6" /> CREATE ROOM
            </GameButton>
            <GameButton tone="purple" onClick={p.onJoinRoom} className="h-13 text-lg italic slide-up" style={{ animationDelay: '.07s' }}>
              <Users className="w-5 h-5" /> JOIN ROOM
            </GameButton>
            <GameButton tone="cyan" onClick={p.onPlayBots} className="h-12 text-base italic slide-up" style={{ animationDelay: '.14s' }}>
              <Bot className="w-5 h-5" /> BOT BATTLE
            </GameButton>
          </div>
        </div>

        <div className="relative w-[370px] h-[300px] pointer-events-none" aria-hidden="true">
          <div className="absolute animate-float-alt" style={{ left: 0, top: 110, '--card-rot': '-28deg' } as React.CSSProperties}>
            <CardBackView cardBackId={p.cardBack} size="lg" stacked />
          </div>
          {FAN.map((c, i) => (
            <div
              key={c.id}
              className={i % 2 ? 'absolute animate-float-alt' : 'absolute animate-float-slow'}
              style={{ left: 34 + i * 60, top: 64 + Math.abs(i - 2) * 24, zIndex: 5 - Math.abs(i - 2), '--card-rot': `${(i - 2) * 11}deg` } as React.CSSProperties}
            >
              <PlayingCard card={c} size="lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
