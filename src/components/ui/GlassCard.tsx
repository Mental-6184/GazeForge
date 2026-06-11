import { motion, type HTMLMotionProps } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';

interface GlassCardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  hoverable?: boolean;
  className?: string;
}

export default function GlassCard({
  children,
  hoverable = false,
  className = '',
  ...props
}: GlassCardProps) {
  const theme = useSettingsStore((s) => s.theme);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);

  const baseClass = theme === 'dark'
    ? 'bg-white/[0.07] border-white/[0.12] backdrop-blur-xl'
    : 'bg-white/80 border-gray-200/60 backdrop-blur-xl';

  return (
    <motion.div
      whileHover={
        hoverable && !reducedMotion
          ? { y: -4, boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }
          : {}
      }
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`
        ${baseClass}
        border rounded-2xl shadow-lg
        ${hoverable ? 'cursor-pointer' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </motion.div>
  );
}
