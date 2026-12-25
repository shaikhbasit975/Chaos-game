import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Lock, RefreshCw, Wifi } from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { MODE_META } from '../engine/deckConfig';
import type { ArenaThemeId, PublicRoomListing } from '../engine/types';
import {
  getEnvServerUrl,
  getSavedServerUrl,
  isNativeRuntime,
  wsClient,
} from '../network/wsClient';

interface JoinRoomScreenProps {
  arenaTheme: ArenaThemeId;
  initialCode?: string;
  isConnecting?: boolean;
  error?: string | null;
  onBack: () => void;
  onJoin: (params: { code: string; pin?: string; hostUrl?: string }) => void;
}

export function JoinRoomScreen({
  arenaTheme,
  initialCode = '',
  isConnecting = false,
  error,
  onBack,
  onJoin,
}: JoinRoomScreenProps) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [pin, setPin] = useState('');
  const [hostUrl, setHostUrl] = useState(() => getSavedServerUrl() || getEnvServerUrl());
  const [rooms, setRooms] = useState<PublicRoomListing[]>([]);
  const [loading, setLoading] = useState(false);
  const nativeApp = isNativeRuntime();

  const loadRooms = useCallback(async () => {
    const base = wsClient.resolveHttpBaseUrl(hostUrl.trim() || undefined);
    if (!base) {
      setRooms([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${base}/api/rooms`);
      if (res.ok) {
        const data = (await res.json()) as { rooms: PublicRoomListing[] };
        setRooms(data.rooms ?? []);
      }
    } catch {
      // Offline or unreachable
    } finally {
      setLoading(false);
    }
  }, [hostUrl]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    onJoin({
      code: code.trim().toUpperCase(),
      pin: pin.trim() || undefined,
      hostUrl: hostUrl.trim() || undefined,
    });
  };

  return (
    <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden">
      <ArenaBackdrop themeId={arenaTheme} />

      <header className="relative z-10 safe-top flex items-center justify-between px-4 sm:px-8 pb-2 max-w-4xl w-full mx-auto shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="tactile-btn h-11 px-4 rounded-2xl bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#241046] border-2 border-[#D8B4FE] shadow-[0_4px_0_#120821,0_0_14px_rgba(168,85,247,0.35)] flex items-center gap-2 text-sm font-display font-extrabold text-white hover:border-[#FFD426] hover:text-[#FFD426] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
          <span>Back</span>
        </button>
        <h1 className="font-display font-extrabold italic text-xl sm:text-2xl text-white">
          JOIN ROOM
        </h1>
        <button
          type="button"
          onClick={loadRooms}
          aria-label="Refresh open rooms"
          className="tactile-btn h-11 w-11 rounded-2xl bg-gradient-to-b from-[#4C2A85] to-[#1D0F38] border-2 border-[#C084FC] shadow-[0_4px_0_#120821] flex items-center justify-center text-white cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar w-full max-w-4xl mx-auto px-4 sm:px-8 py-4 pb-8 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="md:col-span-5 bg-[#211633]/92 border-[3px] border-[#100D1C] shadow-[0_6px_0_#100D1C] rounded-3xl p-5 space-y-4"
        >
          <h2 className="font-display font-bold text-lg text-[#F8F7FC]">
            Enter Code or Address
          </h2>

          {error && (
            <div className="p-3 rounded-xl bg-[#FF477E]/20 border-2 border-[#FF477E] text-xs font-semibold text-[#F8F7FC]">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="joinCode" className="block text-xs font-bold text-[#F8F7FC]/75">
              Room Code
            </label>
            <input
              id="joinCode"
              type="text"
              maxLength={8}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. X7K9"
              className="w-full h-12 px-4 rounded-xl bg-[#100D1C] border-2 border-[#3A2B55] font-mono text-lg tracking-[0.2em] uppercase text-[#D6FF43] focus:border-[#D6FF43] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="joinPin" className="block text-xs font-bold text-[#F8F7FC]/75">
              Room PIN (if private)
            </label>
            <input
              id="joinPin"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Optional"
              className="w-full h-11 px-4 rounded-xl bg-[#100D1C] border-2 border-[#3A2B55] font-mono text-base tracking-[0.25em] text-[#F8F7FC] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="hostUrl" className="block text-xs font-bold text-[#F8F7FC]/75">
              Server Address {nativeApp ? '(Required in APK)' : '(LAN / Remote)'}
            </label>
            <input
              id="hostUrl"
              type="text"
              value={hostUrl}
              onChange={(e) => setHostUrl(e.target.value)}
              placeholder={nativeApp ? 'e.g. http://192.168.1.5:3000' : 'Leave blank for this server'}
              className="w-full h-10 px-3.5 rounded-xl bg-[#100D1C] border-2 border-[#3A2B55] font-mono text-xs text-[#34D8FF] focus:border-[#34D8FF] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isConnecting || code.trim().length < 3}
            className="tactile-btn btn-gloss-gold w-full h-13 rounded-full font-display font-extrabold italic text-lg disabled:opacity-50 cursor-pointer"
          >
            {isConnecting ? 'JOINING...' : 'JOIN TABLE'}
          </button>

          <p className="text-[11px] text-[#F8F7FC]/55 leading-relaxed">
            A room PIN alone cannot locate a host across networks. Join on the same server, scan the host QR code, or enter their local address above.
          </p>
        </form>

        <section className="md:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-[#F8F7FC]">
              Open Tables
            </h2>
            <span className="text-xs font-mono text-[#F8F7FC]/55 tabular-nums">
              {rooms.length} live
            </span>
          </div>

          {rooms.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[#211633]/70 border-[3px] border-[#100D1C] text-center space-y-2">
              <Wifi className="w-8 h-8 text-[#8B5CF6] mx-auto" />
              <div className="font-display font-bold text-base text-[#F8F7FC]">
                No open rooms right now
              </div>
              <p className="text-xs text-[#F8F7FC]/65">
                Ask the host to share their room code or QR link, or start a new room yourself.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {rooms.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  disabled={r.status !== 'lobby'}
                  onClick={() => {
                    setCode(r.code);
                    if (!r.isPrivate && r.status === 'lobby') {
                      onJoin({ code: r.code, hostUrl: hostUrl.trim() || undefined });
                    }
                  }}
                  className="tactile-btn w-full p-4 rounded-2xl bg-[#211633]/92 border-[3px] border-[#100D1C] shadow-[0_4px_0_#100D1C] flex items-center justify-between gap-4 text-left hover:bg-[#2B1E42] disabled:opacity-55 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-base text-[#F8F7FC] truncate">
                        {r.roomName}
                      </span>
                      {r.isPrivate && <Lock className="w-3.5 h-3.5 text-[#FF477E] shrink-0" />}
                    </div>
                    <div className="mt-1 text-xs text-[#F8F7FC]/65">
                      {MODE_META[r.mode].name} · Host: {r.hostName} ·{' '}
                      <span className="font-mono text-[#D6FF43]">{r.code}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-sm text-[#34D8FF] tabular-nums">
                      {r.playerCount}/{r.maxPlayers}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-[#F8F7FC]/60">
                      {r.status === 'lobby' ? 'Open' : 'Playing'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
