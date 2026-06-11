import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ClipboardCheck, Timer, Eye, Brain, Shield, Play } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import GlassCard from '../ui/GlassCard';
import Button from '../ui/Button';

export default function TestGuidePage() {
  const navigate = useNavigate();
  const theme = useSettingsStore((s) => s.theme);
  const [calibrating, setCalibrating] = useState(false);
  const [calibrationDone, setCalibrationDone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Breathing circle calibration
  useEffect(() => {
    if (!calibrating || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    canvas.width = 300;
    canvas.height = 300;

    let startTime = Date.now();
    let animId: number;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / 3000, 1); // 3 second calibration

      ctx.clearRect(0, 0, 300, 300);

      const cx = 150;
      const cy = 150;
      const maxRadius = 60;
      const minRadius = 20;
      const breathe = Math.sin(elapsed * 0.003) * 0.5 + 0.5;
      const radius = minRadius + (maxRadius - minRadius) * breathe;

      // Glow
      const glowGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius + 30);
      glowGrad.addColorStop(0, 'rgba(91, 141, 239, 0.3)');
      glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 30, 0, Math.PI * 2);
      ctx.fill();

      // Ring
      ctx.strokeStyle = '#5B8DEF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2 * progress);
      ctx.stroke();

      // Center dot
      ctx.fillStyle = '#5B8DEF';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();

      // Progress ring
      ctx.strokeStyle = 'rgba(91, 141, 239, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#5B8DEF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();

      if (progress >= 1) {
        setCalibrating(false);
        setCalibrationDone(true);
        return;
      }

      animId = requestAnimationFrame(animate);
    };
    animate();

    return () => cancelAnimationFrame(animId);
  }, [calibrating]);

  const handleStart = () => {
    if (calibrationDone) {
      navigate('/test-play');
    } else {
      setCalibrating(true);
    }
  };

  const blocks = [
    { icon: Eye, label: '基准追踪容量', desc: '6球追3球，低速无干扰', color: 'from-green-400 to-emerald-500' },
    { icon: Timer, label: '动态追踪稳定性', desc: '6球追3球，高速碰撞变速', color: 'from-cyan-400 to-blue-500' },
    { icon: Brain, label: '注意力广度', desc: '8球追4球，中速', color: 'from-violet-400 to-purple-500' },
    { icon: Shield, label: '抗干扰能力', desc: '6球追3球，含闪烁与身份交换', color: 'from-orange-400 to-amber-500' },
  ];

  return (
    <div className={`min-h-screen pt-16 pb-8 px-4 ${theme === 'dark' ? 'bg-[#0B0E1A]' : 'bg-[#F4F6FB]'}`}>
      <div className="max-w-lg mx-auto">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mt-8 mb-8"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center">
            <ClipboardCheck className="text-white" size={32} />
          </div>
          <h1 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            专注力测试
          </h1>
          <p className={`mt-2 text-sm ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
            标准化评估流程，约需6分钟
          </p>
        </motion.div>

        {/* Calibration */}
        {calibrating && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center mb-8"
          >
            <canvas ref={canvasRef} className="mb-4" />
            <p className={`text-sm ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
              请盯住中央光圈，保持专注...
            </p>
          </motion.div>
        )}

        {/* Test blocks */}
        {!calibrating && (
          <div className="space-y-3 mb-8">
            {blocks.map((block, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <GlassCard className="p-4 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${block.color} flex items-center justify-center flex-shrink-0`}>
                    <block.icon className="text-white" size={20} />
                  </div>
                  <div>
                    <div className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      区块 {i + 1}：{block.label}
                    </div>
                    <div className={`text-xs ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}>
                      {block.desc}
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </div>
        )}

        {/* Note */}
        {!calibrating && (
          <GlassCard className="p-4 mb-6">
            <p className={`text-xs ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}>
              💡 测试期间请保持安静环境，禁用道具。测试将根据你的表现生成综合注意力报告。
            </p>
          </GlassCard>
        )}

        {/* Start button */}
        <Button onClick={handleStart} size="lg" className="w-full" glow>
          <Play size={18} />
          {calibrating ? '校准中...' : calibrationDone ? '开始测试' : '开始校准'}
        </Button>
      </div>
    </div>
  );
}
