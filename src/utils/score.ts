export interface Score {
  wins: number;
  points: number;
}

export type Scores = Record<string, Score>;

/** Winners of a finished match get a win, plus 10 points for every card the others still hold. */
export function addRound(scores: Scores, players: { id: string; cards: number }[], winnerIds: string[]): Scores {
  const left = players.reduce((n, p) => n + (winnerIds.includes(p.id) ? 0 : p.cards), 0);
  const next: Scores = { ...scores };
  for (const id of winnerIds) {
    const s = next[id] ?? { wins: 0, points: 0 };
    next[id] = { wins: s.wins + 1, points: s.points + left * 10 };
  }
  return next;
}
