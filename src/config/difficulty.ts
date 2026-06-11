import type { DifficultyParams } from '../types';

// Difficulty presets from the design doc
export const DIFFICULTY_PRESETS = {
  beginner: {
    totalBalls: 6,
    targetBalls: 3,
    hintDuration: 3,
    motionDuration: 5,
    speedMin: 1,
    speedMax: 2,
    speedVariation: false,
    collisionSpeedChange: false,
    interference: 'none',
    selectTimeLimit: null,
  } as DifficultyParams,

  medium: {
    totalBalls: 6,
    targetBalls: 3,
    hintDuration: 2.5,
    motionDuration: 7,
    speedMin: 2,
    speedMax: 3.5,
    speedVariation: false,
    collisionSpeedChange: false,
    interference: 'none',
    selectTimeLimit: null,
  } as DifficultyParams,

  hard: {
    totalBalls: 7,
    targetBalls: 4,
    hintDuration: 2,
    motionDuration: 9,
    speedMin: 3,
    speedMax: 5,
    speedVariation: true,
    collisionSpeedChange: true,
    interference: 'flicker',
    selectTimeLimit: 15,
  } as DifficultyParams,

  master: {
    totalBalls: 9,
    targetBalls: 5,
    hintDuration: 1.5,
    motionDuration: 10,
    speedMin: 4,
    speedMax: 7,
    speedVariation: true,
    collisionSpeedChange: true,
    interference: 'identitySwap',
    selectTimeLimit: 10,
  } as DifficultyParams,
};

// Chapter themes and progression
export const CHAPTER_NAMES = [
  '静谧花园',
  '海底迷踪',
  '赛博都市',
  '沙漠风暴',
  '极光幻境',
  '混沌深渊',
];

export const CHAPTER_DESCRIPTIONS = [
  '入门基础，感受专注的流动',
  '深海中的光影追逐',
  '霓虹灯下的高速追踪',
  '沙尘中的视觉干扰',
  '变幻莫测的极光追踪',
  '大师级混合干扰挑战',
];

// Ball radius
export const BALL_RADIUS = 22;
export const BALL_RADIUS_MOBILE = 28;

// Canvas sizing
export const CANVAS_MAX_SIZE = 1600;

// Scoring constants
export const SCORE_PER_TARGET = 100;
export const TIME_BONUS_WINDOW = 3; // seconds
export const TIME_BONUS_PER_SECOND = 20;
export const PERFECT_BONUS = 50;
export const ITEM_MULTIPLIER = 0.7;
