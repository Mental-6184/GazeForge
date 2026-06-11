import Dexie, { type Table } from 'dexie';
import type { GameSession, LevelProgress, AchievementProgress, TestReport, TrainingPreset } from '../types';

export class GazeForgeDB extends Dexie {
  sessions!: Table<GameSession, string>;
  levels!: Table<LevelProgress, string>;
  achievements!: Table<AchievementProgress, string>;
  testReports!: Table<TestReport, string>;
  presets!: Table<TrainingPreset, string>;

  constructor() {
    super('GazeForgeDB');
    this.version(1).stores({
      sessions: 'id, mode, levelId, startTime',
      levels: 'levelId, unlocked, stars',
      achievements: 'achievementId, unlocked',
      testReports: 'id, timestamp',
      presets: 'id, isDefault, name',
    });
  }
}

export const db = new GazeForgeDB();

// ── Level Progress ──
export async function getLevelProgress(levelId: string): Promise<LevelProgress | undefined> {
  return db.levels.get(levelId);
}

export async function getAllLevelProgress(): Promise<LevelProgress[]> {
  return db.levels.toArray();
}

export async function saveLevelProgress(progress: LevelProgress): Promise<void> {
  await db.levels.put(progress);
}

// ── Game Sessions ──
export async function saveSession(session: GameSession): Promise<void> {
  await db.sessions.add(session);
}

export async function getRecentSessions(limit = 50): Promise<GameSession[]> {
  return db.sessions.orderBy('startTime').reverse().limit(limit).toArray();
}

export async function getSessionsByMode(mode: 'level' | 'test' | 'free'): Promise<GameSession[]> {
  return db.sessions.where('mode').equals(mode).reverse().sortBy('startTime');
}

// ── Achievements ──
export async function getAchievementProgress(achievementId: string): Promise<AchievementProgress | undefined> {
  return db.achievements.get(achievementId);
}

export async function getAllAchievements(): Promise<AchievementProgress[]> {
  return db.achievements.toArray();
}

export async function unlockAchievement(achievementId: string): Promise<void> {
  const existing = await db.achievements.get(achievementId);
  if (!existing?.unlocked) {
    await db.achievements.put({
      achievementId,
      unlocked: true,
      unlockedAt: Date.now(),
    });
  }
}

// ── Test Reports ──
export async function saveTestReport(report: TestReport): Promise<void> {
  await db.testReports.add(report);
}

export async function getTestReports(): Promise<TestReport[]> {
  return db.testReports.orderBy('timestamp').reverse().toArray();
}

// ── Presets ──
export async function getAllPresets(): Promise<TrainingPreset[]> {
  return db.presets.toArray();
}

export async function savePreset(preset: TrainingPreset): Promise<void> {
  await db.presets.put(preset);
}

export async function deletePreset(id: string): Promise<void> {
  await db.presets.delete(id);
}

// ── Init default data ──
export async function initializeDatabase(): Promise<void> {
  const existingLevels = await db.levels.count();
  if (existingLevels === 0) {
    // Unlock chapter 1, level 1
    await db.levels.put({
      levelId: '1-1',
      unlocked: true,
      stars: 0,
      highScore: 0,
      bestTime: 0,
      playCount: 0,
      lastPlayed: 0,
    });
  }
}
