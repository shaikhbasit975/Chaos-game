import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Trophy } from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { ACHIEVEMENTS, AVATAR_CATALOG, AVATAR_COLORS, CARD_META } from '../engine/deckConfig';
import type { ArenaThemeId, CardKind, PlayerProfile, PlayerStats } from '../engine/types';
import { levelFromXp } from '../utils/storage';

interface ProfileScreenProps {
  arenaTheme: ArenaThemeId;
  profile: PlayerProfile;
  stats: PlayerStats;
  onUpdateProfile: (profile: PlayerProfile) => void;
  onBack: () => void;
}

export function ProfileScreen({
  arenaTheme,
  profile,
  stats,
  onUpdateProfile,
  onBack,
}: ProfileScreenProps) {
  const [nickname, setNickname] = useState(profile.nickname);
  const levelInfo = levelFromXp(stats.xp);
  const winPct =
    stats.matchesPlayed > 0 ? Math.round((stats.wins / stats.matchesPlayed) * 100) : 0;

  const favoriteCardEntry = Object.entries(stats.powerCardsUsed).sort((a, b) => b[1] - a[1])[0];
  const favoriteCardName = favoriteCardEntry
    ? CARD_META[favoriteCardEntry[0] as CardKind]?.name ?? favoriteCardEntry[0]
    : 'None yet';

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
        <h1 className="font-display font-extrabold italic text-xl sm:text-2xl text-white drop-shadow-[0_2px_0_#120821]">
          PLAYER PROFILE
        </h1>
        <div className="w-20" />
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar w-full max-w-4xl mx-auto px-4 sm:px-8 py-4 pb-10 space-y-6">
        {/* Identity & Nickname */}
        <section className="relative panel-arcade rounded-3xl p-5 pt-7 flex flex-col sm:flex-row items-center gap-5">
          <div className="section-tab absolute -top-3.5 left-5">
            <span>PLAYER CARD</span>
          </div>
          <CharacterAvatar avatarId={profile.avatarId} color={profile.avatarColor} size={92} activeTurn />
          <div className="flex-1 w-full space-y-2.5">
            <label htmlFor="nicknameInput" className="block text-xs font-display font-bold text-[#E9D5FF]/85 tracking-wide">
              Nickname (saved locally)
            </label>
            <div className="flex gap-2">
              <input
                id="nicknameInput"
                type="text"
                maxLength={18}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                onBlur={() =>
                  onUpdateProfile({ ...profile, nickname: nickname.trim() || 'Wildcard' })
                }
                className="flex-1 h-11 px-3.5 rounded-2xl bg-[#100821] border-2 border-[#6D28D9] font-display font-bold text-base text-[#F8F7FC] focus:border-[#FFD426] focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateProfile({ ...profile, nickname: nickname.trim() || 'Wildcard' })
                }
                className="tactile-btn btn-gloss-gold h-11 px-5 rounded-2xl font-display font-extrabold italic text-sm cursor-pointer"
              >
                SAVE
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-mono font-bold text-[#FFD426] tabular-nums">
                <span>Level {levelInfo.level}</span>
                <span>{stats.xp} / {levelInfo.nextLevelXp} XP</span>
              </div>
              <div className="h-3 rounded-full bg-[#100821] overflow-hidden border-2 border-[#5B21B6]">
                <div
                  className="h-full bg-gradient-to-r from-[#D6FF43] via-[#FFD426] to-[#FF8736]"
                  style={{ width: `${Math.round(levelInfo.progress * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Stats row */}
        <section className="relative panel-arcade rounded-3xl p-4 sm:p-5 pt-7">
          <div className="section-tab absolute -top-3.5 left-5">
            <span>MATCH STATS</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Matches', value: String(stats.matchesPlayed), color: '#34D8FF' },
              { label: 'Wins', value: String(stats.wins), color: '#D6FF43' },
              { label: 'Win Rate', value: `${winPct}%`, color: '#FFD426' },
              { label: 'Best Streak', value: String(stats.bestStreak), color: '#FF8736' },
              { label: 'Top Power', value: favoriteCardName, color: '#FF477E' },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3.5 rounded-2xl bg-[#160A2D]/95 border-2 border-[#6D28D9] shadow-[0_3px_0_#0B0417] text-center"
              >
                <div
                  className="font-display font-extrabold text-xl tabular-nums truncate drop-shadow-[0_2px_0_rgba(0,0,0,0.65)]"
                  style={{ color: item.color }}
                >
                  {item.value}
                </div>
                <div className="text-[11px] font-bold text-[#E9D5FF]/75">{item.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 12 Unique Expressive Avatars */}
        <section className="relative panel-arcade rounded-3xl p-4 sm:p-5 pt-7 space-y-4">
          <div className="section-tab absolute -top-3.5 left-5">
            <span>CHOOSE YOUR AVATAR</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#E9D5FF]/80">
              12 unique arcade mascots &amp; ring glow
            </span>
            <div className="flex items-center flex-wrap gap-2">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Select color ${c}`}
                  onClick={() => onUpdateProfile({ ...profile, avatarColor: c })}
                  className={`w-8 h-8 rounded-full border-[2.5px] cursor-pointer transition-transform ${
                    profile.avatarColor === c ? 'border-[#FFD426] scale-115 shadow-[0_0_12px_rgba(255,212,38,0.8)]' : 'border-[#100D1C]'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
            {AVATAR_CATALOG.map((av) => {
              const active = profile.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, avatarId: av.id })}
                  className={`tactile-btn p-2.5 rounded-2xl border-[2.5px] flex flex-col items-center text-center gap-1.5 cursor-pointer shadow-[0_3px_0_#0B0417] ${
                    active
                      ? 'bg-gradient-to-b from-[#3E2070] to-[#231043] border-[#FFD426] shadow-[0_0_16px_rgba(255,212,38,0.45),0_3px_0_#0B0417]'
                      : 'bg-[#160A2D]/95 border-[#5B21B6] hover:border-[#C084FC] hover:bg-[#241245]'
                  }`}
                >
                  <CharacterAvatar avatarId={av.id} color={profile.avatarColor} size={52} />
                  <div className="text-[11px] font-display font-bold text-[#F8F7FC] leading-tight">
                    {av.name}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Achievements inside bold opaque arcade panel */}
        <section className="relative panel-arcade rounded-3xl p-4 sm:p-5 pt-7 space-y-4">
          <div className="section-tab absolute -top-3.5 left-5">
            <span className="flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-[#FFD426]" />
              ACHIEVEMENTS
            </span>
          </div>
          <div className="flex items-center justify-between text-xs font-bold text-[#E9D5FF]/85">
            <span>Complete challenges to flex at the table</span>
            <span className="font-mono text-[#FFD426] tabular-nums">
              {ACHIEVEMENTS.filter((a) => a.check(stats)).length} / {ACHIEVEMENTS.length}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = ach.check(stats);
              return (
                <div
                  key={ach.id}
                  className={`p-3.5 rounded-2xl border-2 flex items-center gap-3 shadow-[0_4px_0_#0B0417] ${
                    unlocked
                      ? 'bg-gradient-to-r from-[#3B1F6E] to-[#231043] border-[#FFD426] shadow-[0_0_16px_rgba(255,212,38,0.28),0_4px_0_#0B0417]'
                      : 'bg-[#190D30]/95 border-[#6D28D9]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border-2 ${
                      unlocked
                        ? 'bg-gradient-to-b from-[#FFF176] to-[#F59E0B] border-[#FFF7B2] text-[#16092B]'
                        : 'bg-[#100821] border-[#4C1D95] text-[#C4B5FD]/45'
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-extrabold text-sm text-white flex items-center justify-between gap-2">
                      <span className="truncate">{ach.title}</span>
                      <span
                        className={`text-[9px] font-mono font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                          unlocked
                            ? 'bg-[#D6FF43] text-[#16092B]'
                            : 'bg-[#2E1A5C] text-[#E9D5FF]/70'
                        }`}
                      >
                        {unlocked ? 'UNLOCKED' : 'LOCKED'}
                      </span>
                    </div>
                    <div className="text-xs text-[#E9D5FF]/75 mt-0.5">{ach.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
