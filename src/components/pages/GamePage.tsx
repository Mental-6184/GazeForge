import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, ChevronRight, Home, Star } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { useGameStore } from '../../stores/gameStore';
import { useProgressStore } from '../../stores/progressStore';
import { useAudio } from '../../hooks/useAudio';
import { GameLoopManager } from '../../engine/gameLoop';
import { getLevelById, getNextLevelId } from '../../game/levels';
import { calculateScore } from '../../game/scoring';
import { generateId } from '../../utils/math';
import { BALL_RADIUS, BALL_RADIUS_MOBILE, CANVAS_MAX_SIZE } from '../../config/difficulty';
import Button from '../ui/Button';
import type { GamePhase, DifficultyParams, BallState, GameSession } from '../../types';

// Encouragement messages
const MESSAGES = {
  perfect: ['完美追踪！', '注意力之王！', '太强了！', '无懈可击！'],
  good: ['不错！', '继续加油！', '表现良好！', '越来越强！'],
  poor: ['再试一次！', '别灰心！', '专注力需要练习！', '你可以的！'],
};

function getRandomMessage(correct: number, total: number): string {
  if (correct === total) return MESSAGES.perfect[Math.floor(Math.random() * MESSAGES.perfect.length)];
  if (correct >= 2) return MESSAGES.good[Math.floor(Math.random() * MESSAGES.good.length)];
  return MESSAGES.poor[Math.floor(Math.random() * MESSAGES.poor.length)];
}

/** Map accuracy (0-1) + reaction time to a 1-5 rating */
function getRatingStars(accuracy: number, avgReactionTimeMs: number): number {
  if (accuracy >= 0.9 && avgReactionTimeMs < 500) return 5;
  if (accuracy >= 0.8 && avgReactionTimeMs < 800) return 4;
  if (accuracy >= 0.7 && avgReactionTimeMs < 1200) return 3;
  if (accuracy >= 0.5) return 2;
  return 1;
}

function getReactionTimeColor(ms: number): string {
  if (ms < 500) return 'text-emerald-400';
  if (ms < 800) return 'text-amber-400';
  return 'text-red-400';
}

function getAccuracyColor(rate: number): string {
  if (rate >= 0.9) return 'text-emerald-400';
  if (rate >= 0.7) return 'text-amber-400';
  return 'text-red-400';
}

