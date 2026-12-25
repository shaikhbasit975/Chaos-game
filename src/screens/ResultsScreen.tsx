import { useCallback, useEffect, useRef } from 'react';
import { Award, Home, RotateCw, Sparkles, Trophy } from 'lucide-react';
import { ArenaBackdrop } from '../components/ArenaBackdrop';
import { CharacterAvatar } from '../components/CharacterAvatar';
import type { ArenaThemeId, ClientGameView } from '../engine/types';
import { sound } from '../utils/sound';

interface ResultsScreenProps {
  view: ClientGameView;
  arenaTheme: ArenaThemeId;
  xpEarned: number;
  isMultiplayer: boolean;
  isHost: boolean;
  reducedMotion?: boolean;
  onPlayAgain: () => void;
  onReturnHome: () => void;
}

const CONFETTI_COLORS = [
  '#FFD426',
  '#FF477E',
  '#34D8FF',
  '#D6FF43',
  '#A855F7',
  '#FF8736',
  '#FFFFFF',
  '#F472B6',
];

type ParticleShape = 'ribbon' | 'circle' | 'diamond' | 'star' | 'spark';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  shape: ParticleShape;
  rot: number;
  vrot: number;
  phase: number;
  vphase: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  glow: boolean;
}

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outer = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const inner = outer + Math.PI / 5;
    if (i === 0) ctx.moveTo(Math.cos(outer) * r, Math.sin(outer) * r);
    else ctx.lineTo(Math.cos(outer) * r, Math.sin(outer) * r);
    ctx.lineTo(Math.cos(inner) * r * 0.45, Math.sin(inner) * r * 0.45);
  }
  ctx.closePath();
  ctx.fill();
}

function spawnCannonBurst(
  list: Particle[],
  originX: number,
  originY: number,
  dir: 1 | -1,
  count: number,
) {
  const shapes: ParticleShape[] = ['ribbon', 'ribbon', 'circle', 'diamond', 'star'];
  for (let i = 0; i < count; i++) {
    const angle = dir === 1
      ? -(0.45 + Math.random() * 0.85)
      : -(Math.PI - (0.45 + Math.random() * 0.85));
    const speed = 380 + Math.random() * 540;
    const maxLife = 3.2 + Math.random() * 2.1;
    list.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 7,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 11,
      phase: Math.random() * Math.PI * 2,
      vphase: 5 + Math.random() * 7,
      gravity: 460 + Math.random() * 210,
      drag: 0.986,
      life: 0,
      maxLife,
      glow: Math.random() < 0.25,
    });
  }
}

function spawnFireworkBurst(list: Particle[], cx: number, cy: number, color: string) {
  const count = 28;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    const speed = 90 + Math.random() * 210;
    const maxLife = 0.95 + Math.random() * 0.55;
    list.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3.2 + Math.random() * 3.8,
      color:
        i % 4 === 0
          ? '#FFFFFF'
          : i % 2 === 0
            ? color
            : CONFETTI_COLORS[(i + Math.floor(Math.random() * 3)) % CONFETTI_COLORS.length],
      shape: i % 5 === 0 ? 'star' : 'spark',
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 8,
      phase: 0,
      vphase: 0,
      gravity: 165,
      drag: 0.955,
      life: 0,
      maxLife,
      glow: true,
    });
  }
}

function spawnRainPiece(list: Particle[], width: number) {
  const shapes: ParticleShape[] = ['ribbon', 'ribbon', 'diamond', 'circle', 'star'];
  list.push({
    x: Math.random() * width,
    y: -18 - Math.random() * 40,
    vx: (Math.random() - 0.5) * 65,
    vy: 115 + Math.random() * 145,
    size: 5 + Math.random() * 6,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    shape: shapes[Math.floor(Math.random() * shapes.length)],
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 8,
    phase: Math.random() * Math.PI * 2,
    vphase: 4 + Math.random() * 5,
    gravity: 28,
    drag: 0.996,
    life: 0,
    maxLife: 6.5,
    glow: Math.random() < 0.18,
  });
}

