import { CharacterAvatar } from './CharacterAvatar';
import type { Scores } from '../utils/score';

export function Scoreboard({ players, scores, selfId }: {
  players: { id: string; nickname: string; avatarId: string; avatarColor: string }[];
  scores: Scores;
  selfId: string;
}) {
  const of = (id: string) => scores[id] ?? { wins: 0, points: 0 };
  const rows = [...players].sort((a, b) => of(b.id).points - of(a.id).points || of(b.id).wins - of(a.id).wins);
  return (
    <table data-testid="scoreboard" className="w-full table-fixed border-separate border-spacing-y-1 text-sm font-display font-bold">
      <thead className="text-[10px] uppercase text-[#FFD426]">
        <tr><th className="text-left px-2">Player</th><th className="w-14">Wins</th><th className="w-16">Points</th></tr>
      </thead>
      <tbody>
        {rows.map((p, i) => (
          <tr key={p.id} className={i === 0 && of(p.id).wins ? 'bg-[#5A3D0C]' : 'bg-[#22070C]/90'}>
            <td className="px-2 h-9 rounded-l-xl">
              <span className="flex items-center gap-2 min-w-0">
                <CharacterAvatar avatarId={p.avatarId} color={p.avatarColor} size={24} />
                <span className="truncate">{p.nickname}{p.id === selfId ? ' (You)' : ''}</span>
              </span>
            </td>
            <td className="text-center">{of(p.id).wins}</td>
            <td className="text-center font-mono text-[#FFD426] rounded-r-xl">{of(p.id).points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
