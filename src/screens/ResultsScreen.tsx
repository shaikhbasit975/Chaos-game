import { Award, Home, RotateCw, Sparkles, Trophy } from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { CharacterAvatar } from '../components/CharacterAvatar';
import type { ArenaThemeId, ClientGameView } from '../engine/types';

interface ResultsScreenProps {
  view: ClientGameView;
  arenaTheme: ArenaThemeId;
  xpEarned: number;
  isMultiplayer: boolean;
  isHost: boolean;
  onPlayAgain: () => void;
  onReturnHome: () => void;
}

const CONFETTI_COLORS = ['#FFD426', '#FF477E', '#34D8FF', '#D6FF43', '#A855F7', '#FF8736', '#FFFFFF'];

const FIREWORK_BURSTS = [
  { x: '16%', y: '24%', delay: '0s', color: '#FFD426' },
  { x: '84%', y: '22%', delay: '0.55s', color: '#FF477E' },
  { x: '50%', y: '14%', delay: '1.15s', color: '#34D8FF' },
  { x: '22%', y: '68%', delay: '1.75s', color: '#D6FF43' },
  { x: '80%', y: '66%', delay: '2.25s', color: '#C084FC' },
];

export function ResultsScreen({
  view,
  arenaTheme,
  xpEarned,
  isMultiplayer,
  isHost,
  onPlayAgain,
  onReturnHome,
}: ResultsScreenProps) {
  const winners = view.players.filter((p) => view.winnerPlayerIds.includes(p.id));
  const primaryWinner = winners[0] ?? view.players[0];
  const didWin = view.winnerPlayerIds.includes(view.selfId);

  const rankings = [...view.players].sort((a, b) => {
    if (a.finishedOrder !== null && b.finishedOrder !== null) return a.finishedOrder - b.finishedOrder;
    if (a.finishedOrder !== null) return -1;
    if (b.finishedOrder !== null) return 1;
    return a.handCount - b.handCount;
  });

  const durationSec = view.endedAt
    ? Math.max(1, Math.round((view.endedAt - view.startedAt) / 1000))
    : 0;
  const mins = Math.floor(durationSec / 60);
  const secs = durationSec % 60;

  return (
    <div className="relative min-h-full w-full flex flex-col items-center justify-center p-3 sm:p-6 overflow-x-clip">
      <ArenaBackdrop themeId={arenaTheme} />

      {/* Celebratory confetti rain & firework particle bursts when the player wins */}
      {didWin && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-10" aria-hidden="true">
          {/* Pulsing golden victory radial aura */}
          <div
            className="animate-trophy-glow absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[380px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(255,212,38,0.34) 0%, rgba(255,71,126,0.18) 45%, transparent 72%)',
            }}
          />

          {/* 54 multi-shape confetti ribbons fluttering across screen */}
          {Array.from({ length: 54 }).map((_, i) => {
            const shape = i % 3;
            const width = shape === 1 ? 9 : shape === 2 ? 10 : 12;
            const height = shape === 1 ? 9 : shape === 2 ? 10 : 18;
            const borderRadius = shape === 1 ? '9999px' : shape === 2 ? '2px' : '3px';
            return (
              <div
                key={`cf_${i}`}
                style={
                  {
                    position: 'absolute',
                    left: `${(i * 1.93) % 100}%`,
                    top: -28,
                    width,
                    height,
                    borderRadius,
                    backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                    boxShadow: `0 0 8px ${CONFETTI_COLORS[i % CONFETTI_COLORS.length]}88`,
                    transform: shape === 2 ? 'rotate(45deg)' : undefined,
                    animation: `confettiFlutter ${2.9 + (i % 6) * 0.42}s linear ${(i % 10) * 0.19}s infinite`,
                    '--drift-mid': `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 14)}px`,
                    '--drift': `${(i % 2 === 0 ? 1 : -1) * (42 + (i % 5) * 20)}px`,
                  } as React.CSSProperties
                }
              />
            );
          })}

          {/* 5 staggered radial firework particle bursts */}
          {FIREWORK_BURSTS.map((burst, bIdx) => (
            <div
              key={`fw_${bIdx}`}
              style={{
                position: 'absolute',
                left: burst.x,
                top: burst.y,
                width: 0,
                height: 0,
              }}
            >
              {Array.from({ length: 12 }).map((_, sIdx) => {
                const angle = (sIdx * 30 * Math.PI) / 180;
                const dist = sIdx % 2 === 0 ? 78 : 54;
                const sx = Math.round(Math.cos(angle) * dist);
                const sy = Math.round(Math.sin(angle) * dist);
                const sparkColor =
                  sIdx % 3 === 0 ? '#FFFFFF' : sIdx % 2 === 0 ? burst.color : CONFETTI_COLORS[(bIdx + sIdx) % CONFETTI_COLORS.length];
                return (
                  <span
                    key={`sp_${bIdx}_${sIdx}`}
                    style={
                      {
                        position: 'absolute',
                        left: -4,
                        top: -4,
                        width: sIdx % 2 === 0 ? 9 : 6,
                        height: sIdx % 2 === 0 ? 9 : 6,
                        borderRadius: '9999px',
                        backgroundColor: sparkColor,
                        boxShadow: `0 0 12px ${sparkColor}, 0 0 22px ${burst.color}`,
                        animation: `fireworkSpark 1.85s ease-out ${burst.delay} infinite`,
                        '--sx': `${sx}px`,
                        '--sy': `${sy}px`,
                      } as React.CSSProperties
                    }
                  />
                );
              })}
            </div>
          ))}
        </div>
      )}

      <main className="relative z-20 w-full max-w-4xl panel-arcade rounded-3xl p-4 sm:p-6 pt-7 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-center">
        <div className="section-tab absolute -top-3.5 left-6">
          <span className="flex items-center gap-1.5">
            {didWin ? <Sparkles className="w-3.5 h-3.5 text-[#FFD426]" /> : <Trophy className="w-3.5 h-3.5 text-[#FFD426]" />}
            {didWin ? 'VICTORY CELEBRATION' : 'MATCH RESULTS'}
          </span>
        </div>

        {/* Left column: Trophy Banner + Winner Avatar */}
        <div className="md:col-span-5 flex flex-col items-center text-center gap-2 relative">
          <div className="relative">
            {didWin && (
              <div
                className="animate-trophy-glow pointer-events-none absolute -inset-3 rounded-3xl blur-xl"
                style={{ background: 'radial-gradient(circle, rgba(255,212,38,0.55) 0%, transparent 72%)' }}
                aria-hidden="true"
              />
            )}
            <img
              src="/assets/ui/victory_banner.jpg"
              alt={didWin ? 'Victory!' : 'Match Finished'}
              className={`relative w-52 sm:w-64 h-auto rounded-2xl border-2 shadow-[0_10px_28px_rgba(255,212,38,0.3)] select-none pointer-events-none ${
                didWin ? 'border-[#FFD426]' : 'border-[#8B5CF6]/70 grayscale-[0.25]'
              }`}
              draggable={false}
            />
          </div>

          <CharacterAvatar
            avatarId={primaryWinner.avatarId}
            color={primaryWinner.avatarColor}
            size={68}
            activeTurn={didWin}
            isCrown
          />

          <h1 className="font-display font-extrabold italic text-xl sm:text-2xl text-white leading-tight">
            {didWin
              ? view.winnerTeamId !== null
                ? `TEAM ${view.winnerTeamId + 1} VICTORY!`
                : 'YOU WIN THE CROWN!'
              : view.winnerTeamId !== null
                ? `Team ${view.winnerTeamId + 1} wins!`
                : `${primaryWinner.nickname} wins!`}
          </h1>

          <div className="text-xs font-mono font-bold text-[#FFD426] tabular-nums">
            {mins}:{String(secs).padStart(2, '0')} · {view.turnCount} turns · +{xpEarned} XP
          </div>
        </div>

        {/* Right column: Standings + Awards + Action Buttons */}
        <div className="md:col-span-7 flex flex-col gap-3">
          <div className="space-y-1.5 max-h-[190px] overflow-y-auto no-scrollbar pr-0.5">
            {rankings.map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-3 px-3 py-2 rounded-2xl border-2 ${
                  idx === 0
                    ? 'bg-[#FFD426]/16 border-[#FFD426]'
                    : 'bg-[#100821]/85 border-[#4C1D95]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono font-extrabold text-sm w-6 text-center text-[#FFD426] tabular-nums">
                    #{idx + 1}
                  </span>
                  <CharacterAvatar avatarId={p.avatarId} color={p.avatarColor} size={34} />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs sm:text-sm text-white truncate">
                      {p.nickname}
                      {p.id === view.selfId ? ' (You)' : ''}
                    </div>
                    <div className="text-[10px] text-[#C4B5FD]/80 tabular-nums">
                      {p.stats.powerCardsUsed} powers · {p.stats.attacksBlocked + p.stats.attacksReflected} blocks
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-xs text-white tabular-nums shrink-0">
                  {p.handCount === 0 ? 'OUT' : `${p.handCount} left`}
                </div>
              </div>
            ))}
          </div>

          {view.awards.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {view.awards.slice(0, 4).map((a) => (
                <div
                  key={a.id}
                  className="p-2.5 rounded-xl bg-[#100821]/85 border border-[#7C3AED] flex items-start gap-2"
                >
                  <Award className="w-4 h-4 text-[#FFD426] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[11px] text-[#FFD426] truncate">
                      {a.title} · <span className="text-white">{a.playerName}</span>
                    </div>
                    <div className="text-[10px] text-[#E9D5FF]/75 truncate">{a.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onReturnHome}
              className="tactile-btn btn-gloss-purple h-12 rounded-full font-display font-extrabold italic text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>HOME</span>
            </button>

            <button
              type="button"
              data-start="true"
              disabled={isMultiplayer && !isHost}
              onClick={onPlayAgain}
              className="tactile-btn btn-gloss-gold h-12 rounded-full font-display font-extrabold italic text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <RotateCw className="w-4 h-4 stroke-[2.6]" />
              <span>{isMultiplayer && !isHost ? 'WAITING...' : 'PLAY AGAIN'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
