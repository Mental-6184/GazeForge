import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Star, Play } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { useProgressStore } from '../../stores/progressStore';
import { CHAPTER_NAMES, CHAPTER_DESCRIPTIONS } from '../../config/difficulty';
import { getLevelsByChapter, isChapterUnlocked, isLevelUnlocked } from '../../game/levels';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import type { LevelDefinition } from '../../types';

const CHAPTER_COLORS = [
  'from-green-400 to-emerald-500',
  'from-cyan-400 to-blue-500',
  'from-violet-400 to-purple-500',
  'from-orange-400 to-amber-500',
  'from-pink-400 to-rose-500',
  'from-red-500 to-rose-600',
];

const CHAPTER_BG = [
  'from-green-500/10 to-emerald-500/5',
  'from-cyan-500/10 to-blue-500/5',
  'from-violet-500/10 to-purple-500/5',
  'from-orange-500/10 to-amber-500/5',
  'from-pink-500/10 to-rose-500/5',
  'from-red-500/10 to-rose-500/5',
];

export default function LevelMapPage() {
  const navigate = useNavigate();
  const theme = useSettingsStore((s) => s.theme);
  const levelProgress = useProgressStore((s) => s.levelProgress);
  const [activeChapter, setActiveChapter] = useState(1);
  const [selectedLevel, setSelectedLevel] = useState<LevelDefinition | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const chapterLevels = getLevelsByChapter(activeChapter);

  // Find the first chapter that's unlocked to set as active
  useEffect(() => {
    for (let ch = 6; ch >= 1; ch--) {
      if (isChapterUnlocked(ch, levelProgress)) {
        setActiveChapter(ch);
        break;
      }
    }
  }, [levelProgress]);

  return (
    <div className={`min-h-screen pt-16 pb-8 ${theme === 'dark' ? 'bg-[#0B0E1A]' : 'bg-[#F4F6FB]'}`}>
      {/* Chapter tabs */}
      <div className="sticky top-14 z-20 px-4 py-3 overflow-x-auto">
        <div className="flex gap-2 max-w-4xl mx-auto">
          {CHAPTER_NAMES.map((name, i) => {
            const chapterNum = i + 1;
            const unlocked = isChapterUnlocked(chapterNum, levelProgress);
            return (
              <button
                key={chapterNum}
                disabled={!unlocked}
                onClick={() => setActiveChapter(chapterNum)}
                className={`
                  flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all
                  ${activeChapter === chapterNum
                    ? `bg-gradient-to-r ${CHAPTER_COLORS[i]} text-white shadow-lg`
                    : unlocked
                      ? theme === 'dark'
                        ? 'bg-white/5 text-white/60 hover:bg-white/10'
                        : 'bg-white text-gray-500 hover:bg-gray-50 shadow-sm'
                      : theme === 'dark'
                        ? 'bg-white/[0.03] text-white/20 cursor-not-allowed'
                        : 'bg-gray-100 text-gray-300 cursor-not-allowed'
                  }
                `}
              >
                {!unlocked && <Lock size={12} className="inline mr-1" />}
                {name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chapter header */}
      <motion.div
        key={activeChapter}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-4 mt-4 mb-6 max-w-4xl mx-auto"
      >
        <div className={`rounded-2xl p-6 bg-gradient-to-br ${CHAPTER_BG[activeChapter - 1]}`}>
          <h2 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            {CHAPTER_NAMES[activeChapter - 1]}
          </h2>
          <p className={`mt-1 text-sm ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
            {CHAPTER_DESCRIPTIONS[activeChapter - 1]}
          </p>
        </div>
      </motion.div>

      {/* Level grid */}
      <div ref={scrollRef} className="px-4 max-w-4xl mx-auto">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
          {chapterLevels.map((level, i) => {
            const progress = levelProgress.get(level.id);
            const unlocked = isLevelUnlocked(level.id, levelProgress);
            const stars = progress?.stars ?? 0;

            return (
              <motion.div
                key={level.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                <button
                  disabled={!unlocked}
                  onClick={() => setSelectedLevel(level)}
                  className={`
                    w-full aspect-square rounded-2xl flex flex-col items-center justify-center gap-1
                    transition-all duration-200 relative
                    ${level.isBoss ? 'ring-2 ring-amber-400/30' : ''}
                    ${unlocked
                      ? theme === 'dark'
                        ? 'bg-white/[0.07] border border-white/10 hover:bg-white/[0.12] cursor-pointer'
                        : 'bg-white border border-gray-200 hover:bg-gray-50 shadow-sm cursor-pointer'
                      : theme === 'dark'
                        ? 'bg-white/[0.02] border border-white/[0.05] cursor-not-allowed'
                        : 'bg-gray-100 border border-gray-200 cursor-not-allowed'
                    }
                  `}
                >
                  {unlocked ? (
                    <>
                      {level.isBoss && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center">
                          <span className="text-[10px] text-white font-bold">B</span>
                        </div>
                      )}
                      <span className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                        {level.levelInChapter}
                      </span>
                      {/* Stars */}
                      <div className="flex gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            size={10}
                            className={s <= stars ? 'text-amber-400 fill-amber-400' : theme === 'dark' ? 'text-white/15' : 'text-gray-200'}
                          />
                        ))}
                      </div>
                    </>
                  ) : (
                    <Lock size={20} className={theme === 'dark' ? 'text-white/15' : 'text-gray-300'} />
                  )}
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Level detail modal */}
      <Modal isOpen={!!selectedLevel} onClose={() => setSelectedLevel(null)}>
        {selectedLevel && (
          <div className="space-y-4">
            <div>
              <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {selectedLevel.name}
              </h3>
              <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
                {selectedLevel.description}
              </p>
            </div>

            {/* Level params */}
            <div className={`grid grid-cols-2 gap-3 text-sm ${theme === 'dark' ? 'text-white/70' : 'text-gray-600'}`}>
              <div className={`rounded-xl p-3 ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className="text-xs opacity-50">目标球数</div>
                <div className="font-semibold">{selectedLevel.difficulty.targetBalls}/{selectedLevel.difficulty.totalBalls}</div>
              </div>
              <div className={`rounded-xl p-3 ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className="text-xs opacity-50">球速</div>
                <div className="font-semibold">{selectedLevel.difficulty.speedMin.toFixed(1)}-{selectedLevel.difficulty.speedMax.toFixed(1)}</div>
              </div>
              <div className={`rounded-xl p-3 ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className="text-xs opacity-50">提示时间</div>
                <div className="font-semibold">{selectedLevel.difficulty.hintDuration}秒</div>
              </div>
              <div className={`rounded-xl p-3 ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className="text-xs opacity-50">运动时间</div>
                <div className="font-semibold">{selectedLevel.difficulty.motionDuration}秒</div>
              </div>
            </div>

            {/* Best score */}
            {levelProgress.get(selectedLevel.id) && (
              <div className={`rounded-xl p-3 ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                <div className="flex items-center justify-between text-sm">
                  <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>最高分</span>
                  <span className={`font-mono font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {levelProgress.get(selectedLevel.id)?.highScore ?? 0}
                  </span>
                </div>
              </div>
            )}

            <Button
              onClick={() => navigate(`/game/${selectedLevel.id}`)}
              className="w-full"
              size="lg"
              glow
            >
              <Play size={18} />
              开始闯关
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
