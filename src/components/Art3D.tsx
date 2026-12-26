/** Pre-rendered 3D artwork: the crown and the four element emblems. */
import type { PlayableColor } from '../engine/types';

export const ELEMENT_ART: Record<PlayableColor, string> = {
  red: '/assets/3d/fire.png',
  blue: '/assets/3d/ice.png',
  green: '/assets/3d/toxic.png',
  yellow: '/assets/3d/electric.png',
};

export function Element3D({ color, size = 32, className = '' }: { color: PlayableColor; size?: number; className?: string }) {
  return <img src={ELEMENT_ART[color]} alt="" width={size} height={size} draggable={false} className={`pointer-events-none select-none ${className}`} style={{ width: size, height: size }} />;
}

export function Crown3D({ size = 40, className = '' }: { size?: number; className?: string }) {
  return <img src="/assets/3d/crown.png" alt="" draggable={false} className={`pointer-events-none select-none max-w-none ${className}`} style={{ width: size, height: (size * 5) / 6 }} />;
}

/** Rotating crown (18-frame turntable) for the winning moment. */
export function CrownSpin({ className = '' }: { className?: string }) {
  return <div className={`crown-spin ${className}`} aria-hidden="true" />;
}
