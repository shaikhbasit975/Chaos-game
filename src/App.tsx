import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BOT_NAMES,
  DEFAULT_ROOM_SETTINGS,
  PROTOCOL_VERSION,
  QUICK_EMOTES,
} from './engine/deckConfig';
import {
  buildClientView,
  callChaos,
  catchChaos,
  createMatch,
  drawCard,
  passAfterDraw,
  playCard,
  resolveTimerExpiry,
  respondToAttack,
} from './engine/gameEngine';
import { chooseBotDecision } from './engine/botEngine';
import type {
  ArenaThemeId,
  CardBackId,
  ClientGameView,
  GameSettings,
  GameSnapshot,
  LobbyRoomView,
  PlayableColor,
  PlayerProfile,
  PlayerStats,
  QuickEmoteEvent,
  RoomSettings,
} from './engine/types';
import { makeActionId, wsClient } from './network/wsClient';
import { storage } from './utils/storage';
import { sound } from './utils/sound';
import { preloadGameAssets } from './utils/assetPreloader';
import { SplashScreen } from './screens/SplashScreen';
import { HomeScreen } from './screens/HomeScreen';
import { CreateRoomScreen } from './screens/CreateRoomScreen';
import { JoinRoomScreen } from './screens/JoinRoomScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { ArenaScreen } from './screens/ArenaScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { CollectionScreen } from './screens/CollectionScreen';
import { HowToPlayScreen } from './screens/HowToPlayScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { OrientationGuard } from './components/OrientationGuard';

function enterImmersiveLandscape(): void {
  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        docEl.requestFullscreen().catch(() => {});
      } else if (docEl.webkitRequestFullscreen) {
        docEl.webkitRequestFullscreen().catch(() => {});
      }
    }
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    orient?.lock?.('landscape').catch(() => {});
  } catch {
    // Ignore unsupported fullscreen/orientation APIs
  }
}

