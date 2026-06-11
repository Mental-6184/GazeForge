// ── Game Phases ──
export type GamePhase = 'prepare' | 'hint' | 'motion' | 'select' | 'result';

// ── Ball ──
export interface BallState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  isTarget: boolean;
  isSelected: boolean;
  isRevealed: boolean;
  revealCorrect: boolean | null; // true=correct, false=wrong, null=not revealed
}

// ── Difficulty ──
export interface DifficultyParams {
  totalBalls: number;
  targetBalls: number;
  hintDuration: number;    // seconds
  motionDuration: number;  // seconds
  speedMin: number;
  speedMax: number;
  speedVariation: boolean; // random acceleration
  collisionSpeedChange: boolean;
  interference: 'none' | 'flicker' | 'identitySwap';
  selectTimeLimit: number | null; // seconds, null = unlimited
}

// ── Level ──
export interface LevelDefinition {
  id: string;             // e.g. "1-1", "2-3"
  chapter: number;        // 1-6
  levelInChapter: number; // 1-11 (10 normal + 1 boss)
  name: string;
  isBoss: boolean;
  difficulty: DifficultyParams;
  description: string;
}

export interface LevelProgress {
  levelId: string;
  unlocked: boolean;
  stars: number;     // 0-3
  highScore: number;
  bestTime: number;  // ms
  playCount: number;
  lastPlayed: number; // timestamp
}

// ── Scoring ──
export interface ScoreResult {
  correctCount: number;
  totalTargets: number;
  selectionTime: number; // ms
  baseScore: number;
  timeBonus: number;
  perfectBonus: number;
  itemMultiplier: number; // 0.7 if items used
  totalScore: number;
  stars: number; // 0-3
  avgReactionTime: number; // ms, average of correct clicks
  accuracy: number; // 0-1
  evaluation: string; // performance evaluation text
}

// ── Game Session ──
export interface GameSession {
  id: string;
  mode: 'level' | 'test' | 'free';
  levelId?: string;
  difficulty: DifficultyParams;
  score: ScoreResult;
  startTime: number;
  endTime: number;
  reactionTimes: number[];
}

// ── Test Mode ──
export interface TestBlock {
  blockNumber: number;
  description: string;
  difficulty: DifficultyParams;
  metric: string;
}

export interface TestReport {
  id: string;
  timestamp: number;
  overallScore: number; // 0-100
  trackingAccuracy: number;
  dynamicStability: number;
  attentionBreadth: number;
  antiInterference: number;
  avgReactionTime: number;
  reactionTimeCurve: number[];
  sessions: GameSession[];
}

// ── Achievements ──
export type AchievementCategory = 'skill' | 'explore' | 'extreme';

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  icon: string; // lucide icon name
  condition: string; // human-readable
  checkFn: string;   // function name for checking
}

export interface AchievementProgress {
  achievementId: string;
  unlocked: boolean;
  unlockedAt?: number;
}

// ── Free Training Presets ──
export interface TrainingPreset {
  id: string;
  name: string;
  isDefault: boolean;
  difficulty: DifficultyParams;
  boundaryShape: 'rect' | 'circle' | 'triangle';
  ballSize: number;
  createdAt: number;
}

// ── Items ──
export type ItemType = 'slowMotion' | 'highlight' | 'extraTime' | 'excludeTargets';

export interface ItemDefinition {
  type: ItemType;
  name: string;
  description: string;
  cost: number; // stars
  scoreMultiplier: number;
}

// ── Theme ──
export type ThemeMode = 'dark' | 'light';
export type ColorBlindMode = 'none' | 'deuteranopia' | 'protanopia';

export interface AppSettings {
  theme: ThemeMode;
  colorBlindMode: ColorBlindMode;
  reducedMotion: boolean;
  soundEnabled: boolean;
  volume: number; // 0-1
  hapticEnabled: boolean;
}

// ── Star / Particle effects ──
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
}
