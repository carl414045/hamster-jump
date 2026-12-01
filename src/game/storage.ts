/**
 * ============================================================================
 * 本機儲存工具（安全封裝 localStorage，無痕模式不報錯）
 * ============================================================================
 */

import { CharacterId, CONFIG } from './config';

function safeGetItem(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(key, value);
  } catch {
    // 無痕模式或配額限制時靜默略過，確保遊戲照常運作
  }
}

export function loadHighScore(): number {
  const raw = safeGetItem(CONFIG.STORAGE_KEYS.HIGH_SCORE);
  if (!raw) return 0;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function saveHighScore(score: number): void {
  safeSetItem(CONFIG.STORAGE_KEYS.HIGH_SCORE, String(Math.max(0, Math.floor(score))));
}

export function loadSelectedCharacter(): CharacterId {
  const raw = safeGetItem(CONFIG.STORAGE_KEYS.CHARACTER);
  if (raw && CONFIG.CHARACTERS.some((c) => c.id === raw)) {
    return raw as CharacterId;
  }
  return CONFIG.DEFAULT_CHARACTER_ID;
}

export function saveSelectedCharacter(id: CharacterId): void {
  safeSetItem(CONFIG.STORAGE_KEYS.CHARACTER, id);
}

export function loadMuted(): boolean {
  return safeGetItem(CONFIG.STORAGE_KEYS.MUTED) === '1';
}

export function saveMuted(muted: boolean): void {
  safeSetItem(CONFIG.STORAGE_KEYS.MUTED, muted ? '1' : '0');
}
