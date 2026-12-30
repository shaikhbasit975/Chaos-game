import { useEffect, useRef } from 'react';
import { Home, RotateCw } from 'lucide-react';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { Scoreboard } from '../components/Scoreboard';
import type { Scores } from '../utils/score';
import { useStage } from '../components/Stage';
import { GameButton, Panel } from '../components/ui';
import { celebrate } from '../fx/effects';
import type { ClientGameView } from '../engine/types';

export function ResultsScreen({
  view, scores, xpEarned, isHost, reducedMotion, onPlayAgain, onReturnHome,
}: {
  view: ClientGameView;
  scores: Scores;
  xpEarned: number;
  isHost: boolean;
  reducedMotion: boolean;
  onPlayAgain: () => void;
  onReturnHome: () => void;
}) {
  const { w, h } = useStage();
  const layer = useRef<HTMLDivElement>(null);
  const didWin = view.winnerPlayerIds.includes(view.selfId);
  const winner = view.players.find((p) => view.winnerPlayerIds.includes(p.id)) ?? view.players[0];
  const secs = view.endedAt ? Math.max(1, Math.round((view.endedAt - view.startedAt) / 1000)) : 0;

  useEffect(() => {
    if (didWin && !reducedMotion && layer.current) celebrate(layer.current, w, h);
  }, []);

  return (
    <div className="absolute inset-0 screen-in">
      <div className="absolute inset-0 grid grid-cols-[300px_420px] justify-center content-center gap-4 p-4">
        <Panel className="flex flex-col items-center justify-center text-center gap-2">
          {didWin && <img src="/assets/ui/victory_banner.jpg" alt="" className="w-52 rounded-2xl border-2 border-[#FFD426] pop-in" />}
          <CharacterAvatar avatarId={winner.avatarId} color={winner.avatarColor} size={72} activeTurn isCrown />
          <h1 className="font-display font-extrabold italic text-2xl leading-tight game-title">
            {didWin ? 'YOU WIN!' : view.winnerTeamId !== null ? `TEAM ${view.winnerTeamId + 1} WINS` : `${winner.nickname} WINS`}
          </h1>
          <p className="text-xs font-mono font-bold text-[#FFD426]">
            {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')} · {view.turnCount} turns · +{xpEarned} XP
          </p>
        </Panel>

        <div className="flex flex-col gap-2 justify-center">
          <h2 className="text-center font-display font-extrabold italic text-lg game-title">SCOREBOARD</h2>
          <Scoreboard players={view.players} scores={scores} selfId={view.selfId} />
          <p className="text-center text-[10px] text-[#FDE3B5]">Winner gets 10 points for every card left with the others.</p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <GameButton tone="purple" className="h-12 italic" onClick={onReturnHome}>
              <Home className="w-4 h-4" /> HOME
            </GameButton>
            <GameButton tone="gold" className="gbtn-shine h-12 italic" disabled={!isHost} onClick={onPlayAgain}>
              <RotateCw className="w-4 h-4" /> {isHost ? 'PLAY AGAIN' : 'HOST DECIDES'}
            </GameButton>
          </div>
        </div>
      </div>
      <div ref={layer} className="fx-layer" aria-hidden="true" />
    </div>
  );
}
