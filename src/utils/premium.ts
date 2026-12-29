/**
 * Premium power cards. Unlocked by a one-time Google Play purchase (Android app),
 * or by the private tester nickname.
 */
import { useSyncExternalStore } from 'react';
import { PREMIUM_POWERS } from '../engine/deckConfig';
import type { PowerCardKind } from '../engine/types';

/** Create this exact one-time (non-consumable) product in Google Play Console. */
export const PRODUCT_ID = 'chaos_premium_powers';

// Fingerprint of the tester nickname, so the name itself is not written in the app.
// This only hides it from casual players; it is not real security.
const TESTER_HASH = 0xd9bca5fd;

export function nameHash(name: string): number {
  let h = 0x811c9dc5;
  for (const ch of name.trim().toUpperCase()) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  return h >>> 0;
}

const KEY = 'chaos_premium_v1';
const listeners = new Set<() => void>();
const read = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

let state = { purchased: read(), price: '', available: false, error: '' };
const set = (patch: Partial<typeof state>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const isTester = (nickname: string) => nameHash(nickname) === TESTER_HASH;
export const isUnlocked = (nickname: string) => state.purchased || isTester(nickname);
export const lockedKinds = (nickname: string): PowerCardKind[] => (isUnlocked(nickname) ? [] : PREMIUM_POWERS);

export function usePremium() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

function grant() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* private mode */
  }
  set({ purchased: true, error: '' });
}

/* ---------- Google Play Billing (cordova-plugin-purchase) ---------- */

/* eslint-disable @typescript-eslint/no-explicit-any */
const billing = (): any => (window as any).CdvPurchase;
let started = false;

export function initPurchases(): void {
  const start = () => {
    const api = billing();
    if (!api || started) return;
    started = true;
    const { store, ProductType, Platform } = api;
    store.register([{ id: PRODUCT_ID, type: ProductType.NON_CONSUMABLE, platform: Platform.GOOGLE_PLAY }]);
    const sync = () => {
      const product = store.get(PRODUCT_ID, Platform.GOOGLE_PLAY);
      set({ available: !!product?.getOffer(), price: product?.pricing?.price ?? '' });
      if (store.owned(PRODUCT_ID)) grant();
    };
    store
      .when()
      .productUpdated(sync)
      .receiptUpdated(sync)
      .approved((t: any) => {
        if (t.products?.some((p: any) => p.id === PRODUCT_ID)) {
          grant();
          void t.finish();
        }
      });
    void store.initialize([Platform.GOOGLE_PLAY]).then(sync);
  };
  if (billing()) start();
  else document.addEventListener('deviceready', start, { once: true });
}

export async function buyPremium(): Promise<void> {
  const api = billing();
  const offer = api?.store.get(PRODUCT_ID, api.Platform.GOOGLE_PLAY)?.getOffer();
  if (!offer) return set({ error: 'Purchase is only available in the Android app from Google Play.' });
  const failed = await offer.order();
  if (failed) set({ error: failed.message ?? 'Purchase was not completed.' });
}

export async function restorePurchases(): Promise<void> {
  const api = billing();
  if (!api) return set({ error: 'Restore is only available in the Android app.' });
  await api.store.restorePurchases();
  if (api.store.owned(PRODUCT_ID)) grant();
  else set({ error: 'No earlier purchase found on this account.' });
}
