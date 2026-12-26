/** Chunky arcade-style building blocks shared by all screens. */
import { ArrowLeft } from 'lucide-react';
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { sound } from '../utils/sound';

export type Tone = 'gold' | 'purple' | 'cyan' | 'red' | 'green' | 'dark';

export function GameButton({
  tone = 'purple', className = '', children, onClick, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return (
    <button
      type="button"
      className={`gbtn gbtn-${tone} ${className}`}
      onClick={(e) => {
        sound.select();
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label, tone = 'purple', className = '', children, onClick, style,
}: { label: string; tone?: Tone; className?: string; children: ReactNode; onClick: () => void; style?: CSSProperties }) {
  return (
    <GameButton tone={tone} aria-label={label} title={label} onClick={onClick} className={`w-10 h-10 !p-0 !rounded-xl ${className}`} style={style}>
      {children}
    </GameButton>
  );
}

export function Panel({ title, className = '', children }: { title?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`hud-panel ${className}`}>
      {title && <h2 className="hud-title">{title}</h2>}
      {children}
    </section>
  );
}

/** Header (52px) + body that fills the rest of the stage. */
export function Screen({
  title, onBack, backLabel = 'Back', right, children,
}: { title: ReactNode; onBack: () => void; backLabel?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col px-4 py-3 gap-3 screen-in">
      <header className="h-11 shrink-0 grid grid-cols-[180px_1fr_180px] items-center">
        <GameButton tone="dark" onClick={onBack} className="justify-self-start h-10 px-4 text-sm">
          <ArrowLeft className="w-4 h-4" /> {backLabel}
        </GameButton>
        <h1 className="text-center font-display font-extrabold italic text-2xl truncate game-title">{title}</h1>
        <div className="justify-self-end flex gap-2">{right}</div>
      </header>
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}

export function Segmented<T extends string | number>({
  value, options, onChange, label, compact,
}: { compact?: boolean; value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className={`flex gap-1 rounded-xl bg-[#2E030E]/80 border border-[#F2B84B]/50 ${compact ? 'p-0.5' : 'p-1'}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => {
            sound.select();
            onChange(o.value);
          }}
          className={`flex-1 ${compact ? 'h-7' : 'h-8'} px-2 rounded-lg text-xs font-display font-extrabold capitalize whitespace-nowrap ${
            value === o.value ? 'bg-gradient-to-b from-[#FFF176] to-[#F59E0B] text-[#2C080F] shadow-[0_2px_0_#92400E]' : 'text-[#FFF0D5]'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        sound.select();
        onChange(!checked);
      }}
      className="flex items-center justify-between gap-3 w-full h-9 text-left"
    >
      <span className="text-sm font-bold truncate">{label}</span>
      <span className={`relative w-11 h-6 rounded-full shrink-0 border-2 ${checked ? 'bg-[#F59E0B] border-[#FFF7B2]' : 'bg-[#4B1D26] border-[#DD2446]'}`}>
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}
