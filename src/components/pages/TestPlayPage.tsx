import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import { useProgressStore } from '../../stores/progressStore';
import { useAudio } from '../../hooks/useAudio';
import { GameLoopManager } from '../../engine/gameLoop';
import { calculateScore, calculateTestReport } from '../../game/scoring';
import { TEST_BLOCKS, TEST_ROUNDS_PER_BLOCK } from '../../config/constants';
import { generateId } from '../../utils/math';
import { BALL_RADIUS, BALL_RADIUS_MOBILE, CANVAS_MAX_SIZE } from '../../config/difficulty';
import Button from '../ui/Button';
import type { GamePhase, BallState, GameSession } from '../../types';

export default function TestPlayPage() {
  const navigate = useNavigate();
  const theme = useSettingsStore((s) => s.theme);
  const colorBlind = useSettingsStore((s) => s.colorBlindMode);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<GameLoopManager | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [currentBlock, setCurrentBlock] = useState(0);
  const [currentRound, setCurrentRound] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('prepare');
  const [, setBalls] = useState<BallState[]>([]);
  const [targetIds, setTargetIds] = useState<number[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [selectionStartTime, setSelectionStartTime] = useState(0);

  const audio = useAudio();
  const progressStore = useProgressStore();

  const difficulty = TEST_BLOCKS[currentBlock]?.difficulty;

  // Start a round
  const startRound = useCallback(() => {
    if (!difficulty || !canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    const isMobile = window.innerWidth < 768;
    const ballRadius = isMobile ? BALL_RADIUS_MOBILE : BALL_RADIUS;
    const availWidth = Math.min(container.clientWidth, window.innerWidth - (isMobile ? 16 : 48));
    const availHeight = window.innerHeight - (isMobile ? 200 : 260);
    const maxSize = Math.min(CANVAS_MAX_SIZE, availWidth, availHeight);
    canvas.width = Math.max(300, maxSize);
    canvas.height = Math.max(300, maxSize);

    setSelectedIds([]);

    if (gameLoopRef.current) gameLoopRef.current.stop();

    const gameLoop = new GameLoopManager(
      canvas,
      {
        onPhaseChange: (p) => {
          setPhase(p);
          if (p === 'motion') {
            setSelectionStartTime(Date.now());
          }
        },
        onBallsUpdate: (b) => setBalls(b),
        onTargetIds: (ids) => setTargetIds(ids),
        onMotionEnd: () => {},
        onSelectStart: () => {
          setSelectionStartTime(Date.now());
        },
      },
      theme,
      colorBlind
    );

    gameLoopRef.current = gameLoop;
    gameLoop.startGame(difficulty, ballRadius);
  }, [difficulty, theme, colorBlind]);

  useEffect(() => {
    if (!isComplete) {
      startRound();
    }
    return () => {
      gameLoopRef.current?.stop();
    };
  }, [currentBlock, currentRound, isComplete]);

  // Handle canvas click
  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (phase !== 'select' || !gameLoopRef.current || !difficulty) return;

      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const ballId = gameLoopRef.current.getBallAtPosition(x, y);
      if (ballId === null) return;

      setSelectedIds((prev) => {
        if (prev.includes(ballId)) {
          const newIds = prev.filter((id) => id !== ballId);
          gameLoopRef.current?.setSelectedIds(newIds);
          return newIds;
        }
        if (prev.length >= difficulty.targetBalls) return prev;
        audio.playSelect();
        const newIds = [...prev, ballId];
        gameLoopRef.current?.setSelectedIds(newIds);
        return newIds;
      });
    },
    [phase, difficulty, audio]
  );

  // Confirm and advance
  const handleConfirm = useCallback(() => {
    if (!difficulty) return;

    audio.playConfirm();
    const selTime = Date.now() - selectionStartTime;
    const correctCount = selectedIds.filter((id) => targetIds.includes(id)).length;
    const score = calculateScore(correctCount, targetIds.length, selTime, false);

    const session: GameSession = {
      id: generateId(),
      mode: 'test',
      difficulty,
      score,
      startTime: selectionStartTime,
      endTime: Date.now(),
      reactionTimes: [selTime],
    };

    const newSessions = [...sessions, session];
    setSessions(newSessions);

    // Advance to next round/block
    if (currentRound < TEST_ROUNDS_PER_BLOCK - 1) {
      setCurrentRound((r) => r + 1);
    } else if (currentBlock < TEST_BLOCKS.length - 1) {
      setCurrentBlock((b) => b + 1);
      setCurrentRound(0);
    } else {
      // Test complete
      const report = calculateTestReport(newSessions);
      progressStore.addTestReport(report);
      progressStore.unlockAchievement('first-test');
      setIsComplete(true);
    }
  }, [difficulty, selectedIds, targetIds, selectionStartTime, sessions, currentBlock, currentRound, audio, progressStore]);

  if (isComplete) {
    navigate('/test-report');
    return null;
  }

  const block = TEST_BLOCKS[currentBlock];

  return (
    <div className={`min-h-screen flex flex-col items-center pt-16 pb-8 px-4 ${theme === 'dark' ? 'bg-[#0B0E1A]' : 'bg-[#F4F6FB]'}`}>
      {/* Progress */}
      <div className="w-full max-w-md mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className={`text-sm font-medium ${theme === 'dark' ? 'text-white/70' : 'text-gray-600'}`}>
            区块 {currentBlock + 1}/4：{block?.metric}
          </span>
          <span className={`text-xs ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}>
            第 {currentRound + 1}/{TEST_ROUNDS_PER_BLOCK} 轮
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-blue-400 to-indigo-500"
            animate={{ width: `${((currentBlock * TEST_ROUNDS_PER_BLOCK + currentRound + 1) / (TEST_BLOCKS.length * TEST_ROUNDS_PER_BLOCK)) * 100}%` }}
          />
        </div>
      </div>

      {/* Phase indicator */}
      <motion.div
        key={phase}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mb-4 px-4 py-2 rounded-full text-sm font-medium ${
          theme === 'dark' ? 'bg-white/10 text-white' : 'bg-white text-gray-700 shadow-sm'
        }`}
      >
        {phase === 'prepare' && '准备中...'}
        {phase === 'hint' && '观察目标球'}
        {phase === 'motion' && '追踪中...'}
        {phase === 'select' && '选择目标球'}
      </motion.div>

      {/* Selection indicators */}
      {phase === 'select' && (
        <div className="flex gap-2 mb-3">
          {Array.from({ length: difficulty?.targetBalls ?? 3 }).map((_, i) => (
            <div
              key={i}
              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold ${
                i < selectedIds.length
                  ? 'border-amber-400 bg-amber-400/20 text-amber-400'
                  : theme === 'dark' ? 'border-white/20 text-white/30' : 'border-gray-300 text-gray-300'
              }`}
            >
              {i + 1}
            </div>
          ))}
        </div>
      )}

      {/* Canvas */}
      <div ref={containerRef} className="relative w-full max-w-[1200px] flex items-center justify-center">
        <div className={`rounded-[40px] overflow-hidden ${
          theme === 'dark' ? 'bg-white/[0.03] border border-white/[0.08]' : 'bg-white/60 border border-gray-200'
        } shadow-2xl`}>
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className={`block ${phase === 'select' ? 'cursor-pointer' : ''}`}
          />
        </div>
      </div>

      {/* Confirm */}
      {phase === 'select' && selectedIds.length === (difficulty?.targetBalls ?? 3) && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
          <Button onClick={handleConfirm} size="lg" glow>
            确认提交
          </Button>
        </motion.div>
      )}
    </div>
  );
}
