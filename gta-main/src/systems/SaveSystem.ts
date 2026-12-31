import type { GameSettings, SaveData } from '../types';

const SAVE_KEY = 'beninlife_kandi_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 'balanced',
  volume: 0.7,
  muted: false,
  cameraSensitivity: 1.0,
  invertY: false,
  touchControls: typeof window !== 'undefined' && ('ontouchstart' in window || window.innerWidth < 860),
  weatherMode: 'auto',
};

export class SaveSystem {
  public hasSave(): boolean {
    try {
      return Boolean(window.localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  public save(data: SaveData): boolean {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  public load(): SaveData | null {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      if (!parsed || typeof parsed.money !== 'number') return null;
      return {
        ...parsed,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      };
    } catch {
      return null;
    }
  }

  public clear(): void {
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
  }
}
