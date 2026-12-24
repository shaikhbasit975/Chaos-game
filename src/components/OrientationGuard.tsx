import { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';

/**
 * Enforces landscape-only gameplay on phones & portrait tablets by presenting
 * a crisp rotate-to-landscape overlay whenever the viewport is taller than wide.
 */
export function OrientationGuard() {
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const check = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 1024;
      setIsPortrait(portrait);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!isPortrait) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rotate device to landscape"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center text-center px-8 bg-gradient-to-b from-[#170A2E] via-[#0E071B] to-[#170A2E]"
    >
      <div
        className="pointer-events-none absolute w-72 h-72 rounded-full blur-3xl opacity-45"
        style={{ background: 'radial-gradient(circle, #8B5CF6 0%, #FF477E 55%, transparent 78%)' }}
        aria-hidden="true"
      />

      <div className="relative panel-arcade rounded-[2rem] border-[3px] border-[#FFD426] p-8 max-w-xs w-full flex flex-col items-center gap-5 shadow-[0_12px_0_#0B0417,0_0_40px_rgba(139,92,246,0.5)]">
        <div className="w-24 h-24 rounded-3xl bg-gradient-to-b from-[#3E2070] to-[#160A2D] border-2 border-[#34D8FF] flex items-center justify-center shadow-[0_0_24px_rgba(52,216,255,0.45)]">
          <Smartphone className="w-12 h-12 text-[#FFD426] stroke-[2.2] animate-rotate-phone" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-0.5 rounded-full bg-[#FFD426] text-[#16092B] font-display font-extrabold text-[10px] tracking-widest uppercase">
            Landscape Only
          </span>
          <h2 className="font-display font-extrabold italic text-2xl text-white leading-tight">
            ROTATE YOUR DEVICE
          </h2>
          <p className="text-sm text-[#E9D5FF]/85 leading-relaxed">
            Turn your phone or tablet sideways to play <strong>Chaos Cards</strong> in full horizontal mode.
          </p>
        </div>
      </div>
    </div>
  );
}
