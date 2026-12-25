import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Play,
  Plus,
  Trash2,
  UserX,
  Wifi,
} from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { QrCodeBox } from '../components/QrCodeBox';
import { MODE_META, QUICK_EMOTES } from '../engine/deckConfig';
import type { ArenaThemeId, LobbyRoomView, QuickEmoteEvent } from '../engine/types';

interface LobbyScreenProps {
  arenaTheme: ArenaThemeId;
  lobby: LobbyRoomView;
  selfId: string;
  recentEmotes: QuickEmoteEvent[];
  error?: string | null;
  onLeave: () => void;
  onToggleReady: (ready: boolean) => void;
  onStart: () => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (playerId: string) => void;
  onToggleTeam: (playerId: string) => void;
  onSendEmote: (emoteId: string) => void;
}

export function LobbyScreen({
  arenaTheme,
  lobby,
  selfId,
  recentEmotes,
  error,
  onLeave,
  onToggleReady,
  onStart,
  onAddBot,
  onRemoveBot,
  onKickPlayer,
  onToggleTeam,
  onSendEmote,
}: LobbyScreenProps) {
  const [copied, setCopied] = useState(false);
  const self = lobby.players.find((p) => p.id === selfId);
  const isHost = Boolean(self?.isHost);
  const isLocalWebView =
    typeof window !== 'undefined' &&
    window.location.hostname === 'localhost' &&
    !window.location.port;
  const qrValue = isLocalWebView
    ? lobby.code
    : `${window.location.origin}/?room=${lobby.code}`;

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(lobby.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const humanNotReady = lobby.players.some((p) => !p.isBot && !p.isHost && !p.ready);
  const canStart = isHost && lobby.players.length >= 2 && !humanNotReady;
  const emptySlots = Math.max(0, lobby.settings.maxPlayers - lobby.players.length);

  return (
    <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden">
      <ArenaBackdrop themeId={arenaTheme} />

      <header className="relative z-10 safe-top flex items-center justify-between px-4 sm:px-8 pb-2 max-w-5xl w-full mx-auto shrink-0">
        <button
          type="button"
          onClick={onLeave}
          className="tactile-btn h-11 px-3.5 rounded-xl bg-gradient-to-b from-[#3B2168] to-[#1D0F38] border-2 border-[#A855F7] shadow-[0_3px_0_#120821] flex items-center gap-2 text-sm font-bold text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Leave</span>
        </button>

        <div className="text-center">
          <h1 className="font-display font-extrabold italic text-lg sm:text-2xl text-white truncate max-w-[200px] sm:max-w-none">
            {lobby.settings.roomName}
          </h1>
          <div className="text-xs font-semibold text-[#C4B5FD]">
            {MODE_META[lobby.settings.mode].name} · {lobby.settings.startingCards} cards · {lobby.settings.turnDurationSec}s
          </div>
        </div>

        <button
          type="button"
          onClick={copyRoomCode}
          className="tactile-btn h-11 px-3.5 rounded-xl bg-gradient-to-b from-[#3B2168] to-[#1D0F38] border-2 border-[#FFD426] flex items-center gap-2 text-xs font-mono font-bold text-[#FFD426] cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'COPIED' : lobby.code}</span>
        </button>
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar w-full max-w-5xl mx-auto px-4 sm:px-8 py-4 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Lobby Player Slots panel matching reference */}
        <section className="lg:col-span-7 relative panel-arcade rounded-3xl p-5 pt-7 space-y-5">
          <div className="section-tab absolute -top-3.5 left-5">
            <span>LOBBY PLAYER SLOTS</span>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FF477E]/25 border-2 border-[#FF477E] text-sm font-semibold text-white">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {lobby.players.map((p) => {
              const latestEmote = recentEmotes.find((e) => e.playerId === p.id);
              return (
                <div key={p.id} className="relative flex flex-col items-center text-center gap-1.5">
                  {latestEmote && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-lg bg-[#FFD426] text-[#16092B] border-2 border-[#16092B] text-[11px] font-display font-extrabold whitespace-nowrap z-20">
                      {latestEmote.label}
                    </div>
                  )}

                  <CharacterAvatar
                    avatarId={p.avatarId}
                    color={p.avatarColor}
                    size={68}
                    activeTurn={p.isHost}
                    isCrown={p.isHost}
                  />

                  <div className="font-display font-bold text-sm text-white max-w-[100px] truncate">
                    {p.nickname}
                  </div>

                  {p.isHost ? (
                    <span className="px-3 py-0.5 rounded-full bg-gradient-to-b from-[#FFE659] to-[#F59E0B] text-[#16092B] text-[11px] font-display font-extrabold">
                      Host
                    </span>
                  ) : p.ready ? (
                    <span className="px-3 py-0.5 rounded-full bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-[#052E16] text-[11px] font-display font-extrabold">
                      Ready
                    </span>
                  ) : (
                    <span className="px-3 py-0.5 rounded-full bg-[#2E1065] text-[#C4B5FD] text-[11px] font-bold">
                      Waiting
                    </span>
                  )}

                  {lobby.settings.mode === 'team' && (
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onToggleTeam(p.id)}
                      className={`tactile-btn h-8 px-3 rounded-full text-xs font-bold cursor-pointer ${
                        p.teamId === 0 ? 'bg-[#38BDF8] text-[#082F49]' : 'bg-[#FF477E] text-white'
                      }`}
                    >
                      Team {(p.teamId ?? 0) + 1}
                    </button>
                  )}

                  {isHost && !p.isHost && (
                    <button
                      type="button"
                      onClick={() => (p.isBot ? onRemoveBot(p.id) : onKickPlayer(p.id))}
                      aria-label={`Remove ${p.nickname}`}
                      className="tactile-btn h-8 px-3 rounded-full bg-[#2E1065] border border-[#FF477E]/60 text-xs font-bold text-[#FECDD3] hover:bg-[#FF477E] hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      {p.isBot ? <Trash2 className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              );
            })}

            {Array.from({ length: emptySlots }).map((_, idx) => (
              <div key={`empty_${idx}`} className="flex flex-col items-center text-center gap-1.5">
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={onAddBot}
                  aria-label="Add bot to open slot"
                  className="tactile-btn w-[68px] h-[68px] rounded-full bg-[#120821] border-[3px] border-dashed border-[#A855F7]/70 flex items-center justify-center text-white hover:border-[#FFD426] hover:text-[#FFD426] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-7 h-7 stroke-[2.5]" />
                </button>
                <span className="text-xs font-bold text-[#C4B5FD]/75">
                  {isHost ? 'Add Bot' : 'Invite'}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
            <span className="text-xs font-bold text-[#C4B5FD]">Emotes:</span>
            {QUICK_EMOTES.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => onSendEmote(e.id)}
                className="tactile-btn h-10 px-4 rounded-full bg-[#2B1554] border-2 border-[#8B5CF6] text-xs font-display font-bold text-white hover:border-[#FFD426] hover:text-[#FFD426] cursor-pointer"
              >
                {e.label}
              </button>
            ))}
          </div>
        </section>

        {/* Room Join (PIN & QR) panel matching reference */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="relative panel-arcade rounded-3xl p-5 pt-7">
            <div className="section-tab absolute -top-3.5 left-5">
              <span>ROOM JOIN (PIN & QR)</span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="space-y-3 min-w-0">
                <div className="text-sm font-bold text-[#E9D5FF]">
                  Room:{' '}
                  <span className="font-display font-extrabold text-[#FFD426]">
                    {lobby.settings.roomName}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Wifi className="w-5 h-5 text-[#4ADE80] shrink-0" />
                  <span className="text-xs font-bold text-white whitespace-nowrap">ROOM ID:</span>
                  <span className="font-mono font-extrabold text-2xl tracking-[0.14em] text-[#FFD426]">
                    {lobby.code}
                  </span>
                  <button
                    type="button"
                    onClick={copyRoomCode}
                    aria-label="Copy Room ID"
                    className="tactile-btn h-10 w-10 rounded-xl bg-[#FFD426] text-[#16092B] border-2 border-[#FFF7B2] shadow-[0_3px_0_#92400E] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                  </button>
                </div>

                {lobby.settings.isPrivate && (
                  <div className="text-xs font-bold text-[#FF477E]">
                    Private PIN required to join
                  </div>
                )}
              </div>

              <QrCodeBox value={qrValue} size={116} />
            </div>
          </div>

          {isHost ? (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStart}
              className="tactile-btn btn-gloss-gold w-full h-14 rounded-full font-display font-extrabold italic text-xl flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>START MATCH</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onToggleReady(!self?.ready)}
              className={`tactile-btn w-full h-14 rounded-full font-display font-extrabold italic text-xl cursor-pointer ${
                self?.ready ? 'btn-gloss-cyan' : 'btn-gloss-purple'
              }`}
            >
              {self?.ready ? 'READY!' : 'MARK READY'}
            </button>
          )}
        </aside>
      </main>
    </div>
  );
}
