import { ArrowLeft, Check } from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { CardBackView } from '../components/PlayingCard';
import { ARENA_THEMES, CARD_BACKS } from '../engine/deckConfig';
import type { ArenaThemeId, CardBackId } from '../engine/types';

interface CollectionScreenProps {
  arenaTheme: ArenaThemeId;
  cardBack: CardBackId;
  onSelectArena: (id: ArenaThemeId) => void;
  onSelectCardBack: (id: CardBackId) => void;
  onBack: () => void;
}

export function CollectionScreen({
  arenaTheme,
  cardBack,
  onSelectArena,
  onSelectCardBack,
  onBack,
}: CollectionScreenProps) {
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
          THEMES &amp; BACKS
        </h1>
        <div className="w-20" />
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar w-full max-w-4xl mx-auto px-4 sm:px-8 py-4 pb-10 space-y-6">
        <section className="space-y-3">
          <h2 className="font-display font-bold text-lg text-[#F8F7FC]">Arena Themes</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ARENA_THEMES.map((t) => {
              const active = arenaTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectArena(t.id)}
                  className={`tactile-btn rounded-3xl overflow-hidden border-[3px] text-left cursor-pointer ${
                    active ? 'border-[#D6FF43] shadow-[0_5px_0_#100D1C]' : 'border-[#100D1C]'
                  }`}
                >
                  <div
                    className="h-28 w-full relative overflow-hidden"
                    style={{ backgroundColor: t.bgBase }}
                  >
                    {t.image ? (
                      <img
                        src={t.image}
                        alt={t.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full"
                        style={{
                          background: `radial-gradient(circle at center, ${t.accent}44 0%, ${t.bgBase} 75%)`,
                        }}
                      />
                    )}
                    {active && (
                      <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#D6FF43] text-[#100D1C] border-2 border-[#100D1C] flex items-center justify-center">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 bg-[#211633]">
                    <div className="font-display font-bold text-base text-[#F8F7FC]">
                      {t.name}
                    </div>
                    <div className="text-xs text-[#F8F7FC]/65">{t.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-lg text-[#F8F7FC]">Card Backs</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CARD_BACKS.map((b) => {
              const active = cardBack === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectCardBack(b.id)}
                  className={`tactile-btn p-4 rounded-3xl bg-[#211633]/92 border-[3px] flex flex-col items-center gap-3 cursor-pointer ${
                    active ? 'border-[#D6FF43]' : 'border-[#100D1C]'
                  }`}
                >
                  <CardBackView cardBackId={b.id} size="md" />
                  <div className="font-display font-bold text-sm text-[#F8F7FC]">{b.name}</div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
