import { motion, type HTMLMotionProps } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  glow?: boolean;
}

const variants = {
  primary: 'bg-gradient-to-r from-amber-400 to-orange-500 text-white font-semibold shadow-lg shadow-amber-500/25',
  secondary: 'bg-white/10 text-white border border-white/20 backdrop-blur-sm hover:bg-white/20',
  ghost: 'bg-transparent text-white/70 hover:text-white hover:bg-white/5',
  danger: 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30',
};

const sizes = {
  sm: 'px-3 py-1.5 text-sm rounded-lg',
  md: 'px-5 py-2.5 text-base rounded-xl',
  lg: 'px-8 py-3.5 text-lg rounded-2xl',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  children,
  glow = false,
  className = '',
  ...props
}: ButtonProps) {
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);

  return (
    <motion.button
      whileHover={reducedMotion ? {} : { scale: 1.02 }}
      whileTap={reducedMotion ? {} : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={`
        relative inline-flex items-center justify-center gap-2
        transition-colors duration-200 cursor-pointer
        disabled:opacity-40 disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${glow ? 'ring-2 ring-amber-400/50 ring-offset-2 ring-offset-transparent' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </motion.button>
  );
}
