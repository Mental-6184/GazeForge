// Game constants
export const PREPARE_DURATION = 1000; // ms
export const SELECT_STAR_THRESHOLD = 2; // minimum correct to pass a level

// Free training limits
export const MIN_BALLS = 4;
export const MAX_BALLS = 12;
export const MIN_SPEED = 0.5;
export const MAX_SPEED = 10;
export const MIN_HINT_DURATION = 0.5;
export const MAX_HINT_DURATION = 5;
export const MIN_MOTION_DURATION = 3;
export const MAX_MOTION_DURATION = 20;
export const MIN_BALL_SIZE = 16;
export const MAX_BALL_SIZE = 40;

// Items
export const SLOW_MOTION_DURATION = 2000; // ms
export const SLOW_MOTION_FACTOR = 0.5;
export const HIGHLIGHT_DURATION = 300; // ms
export const EXTRA_TIME = 5000; // ms
export const EXCLUDE_COUNT = 2;

// Test mode blocks
export const TEST_BLOCKS = [
  {
    blockNumber: 1,
    description: '6球追3球，低速，无干扰',
    metric: '基准追踪容量',
    difficulty: {
      totalBalls: 6,
      targetBalls: 3,
      hintDuration: 3,
      motionDuration: 6,
      speedMin: 1,
      speedMax: 2,
      speedVariation: false,
      collisionSpeedChange: false,
      interference: 'none' as const,
      selectTimeLimit: null,
    },
  },
  {
    blockNumber: 2,
    description: '6球追3球，高速，碰撞变速',
    metric: '动态追踪稳定性',
    difficulty: {
      totalBalls: 6,
      targetBalls: 3,
      hintDuration: 2.5,
      motionDuration: 7,
      speedMin: 3,
      speedMax: 5,
      speedVariation: true,
      collisionSpeedChange: true,
      interference: 'none' as const,
      selectTimeLimit: null,
    },
  },
  {
    blockNumber: 3,
    description: '8球追4球，中速',
    metric: '注意力广度',
    difficulty: {
      totalBalls: 8,
      targetBalls: 4,
      hintDuration: 2.5,
      motionDuration: 7,
      speedMin: 2,
      speedMax: 3.5,
      speedVariation: false,
      collisionSpeedChange: false,
      interference: 'none' as const,
      selectTimeLimit: null,
    },
  },
  {
    blockNumber: 4,
    description: '6球追3球，含闪烁与身份交换干扰',
    metric: '抗干扰能力',
    difficulty: {
      totalBalls: 6,
      targetBalls: 3,
      hintDuration: 2,
      motionDuration: 8,
      speedMin: 2.5,
      speedMax: 4,
      speedVariation: true,
      collisionSpeedChange: true,
      interference: 'identitySwap' as const,
      selectTimeLimit: null,
    },
  },
];

// Test scoring
export const TEST_ROUNDS_PER_BLOCK = 3;

// Default presets for free training
export const DEFAULT_PRESETS = [
  {
    id: 'preset-warmup',
    name: '新手热身',
    isDefault: true,
    difficulty: {
      totalBalls: 5,
      targetBalls: 2,
      hintDuration: 4,
      motionDuration: 5,
      speedMin: 1,
      speedMax: 1.5,
      speedVariation: false,
      collisionSpeedChange: false,
      interference: 'none' as const,
      selectTimeLimit: null,
    },
    boundaryShape: 'rect' as const,
    ballSize: 24,
    createdAt: Date.now(),
  },
  {
    id: 'preset-standard',
    name: '标准挑战',
    isDefault: true,
    difficulty: {
      totalBalls: 6,
      targetBalls: 3,
      hintDuration: 2.5,
      motionDuration: 7,
      speedMin: 2,
      speedMax: 3.5,
      speedVariation: false,
      collisionSpeedChange: false,
      interference: 'none' as const,
      selectTimeLimit: null,
    },
    boundaryShape: 'rect' as const,
    ballSize: 22,
    createdAt: Date.now(),
  },
  {
    id: 'preset-devil',
    name: '魔鬼特训',
    isDefault: true,
    difficulty: {
      totalBalls: 10,
      targetBalls: 5,
      hintDuration: 1.5,
      motionDuration: 10,
      speedMin: 4,
      speedMax: 7,
      speedVariation: true,
      collisionSpeedChange: true,
      interference: 'identitySwap' as const,
      selectTimeLimit: 10,
    },
    boundaryShape: 'rect' as const,
    ballSize: 20,
    createdAt: Date.now(),
  },
  {
    id: 'preset-blind',
    name: '视盲测试',
    isDefault: true,
    difficulty: {
      totalBalls: 8,
      targetBalls: 4,
      hintDuration: 1,
      motionDuration: 8,
      speedMin: 3,
      speedMax: 5,
      speedVariation: true,
      collisionSpeedChange: true,
      interference: 'flicker' as const,
      selectTimeLimit: 8,
    },
    boundaryShape: 'circle' as const,
    ballSize: 22,
    createdAt: Date.now(),
  },
];
