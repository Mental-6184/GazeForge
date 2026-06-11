import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Dumbbell, Play, Save, Trash2 } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { useProgressStore } from '../../stores/progressStore';
import { DEFAULT_PRESETS, MIN_BALLS, MAX_BALLS, MIN_SPEED, MAX_SPEED } from '../../config/constants';
import GlassCard from '../ui/GlassCard';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import type { DifficultyParams, TrainingPreset } from '../../types';
import { generateId } from '../../utils/math';

export default function FreeTrainPage() {
  const navigate = useNavigate();
  const theme = useSettingsStore((s) => s.theme);
  const presets = useProgressStore((s) => s.presets);
  const savePreset = useProgressStore((s) => s.savePreset);
  const removePreset = useProgressStore((s) => s.removePreset);

  const [params, setParams] = useState<DifficultyParams>(DEFAULT_PRESETS[1].difficulty);
  const [boundaryShape, setBoundaryShape] = useState<'rect' | 'circle' | 'triangle'>('rect');
  const [ballSize, setBallSize] = useState(22);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [presetName, setPresetName] = useState('');
  const previewRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  // Initialize default presets if none exist
  useEffect(() => {
    if (presets.length === 0) {
      DEFAULT_PRESETS.forEach((p) => savePreset(p));
    }
  }, [presets.length, savePreset]);

  // Preview animation
  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    canvas.width = canvas.parentElement?.clientWidth ?? 300;
    canvas.height = 200;

    interface PreviewBall { x: number; y: number; vx: number; vy: number; r: number; }
    const balls: PreviewBall[] = Array.from({ length: Math.min(params.totalBalls, 8) }, () => ({
      x: Math.random() * (canvas.width - 60) + 30,
      y: Math.random() * (canvas.height - 60) + 30,
      vx: (Math.random() - 0.5) * params.speedMax,
      vy: (Math.random() - 0.5) * params.speedMax,
      r: ballSize * 0.7,
    }));

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Grid dots
      const spacing = 20;
      ctx.fillStyle = theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)';
      for (let x = spacing; x < canvas.width; x += spacing) {
        for (let y = spacing; y < canvas.height; y += spacing) {
          ctx.beginPath();
          ctx.arc(x, y, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const ball of balls) {
        ball.x += ball.vx * 0.5;
        ball.y += ball.vy * 0.5;

        if (ball.x < ball.r || ball.x > canvas.width - ball.r) ball.vx *= -1;
        if (ball.y < ball.r || ball.y > canvas.height - ball.r) ball.vy *= -1;
        ball.x = Math.max(ball.r, Math.min(canvas.width - ball.r, ball.x));
        ball.y = Math.max(ball.r, Math.min(canvas.height - ball.r, ball.y));

        const grad = ctx.createRadialGradient(ball.x - ball.r * 0.3, ball.y - ball.r * 0.3, 0, ball.x, ball.y, ball.r);
        grad.addColorStop(0, theme === 'dark' ? '#EEF2F7' : '#E2E8F0');
        grad.addColorStop(1, theme === 'dark' ? '#B0BEC5' : '#94A3B8');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => cancelAnimationFrame(animRef.current);
  }, [params, ballSize, theme]);

  const updateParam = <K extends keyof DifficultyParams>(key: K, value: DifficultyParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const loadPreset = (preset: TrainingPreset) => {
    setParams(preset.difficulty);
    setBoundaryShape(preset.boundaryShape);
    setBallSize(preset.ballSize);
  };

  const handleSave = () => {
    if (!presetName.trim()) return;
    const preset: TrainingPreset = {
      id: generateId(),
      name: presetName.trim(),
      isDefault: false,
      difficulty: params,
      boundaryShape,
      ballSize,
      createdAt: Date.now(),
    };
    savePreset(preset);
    setShowSaveModal(false);
    setPresetName('');
  };

  const handleStart = () => {
    sessionStorage.setItem('freeTrainDifficulty', JSON.stringify(params));
    navigate('/game/free');
  };

  return (
    <div className={`min-h-screen pt-16 pb-8 px-4 ${theme === 'dark' ? 'bg-[#0B0E1A]' : 'bg-[#F4F6FB]'}`}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mt-8 mb-6"
        >
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center">
            <Dumbbell className="text-white" size={28} />
          </div>
          <h1 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>自由训练</h1>
          <p className={`mt-1 text-sm ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>自定义参数，专项提升</p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Parameters panel */}
          <div className="space-y-4">
            {/* Target settings */}
            <GlassCard className="p-5">
              <h3 className={`text-sm font-semibold mb-4 ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>目标设置</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>总球数</span>
                    <span className={`font-mono ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{params.totalBalls}</span>
                  </div>
                  <input
                    type="range"
                    min={MIN_BALLS}
                    max={MAX_BALLS}
                    value={params.totalBalls}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateParam('totalBalls', val);
                      if (params.targetBalls >= val) updateParam('targetBalls', val - 1);
                    }}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>目标球数</span>
                    <span className={`font-mono ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{params.targetBalls}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={params.totalBalls - 1}
                    value={params.targetBalls}
                    onChange={(e) => updateParam('targetBalls', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
            </GlassCard>

            {/* Motion settings */}
            <GlassCard className="p-5">
              <h3 className={`text-sm font-semibold mb-4 ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>运动设置</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>提示时间</span>
                    <span className={`font-mono ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{params.hintDuration}秒</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={5}
                    step={0.5}
                    value={params.hintDuration}
                    onChange={(e) => updateParam('hintDuration', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>运动时长</span>
                    <span className={`font-mono ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{params.motionDuration}秒</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={20}
                    step={1}
                    value={params.motionDuration}
                    onChange={(e) => updateParam('motionDuration', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>最低速度</span>
                      <span className={`font-mono ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{params.speedMin.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min={MIN_SPEED}
                      max={params.speedMax - 0.5}
                      step={0.5}
                      value={params.speedMin}
                      onChange={(e) => updateParam('speedMin', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>最高速度</span>
                      <span className={`font-mono ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{params.speedMax.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min={params.speedMin + 0.5}
                      max={MAX_SPEED}
                      step={0.5}
                      value={params.speedMax}
                      onChange={(e) => updateParam('speedMax', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-xs ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>碰撞变速</span>
                  <button
                    onClick={() => updateParam('collisionSpeedChange', !params.collisionSpeedChange)}
                    className={`w-10 h-5 rounded-full transition-colors ${
                      params.collisionSpeedChange ? 'bg-amber-400' : theme === 'dark' ? 'bg-white/20' : 'bg-gray-300'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                      params.collisionSpeedChange ? 'translate-x-5' : 'translate-x-0.5'
                    }`} />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-xs ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>随机加减速</span>
                  <button
                    onClick={() => updateParam('speedVariation', !params.speedVariation)}
                    className={`w-10 h-5 rounded-full transition-colors ${
                      params.speedVariation ? 'bg-amber-400' : theme === 'dark' ? 'bg-white/20' : 'bg-gray-300'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                      params.speedVariation ? 'translate-x-5' : 'translate-x-0.5'
                    }`} />
                  </button>
                </div>
              </div>
            </GlassCard>

            {/* Interference settings */}
            <GlassCard className="p-5">
              <h3 className={`text-sm font-semibold mb-4 ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>干扰设置</h3>
              <div className="flex gap-2">
                {[
                  { value: 'none', label: '无' },
                  { value: 'flicker', label: '变色闪烁' },
                  { value: 'identitySwap', label: '身份交换' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => updateParam('interference', opt.value as any)}
                    className={`flex-1 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                      params.interference === opt.value
                        ? 'bg-amber-400 text-white'
                        : theme === 'dark'
                          ? 'bg-white/5 text-white/50 hover:bg-white/10'
                          : 'bg-white text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Preview + presets */}
          <div className="space-y-4">
            <GlassCard className="p-5">
              <h3 className={`text-sm font-semibold mb-3 ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>实时预览</h3>
              <div className={`rounded-2xl overflow-hidden ${theme === 'dark' ? 'bg-black/20' : 'bg-gray-100'}`}>
                <canvas ref={previewRef} className="w-full" style={{ height: 200 }} />
              </div>
              <div className={`mt-3 text-xs ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}>
                {params.totalBalls}球 · 追{params.targetBalls}个目标 · 速度{params.speedMin.toFixed(1)}-{params.speedMax.toFixed(1)}
              </div>
            </GlassCard>

            {/* Presets */}
            <GlassCard className="p-5">
              <h3 className={`text-sm font-semibold mb-3 ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>预设方案</h3>
              <div className="space-y-2">
                {presets.map((preset) => (
                  <div
                    key={preset.id}
                    className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                      theme === 'dark' ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                    onClick={() => loadPreset(preset)}
                  >
                    <div>
                      <div className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                        {preset.name}
                      </div>
                      <div className={`text-xs ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}>
                        {preset.difficulty.totalBalls}球追{preset.difficulty.targetBalls}
                      </div>
                    </div>
                    {!preset.isDefault && (
                      <button
                        onClick={(e) => { e.stopPropagation(); removePreset(preset.id); }}
                        className="p-1.5 text-red-400 hover:bg-red-400/10 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </GlassCard>

            {/* Action buttons */}
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowSaveModal(true)} className="flex-1">
                <Save size={16} />
                保存预设
              </Button>
              <Button onClick={handleStart} className="flex-1" glow>
                <Play size={16} />
                开始训练
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Save preset modal */}
      <Modal isOpen={showSaveModal} onClose={() => setShowSaveModal(false)} title="保存预设">
        <div className="space-y-4">
          <input
            type="text"
            placeholder="输入预设名称"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            maxLength={20}
            className={`w-full px-4 py-3 rounded-xl border outline-none ${
              theme === 'dark'
                ? 'bg-white/5 border-white/10 text-white placeholder:text-white/30'
                : 'bg-gray-50 border-gray-200 text-gray-900 placeholder:text-gray-400'
            }`}
          />
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setShowSaveModal(false)} className="flex-1">
              取消
            </Button>
            <Button onClick={handleSave} disabled={!presetName.trim()} className="flex-1">
              保存
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
