import { useEffect } from 'react';
import { ChaosLogo } from '../components/ChaosLogo';

export function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 650);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <button
      type="button"
      onClick={onDone}
      aria-label="Skip intro"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#100D1C] overflow-hidden cursor-pointer border-0 p-4"
    >
      <div
        className="absolute inset-0 opacity-75"
        style={{
          background:
            'radial-gradient(circle at center, rgba(139,92,246,0.42) 0%, rgba(255,212,38,0.12) 32%, rgba(16,13,28,0) 64%)',
        }}
      />

      <div className="relative z-20 animate-victory-card overflow-visible flex items-center justify-center">
        <ChaosLogo
          size="xl"
          showTagline
          className="scale-[0.78] sm:scale-[1.0] [@media(max-height:520px)]:scale-[0.72]"
        />
      </div>
    </button>
  );
}
