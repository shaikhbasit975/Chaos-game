import { useState } from 'react';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { GameButton, Panel, Screen, Segmented } from '../components/ui';
import { ACHIEVEMENTS, AVATAR_CATALOG, AVATAR_COLORS } from '../engine/deckConfig';
import type { PlayerProfile, PlayerStats } from '../engine/types';
import { levelFromXp } from '../utils/storage';

export function ProfileScreen({
  profile, stats, onUpdateProfile, onBack,
}: {
  profile: PlayerProfile;
  stats: PlayerStats;
  onUpdateProfile: (p: PlayerProfile) => void;
  onBack: () => void;
}) {
  const [name, setName] = useState(profile.nickname);
  const [tab, setTab] = useState<'player' | 'avatar' | 'badges'>('player');
  const lvl = levelFromXp(stats.xp);
  const save = () => onUpdateProfile({ ...profile, nickname: name.trim() || 'Wildcard' });
  const winPct = stats.matchesPlayed ? Math.round((stats.wins / stats.matchesPlayed) * 100) : 0;

  return (
    <Screen title="PROFILE" onBack={onBack}>
      <div className="h-full max-w-[760px] mx-auto flex flex-col gap-2">
        <Segmented label="Profile section" value={tab} onChange={setTab} options={[{ value: 'player', label: 'Player' }, { value: 'avatar', label: 'Avatar' }, { value: 'badges', label: 'Badges' }]} />

        {tab === 'player' && (
          <>
            <Panel className="flex items-center gap-4">
              <CharacterAvatar avatarId={profile.avatarId} color={profile.avatarColor} size={84} activeTurn />
              <div className="flex-1 space-y-2">
                <div className="flex gap-2">
                  <input aria-label="Nickname" className="field" maxLength={18} value={name} onChange={(e) => setName(e.target.value)} onBlur={save} />
                  <GameButton tone="gold" className="h-10 px-5 text-sm" onClick={save}>SAVE</GameButton>
                </div>
                <div className="flex justify-between text-xs font-mono font-bold text-[#FFD426]">
                  <span>Level {lvl.level}</span>
                  <span>{stats.xp} / {lvl.nextLevelXp} XP</span>
                </div>
                <div className="h-3 rounded-full bg-black/50 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#D6FF43] to-[#FF8736]" style={{ width: `${lvl.progress * 100}%` }} />
                </div>
              </div>
            </Panel>
            <div className="grid grid-cols-4 gap-2">
              {[['Matches', stats.matchesPlayed], ['Wins', stats.wins], ['Win rate', `${winPct}%`], ['Best streak', stats.bestStreak]].map(([k, v]) => (
                <Panel key={k} className="text-center">
                  <div className="font-display font-extrabold text-2xl text-[#D6FF43]">{v}</div>
                  <div className="text-[11px] font-bold text-[#FDE3B5]">{k}</div>
                </Panel>
              ))}
            </div>
          </>
        )}

        {tab === 'avatar' && (
          <Panel className="space-y-2">
            <div className="flex justify-center gap-3">
              {AVATAR_COLORS.map((c) => (
                <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => onUpdateProfile({ ...profile, avatarColor: c })} className={`w-7 h-7 rounded-full border-[3px] ${profile.avatarColor === c ? 'border-white scale-125' : 'border-black/50'}`} style={{ background: c }} />
              ))}
            </div>
            <div className="grid grid-cols-6 gap-2">
              {AVATAR_CATALOG.map((a) => (
                <button key={a.id} type="button" onClick={() => onUpdateProfile({ ...profile, avatarId: a.id })} className={`h-[104px] flex flex-col items-center justify-center gap-1 rounded-xl border-2 ${profile.avatarId === a.id ? 'border-[#FFD426] bg-white/25' : 'border-white/30 bg-white/10'}`}>
                  <CharacterAvatar avatarId={a.id} color={profile.avatarColor} size={54} />
                  <span className="w-full px-1 truncate text-[10px] font-display font-bold">{a.name}</span>
                </button>
              ))}
            </div>
          </Panel>
        )}

        {tab === 'badges' && (
          <div className="grid grid-cols-2 gap-2">
            {ACHIEVEMENTS.map((a) => {
              const on = a.check(stats);
              return (
                <div key={a.id} className={`h-14 px-3 flex items-center gap-3 rounded-xl border-2 ${on ? 'border-[#FFD426] bg-[#701D2D]' : 'border-[#981A31] bg-[#310C13]'}`}>
                  <span className="text-2xl">{on ? '🏆' : '🔒'}</span>
                  <span className="min-w-0 leading-tight">
                    <b className="block text-sm font-display truncate">{a.title}</b>
                    <span className="block text-[11px] text-[#FDE3B5] truncate">{a.description}</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Screen>
  );
}
