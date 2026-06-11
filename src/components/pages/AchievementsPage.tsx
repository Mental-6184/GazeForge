import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Star, Flame, Zap, Shield, Eye, Award, Play, Map, Dumbbell, ClipboardCheck, Settings, Moon, Crown, Skull, Brain, Calendar, Gem, Timer, Gamepad2, Sparkles } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { useProgressStore } from '../../stores/progressStore';
import { ACHIEVEMENT_DEFINITIONS, getAchievementsByCategory } from '../../game/achievements';
import type { AchievementCategory } from '../../types';

const iconMap: Record<string, React.ComponentType<any>> = {
  Star, Trophy, Flame, Zap, Shield, Eye, Award, Play, Map,
  Dumbbell, ClipboardCheck, Settings, Moon, Crown, Skull,
  Brain, Calendar, Gem, Timer, Gamepad2, Sparkles,
};

const categoryLabels: Record<AchievementCategory, { label: string; color: string }> = {
  skill: { label: '技巧类', color: 'from-amber-400 to-orange-500' },
  explore: { label: '探索类', color: 'from-blue-400 to-indigo-500' },
  extreme: { label: '极限类', color: 'from-red-400 to-rose-500' },
};

export default function AchievementsPage() {
  const theme = useSettingsStore((s) => s.theme);
  const achievements = useProgressStore((s) => s.achievements);
  const [activeCategory, setActiveCategory] = useState<AchievementCategory>('skill');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const totalUnlocked = Array.from(achievements.values()).filter((a) => a.unlocked).length;
  const totalAchievements = ACHIEVEMENT_DEFINITIONS.length;
  const categoryAchievements = getAchievementsByCategory(activeCategory);

  return (
    <div className={`min-h-screen pt-16 pb-8 px-4 ${theme === 'dark' ? 'bg-[#0B0E1A]' : 'bg-[#F4F6FB]'}`}>
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mt-8 mb-6"
        >
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center">
            <Trophy className="text-white" size={28} />
          </div>
          <h1 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>成就殿堂</h1>
          <p className={`mt-1 text-sm ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
            {totalUnlocked}/{totalAchievements} 已解锁
          </p>
          {/* Progress bar */}
          <div className="w-48 h-1.5 rounded-full bg-white/10 mx-auto mt-3 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-purple-400 to-pink-500"
              initial={{ width: 0 }}
              animate={{ width: `${(totalUnlocked / totalAchievements) * 100}%` }}
              transition={{ duration: 1 }}
            />
          </div>
        </motion.div>

        {/* Category tabs */}
        <div className="flex gap-2 mb-6 justify-center">
          {(Object.keys(categoryLabels) as AchievementCategory[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeCategory === cat
                  ? `bg-gradient-to-r ${categoryLabels[cat].color} text-white shadow-lg`
                  : theme === 'dark'
                    ? 'bg-white/5 text-white/50 hover:bg-white/10'
                    : 'bg-white text-gray-500 hover:bg-gray-50 shadow-sm'
              }`}
            >
              {categoryLabels[cat].label}
            </button>
          ))}
        </div>

        {/* Achievement grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {categoryAchievements.map((def, i) => {
            const progress = achievements.get(def.id);
            const unlocked = progress?.unlocked ?? false;
            const IconComponent = iconMap[def.icon] || Star;

            return (
              <motion.div
                key={def.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <button
                  onClick={() => setSelectedId(def.id)}
                  className={`w-full p-4 rounded-2xl flex flex-col items-center text-center gap-2 transition-all ${
                    unlocked
                      ? theme === 'dark'
                        ? 'bg-white/[0.08] border border-white/10 hover:bg-white/[0.12]'
                        : 'bg-white border border-gray-200 hover:bg-gray-50 shadow-sm'
                      : theme === 'dark'
                        ? 'bg-white/[0.02] border border-white/[0.05]'
                        : 'bg-gray-100 border border-gray-200'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      unlocked
                        ? `bg-gradient-to-br ${categoryLabels[activeCategory].color} shadow-lg`
                        : theme === 'dark'
                          ? 'bg-white/5'
                          : 'bg-gray-200'
                    }`}
                  >
                    {unlocked ? (
                      <IconComponent className="text-white" size={24} />
                    ) : (
                      <IconComponent size={24} className={theme === 'dark' ? 'text-white/15' : 'text-gray-400'} />
                    )}
                  </div>
                  <div>
                    <div className={`text-xs font-semibold ${
                      unlocked
                        ? theme === 'dark' ? 'text-white' : 'text-gray-900'
                        : theme === 'dark' ? 'text-white/30' : 'text-gray-400'
                    }`}>
                      {def.name}
                    </div>
                    <div className={`text-[10px] mt-0.5 ${
                      unlocked
                        ? theme === 'dark' ? 'text-white/40' : 'text-gray-400'
                        : theme === 'dark' ? 'text-white/15' : 'text-gray-300'
                    }`}>
                      {def.description}
                    </div>
                  </div>
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Detail modal */}
        <AnimatePresence>
          {selectedId && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={() => setSelectedId(null)}
            >
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
              <motion.div
                initial={{ scale: 0.8, rotateY: -90 }}
                animate={{ scale: 1, rotateY: 0 }}
                exit={{ scale: 0.8, rotateY: 90 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                onClick={(e) => e.stopPropagation()}
                className={`relative z-10 w-full max-w-xs rounded-2xl p-6 text-center ${
                  theme === 'dark' ? 'bg-[#1a1f2e] border border-white/10' : 'bg-white border border-gray-200'
                } shadow-2xl`}
              >
                {(() => {
                  const def = ACHIEVEMENT_DEFINITIONS.find((a) => a.id === selectedId);
                  const progress = achievements.get(selectedId);
                  const unlocked = progress?.unlocked ?? false;
                  const IconComponent = iconMap[def?.icon || 'Star'] || Star;

                  return (
                    <>
                      <div
                        className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4 ${
                          unlocked
                            ? `bg-gradient-to-br ${categoryLabels[def?.category || 'skill'].color} shadow-lg`
                            : theme === 'dark' ? 'bg-white/5' : 'bg-gray-200'
                        }`}
                      >
                        <IconComponent size={32} className={unlocked ? 'text-white' : theme === 'dark' ? 'text-white/20' : 'text-gray-400'} />
                      </div>
                      <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                        {def?.name}
                      </h3>
                      <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
                        {def?.description}
                      </p>
                      <div className={`mt-3 text-xs rounded-xl p-3 ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                        <div className={theme === 'dark' ? 'text-white/40' : 'text-gray-400'}>达成条件</div>
                        <div className={`mt-1 ${theme === 'dark' ? 'text-white/70' : 'text-gray-600'}`}>
                          {def?.condition}
                        </div>
                      </div>
                      {unlocked && progress?.unlockedAt && (
                        <div className={`mt-2 text-xs ${theme === 'dark' ? 'text-white/30' : 'text-gray-400'}`}>
                          解锁于 {new Date(progress.unlockedAt).toLocaleDateString('zh-CN')}
                        </div>
                      )}
                      {!unlocked && (
                        <div className={`mt-2 text-xs ${theme === 'dark' ? 'text-white/30' : 'text-gray-400'}`}>
                          🔒 尚未解锁
                        </div>
                      )}
                    </>
                  );
                })()}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
