import type { GamePhase, BallState, DifficultyParams, ItemType } from '../types';
import type { ThemeMode, ColorBlindMode } from '../types';
import { createPhysicsEngine, getBallStates, stopAllBalls, applySlowMotion, type PhysicsEngine } from './physics';
import { renderFrame, createRenderState, spawnParticles, type RenderState } from './renderer';
import {
  SLOW_MOTION_DURATION,
  SLOW_MOTION_FACTOR,
} from '../config/constants';

export interface GameLoopCallbacks {
  onPhaseChange: (phase: GamePhase) => void;
  onBallsUpdate: (balls: BallState[]) => void;
  onTargetIds: (ids: number[]) => void;
  onMotionEnd: () => void;
  onSelectStart: () => void;
}

export class GameLoopManager {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private physics: PhysicsEngine | null = null;
  private renderState: RenderState;
  private animFrameId: number = 0;
  private phase: GamePhase = 'prepare';
  private balls: BallState[] = [];
  private targetIds: number[] = [];
  private selectedIds: number[] = [];
  private difficulty: DifficultyParams = {} as DifficultyParams;
  private theme: ThemeMode = 'dark';
  private colorBlind: ColorBlindMode = 'none';
  private callbacks: GameLoopCallbacks;
  private ballRadius: number = 22;
  private loopRunning: boolean = false;

  // Timing
  private phaseStartTime: number = 0;
  private lastFrameTime: number = 0;

  // Items
  private slowMotionEnd: number = 0;

