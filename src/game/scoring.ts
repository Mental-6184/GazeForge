import type { ScoreResult, TestReport, GameSession } from '../types';
import { SCORE_PER_TARGET, TIME_BONUS_WINDOW, TIME_BONUS_PER_SECOND, PERFECT_BONUS, ITEM_MULTIPLIER } from '../config/difficulty';

function getEvaluation(accuracy: number, avgReactionTimeMs: number): string {
  if (accuracy >= 0.9 && avgReactionTimeMs < 500) return '顶尖注意力，神级反应！';
  if (accuracy >= 0.8 && avgReactionTimeMs < 800) return '表现优秀，继续保持。';
  if (accuracy >= 0.7 && avgReactionTimeMs < 1200) return '反应尚可，建议更专注。';
  return '注意力分散，建议重试本关。';
}

export function calculateScore(
  correctCount: number,
  totalTargets: number,
  selectionTimeMs: number,
  hasItems: boolean
): ScoreResult {
  const baseScore = correctCount * SCORE_PER_TARGET;
  const selectionSeconds = selectionTimeMs / 1000;
  const timeBonus =
    selectionSeconds <= TIME_BONUS_WINDOW
      ? Math.round((TIME_BONUS_WINDOW - selectionSeconds) * TIME_BONUS_PER_SECOND)
      : 0;
  const perfectBonus = correctCount === totalTargets ? PERFECT_BONUS : 0;
  const itemMultiplier = hasItems ? ITEM_MULTIPLIER : 1;
  const rawTotal = baseScore + timeBonus + perfectBonus;
  const totalScore = Math.round(rawTotal * itemMultiplier);

  let stars = 0;
  if (correctCount >= 2) stars = 1;
  if (correctCount === totalTargets) {
    const maxTime = 15000;
    if (selectionTimeMs < maxTime * 0.8) stars = 2;
    if (selectionTimeMs < maxTime * 0.5) stars = 3;
  }

  const accuracy = totalTargets > 0 ? correctCount / totalTargets : 0;
  const avgReactionTime = correctCount > 0 ? selectionTimeMs : 0;
  const evaluation = getEvaluation(accuracy, avgReactionTime);

  return {
    correctCount,
    totalTargets,
    selectionTime: selectionTimeMs,
    baseScore,
    timeBonus,
    perfectBonus,
    itemMultiplier,
    totalScore,
    stars,
    avgReactionTime,
    accuracy,
    evaluation,
  };
}

export function calculateTestReport(sessions: GameSession[]): TestReport {
  // 4 blocks, analyze each
  const blockScores = [0, 0, 0, 0]; // tracking accuracy, stability, breadth, anti-interference
  const blockCounts = [0, 0, 0, 0];

  sessions.forEach((session, i) => {
    const blockIndex = Math.min(i, 3);
    const accuracy = session.score.correctCount / session.score.totalTargets;
    blockScores[blockIndex] += accuracy;
    blockCounts[blockIndex]++;
  });

  const normalize = (sum: number, count: number) =>
    count > 0 ? Math.round((sum / count) * 100) : 0;

  const trackingAccuracy = normalize(blockScores[0], blockCounts[0]);
  const dynamicStability = normalize(blockScores[1], blockCounts[1]);
  const attentionBreadth = normalize(blockScores[2], blockCounts[2]);
  const antiInterference = normalize(blockScores[3], blockCounts[3]);

  const overallScore = Math.round(
    trackingAccuracy * 0.3 + dynamicStability * 0.25 + attentionBreadth * 0.25 + antiInterference * 0.2
  );

  const allReactionTimes = sessions.map((s) => s.score.selectionTime);
  const avgReactionTime =
    allReactionTimes.length > 0
      ? Math.round(allReactionTimes.reduce((a, b) => a + b, 0) / allReactionTimes.length)
      : 0;

  return {
    id: Date.now().toString(36),
    timestamp: Date.now(),
    overallScore,
    trackingAccuracy,
    dynamicStability,
    attentionBreadth,
    antiInterference,
    avgReactionTime,
    reactionTimeCurve: allReactionTimes,
    sessions,
  };
}
