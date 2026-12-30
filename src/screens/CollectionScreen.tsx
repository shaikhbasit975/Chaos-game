import { arenaGradient } from '../components/ArenaBackdrop';
import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { CardBackView, PowerCardIllustration } from '../components/PlayingCard';
import { GameButton, Screen, Segmented } from '../components/ui';
import { ARENA_THEMES, CARD_BACKS, CARD_META, PREMIUM_POWERS } from '../engine/deckConfig';
import { buyPremium, isTester, restorePurchases, usePremium } from '../utils/premium';
import type { ArenaThemeId, CardBackId, CardKind } from '../engine/types';

const ALL_KINDS = (Object.keys(CARD_META) as CardKind[]).filter((k) => k !== 'number');

function CardTile({ kind, locked, size, onOpen }: { kind: CardKind; locked: boolean; size: number; onOpen: (k: CardKind) => void }) {
  return (
    <button type="button" onClick={() => onOpen(kind)} aria-label={`${CARD_META[kind].name} details`} className="flex flex-col items-center gap-1 active:scale-95 transition-transform">
      <span className="relative">
        <span className={`block ${locked ? 'brightness-[.65]' : ''}`}><PowerCardIllustration kind={kind} size={size} /></span>
        {locked && <Lock className="absolute right-0.5 top-0.5 w-5 h-5 p-0.5 rounded-full bg-[#2C080F] text-[#FFD426]" aria-label="Locked" />}
      </span>
      <span className="text-[10px] font-display font-extrabold leading-none">{CARD_META[kind].name}</span>
    </button>
  );
}

function CardDetail({ kind, locked, price, onClose }: { kind: CardKind; locked: boolean; price?: string; onClose: () => void }) {
  const meta = CARD_META[kind];
  const premium = (PREMIUM_POWERS as readonly CardKind[]).includes(kind);
  return (
    <div className="absolute inset-0 z-40 bg-black/75 flex items-center justify-center" onClick={onClose}>
      <div role="dialog" aria-label={meta.name} className="pop-in relative flex items-center gap-5 w-[500px] p-5 rounded-2xl bg-[#3A0A14] border-[3px] border-[#FFD426]" onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-label="Close" onClick={onClose} className="absolute right-2 top-2 w-8 h-8 rounded-full bg-[#FF477E] flex items-center justify-center"><X className="w-4 h-4" /></button>
        <PowerCardIllustration kind={kind} size={140} />
        <div className="flex-1 space-y-2">
          <h2 className="font-display font-extrabold italic text-2xl game-title">{meta.name.toUpperCase()}</h2>
          <p className="text-[11px] font-extrabold uppercase text-[#FFD426]">What it does</p>
          <p className="text-base font-bold leading-snug">{meta.description}</p>
          <p className="text-xs text-[#FDE3B5]">
            {meta.isReaction ? 'Play it when someone attacks you.' : meta.needsTarget ? 'You pick which player it hits.' : meta.needsColor ? 'You pick the next colour.' : 'Works as soon as you play it.'}
          </p>
          {premium && (
            <p className="text-xs font-extrabold">{locked ? '🔒 Locked. Unlock to add it to your matches.' : '✓ Unlocked for your matches.'}</p>
          )}
          {premium && locked && (
            <GameButton tone="gold" className="h-10 px-5 text-sm" onClick={() => void buyPremium()}>UNLOCK ALL{price ? ` · ${price}` : ''}</GameButton>
          )}
        </div>
      </div>
    </div>
  );
}

function PremiumPanel({ open, tester, price, error, onOpen }: { open: boolean; tester: boolean; price?: string; error?: string | null; onOpen: (k: CardKind) => void }) {
  return (
    <div className="space-y-3 text-center">
      <div className="grid grid-cols-6 gap-3 justify-items-center">
        {PREMIUM_POWERS.map((kind) => <CardTile key={kind} kind={kind} locked={!open} size={80} onOpen={onOpen} />)}
      </div>
      <p className="text-sm font-display font-extrabold">
        {tester ? 'Tester mode: all powers unlocked' : open ? 'Premium unlocked. Thank you!' : 'Tap a card to see its power.'}
      </p>
      {!open && (
        <div className="flex justify-center gap-3">
          <GameButton tone="gold" className="h-11 px-6 text-sm" onClick={() => void buyPremium()}>
            UNLOCK ALL{price ? ` · ${price}` : ''}
          </GameButton>
          <GameButton tone="dark" className="h-11 px-5 text-sm" onClick={() => void restorePurchases()}>RESTORE</GameButton>
        </div>
      )}
      {!open && error && <p className="text-xs text-[#FFD426]">{error}</p>}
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
  const [tab, setTab] = useState<'power' | 'cards' | 'arena' | 'back'>('power');
  const [detail, setDetail] = useState<CardKind | null>(null);
  const premium = usePremium();
  const tester = isTester(p.nickname);
  const open = premium.purchased || tester;
  const locked = (k: CardKind) => !open && (PREMIUM_POWERS as readonly CardKind[]).includes(k);
  return (
    <>
    <Screen title="COLLECTION" onBack={p.onBack}>
      <div className="max-w-[760px] mx-auto space-y-3">
        <Segmented label="Collection" value={tab} onChange={setTab} options={[{ value: 'power', label: 'Powers' }, { value: 'cards', label: 'All cards' }, { value: 'arena', label: 'Arenas' }, { value: 'back', label: 'Card backs' }]} />
        {tab === 'power' ? (
          <PremiumPanel open={open} tester={tester} price={premium.price} error={premium.error} onOpen={setDetail} />
        ) : tab === 'cards' ? (
          <div className="grid grid-cols-9 gap-x-2 gap-y-3 justify-items-center">
            {ALL_KINDS.map((k) => <CardTile key={k} kind={k} locked={locked(k)} size={58} onOpen={setDetail} />)}
            <p className="col-span-9 text-xs text-[#FDE3B5]">Tap any card to see what it does. Number cards (0–9) must match the colour or number.</p>
          </div>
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
            <p className="col-span-4 text-center text-xs font-bold text-[#FDE3B5]">Card back is the reverse side of your cards. Card faces are in “All cards”.</p>
            {CARD_BACKS.map((b) => (
              <button key={b.id} type="button" onClick={() => p.onSelectCardBack(b.id)} className={`h-48 flex flex-col items-center justify-center gap-4 rounded-2xl bg-[#A31F3B] border-[3px] ${p.cardBack === b.id ? 'border-[#D6FF43]' : 'border-[#1C0D10]'}`}>
                <CardBackView cardBackId={b.id} size="lg" />
                <span className="text-xs font-display font-extrabold">{b.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Screen>
    {detail && <CardDetail kind={detail} locked={locked(detail)} price={premium.price} onClose={() => setDetail(null)} />}
    </>
  );
}
