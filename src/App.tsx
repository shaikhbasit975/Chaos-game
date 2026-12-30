import { initPurchases, lockedKinds } from './utils/premium';
import { FINALE_MS } from './fx/LastCardFinale';
import { ConfirmQuit } from './components/ConfirmQuit';
import { addRound, type Scores } from './utils/score';
import { useBackButton } from './utils/useBackButton';
import { CARD_META, PLAYABLE_COLORS } from './engine/deckConfig';
import { preloadCards } from './fx/effects';
import { getCardArtPath } from './components/PlayingCard';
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
import { makeActionId, net } from './network/client';
import { music } from './utils/music';
import { Stage } from './components/Stage';
import { ArenaBackdrop } from './components/ArenaBackdrop';
import { storage } from './utils/storage';
import { sound } from './utils/sound';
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
  const [notice, setNotice] = useState('');
  const resultsTimer = useRef<number>(0);

  // Offline bot match state
  const [localGame, setLocalGame] = useState<GameSnapshot | null>(null);
  const [localSelfId] = useState<string>('local_player');

  const [localScores, setLocalScores] = useState<Scores>({});
  const [askQuit, setAskQuit] = useState(false);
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

  // Configure sound & reduced motion
  useEffect(() => {
    sound.configure({ sfxVolume: settings.sfxVolume, haptics: settings.haptics });
    music.setVolume(settings.musicVolume);
    document.documentElement.classList.toggle('reduced-motion', settings.reducedMotion);
  }, [settings]);

  // Sync body state for accessibility & automated checks
  useEffect(() => {
    if (screen === 'arena') document.body.dataset.state = 'playing';
    else if (screen === 'results') document.body.dataset.state = 'gameover';
    else document.body.dataset.state = 'title';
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
    if (!mpGameView) {
      setLocalScores((s) => addRound(s, activeView.players.map((p) => ({ id: p.id, cards: p.handCount })), activeView.winnerPlayerIds));
    }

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
    // let the winning moment play out on the table first
    window.clearTimeout(resultsTimer.current);
    resultsTimer.current = window.setTimeout(() => setScreen((s) => (s === 'arena' ? 'results' : s)), settings.reducedMotion ? 3200 : FINALE_MS + 2600);
  }, [activeView]);

  // Multiplayer event listener
  useEffect(() => {
    const offNotice = net.onNotice(setNotice);
    const off = net.onMessage((msg) => {
      if (msg.type === 'session_joined') {
        setMpSelfId(msg.playerId);
        setLobby(msg.lobby);
        setLocalGame(null);
        setNetError(null);
        setIsConnecting(false);
        sound.join();
        setMpGameView(msg.game);
        setScreen(msg.game ? (msg.game.phase === 'finished' ? 'results' : 'arena') : 'lobby');
      } else if (msg.type === 'lobby_update') {
        setLobby(msg.lobby);
        if (msg.lobby.status === 'lobby') {
          setScreen((s) => (s === 'results' || s === 'arena' ? 'lobby' : s));
          setMpGameView(null);
        }
      } else if (msg.type === 'game_state') {
        setMpGameView(msg.game);
        if (msg.game.phase === 'playing') setScreen('arena');
      } else if (msg.type === 'emote') {
        pushEmote(msg.emote);
      } else if (msg.type === 'kicked') {
        net.close();
        setNotice('');
        setLobby(null);
        setMpGameView(null);
        setIsConnecting(false);
        setNetError(msg.message);
        setScreen('join');
      } else if (msg.type === 'error') {
        setIsConnecting(false);
        setNetError(msg.message);
      }
    });
    return () => {
      off();
      offNotice();
    };
  }, [pushEmote]);

  // In-match errors fade out on their own
  useEffect(() => {
    if (!netError || screen !== 'arena') return;
    const t = window.setTimeout(() => setNetError(null), 2500);
    return () => window.clearTimeout(t);
  }, [netError, screen]);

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
      const colors = ['#FF8736', '#34D8FF', '#FF477E', '#FA5878', '#D6FF43', '#FFD166', '#7DFF9B'];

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
        excludeKinds: lockedKinds(profile.nickname),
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

  useEffect(() => {
    initPurchases();
    const kinds = Object.values(CARD_META).map((m) => m.kind).filter((k) => k !== 'number');
    preloadCards([
      ...PLAYABLE_COLORS.flatMap((color) => [
        ...Array.from({ length: 10 }, (_, value) => getCardArtPath({ color, kind: 'number', value })),
        ...(['skip', 'reverse', 'draw2'] as const).map((kind) => getCardArtPath({ color, kind })),
      ]),
      ...kinds.map((kind) => getCardArtPath({ color: 'wild', kind })),
    ]);
  }, []);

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
  const connectTo = async (job: () => Promise<void>) => {
    setNetError(null);
    setIsConnecting(true);
    try {
      await job();
    } catch (err) {
      if (err instanceof Error && err.message === 'cancelled') return;
      setIsConnecting(false);
      setNetError(err instanceof Error ? err.message : 'Could not connect.');
    }
  };

  const handleCreateRoom = (roomSettings: RoomSettings) => connectTo(() => net.create(roomSettings, profile));

  const handleJoinRoom = ({ code, pin, hostUrl }: { code: string; pin?: string; hostUrl?: string }) =>
    connectTo(() => net.join(code, pin, profile, hostUrl));

  const cancelConnect = () => {
    net.close();
    setIsConnecting(false);
    setNetError(null);
    setScreen('home');
  };

  const handlePlayCard = (params: {
    cardId: string;
    chosenColor?: PlayableColor;
    targetPlayerId?: string;
  }) => {
    if (mpGameView) {
      const played = mpGameView.myHand.find((c) => c.id === params.cardId);
      net.send({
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
      net.send({
        type: 'game_action',
        action: { kind: 'draw', actionId: makeActionId() },
      });
      return;
    }
    setLocalGame((prev) => {
      if (!prev) return prev;
      const res = drawCard(prev, { playerId: localSelfId });
      return res.ok ? res.state : prev;
    });
  };

  const handlePassAfterDraw = () => {
    if (mpGameView) {
      net.send({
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
      net.send({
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
      net.send({ type: 'game_action', action: { kind: 'call_chaos' } });
      return;
    }
    setLocalGame((prev) => (prev ? callChaos(prev, { playerId: localSelfId }).state : prev));
  };

  const handleCatchChaos = (targetId: string) => {
    sound.powerCard();
    if (mpGameView) {
      net.send({ type: 'game_action', action: { kind: 'catch_chaos', targetId } });
      return;
    }
    setLocalGame((prev) =>
      prev ? catchChaos(prev, { catcherId: localSelfId, targetId }).state : prev,
    );
  };

  const handleSendEmote = (emoteId: string) => {
    if (isMultiplayer) {
      net.send({ type: 'send_emote', emoteId });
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
    window.clearTimeout(resultsTimer.current);
    if (isMultiplayer) {
      net.send({ type: 'leave_room' });
      // give the goodbye a moment to leave the device
      window.setTimeout(() => net.close(), 250);
      setLobby(null);
      setMpGameView(null);
    }
    setNotice('');
    setLocalGame(null);
    setNetError(null);
    setLocalScores({});
    setAskQuit(false);
    setScreen('home');
  };

  const requestQuit = () => setAskQuit(true);
  useEffect(() => {
    if (screen !== 'arena' && screen !== 'lobby') setAskQuit(false);
  }, [screen]);
  useBackButton(screen !== 'home' && screen !== 'splash', () => {
    if (screen === 'arena' || screen === 'lobby') {
      // a second press closes the question again
      setAskQuit((v) => !v);
    } else if (screen === 'results') handleLeaveToHome();
    else if (screen === 'create' || screen === 'join') cancelConnect();
    else if (screen === 'profile' || screen === 'howto' || screen === 'collection') backFromSub();
    else setScreen('home');
  });
  const scores: Scores = lobby && isMultiplayer
    ? Object.fromEntries(lobby.players.map((p) => [p.id, { wins: p.wins ?? 0, points: p.points ?? 0 }]))
    : localScores;

  const handleRematch = () => {
    recordedMatchIdRef.current = null;
    if (isMultiplayer) {
      net.send({ type: 'rematch' });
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

  const muted = settings.sfxVolume === 0 && settings.musicVolume === 0;
  const toggleMute = () =>
    updateSettings({ ...settings, sfxVolume: muted ? 0.65 : 0, musicVolume: muted ? 0.4 : 0 });
  const openFromSettings = (next: Screen) => () => {
    setReturnToSettings(true);
    setScreen(next);
  };
  const backFromSub = () => setScreen(returnToSettings ? 'settings' : 'home');
  const goTo = (next: Screen) => () => {
    setNetError(null);
    setReturnToSettings(false);
    setScreen(next);
  };

  const content = (() => {
    if (screen === 'splash') return <SplashScreen onDone={() => setScreen((s) => (s === 'splash' ? 'home' : s))} />;

    if (screen === 'arena' && activeView) {
      return (
        <ArenaScreen
          key={activeView.id}
          view={activeView}
          cardBack={cosmetics.cardBack}
          settings={settings}
          muted={muted}
          recentEmotes={recentEmotes}
          onPlayCard={handlePlayCard}
          onDrawCard={handleDrawCard}
          onPassAfterDraw={handlePassAfterDraw}
          onRespondAttack={handleRespondAttack}
          onCallChaos={handleCallChaos}
          onCatchChaos={handleCatchChaos}
          onSendEmote={handleSendEmote}
          onToggleMute={toggleMute}
          onExit={activeView.phase === 'finished' ? handleLeaveToHome : requestQuit}
          scores={scores}
        />
      );
    }

    if (screen === 'results' && activeView) {
      return (
        <ResultsScreen
          view={activeView}
          scores={scores}
          xpEarned={lastXpEarned}
          isHost={!isMultiplayer || lobby?.players.find((p) => p.isHost)?.id === mpSelfId}
          reducedMotion={settings.reducedMotion}
          onPlayAgain={handleRematch}
          onReturnHome={handleLeaveToHome}
        />
      );
    }

    if (screen === 'lobby' && lobby) {
      return (
        <LobbyScreen
          lobby={lobby}
          selfId={mpSelfId}
          recentEmotes={recentEmotes}
          error={netError}
          onLeave={requestQuit}
          onToggleReady={(ready) => net.send({ type: 'set_ready', ready })}
          onStart={() => {
            enterImmersiveLandscape();
            net.send({ type: 'start_match' });
          }}
          onAddBot={() => net.send({ type: 'add_bot' })}
          onRemoveBot={(botId) => net.send({ type: 'remove_bot', botId })}
          onKickPlayer={(targetPlayerId) => net.send({ type: 'kick_player', targetPlayerId })}
          onToggleTeam={(targetPlayerId) => net.send({ type: 'toggle_team', targetPlayerId })}
          onSendEmote={handleSendEmote}
        />
      );
    }

    if (screen === 'create') {
      return <CreateRoomScreen isConnecting={isConnecting} error={netError} onBack={cancelConnect} onConfirm={handleCreateRoom} />;
    }
    if (screen === 'bot_setup') {
      return <CreateRoomScreen isOfflineBotMode onBack={goTo('home')} onConfirm={(s) => { setLocalScores({}); startOfflineBotMatch(s); }} />;
    }
    if (screen === 'join') {
      return <JoinRoomScreen initialCode={initialJoinCode} isConnecting={isConnecting} error={netError} onBack={cancelConnect} onJoin={handleJoinRoom} />;
    }
    if (screen === 'profile') {
      return <ProfileScreen profile={profile} stats={stats} onUpdateProfile={updateProfile} onBack={backFromSub} />;
    }
    if (screen === 'collection') {
      return (
        <CollectionScreen
          nickname={profile.nickname}
          arenaTheme={cosmetics.arenaTheme}
          cardBack={cosmetics.cardBack}
          onSelectArena={updateArena}
          onSelectCardBack={updateCardBack}
          onBack={backFromSub}
        />
      );
    }
    if (screen === 'howto') return <HowToPlayScreen onBack={backFromSub} />;
    if (screen === 'settings') {
      return (
        <SettingsScreen
          settings={settings}
          onUpdate={updateSettings}
          onResetAll={handleResetAll}
          onOpenProfile={openFromSettings('profile')}
          onOpenHowToPlay={openFromSettings('howto')}
          onOpenCollection={openFromSettings('collection')}
          onBack={goTo('home')}
        />
      );
    }

    return (
      <HomeScreen
        profile={profile}
        xp={stats.xp}
        cardBack={cosmetics.cardBack}
        onCreateRoom={goTo('create')}
        onJoinRoom={goTo('join')}
        onPlayBots={goTo('bot_setup')}
        onOpenProfile={goTo('profile')}
        onOpenSettings={goTo('settings')}
        onOpenPremium={goTo('collection')}
      />
    );
  })();

  const toast = notice || (screen === 'arena' ? netError : '');

  return (
    <>
      <div className="fixed inset-0 overflow-hidden" aria-hidden="true">
        <ArenaBackdrop themeId={cosmetics.arenaTheme} />
      </div>
      <Stage>
        {content}
        {askQuit && (screen === 'arena' || screen === 'lobby') && (
          <ConfirmQuit
            message={screen === 'lobby' ? 'You will leave this room.' : isMultiplayer ? 'You will leave the match and lose your cards and score.' : 'This match and its scores will be lost.'}
            onStay={() => setAskQuit(false)}
            onQuit={handleLeaveToHome}
          />
        )}
        {toast && (
          <div role="status" className="pop-in absolute left-1/2 -translate-x-1/2 top-16 z-[60] px-4 py-1.5 rounded-full bg-[#FF477E] border-2 border-white text-xs font-bold whitespace-nowrap">
            {toast}
          </div>
        )}
      </Stage>
      <OrientationGuard />
    </>
  );
}