type Screen =
  | 'splash'
  | 'home'
  | 'create'
  | 'bot_setup'
  | 'join'
  | 'lobby'
  | 'arena'
  | 'results'
  | 'profile'
  | 'collection'
  | 'howto'
  | 'settings';

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => storage.loadProfile());
  const [stats, setStats] = useState<PlayerStats>(() => storage.loadStats());
  const [settings, setSettings] = useState<GameSettings>(() => storage.loadSettings());
  const [cosmetics, setCosmetics] = useState(() => storage.loadCosmetics());

  const [screen, setScreen] = useState<Screen>('splash');
  const [returnToSettings, setReturnToSettings] = useState(false);
  const [netError, setNetError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Multiplayer room state (session token held in JS memory only)
  const [lobby, setLobby] = useState<LobbyRoomView | null>(null);
  const [mpGameView, setMpGameView] = useState<ClientGameView | null>(null);
  const [mpSelfId, setMpSelfId] = useState<string>('');
  const sessionRef = useRef<{ code: string; playerId: string; sessionToken: string } | null>(null);

  // Offline bot match state
  const [localGame, setLocalGame] = useState<GameSnapshot | null>(null);
  const [localSelfId] = useState<string>('local_player');

  const [recentEmotes, setRecentEmotes] = useState<QuickEmoteEvent[]>([]);
  const [lastXpEarned, setLastXpEarned] = useState<number>(0);
  const recordedMatchIdRef = useRef<string | null>(null);

  const initialJoinCode = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('room') ?? '';
    } catch {
      return '';
    }
  }, []);

  // Preload all cards, 3D crown, 3D mode icons & avatars immediately on boot
  useEffect(() => {
    preloadGameAssets();
  }, []);

  // Configure sound (SFX, audio packs + background music) & reduced motion
  useEffect(() => {
    sound.configure({
      sfxVolume: settings.sfxVolume,
      musicVolume: settings.musicVolume,
      haptics: settings.haptics,
      cardSnapPack: settings.cardSnapPack,
      powerFxPack: settings.powerFxPack,
    });
    document.documentElement.classList.toggle('reduced-motion', settings.reducedMotion);
  }, [settings]);

  // Sync background music track mood & body state per screen
  useEffect(() => {
    if (screen === 'arena') {
      document.body.dataset.state = 'playing';
      sound.setMusicMode('arena');
    } else if (screen === 'results') {
      document.body.dataset.state = 'gameover';
      sound.setMusicMode('results');
    } else {
      document.body.dataset.state = 'title';
      sound.setMusicMode('menu');
    }
  }, [screen]);

  const activeView: ClientGameView | null = useMemo(() => {
    if (mpGameView) return mpGameView;
    if (localGame) return buildClientView(localGame, localSelfId);
    return null;
  }, [mpGameView, localGame, localSelfId]);

  const isMultiplayer = Boolean(lobby || mpGameView);

  const pushEmote = useCallback((em: QuickEmoteEvent) => {
    setRecentEmotes((prev) => [em, ...prev.slice(0, 7)]);
    window.setTimeout(() => {
      setRecentEmotes((prev) => prev.filter((item) => item.id !== em.id));
    }, 2800);
  }, []);

  // Persist stats when a match ends
  useEffect(() => {
    if (!activeView || activeView.phase !== 'finished') return;
    if (recordedMatchIdRef.current === activeView.id) return;
    recordedMatchIdRef.current = activeView.id;

    const didWin = activeView.winnerPlayerIds.includes(activeView.selfId);
    const selfStats = activeView.players.find((p) => p.id === activeView.selfId)?.stats;
    const xpGain = didWin ? 120 : 45;
    setLastXpEarned(xpGain);

    setStats((prev) => {
      const nextStreak = didWin ? prev.currentStreak + 1 : 0;
      const peakMax = Math.max(...activeView.players.map((p) => p.stats.peakHandSize));
      const wasComeback = Boolean(didWin && selfStats && selfStats.peakHandSize === peakMax && peakMax >= 8);
      const next: PlayerStats = {
        ...prev,
        matchesPlayed: prev.matchesPlayed + 1,
        wins: prev.wins + (didWin ? 1 : 0),
        losses: prev.losses + (didWin ? 0 : 1),
        currentStreak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        attacksBlocked: prev.attacksBlocked + (selfStats?.attacksBlocked ?? 0),
        attacksReflected: prev.attacksReflected + (selfStats?.attacksReflected ?? 0),
        speedWins: prev.speedWins + (didWin && activeView.settings.mode === 'speed' ? 1 : 0),
        comebackWins: prev.comebackWins + (wasComeback ? 1 : 0),
        xp: prev.xp + xpGain,
      };
      storage.saveStats(next);
      return next;
    });

    if (didWin) sound.victory();
    else sound.defeat();
    setScreen('results');
  }, [activeView]);

  // WebSocket event listener
  useEffect(() => {
    const unsub = wsClient.onMessage((msg) => {
      if (msg.type === 'session_joined') {
        sessionRef.current = {
          code: msg.code,
          playerId: msg.playerId,
          sessionToken: msg.sessionToken,
        };
        setMpSelfId(msg.playerId);
        setLobby(msg.lobby);
        setLocalGame(null);
        setNetError(null);
        setIsConnecting(false);
        sound.join();
        if (msg.game) {
          setMpGameView(msg.game);
          setScreen(msg.game.phase === 'finished' ? 'results' : 'arena');
        } else {
          setMpGameView(null);
          setScreen('lobby');
        }
      } else if (msg.type === 'lobby_update') {
        setLobby(msg.lobby);
        if (msg.lobby.status === 'lobby' && screen === 'results') {
          setMpGameView(null);
          setScreen('lobby');
        }
      } else if (msg.type === 'game_state') {
        setMpGameView(msg.game);
        if (msg.game.phase === 'playing') {
          setScreen('arena');
        }
      } else if (msg.type === 'emote') {
        pushEmote(msg.emote);
      } else if (msg.type === 'kicked') {
        sessionRef.current = null;
        setLobby(null);
        setMpGameView(null);
        setNetError(msg.message);
        setScreen('home');
      } else if (msg.type === 'error') {
        setIsConnecting(false);
        setNetError(msg.message);
      }
    });
    return () => {
      unsub();
    };
  }, [pushEmote, screen]);

  // Cap bot play delay strictly to <= 5000ms with natural varied pacing
  useEffect(() => {
    if (!localGame || localGame.phase !== 'playing') return;

    const actorId = localGame.pendingAttack
      ? localGame.pendingAttack.targetPlayerId
      : localGame.players[localGame.currentTurnIndex]?.id;
    const actor = localGame.players.find((p) => p.id === actorId);
    if (!actor?.isBot) return;

    const MAX_BOT_DELAY_MS = 5000;
    const rawDelay =
      localGame.settings.mode === 'speed'
        ? 1600 + Math.floor(Math.random() * 1000)
        : 2600 + Math.floor(Math.random() * 1800);
    const delay = Math.min(MAX_BOT_DELAY_MS, Math.max(1500, rawDelay));
    const timer = window.setTimeout(() => {
      setLocalGame((prev) => {
        if (!prev || prev.phase !== 'playing') return prev;
        const currActorId = prev.pendingAttack
          ? prev.pendingAttack.targetPlayerId
          : prev.players[prev.currentTurnIndex]?.id;
        const currActor = prev.players.find((p) => p.id === currActorId);
        if (!currActor?.isBot) return prev;

        const botView = buildClientView(prev, currActor.id);
        const decision = chooseBotDecision(botView, currActor.botDifficulty ?? 'medium');
        if (!decision) return prev;

        if (decision.type === 'play') {
          const playedCard = currActor.hand.find((c) => c.id === decision.cardId);
          const res = playCard(prev, {
            playerId: currActor.id,
            cardId: decision.cardId,
            chosenColor: decision.chosenColor,
            targetPlayerId: decision.targetPlayerId,
          });
          if (res.ok) {
            if (playedCard && playedCard.kind !== 'number') sound.powerCard();
            else sound.playCard();
          }
          return res.ok ? res.state : prev;
        }
        if (decision.type === 'respond') {
          const res = respondToAttack(prev, {
            playerId: currActor.id,
            response: decision.response,
            cardId: decision.cardId,
            chosenColor: decision.chosenColor,
          });
          if (res.ok && decision.response !== 'accept') sound.block();
          return res.ok ? res.state : prev;
        }
        if (decision.type === 'draw') {
          const res = drawCard(prev, { playerId: currActor.id });
          if (res.ok) sound.drawCard();
          return res.ok ? res.state : prev;
        }
        if (decision.type === 'pass') {
          return passAfterDraw(prev, { playerId: currActor.id }).state;
        }
        if (decision.type === 'call_chaos') {
          sound.chaosCall();
          return callChaos(prev, { playerId: currActor.id }).state;
        }
        if (decision.type === 'catch_chaos') {
          sound.powerCard();
          return catchChaos(prev, { catcherId: currActor.id, targetId: decision.targetId }).state;
        }
        return prev;
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [localGame]);

  // Turn transition chime & multiplayer opponent move sound cues
  const prevTurnRef = useRef<{ matchId: string; turnId: string; topCardId: string; drawCount: number } | null>(null);
  useEffect(() => {
    if (!activeView || activeView.phase !== 'playing') {
      prevTurnRef.current = null;
      return;
    }
    const prev = prevTurnRef.current;
    if (!prev || prev.matchId !== activeView.id) {
      prevTurnRef.current = {
        matchId: activeView.id,
        turnId: activeView.currentTurnPlayerId,
        topCardId: activeView.topCard.id,
        drawCount: activeView.drawPileCount,
      };
      return;
    }
    // Multiplayer remote play/draw sounds (local self & bot sounds fire directly)
    if (mpGameView) {
      if (activeView.topCard.id !== prev.topCardId) {
        if (activeView.topCard.kind !== 'number') sound.powerCard();
        else sound.playCard();
      } else if (activeView.drawPileCount < prev.drawCount) {
        sound.drawCard();
      }
    }
    if (
      activeView.currentTurnPlayerId === activeView.selfId &&
      prev.turnId !== activeView.selfId
    ) {
      sound.yourTurn();
    }
    prevTurnRef.current = {
      matchId: activeView.id,
      turnId: activeView.currentTurnPlayerId,
      topCardId: activeView.topCard.id,
      drawCount: activeView.drawPileCount,
    };
  }, [activeView, mpGameView]);

  // Offline turn expiration timer
  useEffect(() => {
    if (!localGame || localGame.phase !== 'playing') return;
    const msLeft = Math.max(
      600,
      localGame.turnDurationSec * 1000 - (Date.now() - localGame.turnStartedAt),
    );
    const timer = window.setTimeout(() => {
      setLocalGame((prev) => {
        if (!prev || prev.phase !== 'playing') return prev;
        return resolveTimerExpiry(prev, Date.now()).state;
      });
    }, msLeft + 250);
    return () => window.clearTimeout(timer);
  }, [localGame?.turnStartedAt, localGame?.turnDurationSec, localGame?.phase]);

  // Start offline bot match helper
  const startOfflineBotMatch = useCallback(
    (roomSettings: RoomSettings) => {
      const botCount = Math.max(1, Math.min(roomSettings.maxPlayers - 1, roomSettings.botCount || 3));
      const avatarIds = [
        'angry_potato',
        'crazy_robot',
        'sneaky_fox',
        'evil_panda',
        'mischievous_alien',
        'angry_chicken',
        'neon_frog',
      ];
      const colors = ['#FF8736', '#34D8FF', '#FF477E', '#8B5CF6', '#D6FF43', '#FFD166', '#7DFF9B'];

      const players = [
        {
          id: localSelfId,
          nickname: profile.nickname,
          avatarId: profile.avatarId,
          avatarColor: profile.avatarColor,
          isBot: false,
          isHost: true,
        },
        ...Array.from({ length: botCount }, (_, i) => ({
          id: `bot_${i + 1}`,
          nickname: BOT_NAMES[i % BOT_NAMES.length],
          avatarId: avatarIds[i % avatarIds.length],
          avatarColor: colors[i % colors.length],
          isBot: true,
          botDifficulty: roomSettings.botDifficulty,
          isHost: false,
        })),
      ];

      setLobby(null);
      setMpGameView(null);
      recordedMatchIdRef.current = null;
      const match = createMatch({
        id: `local_${Date.now()}`,
        settings: { ...roomSettings, maxPlayers: players.length },
        players,
      });
      setLocalGame(match);
      sound.shuffle();
      enterImmersiveLandscape();
      setScreen('arena');
    },
    [localSelfId, profile],
  );

  // Handle URL query params (?autostart=1 or ?room=XXXX)
  const handledUrlRef = useRef(false);
  useEffect(() => {
    if (handledUrlRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      handledUrlRef.current = true;
      startOfflineBotMatch({ ...DEFAULT_ROOM_SETTINGS, mode: 'extreme', botCount: 3 });
    } else if (params.get('room')) {
      handledUrlRef.current = true;
      setScreen('join');
    }
  }, [startOfflineBotMatch]);

  // Multiplayer actions
  const handleCreateRoom = async (roomSettings: RoomSettings, serverUrl?: string) => {
    setNetError(null);
    setIsConnecting(true);
    try {
      await wsClient.connect(serverUrl);
      wsClient.send({
        type: 'create_room',
        settings: roomSettings,
        profile,
        protocolVersion: PROTOCOL_VERSION,
      });
    } catch (err) {
      setIsConnecting(false);
      setNetError(err instanceof Error ? err.message : 'Unable to connect to host server.');
    }
  };

  const handleJoinRoom = async ({
    code,
    pin,
    hostUrl,
  }: {
    code: string;
    pin?: string;
    hostUrl?: string;
  }) => {
    setNetError(null);
    setIsConnecting(true);
    try {
      await wsClient.connect(hostUrl || '');
      wsClient.send({
        type: 'join_room',
        code,
        pin,
        profile,
        protocolVersion: PROTOCOL_VERSION,
      });
    } catch (err) {
      setIsConnecting(false);
      setNetError(err instanceof Error ? err.message : 'Could not join room.');
    }
  };

  const handlePlayCard = (params: {
    cardId: string;
    chosenColor?: PlayableColor;
    targetPlayerId?: string;
  }) => {
    if (mpGameView) {
      const played = mpGameView.myHand.find((c) => c.id === params.cardId);
      wsClient.send({
        type: 'game_action',
        action: { kind: 'play', ...params, actionId: makeActionId() },
      });
      if (played && played.kind !== 'number') sound.powerCard();
      else sound.playCard();
      return;
    }
    setLocalGame((prev) => {
      if (!prev) return prev;
      const me = prev.players.find((p) => p.id === localSelfId);
      const played = me?.hand.find((c) => c.id === params.cardId);
      const res = playCard(prev, { playerId: localSelfId, ...params });
      if (res.ok) {
        if (played && played.kind !== 'number') sound.powerCard();
        else sound.playCard();
      }
      return res.ok ? res.state : prev;
    });
  };

  const handleDrawCard = () => {
    if (mpGameView) {
      wsClient.send({
        type: 'game_action',
        action: { kind: 'draw', actionId: makeActionId() },
      });
      sound.drawCard();
      return;
    }
    setLocalGame((prev) => {
      if (!prev) return prev;
      const res = drawCard(prev, { playerId: localSelfId });
      if (res.ok) sound.drawCard();
      return res.ok ? res.state : prev;
    });
  };

  const handlePassAfterDraw = () => {
    if (mpGameView) {
      wsClient.send({
        type: 'game_action',
        action: { kind: 'pass', actionId: makeActionId() },
      });
      return;
    }
    setLocalGame((prev) => {
      if (!prev) return prev;
      return passAfterDraw(prev, { playerId: localSelfId }).state;
    });
  };

  const handleRespondAttack = (params: {
    response: 'accept' | 'stack' | 'shield' | 'mirror' | 'ghost';
    cardId?: string;
    chosenColor?: PlayableColor;
  }) => {
    if (params.response !== 'accept') sound.block();
    if (mpGameView) {
      wsClient.send({
        type: 'game_action',
        action: { kind: 'respond', ...params, actionId: makeActionId() },
      });
      return;
    }
    setLocalGame((prev) => {
      if (!prev) return prev;
      return respondToAttack(prev, { playerId: localSelfId, ...params }).state;
    });
  };

  const handleCallChaos = () => {
    sound.chaosCall();
    if (mpGameView) {
      wsClient.send({ type: 'game_action', action: { kind: 'call_chaos' } });
      return;
    }
    setLocalGame((prev) => (prev ? callChaos(prev, { playerId: localSelfId }).state : prev));
  };

  const handleCatchChaos = (targetId: string) => {
    sound.powerCard();
    if (mpGameView) {
      wsClient.send({ type: 'game_action', action: { kind: 'catch_chaos', targetId } });
      return;
    }
    setLocalGame((prev) =>
      prev ? catchChaos(prev, { catcherId: localSelfId, targetId }).state : prev,
    );
  };

  const handleSendEmote = (emoteId: string) => {
    if (isMultiplayer) {
      wsClient.send({ type: 'send_emote', emoteId });
      return;
    }
    const def = QUICK_EMOTES.find((e) => e.id === emoteId);
    if (!def) return;
    pushEmote({
      id: `em_${Date.now()}`,
      playerId: localSelfId,
      playerName: profile.nickname,
      emoteId: def.id,
      label: def.label,
      timestamp: Date.now(),
    });
  };

  const handleLeaveToHome = () => {
    if (isMultiplayer) {
      wsClient.send({ type: 'leave_room' });
      sessionRef.current = null;
      setLobby(null);
      setMpGameView(null);
    }
    setLocalGame(null);
    setNetError(null);
    setScreen('home');
  };

  const handleRematch = () => {
    recordedMatchIdRef.current = null;
    if (isMultiplayer) {
      wsClient.send({ type: 'rematch' });
      return;
    }
    if (localGame) {
      startOfflineBotMatch(localGame.settings);
    }
  };

  const updateProfile = (next: PlayerProfile) => {
    setProfile(next);
    storage.saveProfile(next);
  };

  const updateSettings = (next: GameSettings) => {
    setSettings(next);
    storage.saveSettings(next);
  };

  const updateArena = (id: ArenaThemeId) => {
    const next = { ...cosmetics, arenaTheme: id };
    setCosmetics(next);
    storage.saveCosmetics(next);
  };

  const updateCardBack = (id: CardBackId) => {
    const next = { ...cosmetics, cardBack: id };
    setCosmetics(next);
    storage.saveCosmetics(next);
  };

  const handleResetAll = () => {
    storage.resetAll();
    setProfile(storage.loadProfile());
    setStats(storage.loadStats());
    setSettings(storage.loadSettings());
    setCosmetics(storage.loadCosmetics());
  };

  const content = (() => {
    if (screen === 'splash') {
      return <SplashScreen onDone={() => setScreen((s) => (s === 'splash' ? 'home' : s))} />;
    }

    if (screen === 'arena' && activeView) {
      return (
        <ArenaScreen
          view={activeView}
          arenaTheme={cosmetics.arenaTheme}
          cardBack={cosmetics.cardBack}
          settings={settings}
          recentEmotes={recentEmotes}
          onPlayCard={handlePlayCard}
          onDrawCard={handleDrawCard}
          onPassAfterDraw={handlePassAfterDraw}
          onRespondAttack={handleRespondAttack}
          onCallChaos={handleCallChaos}
          onCatchChaos={handleCatchChaos}
          onSendEmote={handleSendEmote}
          onToggleMute={() =>
            updateSettings({ ...settings, sfxVolume: settings.sfxVolume > 0 ? 0 : 0.65 })
          }
          onExit={handleLeaveToHome}
        />
      );
    }

    if (screen === 'results' && activeView) {
      const hostPlayer = lobby?.players.find((p) => p.isHost);
      return (
        <ResultsScreen
          view={activeView}
          arenaTheme={cosmetics.arenaTheme}
          xpEarned={lastXpEarned}
          isMultiplayer={isMultiplayer}
          isHost={!isMultiplayer || hostPlayer?.id === mpSelfId}
          reducedMotion={settings.reducedMotion}
          onPlayAgain={handleRematch}
          onReturnHome={handleLeaveToHome}
        />
      );
    }

    if (screen === 'lobby' && lobby) {
      return (
        <LobbyScreen
          arenaTheme={cosmetics.arenaTheme}
          lobby={lobby}
          selfId={mpSelfId}
          recentEmotes={recentEmotes}
          error={netError}
          onLeave={handleLeaveToHome}
          onToggleReady={(ready) => wsClient.send({ type: 'set_ready', ready })}
          onStart={() => {
            enterImmersiveLandscape();
            wsClient.send({ type: 'start_match' });
          }}
          onAddBot={() => wsClient.send({ type: 'add_bot' })}
          onRemoveBot={(botId) => wsClient.send({ type: 'remove_bot', botId })}
          onKickPlayer={(targetPlayerId) => wsClient.send({ type: 'kick_player', targetPlayerId })}
          onToggleTeam={(targetPlayerId) => wsClient.send({ type: 'toggle_team', targetPlayerId })}
          onSendEmote={handleSendEmote}
        />
      );
    }

    if (screen === 'create') {
      return (
        <CreateRoomScreen
          arenaTheme={cosmetics.arenaTheme}
          isConnecting={isConnecting}
          error={netError}
          onBack={() => {
            setNetError(null);
            setScreen('home');
          }}
          onConfirm={handleCreateRoom}
        />
      );
    }

    if (screen === 'bot_setup') {
      return (
        <CreateRoomScreen
          arenaTheme={cosmetics.arenaTheme}
          isOfflineBotMode
          onBack={() => setScreen('home')}
          onConfirm={startOfflineBotMatch}
        />
      );
    }

    if (screen === 'join') {
      return (
        <JoinRoomScreen
          arenaTheme={cosmetics.arenaTheme}
          initialCode={initialJoinCode}
          isConnecting={isConnecting}
          error={netError}
          onBack={() => {
            setNetError(null);
            setScreen('home');
          }}
          onJoin={handleJoinRoom}
        />
      );
    }

    if (screen === 'profile') {
      return (
        <ProfileScreen
          arenaTheme={cosmetics.arenaTheme}
          profile={profile}
          stats={stats}
          onUpdateProfile={updateProfile}
          onBack={() => setScreen(returnToSettings ? 'settings' : 'home')}
        />
      );
    }

    if (screen === 'collection') {
      return (
        <CollectionScreen
          arenaTheme={cosmetics.arenaTheme}
          cardBack={cosmetics.cardBack}
          onSelectArena={updateArena}
          onSelectCardBack={updateCardBack}
          onBack={() => setScreen(returnToSettings ? 'settings' : 'home')}
        />
      );
    }

    if (screen === 'howto') {
      return (
        <HowToPlayScreen
          arenaTheme={cosmetics.arenaTheme}
          onBack={() => setScreen(returnToSettings ? 'settings' : 'home')}
        />
      );
    }

    if (screen === 'settings') {
      return (
        <SettingsScreen
          arenaTheme={cosmetics.arenaTheme}
          settings={settings}
          onUpdate={updateSettings}
          onResetAll={handleResetAll}
          onGoHome={() => {
            setReturnToSettings(false);
            setScreen('home');
          }}
          onOpenStats={() => {
            setReturnToSettings(true);
            setScreen('profile');
          }}
          onOpenProfile={() => {
            setReturnToSettings(true);
            setScreen('profile');
          }}
          onOpenHowToPlay={() => {
            setReturnToSettings(true);
            setScreen('howto');
          }}
          onOpenCollection={() => {
            setReturnToSettings(true);
            setScreen('collection');
          }}
          onBack={() => {
            setReturnToSettings(false);
            setScreen('home');
          }}
        />
      );
    }

    return (
      <HomeScreen
        profile={profile}
        xp={stats.xp}
        arenaTheme={cosmetics.arenaTheme}
        cardBack={cosmetics.cardBack}
        onCreateRoom={() => {
          setNetError(null);
          setScreen('create');
        }}
        onJoinRoom={() => {
          setNetError(null);
          setScreen('join');
        }}
        onPlayBots={() => setScreen('bot_setup')}
        onOpenProfile={() => {
          setReturnToSettings(false);
          setScreen('profile');
        }}
        onOpenSettings={() => {
          setReturnToSettings(false);
          setScreen('settings');
        }}
      />
    );
  })();

  return (
    <>
      <div key={screen} className="w-full h-[100dvh] overflow-hidden animate-screen-enter">
        {content}
      </div>
      <OrientationGuard />
    </>
  );
}
