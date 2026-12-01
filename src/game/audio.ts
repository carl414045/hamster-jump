/**
 * ============================================================================
 * 音效模組（Web Audio API 即時合成，無任何外部音檔）
 * ============================================================================
 * 1. AudioContext 僅於玩家首次互動（點擊「開始遊戲」或操作）時建立與 resume。
 * 2. 若 AudioContext 被系統暫停（來電、背景切換），下次點擊自動 resume。
 * 3. 金幣音效：方波 988Hz (60ms) -> 1319Hz (240ms)，快速起音後指數衰減。
 */

import { CONFIG } from './config';
import { loadMuted, saveMuted } from './storage';

type AudioContextCtor = typeof AudioContext;

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = loadMuted();

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    saveMuted(muted);
  }

  public toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * 必須在玩家手勢事件中呼叫，以通過行動瀏覽器自動播放限制。
   */
  public unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx: AudioContextCtor | undefined =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: AudioContextCtor })
            .webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {
          // 忽略瀏覽器未授權前的 resume 錯誤
        });
      }
    } catch {
      // 不支援 Web Audio API 時靜默退化
    }
  }

  /**
   * 播放金幣得分音效：
   * 方波，先 988Hz 持續 60ms，緊接著 1319Hz 持續 240ms，
   * 快速起音後指數衰減，總長約 0.3 秒，音量適中不刺耳。
   */
  public playCoin(): void {
    if (this.muted || !this.ctx) return;

    try {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }

      const now = this.ctx.currentTime;
      const { COIN_FREQ_1, COIN_DUR_1, COIN_FREQ_2, COIN_DUR_2, COIN_GAIN } =
        CONFIG.AUDIO;
      const totalDur = COIN_DUR_1 + COIN_DUR_2;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(COIN_FREQ_1, now);
      osc.frequency.setValueAtTime(COIN_FREQ_2, now + COIN_DUR_1);

      // 快速起音（5ms）後平滑指數衰減，避免爆音與刺耳感
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(COIN_GAIN, now + 0.005);
      gain.gain.setValueAtTime(COIN_GAIN * 0.9, now + COIN_DUR_1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + totalDur + 0.01);
    } catch {
      // 忽略播放異常
    }
  }
}

export const soundManager = new SoundManager();
