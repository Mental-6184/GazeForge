import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import { useProgressStore } from '../../stores/progressStore';
import GlassCard from '../ui/GlassCard';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import type { TestReport } from '../../types';
import { Home } from 'lucide-react';
import Button from '../ui/Button';
import { useNavigate } from 'react-router-dom';

interface Props {
  report?: TestReport;
}

export default function TestReportPage({ report: propReport }: Props) {
  const theme = useSettingsStore((s) => s.theme);
  const testReports = useProgressStore((s) => s.testReports);
  const navigate = useNavigate();

  const report = propReport ?? testReports[0];

  if (!report) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${theme === 'dark' ? 'bg-[#0B0E1A]' : 'bg-[#F4F6FB]'}`}>
        <GlassCard className="p-8 text-center">
          <p className={theme === 'dark' ? 'text-white/50' : 'text-gray-500'}>暂无测试报告</p>
          <Button onClick={() => navigate('/test-guide')} className="mt-4">开始测试</Button>
        </GlassCard>
      </div>
    );
  }

  const radarData = [
    { dimension: '追踪精度', value: report.trackingAccuracy, fullMark: 100 },
    { dimension: '动态稳定', value: report.dynamicStability, fullMark: 100 },
    { dimension: '注意广度', value: report.attentionBreadth, fullMark: 100 },
    { dimension: '抗干扰', value: report.antiInterference, fullMark: 100 },
  ];

  const lineData = report.reactionTimeCurve.map((time, i) => ({
    round: i + 1,
    time: Math.round(time),
  }));

  // Score ring
  const scoreColor =
    report.overallScore >= 80 ? '#10B981' :
    report.overallScore >= 60 ? '#F59E0B' : '#EF4444';

  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference * (1 - report.overallScore / 100);

  return (
    <div className={`min-h-screen pt-16 pb-8 px-4 ${theme === 'dark' ? 'bg-[#0B0E1A]' : 'bg-[#F4F6FB]'}`}>
      <div className="max-w-2xl mx-auto">
        {/* Score ring */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center mt-8 mb-8"
        >
          <div className="relative w-40 h-40">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" fill="none" stroke={theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} strokeWidth="8" />
              <motion.circle
                cx="60" cy="60" r="54"
                fill="none"
                stroke={scoreColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.5, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className={`text-3xl font-bold font-mono ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}
              >
                {report.overallScore}
              </motion.span>
              <span className={`text-xs ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}>综合指数</span>
            </div>
          </div>
          <p className={`mt-3 text-sm ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
            {new Date(report.timestamp).toLocaleDateString('zh-CN')}
          </p>
        </motion.div>

        {/* Radar chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <GlassCard className="p-5 mb-4">
            <h3 className={`text-sm font-semibold mb-3 ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>分项能力</h3>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={radarData}>
                <PolarGrid stroke={theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'} />
                <PolarAngleAxis
                  dataKey="dimension"
                  tick={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)', fontSize: 12 }}
                />
                <Radar
                  dataKey="value"
                  stroke="#5B8DEF"
                  fill="#5B8DEF"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </GlassCard>
        </motion.div>

        {/* Individual scores */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {[
              { label: '追踪精度', value: report.trackingAccuracy, color: 'from-green-400 to-emerald-500' },
              { label: '动态稳定', value: report.dynamicStability, color: 'from-cyan-400 to-blue-500' },
              { label: '注意广度', value: report.attentionBreadth, color: 'from-violet-400 to-purple-500' },
              { label: '抗干扰', value: report.antiInterference, color: 'from-orange-400 to-amber-500' },
            ].map((item) => (
              <GlassCard key={item.label} className="p-4">
                <div className={`text-xs ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>{item.label}</div>
                <div className={`text-2xl font-bold font-mono mt-1 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {item.value}
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full bg-gradient-to-r ${item.color}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${item.value}%` }}
                    transition={{ duration: 1, delay: 0.5 }}
                  />
                </div>
              </GlassCard>
            ))}
          </div>
        </motion.div>

        {/* Reaction time chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <GlassCard className="p-5 mb-4">
            <h3 className={`text-sm font-semibold mb-3 ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>
              反应时间 (ms)
            </h3>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={lineData}>
                <XAxis
                  dataKey="round"
                  tick={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)', fontSize: 11 }}
                  axisLine={{ stroke: theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}
                />
                <YAxis
                  tick={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)', fontSize: 11 }}
                  axisLine={{ stroke: theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}
                />
                <Tooltip
                  contentStyle={{
                    background: theme === 'dark' ? '#1a1f2e' : '#fff',
                    border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                    borderRadius: 12,
                    fontSize: 12,
                    color: theme === 'dark' ? '#fff' : '#333',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="time"
                  stroke="#5B8DEF"
                  strokeWidth={2}
                  dot={{ fill: '#5B8DEF', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
            <div className={`text-xs mt-2 ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}>
              平均反应时间: {Math.round(report.avgReactionTime)}ms
            </div>
          </GlassCard>
        </motion.div>

        {/* Suggestions */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <GlassCard className="p-5 mb-6">
            <h3 className={`text-sm font-semibold mb-3 ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>改善建议</h3>
            <div className="space-y-2 text-sm">
              {report.trackingAccuracy < 70 && (
                <p className={theme === 'dark' ? 'text-white/60' : 'text-gray-600'}>
                  🎯 追踪精度有待提升，建议从低速关卡开始练习，逐步提高难度。
                </p>
              )}
              {report.dynamicStability < 70 && (
                <p className={theme === 'dark' ? 'text-white/60' : 'text-gray-600'}>
                  🏃 动态稳定性不足，建议多做高速碰撞场景的专项训练。
                </p>
              )}
              {report.attentionBreadth < 70 && (
                <p className={theme === 'dark' ? 'text-white/60' : 'text-gray-600'}>
                  🧠 注意力广度需要扩展，尝试增加目标球数进行训练。
                </p>
              )}
              {report.antiInterference < 70 && (
                <p className={theme === 'dark' ? 'text-white/60' : 'text-gray-600'}>
                  🛡️ 抗干扰能力较弱，建议使用自由训练中的干扰模式进行针对性练习。
                </p>
              )}
              {report.overallScore >= 80 && (
                <p className={theme === 'dark' ? 'text-white/60' : 'text-gray-600'}>
                  ⭐ 表现优秀！可以挑战更高难度的关卡和Boss挑战。
                </p>
              )}
            </div>
          </GlassCard>
        </motion.div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => navigate('/')} className="flex-1">
            <Home size={16} />
            返回首页
          </Button>
        </div>
      </div>
    </div>
  );
}
