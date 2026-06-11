import { create } from 'zustand';
import type { GamePhase, BallState, DifficultyParams, ScoreResult, ItemType } from '../types';
import { SCORE_PER_TARGET, TIME_BONUS_WINDOW, TIME_BONUS_PER_SECOND, PERFECT_BONUS, ITEM_MULTIPLIER } from '../config/difficulty';

interface GameState {
  // Game state
  phase: GamePhase;
  difficulty: DifficultyParams;
  balls: BallState[];
  targetIds: number[];
  selectedIds: number[];
  score: ScoreResult | null;
  roundNumber: number;
  isActive: boolean;

  // Timing
  phaseStartTime: number;
  selectionStartTime: number;
  selectionTime: number; // ms taken to select

  // Items
  activeItems: ItemType[];
  itemMultiplier: number;

  // Actions
  startGame: (difficulty: DifficultyParams, items?: ItemType[]) => void;
  setPhase: (phase: GamePhase) => void;
  setBalls: (balls: BallState[]) => void;
  setTargetIds: (ids: number[]) => void;
  selectBall: (id: number) => void;
  deselectBall: (id: number) => void;
  confirmSelection: () => void;
  calculateScore: () => ScoreResult;
  setScore: (score: ScoreResult) => void;
  resetGame: () => void;
  nextRound: () => void;
  setPhaseStartTime: (time: number) => void;
  setSelectionStartTime: (time: number) => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'prepare',
  difficulty: {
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
  },
  balls: [],
  targetIds: [],
  selectedIds: [],
  score: null,
  roundNumber: 0,
  isActive: false,
  phaseStartTime: 0,
  selectionStartTime: 0,
  selectionTime: 0,
  activeItems: [],
  itemMultiplier: 1,

  startGame: (difficulty, items = []) => {
    const multiplier = items.length > 0 ? ITEM_MULTIPLIER : 1;
    set({
      difficulty,
      phase: 'prepare',
      isActive: true,
      roundNumber: 1,
      score: null,
      selectedIds: [],
      activeItems: items,
      itemMultiplier: multiplier,
      phaseStartTime: Date.now(),
    });
  },

  setPhase: (phase) => set({ phase, phaseStartTime: Date.now() }),

  setBalls: (balls) => set({ balls }),

  setTargetIds: (ids) => set({ targetIds: ids }),

  selectBall: (id) => {
    const { selectedIds, difficulty } = get();
    if (selectedIds.includes(id)) return;
    if (selectedIds.length >= difficulty.targetBalls) return;
    set({ selectedIds: [...selectedIds, id] });
  },

  deselectBall: (id) => {
    set((s) => ({ selectedIds: s.selectedIds.filter((i) => i !== id) }));
  },

  confirmSelection: () => {
    const selectionTime = Date.now() - get().selectionStartTime;
    set({ selectionTime });
  },

  calculateScore: () => {
    const { targetIds, selectedIds, selectionTime, itemMultiplier } = get();
    const correctCount = selectedIds.filter((id) => targetIds.includes(id)).length;
    const totalTargets = targetIds.length;

    const baseScore = correctCount * SCORE_PER_TARGET;

    // Time bonus: only if submitted within 3 seconds
    const selectionSeconds = selectionTime / 1000;
    const timeBonus =
      selectionSeconds <= TIME_BONUS_WINDOW
        ? Math.round((TIME_BONUS_WINDOW - selectionSeconds) * TIME_BONUS_PER_SECOND)
        : 0;

    // Perfect bonus
    const perfectBonus = correctCount === totalTargets ? PERFECT_BONUS : 0;

    const rawTotal = baseScore + timeBonus + perfectBonus;
    const totalScore = Math.round(rawTotal * itemMultiplier);

    // Star rating: 1★ (>=2 correct), 2★ (all correct + time < 80%), 3★ (all correct + time < 50%)
    let stars = 0;
    if (correctCount >= 2) stars = 1;
    if (correctCount === totalTargets) {
      const maxTime = 15000; // 15s max for selection
      if (selectionTime < maxTime * 0.8) stars = 2;
      if (selectionTime < maxTime * 0.5) stars = 3;
    }

    const accuracy = totalTargets > 0 ? correctCount / totalTargets : 0;
    const avgReactionTime = correctCount > 0 ? selectionTime : 0;

    const result: ScoreResult = {
      correctCount,
      totalTargets,
      selectionTime,
      baseScore,
      timeBonus,
      perfectBonus,
      itemMultiplier,
      totalScore,
      stars,
      avgReactionTime,
      accuracy,
      evaluation: '',
    };
    set({ score: result });
    return result;
  },

  setScore: (score) => set({ score }),

  resetGame: () =>
    set({
      phase: 'prepare',
      balls: [],
      targetIds: [],
      selectedIds: [],
      score: null,
      roundNumber: 0,
      isActive: false,
      activeItems: [],
      itemMultiplier: 1,
    }),

  nextRound: () =>
    set((s) => ({
      roundNumber: s.roundNumber + 1,
      phase: 'prepare',
      selectedIds: [],
      score: null,
      phaseStartTime: Date.now(),
    })),

  setPhaseStartTime: (time) => set({ phaseStartTime: time }),
  setSelectionStartTime: (time) => set({ selectionStartTime: time }),
}));
