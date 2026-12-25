import { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, Smartphone, Users } from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import type { ArenaThemeId } from '../engine/types';

interface JoinRoomScreenProps {
  arenaTheme: ArenaThemeId;
  initialCode?: string;
  isConnecting?: boolean;
  error?: string | null;
  onBack: () => void;
  onJoin: (params: { code: string; pin?: string }) => void;
}

export function JoinRoomScreen({
  arenaTheme,
  initialCode = '',
  isConnecting = false,
  error,
  onBack,
  onJoin,
}: JoinRoomScreenProps) {
  const [code, setCode] = useState(initialCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
  const [pin, setPin] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length < 3) return;
    onJoin({
      code: cleaned,
      pin: pin.trim() || undefined,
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
        <h1 className="font-display font-extrabold italic text-xl sm:text-2xl text-white drop-shadow-[0_3px_0_#120821]">
          JOIN ROOM
        </h1>
        <div className="w-20" aria-hidden="true" />
      </header>

      <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center w-full max-w-4xl mx-auto px-4 sm:px-8 py-3">
        <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <form
            onSubmit={handleSubmit}
            className="md:col-span-7 relative panel-arcade rounded-3xl p-5 sm:p-6 pt-7 space-y-4"
          >
            <div className="section-tab absolute -top-3.5 left-5">
              <span>ENTER ROOM ID</span>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#FF477E]/25 border-2 border-[#FF477E] text-xs sm:text-sm font-semibold text-white">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="joinCode" className="block text-xs font-bold text-[#E9D5FF]">
                Room ID
              </label>
              <input
                id="joinCode"
                type="text"
                autoFocus
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={6}
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                }
                placeholder="X7K9"
                className="w-full h-14 px-4 rounded-2xl bg-[#100821] border-2 border-[#6D28D9] font-mono font-extrabold text-2xl sm:text-3xl tracking-[0.28em] text-center uppercase text-[#FFD426] placeholder:text-white/20 focus:border-[#FFD426] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="joinPin" className="flex items-center gap-1.5 text-xs font-bold text-[#E9D5FF]/85">
                <Lock className="w-3.5 h-3.5 text-[#FF477E]" />
                <span>Private PIN (only if host set one)</span>
              </label>
              <input
                id="joinPin"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="Optional"
                className="w-full h-11 px-4 rounded-xl bg-[#100821] border-2 border-[#3A2B55] font-mono text-base tracking-[0.25em] text-center text-white focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isConnecting || code.trim().length < 3}
              className="tactile-btn btn-gloss-gold w-full h-14 rounded-full font-display font-extrabold italic text-xl disabled:opacity-50 cursor-pointer"
            >
              {isConnecting ? 'LINKING TO ROOM...' : 'JOIN ROOM'}
            </button>
          </form>

          <aside className="hidden md:flex md:col-span-5 relative panel-arcade rounded-3xl p-5 pt-7 flex-col gap-4">
            <div className="section-tab absolute -top-3.5 left-5">
              <span>HOW IT WORKS</span>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FFD426]/20 border border-[#FFD426]/60 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4 text-[#FFD426]" />
              </div>
              <div>
                <div className="text-sm font-display font-bold text-white">1. Host creates a room</div>
                <div className="text-xs text-[#C4B5FD]/75">They get a 4-letter Room ID in the lobby.</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#34D8FF]/20 border border-[#34D8FF]/60 flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4 text-[#34D8FF]" />
              </div>
              <div>
                <div className="text-sm font-display font-bold text-white">2. Enter the Room ID</div>
                <div className="text-xs text-[#C4B5FD]/75">Works on any two phones — Wi-Fi or mobile data.</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#4ADE80]/20 border border-[#4ADE80]/60 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4 text-[#4ADE80]" />
              </div>
              <div>
                <div className="text-sm font-display font-bold text-white">3. Play together</div>
                <div className="text-xs text-[#C4B5FD]/75">Tap Ready and wait for the host to start.</div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
