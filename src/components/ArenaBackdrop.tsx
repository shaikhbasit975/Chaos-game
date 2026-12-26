import type { ArenaThemeId } from '../engine/types';

/** Bright arcade backdrops: [centre, middle, edge] per arena. */
export const ARENA_COLORS: Record<ArenaThemeId, [string, string, string]> = {
  neon_underground: ['#F0453A', '#B3122B', '#4E0414'], // royal red (default)
  toxic_lab: ['#2FD48A', '#0B8556', '#053726'],
  frozen_kingdom: ['#4FC3F7', '#1565C0', '#08285C'],
  pirate_hideout: ['#FFB238', '#D2601A', '#5C1C08'],
  space_madness: ['#2EE0D6', '#0C7C8C', '#052F42'],
  midnight_casino: ['#5A5A66', '#24242C', '#08080C'],
};

export const arenaGradient = (id: ArenaThemeId) => {
  const [a, b, c] = ARENA_COLORS[id] ?? ARENA_COLORS.neon_underground;
  return `radial-gradient(ellipse at 50% 42%, ${a} 0%, ${b} 52%, ${c} 100%)`;
};

export function ArenaBackdrop({ themeId }: { themeId: ArenaThemeId }) {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" style={{ background: arenaGradient(themeId) }} aria-hidden="true">
      <div className="bg-pattern" />
      <div className="bg-light" />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 45%, rgba(20,0,6,.62) 100%)' }} />
    </div>
  );
}
