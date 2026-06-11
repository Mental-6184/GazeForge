import type { ThemeMode } from '../types';

export const colors = {
  dark: {
    bg: '#0B0E1A',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
    primary: '#FFB347',
    primaryGradient: ['#FFB347', '#FF8C00'],
    accent: '#5B8DEF',
    success: '#2ED8A3',
    error: '#FF6B6B',
    ballDefault: '#D9E2EC',
    ballHint: '#FFD166',
    ballGlow: 'rgba(255,209,102,0.6)',
    textPrimary: '#F4F6FB',
    textSecondary: '#A0AEC0',
    textMuted: '#6B7280',
    surface: 'rgba(255,255,255,0.05)',
    overlay: 'rgba(0,0,0,0.6)',
  },
  light: {
    bg: '#F4F6FB',
    card: 'rgba(255,255,255,0.85)',
    cardBorder: 'rgba(0,0,0,0.08)',
    primary: '#F59E0B',
    primaryGradient: ['#F59E0B', '#D97706'],
    accent: '#4A90E2',
    success: '#10B981',
    error: '#EF4444',
    ballDefault: '#CBD5E1',
    ballHint: '#FBBF24',
    ballGlow: 'rgba(251,191,36,0.5)',
    textPrimary: '#1F2937',
    textSecondary: '#4B5563',
    textMuted: '#9CA3AF',
    surface: 'rgba(0,0,0,0.03)',
    overlay: 'rgba(0,0,0,0.3)',
  },
} as const;

export function getThemeColors(mode: ThemeMode) {
  return colors[mode];
}

// Color-blind friendly alternatives
export const colorBlindOverrides = {
  ballHint: '#00E5FF',     // bright cyan
  ballHintShape: 'star' as const,
  error: '#FF6B6B',
  errorPattern: 'stripe' as const,
};