export function ResultsScreen({
  view,
  arenaTheme,
  xpEarned,
  isMultiplayer,
  isHost,
  reducedMotion = false,
  onPlayAgain,
  onReturnHome,
}: ResultsScreenProps) {
  const winners = view.players.filter((p) => view.winnerPlayerIds.includes(p.id));
  const primaryWinner = winners[0] ?? view.players[0];
  const didWin = view.winnerPlayerIds.includes(view.selfId);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const dimsRef = useRef<{ w: number; h: number }>({ w: 1280, h: 720 });

  const fireCelebrationSalvo = useCallback(
    (withAudio: boolean) => {
      if (reducedMotion) return;
      const { w, h } = dimsRef.current;
      const list = particlesRef.current;
      // Twin side confetti cannons shooting inward from bottom corners
      spawnCannonBurst(list, w * 0.04, h * 0.94, 1, 56);
      spawnCannonBurst(list, w * 0.96, h * 0.94, -1, 56);
      // Center-top golden sparkle burst
      spawnFireworkBurst(list, w * 0.5, h * 0.22, '#FFD426');
      if (withAudio) {
        sound.confettiPop(0);
        sound.confettiPop(0.14);
        sound.fireworkPop(0.32);
      }
    },
    [reducedMotion],
  );

  // Full real-time physics loop for victory confetti cannons, rain & fireworks
  useEffect(() => {
    if (!didWin || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      dimsRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    particlesRef.current = [];
    // Initial explosive twin cannon burst + staggered firework bursts
    fireCelebrationSalvo(false);
    const initialTimers: number[] = [
      window.setTimeout(() => {
        const { w, h } = dimsRef.current;
        spawnFireworkBurst(particlesRef.current, w * 0.22, h * 0.28, '#FF477E');
      }, 420),
      window.setTimeout(() => {
        const { w, h } = dimsRef.current;
        spawnFireworkBurst(particlesRef.current, w * 0.78, h * 0.26, '#34D8FF');
      }, 860),
      window.setTimeout(() => {
        const { w, h } = dimsRef.current;
        spawnFireworkBurst(particlesRef.current, w * 0.5, h * 0.18, '#D6FF43');
      }, 1340),
    ];

    let rafId = 0;
    let lastTs = performance.now();
    let rainAccum = 0;
    let fwAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const { w, h } = dimsRef.current;
      const list = particlesRef.current;

      // Keep a gentle continuous confetti shower while on the victory screen
      rainAccum += dt;
      if (rainAccum >= 0.095 && list.length < 220) {
        rainAccum = 0;
        spawnRainPiece(list, w);
      }

      // Trigger periodic celebratory firework bursts
      fwAccum += dt;
      if (fwAccum >= 2.2) {
        fwAccum = 0;
        const bx = w * (0.15 + Math.random() * 0.7);
        const by = h * (0.14 + Math.random() * 0.34);
        const col = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
        spawnFireworkBurst(list, bx, by, col);
      }

      ctx.clearRect(0, 0, w, h);

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y > h + 40) {
          list.splice(i, 1);
          continue;
        }

        const dragStep = Math.pow(p.drag, dt * 60);
        p.vx *= dragStep;
        p.vy = p.vy * dragStep + p.gravity * dt;
        p.phase += p.vphase * dt;
        const sway = p.shape === 'ribbon' ? Math.sin(p.phase) * 32 * dt : 0;
        p.x += p.vx * dt + sway;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        const lifePct = p.life / p.maxLife;
        const alpha = lifePct > 0.72 ? Math.max(0, 1 - (lifePct - 0.72) / 0.28) : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.glow) {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = p.shape === 'spark' ? 12 : 7;
        }

        if (p.shape === 'ribbon') {
          const flutterScale = 0.28 + Math.abs(Math.cos(p.phase)) * 0.72;
          ctx.scale(1, flutterScale);
          ctx.fillRect(-p.size * 0.55, -p.size * 0.9, p.size * 1.1, p.size * 1.8);
        } else if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.7);
          ctx.lineTo(p.size * 0.55, 0);
          ctx.lineTo(0, p.size * 0.7);
          ctx.lineTo(-p.size * 0.55, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'star') {
          drawStar(ctx, p.size * 0.78);
        } else if (p.shape === 'spark') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * (1 - lifePct * 0.35), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      for (const t of initialTimers) window.clearTimeout(t);
      particlesRef.current = [];
    };
  }, [didWin, reducedMotion, fireCelebrationSalvo]);

  const rankings = [...view.players].sort((a, b) => {
    if (a.finishedOrder !== null && b.finishedOrder !== null) return a.finishedOrder - b.finishedOrder;
    if (a.finishedOrder !== null) return -1;
    if (b.finishedOrder !== null) return 1;
    return a.handCount - b.handCount;
  });

  const durationSec = view.endedAt
    ? Math.max(1, Math.round((view.endedAt - view.startedAt) / 1000))
    : 0;
  const mins = Math.floor(durationSec / 60);
  const secs = durationSec % 60;

  return (
    <div className="relative h-[100dvh] w-full flex flex-col items-center justify-center p-3 sm:p-5 [@media(max-height:500px)]:py-2 overflow-hidden">
      <ArenaBackdrop themeId={arenaTheme} />

      {/* Celebratory golden aura + real-time canvas confetti cannons & fireworks when the player wins */}
      {didWin && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-10" aria-hidden="true">
          <div
            className="animate-trophy-glow absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[380px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(255,212,38,0.34) 0%, rgba(255,71,126,0.18) 45%, transparent 72%)',
            }}
          />
          {!reducedMotion && (
            <canvas
              ref={canvasRef}
              className="fixed inset-0 w-full h-full pointer-events-none"
            />
          )}
        </div>
      )}

      <main className="relative z-20 w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] panel-arcade rounded-3xl p-4 sm:p-6 [@media(max-height:500px)]:p-3.5 pt-7 [@media(max-height:500px)]:pt-5 grid grid-cols-1 md:grid-cols-12 [@media(max-height:500px)]:grid-cols-12 gap-4 sm:gap-6 [@media(max-height:500px)]:gap-3 items-center">
        <div className="section-tab absolute -top-3.5 left-6">
          <span className="flex items-center gap-1.5">
            {didWin ? <Sparkles className="w-3.5 h-3.5 text-[#FFD426]" /> : <Trophy className="w-3.5 h-3.5 text-[#FFD426]" />}
            {didWin ? 'VICTORY CELEBRATION' : 'MATCH RESULTS'}
          </span>
        </div>

        {/* Left column: Distinct Victory Card Animation + Winner Avatar */}
        <div className="md:col-span-5 [@media(max-height:500px)]:col-span-5 flex flex-col items-center text-center gap-2 [@media(max-height:500px)]:gap-1.5 relative">
          <div className="relative flex items-center justify-center py-1">
            {didWin && !reducedMotion && (
              /* Rotating golden sunburst rays behind the Victory Card only */
              <div
                className="animate-victory-rays pointer-events-none absolute top-1/2 left-1/2 w-[260px] h-[260px] sm:w-[310px] sm:h-[310px] [@media(max-height:500px)]:w-[200px] [@media(max-height:500px)]:h-[200px] rounded-full opacity-55"
                style={{
                  background:
                    'repeating-conic-gradient(from 0deg, rgba(255,212,38,0.48) 0deg 14deg, transparent 14deg 30deg)',
                  maskImage: 'radial-gradient(circle, black 18%, transparent 72%)',
                  WebkitMaskImage: 'radial-gradient(circle, black 18%, transparent 72%)',
                }}
                aria-hidden="true"
              />
            )}
            {didWin && (
              <div
                className="animate-trophy-glow pointer-events-none absolute -inset-4 rounded-3xl blur-2xl"
                style={{ background: 'radial-gradient(circle, rgba(255,212,38,0.6) 0%, rgba(255,71,126,0.22) 55%, transparent 75%)' }}
                aria-hidden="true"
              />
            )}

            {/* Victory Card with dedicated 3D spring entrance + floating tilt + diagonal gold sheen sweep */}
            <div
              className={`relative overflow-hidden rounded-2xl border-[3px] ${
                didWin
                  ? 'border-[#FFF176] shadow-[0_14px_34px_rgba(255,212,38,0.45),0_0_24px_rgba(255,212,38,0.5)] animate-victory-card'
                  : 'border-[#8B5CF6]/70 shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
              }`}
            >
              <img
                src="/assets/ui/victory_banner.jpg"
                alt={didWin ? 'Victory!' : 'Match Finished'}
                className={`block w-48 sm:w-60 [@media(max-height:500px)]:w-40 h-auto select-none pointer-events-none ${
                  didWin ? '' : 'grayscale-[0.3] opacity-90'
                }`}
                draggable={false}
              />
              {didWin && !reducedMotion && (
                <div
                  className="animate-victory-sheen pointer-events-none absolute inset-y-0 -left-1/2 w-1/2"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.62) 50%, transparent 100%)',
                  }}
                  aria-hidden="true"
                />
              )}
            </div>
          </div>

          <CharacterAvatar
            avatarId={primaryWinner.avatarId}
            color={primaryWinner.avatarColor}
            size={62}
            activeTurn={didWin}
            isCrown
          />

          <h1 className="font-display font-extrabold italic text-xl sm:text-2xl [@media(max-height:500px)]:text-lg text-white leading-tight">
            {didWin
              ? view.winnerTeamId !== null
                ? `TEAM ${view.winnerTeamId + 1} VICTORY!`
                : 'YOU WIN THE CROWN!'
              : view.winnerTeamId !== null
                ? `Team ${view.winnerTeamId + 1} wins!`
                : `${primaryWinner.nickname} wins!`}
          </h1>

          <div className="text-xs font-mono font-bold text-[#FFD426] tabular-nums">
            {mins}:{String(secs).padStart(2, '0')} · {view.turnCount} turns · +{xpEarned} XP
          </div>

          {didWin && !reducedMotion && (
            <button
              type="button"
              onClick={() => fireCelebrationSalvo(true)}
              className="tactile-btn mt-0.5 h-8 px-3.5 rounded-full bg-gradient-to-b from-[#FFE659] to-[#F59E0B] border-2 border-[#FFF7B2] shadow-[0_3px_0_#78350F] text-[#16092B] font-display font-extrabold text-[11px] flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 stroke-[2.6]" />
              <span>Celebrate!</span>
            </button>
          )}
        </div>

        {/* Right column: Standings + Awards + Action Buttons */}
        <div className="md:col-span-7 [@media(max-height:500px)]:col-span-7 flex flex-col gap-3 [@media(max-height:500px)]:gap-2">
          <div className="space-y-1.5 max-h-[190px] [@media(max-height:500px)]:max-h-[145px] overflow-y-auto no-scrollbar pr-0.5">
            {rankings.map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-3 px-3 py-2 [@media(max-height:500px)]:py-1.5 rounded-2xl border-2 ${
                  idx === 0
                    ? 'bg-[#FFD426]/16 border-[#FFD426]'
                    : 'bg-[#100821]/85 border-[#4C1D95]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono font-extrabold text-sm w-6 text-center text-[#FFD426] tabular-nums">
                    #{idx + 1}
                  </span>
                  <CharacterAvatar avatarId={p.avatarId} color={p.avatarColor} size={34} />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs sm:text-sm text-white truncate">
                      {p.nickname}
                      {p.id === view.selfId ? ' (You)' : ''}
                    </div>
                    <div className="text-[10px] text-[#C4B5FD]/80 tabular-nums">
                      {p.stats.powerCardsUsed} powers · {p.stats.attacksBlocked + p.stats.attacksReflected} blocks
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-xs text-white tabular-nums shrink-0">
                  {p.handCount === 0 ? 'OUT' : `${p.handCount} left`}
                </div>
              </div>
            ))}
          </div>

          {view.awards.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {view.awards.slice(0, 4).map((a) => (
                <div
                  key={a.id}
                  className="p-2.5 [@media(max-height:500px)]:p-1.5 rounded-xl bg-[#100821]/85 border border-[#7C3AED] flex items-start gap-2"
                >
                  <Award className="w-4 h-4 text-[#FFD426] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[11px] text-[#FFD426] truncate">
                      {a.title} · <span className="text-white">{a.playerName}</span>
                    </div>
                    <div className="text-[10px] text-[#E9D5FF]/75 truncate">{a.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onReturnHome}
              className="tactile-btn btn-gloss-purple h-12 [@media(max-height:500px)]:h-10 rounded-full font-display font-extrabold italic text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>HOME</span>
            </button>

            <button
              type="button"
              data-start="true"
              disabled={isMultiplayer && !isHost}
              onClick={onPlayAgain}
              className="tactile-btn btn-gloss-gold h-12 [@media(max-height:500px)]:h-10 rounded-full font-display font-extrabold italic text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <RotateCw className="w-4 h-4 stroke-[2.6]" />
              <span>{isMultiplayer && !isHost ? 'WAITING...' : 'PLAY AGAIN'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
