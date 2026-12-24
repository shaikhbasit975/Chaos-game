import { Award, Home, RotateCw } from 'lucide-react';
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

const CONFETTI_COLORS = ['#FFD426', '#FF477E', '#38BDF8', '#A855F7', '#F97316'];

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
    <div className="relative min-h-full w-full flex flex-col items-center justify-center p-4 sm:p-8 overflow-x-clip">
      <ArenaBackdrop themeId={arenaTheme} />

      <div className="fixed inset-0 pointer-events-none overflow-hidden z-10" aria-hidden="true">
        {Array.from({ length: 28 }).map((_, i) => (
          <div
            key={i}
            style={
              {
                position: 'absolute',
                left: `${(i * 3.7) % 100}%`,
                top: -20,
                width: 10,
                height: 16,
                borderRadius: 2,
                backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animation: `confettiFall ${2.6 + (i % 5) * 0.4}s linear ${(i % 7) * 0.15}s infinite`,
                '--drift': `${(i % 2 === 0 ? 1 : -1) * (30 + (i % 4) * 20)}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <main className="relative z-20 w-full max-w-2xl panel-arcade rounded-3xl p-6 sm:p-8 pt-8 space-y-6">
        <div className="section-tab absolute -top-3.5 left-6">
          <span>VICTORY BANNER</span>
        </div>

        {/* Real Victory Trophy & Ribbon Banner from reference art */}
        <div className="flex flex-col items-center text-center gap-2 relative">
          <img
            src="/assets/ui/victory_banner.jpg"
            alt="Victory!"
            className="w-64 sm:w-72 h-auto rounded-2xl border-2 border-[#FFD426]/60 shadow-[0_10px_28px_rgba(255,212,38,0.3)] mb-1 select-none pointer-events-none"
            draggable={false}
          />

          <CharacterAvatar
            avatarId={primaryWinner.avatarId}
            color={primaryWinner.avatarColor}
            size={74}
            activeTurn
            isCrown
          />

          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
            {view.winnerTeamId !== null
              ? `Team ${view.winnerTeamId + 1} takes the crown!`
              : `${primaryWinner.nickname} wins!`}
          </h1>

          <div className="text-xs sm:text-sm font-mono font-bold text-[#FFD426] tabular-nums">
            Duration {mins}:{String(secs).padStart(2, '0')} · {view.turnCount} turns · +{xpEarned} XP
          </div>
        </div>

        <div className="space-y-2">
          {rankings.map((p, idx) => (
            <div
              key={p.id}
              className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 ${
                idx === 0
                  ? 'bg-[#FFD426]/15 border-[#FFD426]'
                  : 'bg-[#100821]/75 border-[#4C1D95]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono font-extrabold text-base w-6 text-center text-[#FFD426] tabular-nums">
                  #{idx + 1}
                </span>
                <CharacterAvatar avatarId={p.avatarId} color={p.avatarColor} size={38} />
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-white truncate">
                    {p.nickname}
                    {p.id === view.selfId ? ' (You)' : ''}
                  </div>
                  <div className="text-[11px] text-[#C4B5FD]/75 tabular-nums">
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
          <div className="space-y-2">
            <h2 className="text-xs font-bold tracking-[0.08em] text-[#C4B5FD]">MATCH AWARDS</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {view.awards.map((a) => (
                <div
                  key={a.id}
                  className="p-3 rounded-xl bg-[#100821]/75 border border-[#7C3AED] flex items-start gap-2.5"
                >
                  <Award className="w-4 h-4 text-[#FFD426] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs text-[#FFD426]">
                      {a.title} · <span className="text-white">{a.playerName}</span>
                    </div>
                    <div className="text-[11px] text-[#E9D5FF]/75">{a.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onReturnHome}
            className="tactile-btn btn-gloss-purple h-13 rounded-full font-display font-extrabold italic text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>HOME</span>
          </button>

          <button
            type="button"
            data-start="true"
            disabled={isMultiplayer && !isHost}
            onClick={onPlayAgain}
            className="tactile-btn btn-gloss-gold h-13 rounded-full font-display font-extrabold italic text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <RotateCw className="w-4 h-4 stroke-[2.6]" />
            <span>{isMultiplayer && !isHost ? 'WAITING...' : 'PLAY AGAIN'}</span>
          </button>
        </div>
      </main>
    </div>
  );
}
