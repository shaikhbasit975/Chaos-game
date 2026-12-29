import { memo } from 'react';

export interface TableShape { cx: number; cy: number; rx: number; ry: number }

/** Warm room with a round wooden table seen from the front. Static, so it costs nothing while cards move. */
export const TableScene = memo(function TableScene({ w, h, cx, cy, rx, ry }: TableShape & { w: number; h: number }) {
  const chair = (x: number, y: number, rotate: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <ellipse cx="0" cy="52" rx="60" ry="22" fill="#000" opacity=".28" />
      <rect x="-46" y="-52" width="92" height="104" rx="34" fill="#8f3f1f" />
      <rect x="-46" y="-52" width="92" height="96" rx="34" fill="#b65a2c" />
      <rect x="-30" y="-36" width="60" height="62" rx="24" fill="#8c2a2a" />
      <rect x="-30" y="-36" width="60" height="54" rx="24" fill="#a83535" />
    </g>
  );
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="arena-scene absolute inset-0 pointer-events-none" aria-hidden="true">
      <defs>
        <radialGradient id="ts-top" cx="50%" cy="42%" r="62%">
          <stop offset="0" stopColor="#eda560" />
          <stop offset=".7" stopColor="#d9863f" />
          <stop offset="1" stopColor="#b9662a" />
        </radialGradient>
        <clipPath id="ts-clip"><ellipse cx={cx} cy={cy} rx={rx - 16} ry={ry - 13} /></clipPath>
      </defs>
      <rect width={w} height={h} fill="#7c3a22" />
      {Array.from({ length: Math.ceil(h / 34) }, (_, i) => (
        <g key={i}>
          <rect y={i * 34} width={w} height="33" fill={i % 2 ? '#8a4228' : '#81391f'} />
          <rect x={(i * 223) % w} y={i * 34} width="2" height="33" fill="#5f2814" />
        </g>
      ))}
      <ellipse cx={cx} cy={cy + 14} rx={rx + 54} ry={ry + 44} fill="#a8322c" />
      <ellipse cx={cx} cy={cy + 14} rx={rx + 40} ry={ry + 32} fill="none" stroke="#e0a44a" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
      {chair(cx - rx - 8, cy - ry * 0.55, -62)}
      {chair(cx + rx + 8, cy - ry * 0.55, 62)}
      {chair(cx - rx * 0.42, cy - ry + 4, -16)}
      {chair(cx + rx * 0.42, cy - ry + 4, 16)}
      <ellipse cx={cx} cy={cy + 30} rx={rx + 8} ry={ry} fill="#000" opacity=".32" />
      <ellipse cx={cx} cy={cy + 14} rx={rx} ry={ry} fill="#7a3b17" />
      <ellipse cx={cx} cy={cy + 9} rx={rx} ry={ry} fill="#96491d" />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#f0b06a" />
      <ellipse cx={cx} cy={cy + 1.5} rx={rx - 4} ry={ry - 4} fill="url(#ts-top)" />
      <g clipPath="url(#ts-clip)" fill="none" stroke="#8a4314" strokeLinecap="round">
        {Array.from({ length: 13 }, (_, i) => {
          const y = cy - ry + (i + 0.6) * ((ry * 2) / 13);
          const bend = (i % 3) * 7 - 7;
          return (
            <g key={i}>
              <path d={`M ${cx - rx} ${y} Q ${cx - rx / 2} ${y + bend} ${cx} ${y} T ${cx + rx} ${y}`} strokeWidth="1.6" opacity=".22" />
              <path d={`M ${cx - rx} ${y + 9} Q ${cx} ${y + 9 - bend} ${cx + rx} ${y + 9}`} strokeWidth=".8" opacity=".16" />
            </g>
          );
        })}
      </g>
      <ellipse cx={cx} cy={cy} rx={rx - 16} ry={ry - 13} fill="none" stroke="#9a4d1c" strokeWidth="2.5" opacity=".55" />
    </svg>
  );
});

/** The two arrows around the discard pile; they take the active colour and turn with play. */
export function TurnArrows({ x, y, color, clockwise }: { x: number; y: number; color: string; clockwise: boolean }) {
  return (
    <div className="turn-arrows" style={{ left: x - 120, top: y - 82 }} aria-hidden="true">
      <svg width="240" height="164" viewBox="0 0 240 164" style={{ transform: clockwise ? undefined : 'scaleX(-1)' }}>
        <g fill="none" strokeLinecap="round">
          {[0, 180].map((turn) => (
            <g key={turn} transform={`rotate(${turn} 120 82)`}>
              <path d="M 26 56 C 46 18, 118 0, 186 24" stroke="#fff" strokeWidth="13" />
              <path d="M 26 56 C 46 18, 118 0, 186 24" stroke={color} strokeWidth="7" />
              <path d="M 180 8 L 210 34 L 172 40 Z" fill={color} stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
