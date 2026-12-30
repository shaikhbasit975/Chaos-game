import { useState } from 'react';
import { Check, Copy, Play, Plus, Share2, X } from 'lucide-react';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { QrCodeBox } from '../components/QrCodeBox';
import { GameButton, Panel, Screen } from '../components/ui';
import { MODE_META, QUICK_EMOTES } from '../engine/deckConfig';
import type { LobbyRoomView, QuickEmoteEvent } from '../engine/types';

export function LobbyScreen(p: {
  lobby: LobbyRoomView;
  selfId: string;
  recentEmotes: QuickEmoteEvent[];
  error?: string | null;
  onLeave: () => void;
  onToggleReady: (ready: boolean) => void;
  onStart: () => void;
  onAddBot: () => void;
  onRemoveBot: (id: string) => void;
  onKickPlayer: (id: string) => void;
  onToggleTeam: (id: string) => void;
  onSendEmote: (id: string) => void;
}) {
  const { lobby } = p;
  const [copied, setCopied] = useState(false);
  const self = lobby.players.find((x) => x.id === p.selfId);
  const isHost = Boolean(self?.isHost);
  const waiting = lobby.players.filter((x) => !x.isBot && !x.isHost && !x.ready).length;
  const canStart = lobby.players.length >= 2 && waiting === 0;
  const empty = Math.max(0, lobby.settings.maxPlayers - lobby.players.length);
  // A link only helps when the game is served from a real web address (not the Android app).
  const joinUrl = window.location.hostname !== 'localhost' ? `${window.location.origin}/?room=${lobby.code}` : '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl || lobby.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard blocked
    }
  };

  const share = async () => {
    const text = `Chaos Cards khelo! Join Room me ye code daalo: ${lobby.code}${joinUrl ? `\n${joinUrl}` : ''}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    } catch {
      // share sheet closed
    }
  };

  return (
    <Screen title={lobby.settings.roomName} onBack={p.onLeave} backLabel="Leave" right={<span className="self-center text-xs font-bold text-[#FDE3B5]">{lobby.players.length}/{lobby.settings.maxPlayers} players</span>}>
      <div className="h-full max-w-[860px] mx-auto grid grid-cols-[1fr_260px] gap-3">
        <Panel title={`${MODE_META[lobby.settings.mode].name} · ${lobby.settings.startingCards} cards · ${lobby.settings.turnDurationSec}s`} className="flex flex-col min-h-0 !p-3">
          <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-2">
            {lobby.players.map((x) => {
              const emote = p.recentEmotes.find((e) => e.playerId === x.id);
              const team = lobby.settings.mode === 'team';
              return (
                <div key={x.id} className="relative min-h-0 flex flex-col items-center justify-center gap-0.5 rounded-xl bg-white/15 border-2 border-white/30 pop-in">
                  <CharacterAvatar avatarId={x.avatarId} color={x.avatarColor} size={44} isCrown={x.isHost} />
                  <div className="w-full px-1 text-center text-xs font-display font-extrabold truncate">{x.nickname}</div>
                  {emote ? (
                    <span className="text-[10px] font-extrabold rounded-full px-2 bg-[#FFD426] text-[#2C080F]">{emote.label}</span>
                  ) : (
                    <span className={`text-[10px] font-extrabold rounded-full px-2 ${x.isHost ? 'bg-[#FFD426] text-[#2C080F]' : x.ready ? 'bg-[#4ADE80] text-[#052E16]' : 'bg-[#670E1F] text-[#FDE3B5]'}`}>
                      {x.isHost ? 'Host · Player' : x.isBot ? 'BOT' : x.ready ? 'Player · Ready' : 'Player · Waiting'}
                    </span>
                  )}
                  {(x.wins > 0 || x.points > 0) && (
                    <span className="text-[10px] font-mono font-bold text-[#FFD426]">🏆 {x.wins} · {x.points} pts</span>
                  )}
                  {team && (
                    <button type="button" disabled={!isHost} onClick={() => p.onToggleTeam(x.id)} className={`text-[10px] font-extrabold rounded-full px-3 py-0.5 ${x.teamId === 0 ? 'bg-[#38BDF8] text-[#082F49]' : 'bg-[#FF477E]'}`}>
                      Team {(x.teamId ?? 0) + 1}
                    </button>
                  )}
                  {isHost && !x.isHost && (
                    <button type="button" aria-label={`Remove ${x.nickname}`} onClick={() => (x.isBot ? p.onRemoveBot(x.id) : p.onKickPlayer(x.id))} className="absolute right-1 top-1 w-6 h-6 rounded-full bg-[#FF477E] flex items-center justify-center">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
            {Array.from({ length: empty }, (_, i) => (
              <button key={i} type="button" disabled={!isHost} onClick={p.onAddBot} className="min-h-0 flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#FB516D]/60 text-[#FDE3B5]">
                <Plus className="w-6 h-6" />
                <span className="text-[11px] font-bold">{isHost ? 'Add bot' : 'Open'}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-1.5 pt-2">
            {QUICK_EMOTES.map((e) => (
              <GameButton key={e.id} tone="dark" className="h-8 text-[11px]" onClick={() => p.onSendEmote(e.id)}>{e.label}</GameButton>
            ))}
          </div>
        </Panel>

        <Panel title="Room code" className="flex flex-col items-center gap-2 min-h-0 !p-3">
          <div data-testid="room-code" className="font-mono font-extrabold text-4xl tracking-[.18em] text-[#FFD426]">{lobby.code}</div>
          <div className="flex gap-2">
          <GameButton tone="gold" className="h-9 px-3 text-xs" onClick={copy}>
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'COPIED' : joinUrl ? 'COPY LINK' : 'COPY CODE'}
          </GameButton>
            <GameButton tone="green" className="h-9 px-3 text-xs" onClick={share}>
              <Share2 className="w-4 h-4" /> SHARE
            </GameButton>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center text-center">
            {joinUrl ? <QrCodeBox value={joinUrl} size={104} /> : <p className="text-xs text-[#FDE3B5]">Friends tap <b>Join Room</b> and type this code.</p>}
          </div>
          {p.error && <p role="alert" className="text-xs font-bold text-[#FF7AA2] text-center line-clamp-2">{p.error}</p>}
          {isHost ? (
            <GameButton tone="gold" className="gbtn-shine w-full h-12 text-lg italic shrink-0" disabled={!canStart} onClick={p.onStart}>
              <Play className="w-5 h-5 fill-current" />
              {canStart ? 'START MATCH' : waiting ? `WAITING (${waiting})` : 'NEED 2+'}
            </GameButton>
          ) : (
            <GameButton tone={self?.ready ? 'green' : 'purple'} className="w-full h-12 text-lg italic shrink-0" onClick={() => p.onToggleReady(!self?.ready)}>
              {self?.ready ? 'READY!' : 'MARK READY'}
            </GameButton>
          )}
        </Panel>
      </div>
    </Screen>
  );
}
