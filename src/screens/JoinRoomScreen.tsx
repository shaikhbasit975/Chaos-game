import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { GameButton, Panel, Screen } from '../components/ui';
import type { PublicRoomListing } from '../engine/types';

export function JoinRoomScreen({
  initialCode = '', isConnecting = false, error, onBack, onJoin,
}: {
  initialCode?: string;
  isConnecting?: boolean;
  error?: string | null;
  onBack: () => void;
  onJoin: (p: { code: string; pin?: string; hostUrl?: string }) => void;
}) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [pin, setPin] = useState('');
  const [hostUrl, setHostUrl] = useState('');
  const [rooms, setRooms] = useState<PublicRoomListing[]>([]);

  // Only a self-hosted server can list open tables.
  useEffect(() => {
    fetch('/api/rooms')
      .then((r) => r.json())
      .then((d: { rooms?: PublicRoomListing[] }) => setRooms((d.rooms ?? []).filter((r) => r.status === 'lobby').slice(0, 3)))
      .catch(() => {});
  }, []);

  const ready = code.trim().length >= 3 && !isConnecting;
  const submit = () => ready && onJoin({ code: code.trim(), pin: pin || undefined, hostUrl: hostUrl.trim() || undefined });

  return (
    <Screen title="JOIN ROOM" onBack={onBack}>
      <div className="max-w-[780px] mx-auto grid grid-cols-[1fr_300px] gap-3 items-start">
        <Panel>
          <form
            className="space-y-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <input
              aria-label="Room code" className="field !h-14 text-center font-mono !text-3xl tracking-[.4em] uppercase !text-[#D6FF43]"
              maxLength={8} autoCapitalize="characters" autoComplete="off" placeholder="CODE"
              value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            />
            <input aria-label="Room PIN" className="field" inputMode="numeric" maxLength={4} placeholder="PIN (only for private rooms)" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
            {error && <p role="alert" className="text-xs font-bold text-[#FF7AA2]">{error}</p>}
            <GameButton tone="gold" type="submit" className="gbtn-shine w-full h-13 text-lg italic" disabled={!ready} onClick={(e) => { e.preventDefault(); submit(); }}>
              {isConnecting ? 'JOINING…' : 'JOIN TABLE'}
            </GameButton>
          </form>
        </Panel>

        <Panel title={rooms.length ? 'Open tables' : 'How to join'}>
          {rooms.length ? (
            <div className="space-y-2">
              {rooms.map((r) => (
                <GameButton key={r.code} tone="dark" className="w-full h-11 !justify-between px-4 text-xs" onClick={() => (r.isPrivate ? setCode(r.code) : onJoin({ code: r.code, hostUrl: window.location.origin }))}>
                  <span className="truncate">{r.roomName}</span>
                  <span className="flex items-center gap-1 font-mono text-[#D6FF43]">
                    {r.isPrivate && <Lock className="w-3 h-3" />} {r.playerCount}/{r.maxPlayers}
                  </span>
                </GameButton>
              ))}
            </div>
          ) : (
            <ol className="text-sm space-y-2 text-[#FFF0D5] list-decimal pl-4">
              <li>The host taps <b>Create Room</b>.</li>
              <li>Type the host's room code here.</li>
              <li>Both phones need internet. The host keeps the game open.</li>
            </ol>
          )}
          <details className="mt-3 text-xs text-[#FDE3B5]">
            <summary className="cursor-pointer">Own server (advanced)</summary>
            <input aria-label="Server address" className="field !h-8 mt-2 !text-xs" placeholder="192.168.1.5:3000" value={hostUrl} onChange={(e) => setHostUrl(e.target.value)} />
          </details>
        </Panel>
      </div>
    </Screen>
  );
}
