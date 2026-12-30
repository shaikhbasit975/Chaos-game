import { useState } from 'react';
import { Play } from 'lucide-react';
import { GameButton, Panel, Screen, Segmented, Toggle } from '../components/ui';
import { DEFAULT_ROOM_SETTINGS, MODE_META, estimateMatchDurationMinutes } from '../engine/deckConfig';
import type { BotDifficulty, GameMode, RoomSettings } from '../engine/types';
import { sound } from '../utils/sound';

const MODE_ART: Record<GameMode, string> = {
  classic: '/assets/ui/mode_classic.png',
  extreme: '/assets/ui/mode_extreme.png',
  speed: '/assets/ui/mode_speed.png',
  team: '/assets/ui/mode_team.png',
  bot: '/assets/ui/mode_bot.png',
};
const MODE_GRAD: Record<GameMode, string> = {
  classic: 'linear-gradient(90deg,#1E3A8A,#2563EB)',
  extreme: 'linear-gradient(90deg,#7F1D1D,#EA580C)',
  speed: 'linear-gradient(90deg,#660514,#F13659)',
  team: 'linear-gradient(90deg,#0C4A6E,#0891B2)',
  bot: 'linear-gradient(90deg,#164E63,#06B6D4)',
};

export function CreateRoomScreen({
  isOfflineBotMode = false, isConnecting = false, error, onBack, onConfirm,
}: {
  isOfflineBotMode?: boolean;
  isConnecting?: boolean;
  error?: string | null;
  onBack: () => void;
  onConfirm: (s: RoomSettings) => void;
}) {
  const [s, setS] = useState<RoomSettings>({
    ...DEFAULT_ROOM_SETTINGS,
    mode: isOfflineBotMode ? 'bot' : 'extreme',
    roomName: isOfflineBotMode ? 'Bot Battle' : DEFAULT_ROOM_SETTINGS.roomName,
    botCount: isOfflineBotMode ? 3 : 0,
  });
  const [tab, setTab] = useState<'table' | 'rules'>('table');
  const set = <K extends keyof RoomSettings>(k: K, v: RoomSettings[K]) => setS((p) => ({ ...p, [k]: v }));
  const modes: GameMode[] = isOfflineBotMode ? ['bot', 'classic', 'extreme', 'speed', 'team'] : ['classic', 'extreme', 'speed', 'team'];
  const bots = isOfflineBotMode ? Math.max(1, s.botCount) : s.botCount;

  const selectMode = (mode: GameMode) =>
    setS((p) => ({
      ...p, mode,
      turnDurationSec: mode === 'speed' ? 5 : p.turnDurationSec === 5 ? 20 : p.turnDurationSec,
      powerCardsEnabled: mode !== 'classic' ? true : p.powerCardsEnabled,
      chaosEventsEnabled: mode === 'extreme',
    }));

  const needsPin = !isOfflineBotMode && s.isPrivate && s.pin.length < 4;
  const row = (label: string, child: React.ReactNode) => (
    <div className="grid grid-cols-[92px_1fr] items-center gap-2">
      <span className="text-xs font-bold text-[#FFF0D5]">{label}</span>
      {child}
    </div>
  );

  return (
    <Screen
      title={isOfflineBotMode ? 'BOT BATTLE' : 'CREATE ROOM'} onBack={onBack}
      right={
        <div className="flex items-center gap-3">
          <div className="w-[180px]">
            <Segmented label="Settings section" value={tab} onChange={setTab} options={[{ value: 'table', label: 'Table' }, { value: 'rules', label: isOfflineBotMode ? 'Rules' : 'Rules & PIN' }]} />
          </div>
        </div>
      }
    >
      <div className="h-full max-w-[860px] mx-auto grid grid-cols-[270px_1fr] gap-3">
        <Panel title={`Mode · ⏱ ${estimateMatchDurationMinutes(s)}`} className="flex flex-col min-h-0 !p-3">
          <div className="flex-1 min-h-0 flex flex-col gap-1.5">
            {modes.map((m) => (
              <button
                key={m} type="button" aria-pressed={s.mode === m}
                onClick={() => {
                  sound.select();
                  selectMode(m);
                }}
                className={`flex-1 min-h-0 max-h-16 flex items-center gap-2.5 px-2 rounded-xl border-[3px] text-left transition-transform ${s.mode === m ? 'border-[#FFD426] scale-[1.02] shadow-[0_0_16px_rgba(255,212,38,.6)]' : 'border-white/15 opacity-75'}`}
                style={{ background: MODE_GRAD[m] }}
              >
                <img src={MODE_ART[m]} alt="" className="h-11 w-11 shrink-0 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,.5)]" />
                <span className="font-display font-extrabold italic text-sm truncate">{MODE_META[m].name.toUpperCase()}</span>
              </button>
            ))}
          </div>
        </Panel>

        <Panel className="flex flex-col gap-2 min-h-0 !p-3">

          <div className="flex-1 min-h-0 flex flex-col justify-evenly">
            {tab === 'table' ? (
              <>
                {!isOfflineBotMode && row('Room name', <input aria-label="Room name" className="field !h-8" maxLength={26} value={s.roomName} onChange={(e) => set('roomName', e.target.value)} />)}
                {row('Players', <Segmented compact label="Max players" value={s.maxPlayers} options={[2, 3, 4].map((n) => ({ value: n, label: n }))} onChange={(n) => setS((p) => ({ ...p, maxPlayers: n, botCount: Math.min(p.botCount, n - 1) }))} />)}
                {row('Cards', <Segmented compact label="Starting cards" value={s.startingCards} options={[5, 7, 10].map((n) => ({ value: n as 5 | 7 | 10, label: n }))} onChange={(n) => set('startingCards', n)} />)}
                {row('Turn timer', s.mode === 'speed'
                  ? <span className="text-xs font-mono text-[#FFD426]">5s (Speed Rush)</span>
                  : <Segmented compact label="Turn timer" value={s.turnDurationSec} options={[10, 15, 20, 30, 45].map((n) => ({ value: n, label: `${n}s` }))} onChange={(n) => set('turnDurationSec', n)} />)}
                {row('Bots', <Segmented compact label="Bots" value={bots} options={Array.from({ length: s.maxPlayers - (isOfflineBotMode ? 1 : 0) }, (_, i) => i + (isOfflineBotMode ? 1 : 0)).map((n) => ({ value: n, label: n }))} onChange={(n) => set('botCount', n)} />)}
                {row('Bot level', <Segmented<BotDifficulty> compact label="Bot difficulty" value={s.botDifficulty} options={(['easy', 'medium', 'hard'] as BotDifficulty[]).map((d) => ({ value: d, label: d }))} onChange={(d) => set('botDifficulty', d)} />)}
              </>
            ) : (
              <>
                <Toggle label="Advanced power cards" checked={s.powerCardsEnabled} onChange={(v) => set('powerCardsEnabled', v)} />
                <Toggle label="Attack stacking (+2 / +4)" checked={s.stackingEnabled} onChange={(v) => set('stackingEnabled', v)} />
                <Toggle label="Random chaos events" checked={s.chaosEventsEnabled} onChange={(v) => set('chaosEventsEnabled', v)} />
                {!isOfflineBotMode && (
                  <>
                    <Toggle label="Private room (PIN)" checked={s.isPrivate} onChange={(v) => set('isPrivate', v)} />
                    <input aria-label="Room PIN" className="field !h-9 tracking-[.3em]" inputMode="numeric" maxLength={4} disabled={!s.isPrivate} placeholder="4-digit PIN" value={s.pin} onChange={(e) => set('pin', e.target.value.replace(/\D/g, '').slice(0, 4))} />
                  </>
                )}
              </>
            )}
          </div>

          {(error || needsPin) && <p role="alert" className="text-xs font-bold text-[#FF7AA2] text-center line-clamp-2">{error ?? 'Enter a 4-digit PIN under Rules & PIN.'}</p>}

          <GameButton tone="gold" className="gbtn-shine h-12 text-lg italic shrink-0" disabled={isConnecting || needsPin} onClick={() => onConfirm({ ...s, botCount: bots })}>
            <Play className="w-5 h-5 fill-current" />
            {isConnecting ? 'OPENING ROOM…' : isOfflineBotMode ? 'START BOT MATCH' : 'CREATE ROOM'}
          </GameButton>
        </Panel>
      </div>
    </Screen>
  );
}
