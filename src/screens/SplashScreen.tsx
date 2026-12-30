import { useEffect } from 'react';
import { ChaosLogo } from '../components/ChaosLogo';

export function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 1250);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <button
      type="button"
      onClick={onDone}
      aria-label="Skip intro"
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#1C0D10] overflow-hidden cursor-pointer border-0"
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at center, rgba(250,88,120,0.34) 0%, rgba(28,13,16,0) 60%)',
        }}
      />

      <div className="relative z-20 mt-4 animate-card-play">
        <ChaosLogo size="xl" showTagline />
      </div>
    </button>
  );
}
