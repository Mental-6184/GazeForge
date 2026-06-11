import type { BallState, GamePhase, Particle, TrailPoint } from '../types';
import type { ThemeMode, ColorBlindMode } from '../types';
import { getThemeColors, colorBlindOverrides } from '../config/theme';
import { random } from '../utils/math';

/** Set alpha on a CSS color string (hex or rgba). `alpha` is 0–1. */
function withAlpha(color: string, alpha: number): string {
  if (color.startsWith('#')) {
    const hex = color.length === 4
      ? `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`
      : color;
    const a = Math.round(alpha * 255).toString(16).padStart(2, '0');
    return hex.slice(0, 7) + a;
  }
  const m = color.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (m) return `rgba(${m[1]},${m[2]},${m[3]},${alpha})`;
  return color;
}

export interface RenderState {
  trails: Map<number, TrailPoint[]>;
  particles: Particle[];
  haloPhase: number;
  selectHaloPhase: number;
  breathePhase: number;
}

export function createRenderState(): RenderState {
  return {
    trails: new Map(),
    particles: [],
    haloPhase: 0,
    selectHaloPhase: 0,
    breathePhase: 0,
  };
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  balls: BallState[],
  phase: GamePhase,
  theme: ThemeMode,
  colorBlind: ColorBlindMode,
  selectedIds: number[],
  _targetIds: number[],
  state: RenderState,
  deltaTime: number
) {
  const colors = getThemeColors(theme);
  const cbOverride = colorBlind !== 'none' ? colorBlindOverrides : null;

  // Update phases
  state.haloPhase += deltaTime * 0.003;
  state.selectHaloPhase += deltaTime * 0.004;
  state.breathePhase += deltaTime * 0.002;

  // Clear
  ctx.clearRect(0, 0, width, height);

  // Background grid dots
  drawGridDots(ctx, width, height, theme);

  // Update and draw trails (only in motion phase)
  if (phase === 'motion') {
    updateTrails(state, balls);
  }
  drawTrails(ctx, state, phase, colors.ballDefault);

  // Update and draw particles
  updateParticles(state, deltaTime);
  drawParticles(ctx, state);

  // Draw balls
  for (const ball of balls) {
    drawBall(ctx, ball, phase, colors, cbOverride, selectedIds, state, theme);
  }

  // Draw selection indicators during select phase
  if (phase === 'select') {
    drawSelectIndicators(ctx, balls, selectedIds, colors, state);
  }

  // Draw border glow during select phase
  if (phase === 'select') {
    drawBorderGlow(ctx, width, height, colors, state.breathePhase);
  }
}

