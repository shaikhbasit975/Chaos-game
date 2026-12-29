import { arenaGradient } from '../components/ArenaBackdrop';
import { useState } from 'react';
import { Lock } from 'lucide-react';
import { CardBackView, PowerCardIllustration } from '../components/PlayingCard';
import { GameButton, Screen, Segmented } from '../components/ui';
import { ARENA_THEMES, CARD_BACKS, PREMIUM_POWERS } from '../engine/deckConfig';
import { buyPremium, isTester, restorePurchases, usePremium } from '../utils/premium';
import type { ArenaThemeId, CardBackId } from '../engine/types';

function PremiumPanel({ nickname }: { nickname: string }) {
  const premium = usePremium();
  const tester = isTester(nickname);
  const open = premium.purchased || tester;
  return (
    <div className="space-y-3 text-center">
      <div className="grid grid-cols-6 gap-3 justify-items-center">
        {PREMIUM_POWERS.map((kind) => (
          <div key={kind} className="relative">
            <div className={open ? '' : 'brightness-50'}><PowerCardIllustration kind={kind} size={84} /></div>
            {!open && <Lock className="absolute inset-0 m-auto w-9 h-9 text-[#FFD426] drop-shadow-[0_2px_2px_#000]" aria-label="Locked" />}
          </div>
        ))}
      </div>
      <p className="text-sm font-display font-extrabold">
        {tester ? 'Tester mode: all powers unlocked' : open ? 'Premium unlocked. Thank you!' : 'These 6 powers join your matches after a one-time purchase.'}
      </p>
      {!open && (
        <div className="flex justify-center gap-3">
          <GameButton tone="gold" className="h-11 px-6 text-sm" onClick={() => void buyPremium()}>
            UNLOCK ALL{premium.price ? ` · ${premium.price}` : ''}
          </GameButton>
          <GameButton tone="dark" className="h-11 px-5 text-sm" onClick={() => void restorePurchases()}>RESTORE</GameButton>
        </div>
      )}
      {!open && premium.error && <p className="text-xs text-[#FFD426]">{premium.error}</p>}
    </div>
  );
}

export function CollectionScreen(p: {
  nickname: string;
  arenaTheme: ArenaThemeId;
  cardBack: CardBackId;
  onSelectArena: (id: ArenaThemeId) => void;
  onSelectCardBack: (id: CardBackId) => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<'power' | 'arena' | 'back'>('power');
  return (
    <Screen title="COLLECTION" onBack={p.onBack}>
      <div className="max-w-[760px] mx-auto space-y-3">
        <Segmented label="Collection" value={tab} onChange={setTab} options={[{ value: 'power', label: 'Powers' }, { value: 'arena', label: 'Arenas' }, { value: 'back', label: 'Card backs' }]} />
        {tab === 'power' ? (
          <PremiumPanel nickname={p.nickname} />
        ) : tab === 'arena' ? (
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
