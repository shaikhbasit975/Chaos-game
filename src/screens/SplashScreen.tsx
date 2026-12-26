import { useEffect } from 'react';
import { ChaosLogo } from '../components/ChaosLogo';
import { PlayingCard } from '../components/PlayingCard';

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

      <div className="relative flex items-center justify-center w-full h-56 pointer-events-none">
        <div
          className="absolute animate-splash-slam"
          style={
            {
              '--from-x': '-220px',
              '--from-y': '-80px',
              '--from-rot': '-42deg',
              '--to-rot': '-18deg',
              left: 'calc(50% - 108px)',
            } as React.CSSProperties
          }
        >
          <PlayingCard
            card={{ id: 'sp1', color: 'red', kind: 'inferno' }}
            size="md"
          />
        </div>

        <div
          className="absolute animate-splash-slam"
          style={
            {
              '--from-x': '220px',
              '--from-y': '-60px',
              '--from-rot': '40deg',
              '--to-rot': '16deg',
              left: 'calc(50% + 16px)',
              animationDelay: '60ms',
            } as React.CSSProperties
          }
        >
          <PlayingCard
            card={{ id: 'sp2', color: 'blue', kind: 'freeze' }}
            size="md"
          />
        </div>

        <div
          className="absolute animate-splash-slam z-10"
          style={
            {
              '--from-x': '0px',
              '--from-y': '180px',
              '--from-rot': '12deg',
              '--to-rot': '-2deg',
              animationDelay: '120ms',
            } as React.CSSProperties
          }
        >
          <PlayingCard
            card={{ id: 'sp3', color: 'wild', kind: 'chaos_king' }}
            size="lg"
          />
        </div>
      </div>

      <div className="relative z-20 mt-4 animate-card-play">
        <ChaosLogo size="lg" showTagline />
      </div>
    </button>
  );
}
