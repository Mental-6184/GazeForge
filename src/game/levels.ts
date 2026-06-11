import type { LevelDefinition } from '../types';
import { DIFFICULTY_PRESETS, CHAPTER_NAMES, CHAPTER_DESCRIPTIONS } from '../config/difficulty';

function createLevels(): LevelDefinition[] {
  const levels: LevelDefinition[] = [];

  for (let chapter = 1; chapter <= 6; chapter++) {
    const chapterIndex = chapter - 1;

    for (let levelInChapter = 1; levelInChapter <= 11; levelInChapter++) {
      const isBoss = levelInChapter === 11;
      const progress = (levelInChapter - 1) / 10; // 0 to 1 within chapter

      // Interpolate difficulty based on level position
      const levelFactor = progress;

      // Determine base difficulty
      let baseDifficulty;
      if (chapter <= 2) {
        baseDifficulty = lerpDifficulty(DIFFICULTY_PRESETS.beginner, DIFFICULTY_PRESETS.medium, levelFactor);
      } else if (chapter <= 4) {
        baseDifficulty = lerpDifficulty(DIFFICULTY_PRESETS.medium, DIFFICULTY_PRESETS.hard, levelFactor);
      } else {
        baseDifficulty = lerpDifficulty(DIFFICULTY_PRESETS.hard, DIFFICULTY_PRESETS.master, levelFactor);
      }

      // Boss difficulty boost
      if (isBoss) {
        baseDifficulty = {
          ...baseDifficulty,
          totalBalls: Math.min(baseDifficulty.totalBalls + 1, 12),
          targetBalls: Math.min(baseDifficulty.targetBalls + 1, 6),
          speedMin: baseDifficulty.speedMin * 1.2,
          speedMax: baseDifficulty.speedMax * 1.2,
          hintDuration: Math.max(baseDifficulty.hintDuration - 0.5, 1),
        };
      }

      const levelId = `${chapter}-${levelInChapter}`;
      const levelName = isBoss
        ? `${CHAPTER_NAMES[chapterIndex]} · Boss`
        : `${CHAPTER_NAMES[chapterIndex]} · 第${levelInChapter}关`;

      levels.push({
        id: levelId,
        chapter,
        levelInChapter,
        name: levelName,
        isBoss,
        difficulty: baseDifficulty,
        description: isBoss
          ? `Boss挑战：${CHAPTER_DESCRIPTIONS[chapterIndex]}`
          : `${CHAPTER_DESCRIPTIONS[chapterIndex]}`,
      });
    }
  }

  return levels;
}

function lerpDifficulty(
  a: typeof DIFFICULTY_PRESETS.beginner,
  b: typeof DIFFICULTY_PRESETS.beginner,
  t: number
) {
  return {
    totalBalls: Math.round(a.totalBalls + (b.totalBalls - a.totalBalls) * t),
    targetBalls: Math.round(a.targetBalls + (b.targetBalls - a.targetBalls) * t),
    hintDuration: a.hintDuration + (b.hintDuration - a.hintDuration) * t,
    motionDuration: a.motionDuration + (b.motionDuration - a.motionDuration) * t,
    speedMin: a.speedMin + (b.speedMin - a.speedMin) * t,
    speedMax: a.speedMax + (b.speedMax - a.speedMax) * t,
    speedVariation: t > 0.5 ? b.speedVariation : a.speedVariation,
    collisionSpeedChange: t > 0.5 ? b.collisionSpeedChange : a.collisionSpeedChange,
    interference: t > 0.7 ? b.interference : a.interference,
    selectTimeLimit: t > 0.6 ? b.selectTimeLimit : a.selectTimeLimit,
  };
}

export const ALL_LEVELS = createLevels();

export function getLevelsByChapter(chapter: number): LevelDefinition[] {
  return ALL_LEVELS.filter((l) => l.chapter === chapter);
}

export function getLevelById(id: string): LevelDefinition | undefined {
  return ALL_LEVELS.find((l) => l.id === id);
}

export function getNextLevelId(currentId: string): string | null {
  const parts = currentId.split('-').map(Number);
  const chapter = parts[0];
  const level = parts[1];

  if (level < 11) {
    return `${chapter}-${level + 1}`;
  }
  if (chapter < 6) {
    return `${chapter + 1}-1`;
  }
  return null; // All levels complete
}

export function isChapterUnlocked(
  chapter: number,
  levelProgress: Map<string, { stars: number }>
): boolean {
  if (chapter === 1) return true;
  // Unlock chapter when previous chapter boss has at least 1 star
  const prevBossId = `${chapter - 1}-11`;
  const prevBoss = levelProgress.get(prevBossId);
  return (prevBoss?.stars ?? 0) >= 1;
}

export function isLevelUnlocked(
  levelId: string,
  levelProgress: Map<string, { stars: number }>
): boolean {
  const parts = levelId.split('-').map(Number);
  const chapter = parts[0];
  const level = parts[1];

  if (levelId === '1-1') return true;

  // Previous level in same chapter must be unlocked
  if (level > 1) {
    const prevId = `${chapter}-${level - 1}`;
    const prev = levelProgress.get(prevId);
    return (prev?.stars ?? 0) >= 1;
  }

  // First level of chapter: check chapter unlock
  return isChapterUnlocked(chapter, levelProgress);
}
