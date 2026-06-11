import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppSettings, ThemeMode, ColorBlindMode } from '../types';

interface SettingsState extends AppSettings {
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setColorBlindMode: (mode: ColorBlindMode) => void;
  setReducedMotion: (reduced: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setVolume: (volume: number) => void;
  setHapticEnabled: (enabled: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      colorBlindMode: 'none',
      reducedMotion: false,
      soundEnabled: true,
      volume: 0.7,
      hapticEnabled: true,

      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
      setColorBlindMode: (colorBlindMode) => set({ colorBlindMode }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setVolume: (volume) => set({ volume }),
      setHapticEnabled: (hapticEnabled) => set({ hapticEnabled }),
    }),
    { name: 'gaze-forge-settings' }
  )
);
