import { useCallback, useEffect } from 'react';
import { useSettingsStore } from '../stores/settingsStore';

// Simple audio manager using Web Audio API (no external lib needed for basic sounds)
class AudioManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.7;

  init() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  setVolume(volume: number) {
    this.volume = volume;
  }

  playTone(frequency: number, duration: number, type: OscillatorType = 'sine', fadeOut = true) {
    if (!this.enabled || !this.ctx) return;
    this.init();

    const oscillator = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, this.ctx.currentTime);

    gainNode.gain.setValueAtTime(this.volume * 0.3, this.ctx.currentTime);
    if (fadeOut) {
      gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    }

    oscillator.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    oscillator.start(this.ctx.currentTime);
    oscillator.stop(this.ctx.currentTime + duration);
  }

  playHint() {
    // Soft bell sound
    this.playTone(880, 0.3, 'sine');
    setTimeout(() => this.playTone(1100, 0.2, 'sine'), 100);
  }

  playSelect() {
    this.playTone(600, 0.1, 'triangle');
  }

  playDeselect() {
    this.playTone(400, 0.1, 'triangle');
  }

  playCorrect() {
    this.playTone(523, 0.15, 'sine');
    setTimeout(() => this.playTone(659, 0.15, 'sine'), 100);
    setTimeout(() => this.playTone(784, 0.2, 'sine'), 200);
  }

  playWrong() {
    this.playTone(300, 0.15, 'sawtooth');
    setTimeout(() => this.playTone(250, 0.2, 'sawtooth'), 100);
  }

  playConfirm() {
    this.playTone(440, 0.1, 'triangle');
    setTimeout(() => this.playTone(660, 0.15, 'triangle'), 80);
  }

  playPhaseChange() {
    this.playTone(700, 0.15, 'sine');
  }

  playComplete() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.25, 'sine'), i * 120);
    });
  }

  playCountdown() {
    this.playTone(500, 0.08, 'square');
  }
}

const audioManager = new AudioManager();

export function useAudio() {
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const volume = useSettingsStore((s) => s.volume);

  useEffect(() => {
    audioManager.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    audioManager.setVolume(volume);
  }, [volume]);

  const initAudio = useCallback(() => {
    audioManager.init();
  }, []);

  return {
    initAudio,
    playHint: useCallback(() => audioManager.playHint(), []),
    playSelect: useCallback(() => audioManager.playSelect(), []),
    playDeselect: useCallback(() => audioManager.playDeselect(), []),
    playCorrect: useCallback(() => audioManager.playCorrect(), []),
    playWrong: useCallback(() => audioManager.playWrong(), []),
    playConfirm: useCallback(() => audioManager.playConfirm(), []),
    playPhaseChange: useCallback(() => audioManager.playPhaseChange(), []),
    playComplete: useCallback(() => audioManager.playComplete(), []),
    playCountdown: useCallback(() => audioManager.playCountdown(), []),
  };
}
