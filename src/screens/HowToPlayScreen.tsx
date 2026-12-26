import { useState } from 'react';
import { PlayingCard } from '../components/PlayingCard';
import { Panel, Screen, Segmented } from '../components/ui';
import { CARD_META } from '../engine/deckConfig';
import type { CardKind } from '../engine/types';

const PAGES: CardKind[][] = [
  ['skip', 'reverse', 'draw2', 'wild', 'inferno', 'shield'],
  ['mirror', 'ghost', 'freeze', 'steal', 'swap', 'time_bomb'],
  ['roulette', 'magnet', 'equalizer', 'dictator', 'tornado', 'chaos_king'],
];

export function HowToPlayScreen({ onBack }: { onBack: () => void }) {
  const [page, setPage] = useState(0);
  return (
    <Screen title="HOW TO PLAY" onBack={onBack}>
      <div className="max-w-[760px] mx-auto space-y-3">
        <Segmented label="Page" value={page} onChange={setPage} options={['Rules', 'Actions', 'Powers', 'Chaos'].map((label, value) => ({ label, value }))} />
        {page === 0 ? (
          <Panel className="space-y-3 text-base leading-relaxed">
            <p>Match the top card by <b>colour</b> (Fire, Ice, Toxic, Electric), <b>number</b> or <b>symbol</b>. Wild and power cards work on any colour.</p>
            <p>No match? Tap the draw pile. Down to your last cards? Smash <b>CALL CHAOS!</b> or get caught and draw 2.</p>
            <p>First to empty their hand wins. In Team Battle every teammate must finish.</p>
          </Panel>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {PAGES[page - 1].map((kind) => (
              <div key={kind} className="h-[84px] px-3 flex items-center gap-3 rounded-xl bg-[#34151B]/95 border-2 border-[#981A31]">
                <PlayingCard card={{ id: kind, kind, color: ['skip', 'reverse', 'draw2'].includes(kind) ? 'red' : 'wild' }} size="xs" />
                <div className="min-w-0">
                  <b className="font-display text-sm text-[#D6FF43]">{CARD_META[kind].name}</b>
                  <p className="text-xs leading-snug text-[#FFF0D5]">{CARD_META[kind].description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}
