import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Gamepad2, ClipboardCheck, Dumbbell, Trophy, Star } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { useProgressStore } from '../../stores/progressStore';
import GlassCard from '../ui/GlassCard';
import { useEffect, useRef } from 'react';

const menuItems = [
  {
    label: '闯关模式',
    description: '6大章节，66个关卡',
    icon: Gamepad2,
    path: '/levels',
    gradient: 'from-amber-400 to-orange-500',
  },
  {
    label: '专注力测试',
    description: '科学评估你的注意力',
    icon: ClipboardCheck,
    path: '/test-guide',
    gradient: 'from-blue-400 to-indigo-500',
  },
  {
    label: '自由训练',
    description: '自定义参数，专项训练',
    icon: Dumbbell,
    path: '/free-train',
    gradient: 'from-emerald-400 to-teal-500',
  },
  {
    label: '成就殿堂',
    description: '查看你的成就与徽章',
    icon: Trophy,
    path: '/achievements',
    gradient: 'from-purple-400 to-pink-500',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const theme = useSettingsStore((s) => s.theme);
  const totalStars = useProgressStore((s) => s.totalStars);
  const achievements = useProgressStore((s) => s.achievements);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Starfield background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    interface Star {
      x: number; y: number; size: number; speed: number; alpha: number;
    }
    const stars: Star[] = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 2 + 0.5,
      speed: Math.random() * 0.3 + 0.1,
      alpha: Math.random() * 0.5 + 0.2,
    }));

    let animId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const star of stars) {
        star.y += star.speed;
        star.alpha = 0.2 + Math.sin(Date.now() * 0.001 + star.x) * 0.3;
        if (star.y > canvas.height) {
          star.y = 0;
          star.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
        ctx.fill();
      }

      // Aurora effect
      const time = Date.now() * 0.0005;
      for (let i = 0; i < 3; i++) {
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        const hue = (time * 50 + i * 60) % 360;
        gradient.addColorStop(0, `hsla(${hue}, 70%, 50%, 0)`);
        gradient.addColorStop(0.5, `hsla(${hue}, 70%, 50%, 0.03)`);
        gradient.addColorStop(1, `hsla(${hue}, 70%, 50%, 0)`);

        ctx.fillStyle = gradient;
        const y = canvas.height * 0.3 + Math.sin(time + i) * 100;
        ctx.fillRect(0, y - 50, canvas.width, 100);
      }

      animId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const unlockedAchievements = Array.from(achievements.values()).filter((a) => a.unlocked).length;

  return (
    <div className={`min-h-screen relative overflow-hidden ${theme === 'dark' ? 'bg-[#0B0E1A]' : 'bg-[#F4F6FB]'}`}>
      {/* Starfield canvas */}
      {theme === 'dark' && (
        <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }} />
      )}

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 pt-16 pb-8">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="text-center mb-12"
        >
          <h1 className={`text-4xl md:text-5xl lg:text-6xl font-bold mb-3 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            <span className="inline-block">注意力</span>
            <span className="inline-block relative">
              <span className="bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
                追踪
              </span>
              <motion.span
                className="absolute -inset-2 rounded-full bg-amber-400/10"
                animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.1, 0.3] }}
                transition={{ duration: 3, repeat: Infinity }}
              />
            </span>
            <span className="inline-block">大师</span>
          </h1>
          <p className={`text-base md:text-lg ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
            科学训练 · 视觉追踪 · 专注提升
          </p>
        </motion.div>

        {/* Menu grid */}
        <div className="grid grid-cols-2 gap-4 md:gap-6 max-w-xl w-full mb-8">
          {menuItems.map((item, i) => (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.5 }}
            >
              <GlassCard
                hoverable
                onClick={() => navigate(item.path)}
                className="p-5 md:p-6 flex flex-col items-center text-center gap-3"
              >
                <div className={`w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gradient-to-br ${item.gradient} flex items-center justify-center shadow-lg`}>
                  <item.icon className="text-white" size={28} />
                </div>
                <div>
                  <h3 className={`font-semibold text-sm md:text-base ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {item.label}
                  </h3>
                  <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}>
                    {item.description}
                  </p>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className={`flex items-center gap-6 text-sm ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}
        >
          <div className="flex items-center gap-1.5">
            <Star size={14} className="text-amber-400" />
            <span>{totalStars} 星星</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Trophy size={14} className="text-purple-400" />
            <span>{unlockedAchievements} 成就</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