  // Interference
  private flickerTimer: number = 0;
  private swapTimer: number = 0;
  private isFlickering: boolean = false;
  private isSwapping: boolean = false;

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: GameLoopCallbacks,
    theme: ThemeMode = 'dark',
    colorBlind: ColorBlindMode = 'none'
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.renderState = createRenderState();
    this.callbacks = callbacks;
    this.theme = theme;
    this.colorBlind = colorBlind;
  }

  setTheme(theme: ThemeMode) {
    this.theme = theme;
  }

  setColorBlind(mode: ColorBlindMode) {
    this.colorBlind = mode;
  }

  setSelectedIds(ids: number[]) {
    this.selectedIds = ids;
  }

  setPhasePublic(phase: GamePhase) {
    this.setPhase(phase);
  }

  startGame(difficulty: DifficultyParams, ballRadius: number, _items: ItemType[] = []) {
    // Clean up any previous game
    this.stop();

    this.difficulty = difficulty;
    this.ballRadius = ballRadius;
    this.renderState = createRenderState();
    this.selectedIds = [];
    this.flickerTimer = 0;
    this.swapTimer = 0;
    this.isFlickering = false;
    this.isSwapping = false;
    this.slowMotionEnd = 0;

    const { width, height } = this.canvas;

    // Create physics engine (no Runner - we step manually)
    this.physics = createPhysicsEngine(width, height, difficulty, ballRadius);

    // Set target IDs
    this.targetIds = this.physics.balls
      .filter((b: any) => b.ballData.isTarget)
      .map((b: any) => b.ballData.id);
    this.callbacks.onTargetIds(this.targetIds);

    // Initial ball positions
    this.balls = getBallStates(this.physics, this.ballRadius);

    // Start prepare phase
    this.phase = 'prepare';
    this.phaseStartTime = Date.now();
    this.lastFrameTime = performance.now();
    this.loopRunning = true;
    this.callbacks.onPhaseChange('prepare');

    // Start animation loop
    this.startLoop();
  }

  private setPhase(phase: GamePhase) {
    this.phase = phase;
    this.phaseStartTime = Date.now();
    this.callbacks.onPhaseChange(phase);

    if (phase === 'motion') {
      this.callbacks.onSelectStart();
    }
  }

  private startLoop() {
    const loop = (now: number) => {
      if (!this.loopRunning) return;

      try {
        const deltaTime = Math.min(now - this.lastFrameTime, 50);
        this.lastFrameTime = now;

        this.update(deltaTime);
        this.render(deltaTime);
      } catch (e) {
        console.error('Game loop error:', e);
        this.loopRunning = false;
        return;
      }

      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  private update(deltaTime: number) {
    if (!this.physics) return;

    const elapsed = Date.now() - this.phaseStartTime;

    switch (this.phase) {
      case 'prepare':
        // Balls stay in initial positions, just render
        this.balls = getBallStates(this.physics, this.ballRadius);
        this.callbacks.onBallsUpdate(this.balls);
        if (elapsed >= 1000) {
          this.setPhase('hint');
        }
        break;

      case 'hint':
        // Balls stay still, show hint colors
        this.balls = getBallStates(this.physics, this.ballRadius);
        this.callbacks.onBallsUpdate(this.balls);
        if (elapsed >= this.difficulty.hintDuration * 1000) {
          this.setPhase('motion');
        }
        break;

      case 'motion':
        // Step physics forward manually
        this.physics.step();

        this.balls = getBallStates(this.physics, this.ballRadius);
        this.callbacks.onBallsUpdate(this.balls);

        this.updateInterference(deltaTime);

        // Handle slow motion
        if (this.slowMotionEnd > 0 && Date.now() > this.slowMotionEnd) {
          applySlowMotion(this.physics, 1 / SLOW_MOTION_FACTOR);
          this.slowMotionEnd = 0;
        }

        if (elapsed >= this.difficulty.motionDuration * 1000) {
          stopAllBalls(this.physics);
          this.setPhase('select');
        }
        break;

      case 'select':
        // Balls stopped, just read positions
        this.balls = getBallStates(this.physics, this.ballRadius);
        this.callbacks.onBallsUpdate(this.balls);
        break;

      case 'result':
        this.balls = getBallStates(this.physics, this.ballRadius);
        this.callbacks.onBallsUpdate(this.balls);
        break;
    }
  }

  private updateInterference(deltaTime: number) {
    if (this.difficulty.interference === 'flicker') {
      this.flickerTimer += deltaTime;
      // Flicker every 2s, hide targets for 600ms
      if (this.flickerTimer > 2000) {
        this.flickerTimer = 0;
        this.isFlickering = true;
        setTimeout(() => { this.isFlickering = false; }, 600);
      }
    }

    if (this.difficulty.interference === 'identitySwap') {
      this.swapTimer += deltaTime;
      // Swap every 3s, swap lasts 800ms
      if (this.swapTimer > 3000) {
        this.swapTimer = 0;
        this.isSwapping = true;
        setTimeout(() => { this.isSwapping = false; }, 800);
      }
    }
  }

  private render(deltaTime: number) {
    const { width, height } = this.canvas;

    let renderBalls = this.balls;
    if (this.phase === 'motion') {
      if (this.isFlickering) {
        // Flicker: hide all target indicators
        renderBalls = this.balls.map((b) => ({ ...b, isTarget: false }));
      } else if (this.isSwapping && this.balls.length > 0) {
        // Identity swap: randomly reassign which balls appear as targets
        const shuffled = [...this.balls];
        const indices = shuffled.map((_, i) => i);
        for (let i = indices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [indices[i], indices[j]] = [indices[j], indices[i]];
        }
        const targetCount = this.targetIds.length;
        renderBalls = shuffled.map((b, i) => ({
          ...b,
          isTarget: indices[i] < targetCount,
        }));
      }
    }

    renderFrame(
      this.ctx, width, height,
      renderBalls, this.phase,
      this.theme, this.colorBlind,
      this.selectedIds, this.targetIds,
      this.renderState, deltaTime
    );
  }

  activateSlowMotion() {
    if (this.physics && this.phase === 'motion') {
      applySlowMotion(this.physics, SLOW_MOTION_FACTOR);
      this.slowMotionEnd = Date.now() + SLOW_MOTION_DURATION;
    }
  }

  getBallAtPosition(x: number, y: number): number | null {
    for (const ball of this.balls) {
      const dx = x - ball.x;
      const dy = y - ball.y;
      if (Math.sqrt(dx * dx + dy * dy) <= ball.radius) {
        return ball.id;
      }
    }
    return null;
  }

  spawnResultParticles(correctIds: number[], _wrongIds: number[]) {
    for (const id of correctIds) {
      const ball = this.balls.find((b) => b.id === id);
      if (ball) {
        spawnParticles(this.renderState, ball.x, ball.y, 15, '#FFD166');
      }
    }
  }

  stop() {
    this.loopRunning = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = 0;
    }
    if (this.physics) {
      this.physics.cleanup();
      this.physics = null;
    }
  }

  resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
  }
}
