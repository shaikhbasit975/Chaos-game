import { ArrowLeft } from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { PlayingCard } from '../components/PlayingCard';
import { CARD_META } from '../engine/deckConfig';
import type { ArenaThemeId, CardKind, PowerCardKind } from '../engine/types';

const POWER_LIST: PowerCardKind[] = [
  'freeze',
  'steal',
  'swap',
  'shield',
  'mirror',
  'time_bomb',
  'ghost',
  'roulette',
  'magnet',
  'equalizer',
  'dictator',
  'tornado',
  'chaos_king',
];

const BASIC_LIST: CardKind[] = ['skip', 'reverse', 'draw2', 'wild', 'inferno'];

export function HowToPlayScreen({
  arenaTheme,
  onBack,
}: {
  arenaTheme: ArenaThemeId;
  onBack: () => void;
}) {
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
          HOW TO PLAY
        </h1>
        <div className="w-20" />
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar w-full max-w-4xl mx-auto px-4 sm:px-8 py-4 pb-10 space-y-6">
        <section className="bg-[#211633]/92 border-[3px] border-[#100D1C] rounded-3xl p-5 space-y-3 text-sm text-[#F8F7FC]/85 leading-relaxed">
          <h2 className="font-display font-extrabold text-lg text-[#D6FF43]">Core Rules</h2>
          <p>
            Match the top card by color family (Fire, Ice, Toxic, Electric), number (0–9), or symbol. Wild and Power cards can drop anytime their round modifier allows.
          </p>
          <p>
            When down to <strong>1 card</strong>, smash <strong>CHAOS!</strong> before another player catches you — getting caught costs you 2 penalty cards.
          </p>
          <p>
            First player to legally empty their hand wins. In <strong>Team Battle</strong>, every teammate must finish their hand.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-lg text-[#F8F7FC]">Basic Action Cards</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {BASIC_LIST.map((kind) => (
              <div
                key={kind}
                className="p-3 rounded-2xl bg-[#211633]/90 border-2 border-[#100D1C] flex items-center gap-3"
              >
                <PlayingCard
                  card={{
                    id: `ref_${kind}`,
                    color: kind === 'wild' || kind === 'inferno' ? 'wild' : 'red',
                    kind,
                  }}
                  size="xs"
                />
                <div>
                  <div className="font-display font-bold text-sm text-[#F8F7FC]">
                    {CARD_META[kind].name}
                  </div>
                  <div className="text-xs text-[#F8F7FC]/65">
                    {CARD_META[kind].description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-lg text-[#F8F7FC]">13 Power Cards</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {POWER_LIST.map((kind) => (
              <div
                key={kind}
                className="p-3 rounded-2xl bg-[#211633]/90 border-2 border-[#100D1C] flex items-center gap-3"
              >
                <PlayingCard card={{ id: `ref_${kind}`, color: 'wild', kind }} size="xs" />
                <div>
                  <div className="font-display font-bold text-sm text-[#D6FF43]">
                    {CARD_META[kind].name}
                  </div>
                  <div className="text-xs text-[#F8F7FC]/70">
                    {CARD_META[kind].description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
