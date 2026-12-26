import { arenaGradient } from '../components/ArenaBackdrop';
import { useState } from 'react';
import { CardBackView } from '../components/PlayingCard';
import { Screen, Segmented } from '../components/ui';
import { ARENA_THEMES, CARD_BACKS } from '../engine/deckConfig';
import type { ArenaThemeId, CardBackId } from '../engine/types';

export function CollectionScreen(p: {
  arenaTheme: ArenaThemeId;
  cardBack: CardBackId;
  onSelectArena: (id: ArenaThemeId) => void;
  onSelectCardBack: (id: CardBackId) => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<'arena' | 'back'>('arena');
  return (
    <Screen title="THEMES" onBack={p.onBack}>
      <div className="max-w-[760px] mx-auto space-y-3">
        <Segmented label="Collection" value={tab} onChange={setTab} options={[{ value: 'arena', label: 'Arenas' }, { value: 'back', label: 'Card backs' }]} />
        {tab === 'arena' ? (
          <div className="grid grid-cols-3 gap-3">
            {ARENA_THEMES.map((t) => (
              <button key={t.id} type="button" onClick={() => p.onSelectArena(t.id)} className={`rounded-2xl overflow-hidden border-[3px] text-left ${p.arenaTheme === t.id ? 'border-[#D6FF43]' : 'border-[#1C0D10]'}`}>
                <div className="h-20" style={{ background: arenaGradient(t.id) }} />
                <div className="px-3 py-1.5 bg-[#A31F3B] text-xs font-display font-extrabold truncate">{p.arenaTheme === t.id ? '✓ ' : ''}{t.name}</div>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-3">
            {CARD_BACKS.map((b) => (
              <button key={b.id} type="button" onClick={() => p.onSelectCardBack(b.id)} className={`h-52 flex flex-col items-center justify-center gap-4 rounded-2xl bg-[#A31F3B] border-[3px] ${p.cardBack === b.id ? 'border-[#D6FF43]' : 'border-[#1C0D10]'}`}>
                <CardBackView cardBackId={b.id} size="lg" />
                <span className="text-xs font-display font-extrabold">{b.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}
