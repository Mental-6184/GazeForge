import { Moon, Sun, Volume2, VolumeX, ArrowLeft } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSettingsStore } from '../../stores/settingsStore';
import { useProgressStore } from '../../stores/progressStore';
import { motion } from 'framer-motion';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme, soundEnabled, setSoundEnabled } = useSettingsStore();
  const totalStars = useProgressStore((s) => s.totalStars);
  const isHome = location.pathname === '/';

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={`
        fixed top-0 left-0 right-0 z-40
        flex items-center justify-between px-4 md:px-6 py-3
        ${theme === 'dark'
          ? 'bg-[#0B0E1A]/80 border-white/5'
          : 'bg-[#F4F6FB]/80 border-gray-200/50'
        }
        backdrop-blur-xl border-b
      `}
    >
      {/* Left */}
      <div className="flex items-center gap-3">
        {!isHome && (
          <button
            onClick={() => navigate(-1)}
            className={`p-2 rounded-xl transition-colors ${
              theme === 'dark'
                ? 'text-white/70 hover:text-white hover:bg-white/10'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <ArrowLeft size={20} />
          </button>
        )}
        {isHome && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <span className="text-sm font-bold text-white">注</span>
            </div>
            <span className={`font-semibold hidden sm:block ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              注意力追踪大师
            </span>
          </div>
        )}
      </div>

      {/* Stars */}
      <div className="flex items-center gap-1">
        <span className="text-amber-400">★</span>
        <span className={`font-mono text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          {totalStars}
        </span>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className={`p-2 rounded-xl transition-colors ${
            theme === 'dark'
              ? 'text-white/50 hover:text-white hover:bg-white/10'
              : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
          }`}
        >
          {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button
          onClick={toggleTheme}
          className={`p-2 rounded-xl transition-colors ${
            theme === 'dark'
              ? 'text-white/50 hover:text-white hover:bg-white/10'
              : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
          }`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </motion.header>
  );
}
