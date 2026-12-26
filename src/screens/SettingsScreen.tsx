import { BookOpen, Home, Palette, RotateCcw, User } from 'lucide-react';
import { useState } from 'react';
import { GameButton, Panel, Screen, Toggle, type Tone } from '../components/ui';
import type { GameSettings } from '../engine/types';

export function SettingsScreen(p: {
  settings: GameSettings;
  onUpdate: (s: GameSettings) => void;
  onResetAll: () => void;
  onOpenProfile: () => void;
  onOpenHowToPlay: () => void;
  onOpenCollection: () => void;
  onBack: () => void;
}) {
  const { settings: s, onUpdate } = p;
  const [confirm, setConfirm] = useState(false);
  const nav: { label: string; icon: typeof Home; tone: Tone; go: () => void }[] = [
    { label: 'Profile & Stats', icon: User, tone: 'gold', go: p.onOpenProfile },
    { label: 'How to Play', icon: BookOpen, tone: 'green', go: p.onOpenHowToPlay },
    { label: 'Themes', icon: Palette, tone: 'purple', go: p.onOpenCollection },
    { label: 'Home', icon: Home, tone: 'cyan', go: p.onBack },
  ];
  const slider = (label: string, key: 'musicVolume' | 'sfxVolume') => (
    <label className="block text-sm font-bold">
      <span className="flex justify-between">
        {label} <span className="font-mono text-[#FFD426]">{Math.round(s[key] * 100)}%</span>
      </span>
      <input type="range" aria-label={`${label} volume`} min={0} max={1} step={0.05} value={s[key]} onChange={(e) => onUpdate({ ...s, [key]: Number(e.target.value) })} className="w-full accent-[#FFD426] h-7" />
    </label>
  );
  return (
    <Screen title="SETTINGS" onBack={p.onBack}>
      <div className="max-w-[720px] mx-auto grid grid-cols-[240px_1fr] gap-3">
        <Panel title="Menu" className="flex flex-col gap-3">
          {nav.map((n) => (
            <GameButton key={n.label} tone={n.tone} className="h-11 text-sm" onClick={n.go}>
              <n.icon className="w-4 h-4" /> {n.label}
            </GameButton>
          ))}
        </Panel>
        <Panel title="Audio & controls" className="space-y-2">
          {slider('Background music', 'musicVolume')}
          {slider('Sound effects', 'sfxVolume')}
          <Toggle label="Vibration" checked={s.haptics} onChange={(v) => onUpdate({ ...s, haptics: v })} />
          <Toggle label="Reduced motion" checked={s.reducedMotion} onChange={(v) => onUpdate({ ...s, reducedMotion: v })} />
          <Toggle label="Colour-blind patterns" checked={s.colorblindPatterns} onChange={(v) => onUpdate({ ...s, colorblindPatterns: v })} />
          <GameButton tone="red" className="h-9 px-4 text-xs" onClick={() => {
            if (confirm) p.onResetAll();
            setConfirm(!confirm);
          }}>
            <RotateCcw className="w-4 h-4" /> {confirm ? 'Tap again to erase everything' : 'Reset data'}
          </GameButton>
        </Panel>
      </div>
    </Screen>
  );
}
