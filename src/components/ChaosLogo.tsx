const HEIGHT = { sm: 80, md: 140, lg: 230, xl: 270 };

/** One pre-rendered 3D logo, scaled with object-contain so it can never be cut off. */
export function ChaosLogo({
  size = 'lg',
  showTagline = false,
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  className?: string;
}) {
  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <img src="/assets/ui/chaos_logo.png" alt="Chaos Cards" draggable={false} className="object-contain max-w-full pointer-events-none" style={{ height: HEIGHT[size] }} />
      {showTagline && (
        <span className="mt-2 text-xs sm:text-sm font-display font-extrabold tracking-[0.12em] uppercase text-[#FDE047] drop-shadow-[0_2px_0_#3A0710]">
          Play Smart. Trust Nobody.
        </span>
      )}
    </div>
  );
}
