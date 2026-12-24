import { ARENA_THEMES } from '../engine/deckConfig';
import type { ArenaThemeId } from '../engine/types';

export function ArenaBackdrop({ themeId }: { themeId: ArenaThemeId }) {
  const theme = ARENA_THEMES.find((t) => t.id === themeId) ?? ARENA_THEMES[0];

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none"
      style={{ backgroundColor: theme.bgBase }}
      aria-hidden="true"
    >
      {theme.image ? (
        <>
          <img
            src={theme.image}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-[#100D1C]/35" />
        </>
      ) : themeId === 'pirate_hideout' ? (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, #1E130D 0px, #1E130D 56px, #120B07 56px, #120B07 59px), radial-gradient(circle at 15% 15%, rgba(255,135,54,0.22), transparent 40%), radial-gradient(circle at 85% 85%, rgba(255,71,126,0.16), transparent 45%)',
          }}
        />
      ) : themeId === 'space_madness' ? (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, rgba(139,92,246,0.26), transparent 45%), radial-gradient(circle at 80% 75%, rgba(52,216,255,0.2), transparent 45%), radial-gradient(#F8F7FC 1px, transparent 1px)',
            backgroundSize: '100% 100%, 100% 100%, 48px 48px',
          }}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at center, #1F182D 0%, #0E0B14 75%), repeating-linear-gradient(45deg, rgba(255,209,102,0.03) 0px, rgba(255,209,102,0.03) 2px, transparent 2px, transparent 24px)',
          }}
        />
      )}

      {/* Subtle framing vignette for crisp foreground contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 42%, rgba(10,7,18,0.68) 100%)',
        }}
      />
    </div>
  );
}
