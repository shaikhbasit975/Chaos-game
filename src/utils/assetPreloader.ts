// Priority asset preloader so cards, 3D crown, 3D mode icons, and avatars render instantaneously.

const PRIORITY_ASSETS = [
  '/assets/ui/crown_3d.png',
  '/assets/cards/wild.jpg',
  '/assets/cards/inferno.jpg',
  '/assets/cards/freeze.jpg',
  '/assets/cards/reverse.jpg',
  '/assets/cards/card_back.jpg',
  '/assets/ui/mode_3d_classic.jpg',
  '/assets/ui/mode_3d_extreme.jpg',
  '/assets/ui/mode_3d_speed.jpg',
  '/assets/ui/mode_3d_team.jpg',
  '/assets/ui/mode_3d_bot.jpg',
];

const AVATAR_ASSETS = [
  '/assets/avatars/ace.jpg',
  '/assets/avatars/cat.jpg',
  '/assets/avatars/panda.jpg',
  '/assets/avatars/fox.jpg',
  '/assets/avatars/bot.jpg',
  '/assets/avatars/ghost.jpg',
  '/assets/avatars/alien.jpg',
  '/assets/avatars/rooster.jpg',
  '/assets/avatars/skull.jpg',
  '/assets/avatars/frog.jpg',
  '/assets/avatars/ninja.jpg',
  '/assets/avatars/bomb.jpg',
];

const POWER_CARD_KINDS = [
  'skip',
  'draw2',
  'steal',
  'swap',
  'shield',
  'mirror',
  'ghost',
  'time_bomb',
  'tornado',
  'dictator',
  'roulette',
  'equalizer',
  'magnet',
  'chaos_king',
];

const CARD_COLORS = ['red', 'blue', 'green', 'yellow'] as const;

const ALL_CARD_ASSETS = [
  ...POWER_CARD_KINDS.map((k) => `/assets/cards/${k}.jpg`),
  ...CARD_COLORS.flatMap((c) =>
    Array.from({ length: 10 }, (_, n) => `/assets/cards/${c}_${n}.jpg`),
  ),
];

const loadedCache = new Set<string>();
let started = false;

function preloadSingle(url: string): Promise<void> {
  if (loadedCache.has(url)) return Promise.resolve();
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    const done = () => {
      loadedCache.add(url);
      resolve();
    };
    if (img.complete) {
      done();
      return;
    }
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(done);
      } else {
        done();
      }
    };
    img.onerror = done;
  });
}

async function preloadBatch(urls: string[], concurrency = 8): Promise<void> {
  let idx = 0;
  const worker = async () => {
    while (idx < urls.length) {
      const current = urls[idx++];
      if (current) await preloadSingle(current);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker));
}

export function preloadGameAssets(): void {
  if (started || typeof window === 'undefined') return;
  started = true;

  // Wave 1: immediately load & decode logo, crown, mode icons & card backs
  void preloadBatch(PRIORITY_ASSETS, 6).then(() => {
    // Wave 2: immediately preload & decode all 12 avatars + all 54 remaining cards in RAM
    void preloadBatch([...AVATAR_ASSETS, ...ALL_CARD_ASSETS], 10);
  });
}