function drawGridDots(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: ThemeMode
) {
  const spacing = 30;
  const dotSize = 0.5;
  const alpha = theme === 'dark' ? 0.08 : 0.05;
  ctx.fillStyle = theme === 'dark' ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;

  for (let x = spacing; x < width; x += spacing) {
    for (let y = spacing; y < height; y += spacing) {
      ctx.beginPath();
      ctx.arc(x, y, dotSize, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function updateTrails(state: RenderState, balls: BallState[]) {
  for (const ball of balls) {
    if (!state.trails.has(ball.id)) {
      state.trails.set(ball.id, []);
    }
    const trail = state.trails.get(ball.id)!;
    trail.unshift({ x: ball.x, y: ball.y, alpha: 0.3 });
    if (trail.length > 12) trail.pop();
    // Fade
    for (let i = 0; i < trail.length; i++) {
      trail[i].alpha = 0.3 * (1 - i / trail.length);
    }
  }
}

function drawTrails(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  phase: GamePhase,
  color: string
) {
  if (phase !== 'motion') return;
  for (const [, trail] of state.trails) {
    for (let i = 1; i < trail.length; i++) {
      const p = trail[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 * (1 - i / trail.length), 0, Math.PI * 2);
      ctx.fillStyle = `${color}${Math.round(p.alpha * 255).toString(16).padStart(2, '0')}`;
      ctx.fill();
    }
  }
}

function updateParticles(state: RenderState, deltaTime: number) {
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.x += p.vx * deltaTime * 0.001;
    p.y += p.vy * deltaTime * 0.001;
    p.life -= deltaTime;
    p.alpha = Math.max(0, p.life / p.maxLife);
    p.vy += 0.02 * deltaTime; // gravity
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, state: RenderState) {
  for (const p of state.particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.alpha, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.alpha;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function spawnParticles(
  state: RenderState,
  x: number,
  y: number,
  count: number,
  color: string
) {
  for (let i = 0; i < count; i++) {
    const angle = random(0, Math.PI * 2);
    const speed = random(30, 100);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: random(500, 1200),
      maxLife: 1200,
      size: random(2, 5),
      color,
      alpha: 1,
    });
  }
}

function drawBall(
  ctx: CanvasRenderingContext2D,
  ball: BallState,
  phase: GamePhase,
  colors: ReturnType<typeof getThemeColors>,
  cbOverride: typeof colorBlindOverrides | null,
  selectedIds: number[],
  state: RenderState,
  theme: ThemeMode
) {
  const { x, y, radius, id, isTarget } = ball;
  const isSelected = selectedIds.includes(id);
  const isHintPhase = phase === 'hint';
  const isResultPhase = phase === 'result';

  ctx.save();

  // Determine ball color
  let ballColor: string = colors.ballDefault;
  let glowColor = 'transparent';
  let showGlow = false;

  if (isHintPhase && isTarget) {
    ballColor = cbOverride?.ballHint ?? colors.ballHint;
    glowColor = cbOverride?.ballHint ?? colors.ballGlow;
    showGlow = true;
  }

  if (isResultPhase) {
    if (isTarget && isSelected) {
      // Correct
      ballColor = colors.success;
      glowColor = colors.success;
      showGlow = true;
    } else if (!isTarget && isSelected) {
      // Wrong
      ballColor = colors.error;
    } else if (isTarget && !isSelected) {
      // Missed
      ballColor = colors.ballDefault;
    }
  }

  // Hint phase: expanding halo + scale
  if (isHintPhase && isTarget) {
    const haloProgress = (Math.sin(state.haloPhase) + 1) / 2;
    const haloRadius = radius + 10 + haloProgress * 15;
    const gradient = ctx.createRadialGradient(x, y, radius, x, y, haloRadius);
    gradient.addColorStop(0, withAlpha(ballColor, 0.25));
    gradient.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  // Glow
  if (showGlow) {
    const glowRadius = radius + 8;
    const gradient = ctx.createRadialGradient(x, y, radius * 0.5, x, y, glowRadius);
    gradient.addColorStop(0, withAlpha(glowColor, 0.38));
    gradient.addColorStop(0.7, withAlpha(glowColor, 0.13));
    gradient.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  // Ball body with radial gradient
  const scale = isHintPhase && isTarget ? 1.1 + Math.sin(state.haloPhase * 2) * 0.05 : 1;
  const r = radius * scale;

  const bodyGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  bodyGrad.addColorStop(0, lighten(ballColor, 30));
  bodyGrad.addColorStop(0.7, ballColor);
  bodyGrad.addColorStop(1, darken(ballColor, 20));

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Inner shadow
  const innerGrad = ctx.createRadialGradient(x + r * 0.2, y + r * 0.2, 0, x, y, r);
  innerGrad.addColorStop(0, 'transparent');
  innerGrad.addColorStop(1, theme === 'dark' ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.08)');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = innerGrad;
  ctx.fill();

  // Breathe animation in prepare phase (subtle float applied in physics)

  // Color-blind star pattern on hint targets
  if (isHintPhase && isTarget && cbOverride?.ballHintShape === 'star') {
    drawStarShape(ctx, x, y, r * 0.5, 5, theme);
  }

  // Result phase: check/cross marks
  if (isResultPhase) {
    if (isTarget && isSelected) {
      drawCheckmark(ctx, x, y, r);
    } else if (!isTarget && isSelected) {
      drawCross(ctx, x, y, r);
      // Shake effect would be handled by animation state
    } else if (isTarget && !isSelected) {
      // Dashed circle for missed targets
      drawDashedCircle(ctx, x, y, r + 4, colors.ballHint, theme);
    }
  }

  ctx.restore();
}

function drawSelectIndicators(
  ctx: CanvasRenderingContext2D,
  balls: BallState[],
  selectedIds: number[],
  colors: ReturnType<typeof getThemeColors>,
  state: RenderState
) {
  for (const id of selectedIds) {
    const ball = balls.find((b) => b.id === id);
    if (!ball) continue;

    const { x, y, radius } = ball;
    const phase = state.selectHaloPhase;

    // Double rotating golden ring
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, radius + 6, phase, phase + Math.PI * 1.5);
    ctx.stroke();

    ctx.strokeStyle = `${colors.primary}80`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, radius + 10, -phase, -phase + Math.PI * 1.2);
    ctx.stroke();

    // Light spot below
    const spotGrad = ctx.createRadialGradient(x, y + radius + 5, 0, x, y + radius + 5, radius);
    spotGrad.addColorStop(0, `${colors.primary}30`);
    spotGrad.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.ellipse(x, y + radius + 5, radius * 0.8, radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = spotGrad;
    ctx.fill();
  }
}

function drawBorderGlow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  colors: ReturnType<typeof getThemeColors>,
  breathePhase: number
) {
  const alpha = 0.15 + Math.sin(breathePhase) * 0.05;
  const glowSize = 15;
  const gradient = ctx.createLinearGradient(0, 0, 0, glowSize);
  gradient.addColorStop(0, `${colors.accent}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
  gradient.addColorStop(1, 'transparent');

  // Top
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, glowSize);
  // Bottom
  const grad2 = ctx.createLinearGradient(0, height - glowSize, 0, height);
  grad2.addColorStop(0, 'transparent');
  grad2.addColorStop(1, `${colors.accent}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
  ctx.fillStyle = grad2;
  ctx.fillRect(0, height - glowSize, width, glowSize);
}

function drawCheckmark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.35, y);
  ctx.lineTo(x - r * 0.05, y + r * 0.3);
  ctx.lineTo(x + r * 0.4, y - r * 0.25);
  ctx.stroke();
}

function drawCross(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const s = r * 0.3;
  ctx.beginPath();
  ctx.moveTo(x - s, y - s);
  ctx.lineTo(x + s, y + s);
  ctx.moveTo(x + s, y - s);
  ctx.lineTo(x - s, y + s);
  ctx.stroke();
}

function drawDashedCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  theme: ThemeMode
) {
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.globalAlpha = theme === 'dark' ? 0.6 : 0.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  points: number,
  theme: ThemeMode
) {
  ctx.fillStyle = theme === 'dark' ? 'rgba(0,229,255,0.4)' : 'rgba(0,200,230,0.3)';
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const radius = i % 2 === 0 ? r : r * 0.4;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// Color helpers
function lighten(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${Math.min(255, r + amount)}, ${Math.min(255, g + amount)}, ${Math.min(255, b + amount)})`;
}

function darken(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${Math.max(0, r - amount)}, ${Math.max(0, g - amount)}, ${Math.max(0, b - amount)})`;
}