export default function GamePage() {
  const { levelId: rawLevelId, mode: rawMode } = useParams<{ levelId?: string; mode?: string }>();
  // Route /game/free matches :levelId="free", normalize it
  const isFreeTrain = rawLevelId === 'free' || rawMode === 'free';
  const levelId = isFreeTrain ? undefined : rawLevelId;
  const mode = isFreeTrain ? 'free' : rawMode;
  const navigate = useNavigate();
  const theme = useSettingsStore((s) => s.theme);
  const colorBlind = useSettingsStore((s) => s.colorBlindMode);
  const hapticEnabled = useSettingsStore((s) => s.hapticEnabled);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<GameLoopManager | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<GamePhase>('prepare');
  const [balls, setBalls] = useState<BallState[]>([]);
  const [targetIds, setTargetIds] = useState<number[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [countdown, setCountdown] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [difficulty, setDifficulty] = useState<DifficultyParams | null>(null);

  const audio = useAudio();
  const store = useGameStore();
  const progressStore = useProgressStore();

  // Stop old game loop immediately on route change (sync, before paint)
  useEffect(() => {
    if (gameLoopRef.current) {
      gameLoopRef.current.stop();
      gameLoopRef.current = null;
    }
  }, [levelId, mode]);

  // Determine difficulty from level or mode
  useEffect(() => {
    // Reset UI state
    setShowResult(false);
    setSelectedIds([]);
    setCountdown(0);
    setPhase('prepare');
    store.resetGame();

    // Read and set difficulty
    if (mode === 'free') {
      const stored = sessionStorage.getItem('freeTrainDifficulty');
      if (stored) {
        setDifficulty(JSON.parse(stored));
      } else {
        setDifficulty({
          totalBalls: 6, targetBalls: 3, hintDuration: 3, motionDuration: 7,
          speedMin: 2, speedMax: 3.5, speedVariation: false, collisionSpeedChange: false,
          interference: 'none', selectTimeLimit: null,
        });
      }
    } else if (levelId) {
      const level = getLevelById(levelId);
      if (level) setDifficulty(level.difficulty);
    }
  }, [levelId, mode]);

  // Initialize canvas and game loop
  useEffect(() => {
    if (!canvasRef.current || !difficulty) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!container) return;

    // Size canvas - use available space generously
    const isMobile = window.innerWidth < 768;
    const ballRadius = isMobile ? BALL_RADIUS_MOBILE : BALL_RADIUS;
    const availWidth = Math.min(container.clientWidth, window.innerWidth - (isMobile ? 16 : 48));
    const availHeight = window.innerHeight - (isMobile ? 140 : 180);
    const size = Math.min(CANVAS_MAX_SIZE, availWidth, availHeight);
    canvas.width = Math.max(300, size);
    canvas.height = Math.max(300, size);

    const gameLoop = new GameLoopManager(
      canvas,
      {
        onPhaseChange: (p) => {
          setPhase(p);
          audio.playPhaseChange();
          if (p === 'motion') {
            // Start countdown
            const duration = difficulty.motionDuration;
            let remaining = duration;
            const interval = setInterval(() => {
              remaining -= 1;
              setCountdown(Math.ceil(remaining));
              if (remaining <= 3 && remaining > 0) audio.playCountdown();
              if (remaining <= 0) {
                clearInterval(interval);
                setCountdown(0);
              }
            }, 1000);
            setCountdown(Math.ceil(duration));
          }
        },
        onBallsUpdate: (b) => setBalls(b),
        onTargetIds: (ids) => setTargetIds(ids),
        onMotionEnd: () => {},
        onSelectStart: () => {
          store.setSelectionStartTime(Date.now());
        },
      },
      theme,
      colorBlind
    );

    gameLoopRef.current = gameLoop;
    gameLoop.startGame(difficulty, ballRadius);

    return () => {
      gameLoop.stop();
    };
  }, [difficulty, theme, colorBlind]);

  // Handle canvas click during select phase
  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (phase !== 'select' || !gameLoopRef.current) return;

      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const ballId = gameLoopRef.current.getBallAtPosition(x, y);
      if (ballId === null) return;

      audio.initAudio();

      setSelectedIds((prev) => {
        if (prev.includes(ballId)) {
          audio.playDeselect();
          const newIds = prev.filter((id) => id !== ballId);
          gameLoopRef.current?.setSelectedIds(newIds);
          return newIds;
        }
        if (prev.length >= (difficulty?.targetBalls ?? 3)) return prev;
        audio.playSelect();
        // Haptic feedback
        if (hapticEnabled && navigator.vibrate) navigator.vibrate(20);
        const newIds = [...prev, ballId];
        gameLoopRef.current?.setSelectedIds(newIds);
        return newIds;
      });
    },
    [phase, difficulty, audio, hapticEnabled]
  );

  // Confirm selection
  const handleConfirm = useCallback(() => {
    if (!difficulty) return;
    audio.playConfirm();
    store.confirmSelection();
    const score = calculateScore(
      selectedIds.filter((id) => targetIds.includes(id)).length,
      targetIds.length,
      Date.now() - store.selectionStartTime,
      false
    );
    store.setScore(score);
    store.setBalls(balls);
    store.setTargetIds(targetIds);

    // Reveal phase
    setPhase('result');
    setShowResult(true);
    gameLoopRef.current?.setPhasePublic('result');

    // Spawn particles for correct selections
    const correctIds = selectedIds.filter((id) => targetIds.includes(id));
    gameLoopRef.current?.spawnResultParticles(correctIds, []);

    // Play sound
    if (score.correctCount === score.totalTargets) {
      audio.playComplete();
    } else if (score.correctCount >= 2) {
      audio.playCorrect();
    } else {
      audio.playWrong();
    }

    // Save progress
    if (levelId && mode !== 'free') {
      const session: GameSession = {
        id: generateId(),
        mode: 'level',
        levelId,
        difficulty,
        score,
        startTime: Date.now() - score.selectionTime,
        endTime: Date.now(),
        reactionTimes: [score.selectionTime],
      };
      progressStore.addSession(session);
      progressStore.updateLevelProgress(levelId, score.totalScore, score.stars, score.selectionTime);

      // Unlock next level
      const nextId = getNextLevelId(levelId);
      if (nextId && score.stars >= 1) {
        progressStore.unlockLevel(nextId);
      }
    }
  }, [difficulty, selectedIds, targetIds, balls, levelId, mode, audio, store, progressStore]);

  // Retry
  const handleRetry = useCallback(() => {
    setShowResult(false);
    setSelectedIds([]);
    store.resetGame();
    if (difficulty) {
      store.startGame(difficulty);
      gameLoopRef.current?.stop();
      // Re-initialize
      const canvas = canvasRef.current;
      if (canvas) {
        const container = containerRef.current;
        if (container) {
          const isMobile = window.innerWidth < 768;
          const ballRadius = isMobile ? BALL_RADIUS_MOBILE : BALL_RADIUS;
          const availWidth = Math.min(container.clientWidth, window.innerWidth - (isMobile ? 16 : 48));
          const availHeight = window.innerHeight - (isMobile ? 180 : 220);
          const maxSize = Math.min(CANVAS_MAX_SIZE, availWidth, availHeight);
          canvas.width = Math.max(300, maxSize);
          canvas.height = Math.max(300, maxSize);

          const gameLoop = new GameLoopManager(
            canvas,
            {
              onPhaseChange: (p) => { setPhase(p); audio.playPhaseChange(); },
              onBallsUpdate: (b) => setBalls(b),
              onTargetIds: (ids) => setTargetIds(ids),
              onMotionEnd: () => {},
              onSelectStart: () => { store.setSelectionStartTime(Date.now()); },
            },
            theme,
            colorBlind
          );
          gameLoopRef.current = gameLoop;
          gameLoop.startGame(difficulty, ballRadius);
        }
      }
    }
  }, [difficulty, theme, colorBlind, audio, store]);

  // Phase labels
  const phaseLabels: Record<GamePhase, string> = {
    prepare: '准备中...',
    hint: '观察目标球',
    motion: '追踪中...',
    select: '选择目标球',
    result: '结果',
  };

  const score = store.score;

  // Stable derived values for result overlay — prevent flickering
  const ratingStars = useMemo(() => score ? getRatingStars(score.accuracy, score.avgReactionTime) : 0, [score]);
  const encouragementMsg = useMemo(() => score ? getRandomMessage(score.correctCount, score.totalTargets) : '', [score]);

  // Next level handler — close overlay first, then navigate
  const handleNextLevel = useCallback(() => {
    setShowResult(false);
    setSelectedIds([]);
    store.resetGame();
    const nextId = levelId ? getNextLevelId(levelId) : null;
    if (nextId) navigate(`/game/${nextId}`);
  }, [levelId, navigate, store]);

  return (
    <div
      className={`min-h-screen flex flex-col items-center pt-16 pb-8 px-4 ${theme === 'dark' ? 'bg-[#0B0E1A]' : 'bg-[#F4F6FB]'}`}
    >
      {/* Phase indicator */}
      <motion.div
        key={phase}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mb-4 px-4 py-2 rounded-full text-sm font-medium ${
          theme === 'dark' ? 'bg-white/10 text-white' : 'bg-white text-gray-700 shadow-sm'
        }`}
      >
        {phaseLabels[phase]}
        {countdown > 0 && phase === 'motion' && (
          <span className="ml-2 font-mono text-amber-400">{countdown}</span>
        )}
      </motion.div>

      {/* Selection indicators */}
      {(phase === 'select' || phase === 'result') && (
        <div className="flex gap-2 mb-3">
          {Array.from({ length: difficulty?.targetBalls ?? 3 }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold ${
                i < selectedIds.length
                  ? 'border-amber-400 bg-amber-400/20 text-amber-400'
                  : theme === 'dark'
                    ? 'border-white/20 text-white/30'
                    : 'border-gray-300 text-gray-300'
              }`}
            >
              {i + 1}
            </motion.div>
          ))}
        </div>
      )}

      {/* Canvas container */}
      <div ref={containerRef} className="relative w-full max-w-[1200px] flex items-center justify-center">
        <div
          className={`rounded-[40px] overflow-hidden ${
            theme === 'dark'
              ? 'bg-white/[0.03] border border-white/[0.08] shadow-2xl'
              : 'bg-white/60 border border-gray-200 shadow-xl'
          }`}
        >
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className={`block ${phase === 'select' ? 'cursor-pointer' : ''}`}
          />
        </div>
      </div>

      {/* Confirm button */}
      <AnimatePresence>
        {phase === 'select' && selectedIds.length === (difficulty?.targetBalls ?? 3) && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="mt-6"
          >
            <Button onClick={handleConfirm} size="lg" glow>
              确认提交
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result overlay */}
      <AnimatePresence>
        {showResult && score && (
          <motion.div
            key="result-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.8, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className={`w-full max-w-sm rounded-2xl p-6 ${
                theme === 'dark'
                  ? 'bg-[#1a1f2e] border border-white/10'
                  : 'bg-white border border-gray-200'
              } shadow-2xl max-h-[85vh] overflow-y-auto`}
            >
              {/* 5-Star Rating */}
              <div className="flex justify-center gap-1.5 mb-3">
                {[1, 2, 3, 4, 5].map((s) => (
                  <motion.div
                    key={s}
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.2 + s * 0.12, type: 'spring', stiffness: 200 }}
                  >
                    <Star
                      size={28}
                      className={s <= ratingStars ? 'text-amber-400 fill-amber-400' : theme === 'dark' ? 'text-white/10' : 'text-gray-200'}
                    />
                  </motion.div>
                ))}
              </div>

              {/* Message */}
              <h3 className={`text-xl font-bold text-center mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {encouragementMsg}
              </h3>

              {/* Evaluation */}
              <p className={`text-center text-sm mb-4 ${theme === 'dark' ? 'text-white/70' : 'text-gray-600'}`}>
                {score.evaluation}
              </p>

              {/* Performance stats */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className={`rounded-xl p-3 text-center ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                  <div className={`text-xs mb-1 ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>反应时间</div>
                  <div className={`text-lg font-mono font-bold ${getReactionTimeColor(score.avgReactionTime)}`}>
                    {score.avgReactionTime}ms
                  </div>
                </div>
                <div className={`rounded-xl p-3 text-center ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                  <div className={`text-xs mb-1 ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>正确率</div>
                  <div className={`text-lg font-mono font-bold ${getAccuracyColor(score.accuracy)}`}>
                    {Math.round(score.accuracy * 100)}%
                  </div>
                </div>
              </div>

              {/* Score details */}
              <div className={`space-y-2 text-sm rounded-xl p-4 mb-4 ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className="flex justify-between">
                  <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>正确数</span>
                  <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {score.correctCount}/{score.totalTargets}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>基础分</span>
                  <span className={`font-mono ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{score.baseScore}</span>
                </div>
                {score.timeBonus > 0 && (
                  <div className="flex justify-between">
                    <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>时间奖励</span>
                    <span className="font-mono text-amber-400">+{score.timeBonus}</span>
                  </div>
                )}
                {score.perfectBonus > 0 && (
                  <div className="flex justify-between">
                    <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>完美奖励</span>
                    <span className="font-mono text-emerald-400">+{score.perfectBonus}</span>
                  </div>
                )}
                <div className={`flex justify-between pt-2 border-t ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
                  <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>总分</span>
                  <span className="font-mono font-bold text-lg text-amber-400">{score.totalScore}</span>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3">
                <Button variant="secondary" onClick={handleRetry} className="flex-1">
                  <RotateCcw size={16} />
                  重试
                </Button>
                {levelId && getNextLevelId(levelId) && score.stars >= 1 ? (
                  <Button onClick={handleNextLevel} className="flex-1">
                    <ChevronRight size={16} />
                    下一关
                  </Button>
                ) : (
                  <Button onClick={() => navigate(isFreeTrain ? '/free-train' : '/levels', { replace: true })} className="flex-1">
                    <Home size={16} />
                    返回
                  </Button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
