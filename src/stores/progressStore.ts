import { create } from 'zustand';
import type { LevelProgress, AchievementProgress, TestReport, TrainingPreset, GameSession } from '../types';
import * as db from '../db/database';

interface ProgressState {
  levelProgress: Map<string, LevelProgress>;
  achievements: Map<string, AchievementProgress>;
  testReports: TestReport[];
  presets: TrainingPreset[];
  recentSessions: GameSession[];
  totalStars: number;
  coins: number;

  // Actions
  init: () => Promise<void>;
  updateLevelProgress: (levelId: string, score: number, stars: number, time: number) => Promise<void>;
  unlockLevel: (levelId: string) => Promise<void>;
  unlockAchievement: (id: string) => Promise<void>;
  addTestReport: (report: TestReport) => Promise<void>;
  savePreset: (preset: TrainingPreset) => Promise<void>;
  removePreset: (id: string) => Promise<void>;
  addSession: (session: GameSession) => Promise<void>;
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  levelProgress: new Map(),
  achievements: new Map(),
  testReports: [],
  presets: [],
  recentSessions: [],
  totalStars: 0,
  coins: 0,

  init: async () => {
    await db.initializeDatabase();
    const [levels, achievements, reports, presets, sessions] = await Promise.all([
      db.getAllLevelProgress(),
      db.getAllAchievements(),
      db.getTestReports(),
      db.getAllPresets(),
      db.getRecentSessions(),
    ]);

    const levelMap = new Map(levels.map((l) => [l.levelId, l]));
    const achievementMap = new Map(achievements.map((a) => [a.achievementId, a]));
    const totalStars = levels.reduce((sum, l) => sum + l.stars, 0);

    set({
      levelProgress: levelMap,
      achievements: achievementMap,
      testReports: reports,
      presets,
      recentSessions: sessions,
      totalStars,
    });
  },

  updateLevelProgress: async (levelId, score, stars, time) => {
    const existing = get().levelProgress.get(levelId);
    const progress: LevelProgress = {
      levelId,
      unlocked: true,
      stars: Math.max(existing?.stars ?? 0, stars),
      highScore: Math.max(existing?.highScore ?? 0, score),
      bestTime: existing?.bestTime ? Math.min(existing.bestTime, time) : time,
      playCount: (existing?.playCount ?? 0) + 1,
      lastPlayed: Date.now(),
    };
    await db.saveLevelProgress(progress);
    const newMap = new Map(get().levelProgress);
    newMap.set(levelId, progress);
    const totalStars = Array.from(newMap.values()).reduce((s, l) => s + l.stars, 0);
    set({ levelProgress: newMap, totalStars });
  },

  unlockLevel: async (levelId) => {
    const existing = get().levelProgress.get(levelId);
    if (!existing) {
      const progress: LevelProgress = {
        levelId,
        unlocked: true,
        stars: 0,
        highScore: 0,
        bestTime: 0,
        playCount: 0,
        lastPlayed: 0,
      };
      await db.saveLevelProgress(progress);
      const newMap = new Map(get().levelProgress);
      newMap.set(levelId, progress);
      set({ levelProgress: newMap });
    }
  },

  unlockAchievement: async (id) => {
    const existing = get().achievements.get(id);
    if (!existing?.unlocked) {
      await db.unlockAchievement(id);
      const newMap = new Map(get().achievements);
      newMap.set(id, { achievementId: id, unlocked: true, unlockedAt: Date.now() });
      set({ achievements: newMap });
    }
  },

  addTestReport: async (report) => {
    await db.saveTestReport(report);
    set((s) => ({ testReports: [report, ...s.testReports] }));
  },

  savePreset: async (preset) => {
    await db.savePreset(preset);
    set((s) => {
      const existing = s.presets.findIndex((p) => p.id === preset.id);
      const newPresets = [...s.presets];
      if (existing >= 0) newPresets[existing] = preset;
      else newPresets.push(preset);
      return { presets: newPresets };
    });
  },

  removePreset: async (id) => {
    await db.deletePreset(id);
    set((s) => ({ presets: s.presets.filter((p) => p.id !== id) }));
  },

  addSession: async (session) => {
    await db.saveSession(session);
    set((s) => ({ recentSessions: [session, ...s.recentSessions].slice(0, 50) }));
  },
}));
