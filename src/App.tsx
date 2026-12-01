/**
 * ============================================================================
 * 動物奔跑 — 主應用程式與像素風 UI 疊層
 * ============================================================================
 * 分區說明：
 *   - 偵錯模式判斷（?sprites 進入精靈總覽頁）
 *   - 安全區域與視口尺寸監聽（100dvh、resize、orientationchange）
 *   - 背景切換自動暫停（visibilitychange）
 *   - 觸控防誤觸與輸入隔離（pointerdown 跳躍、所有 UI 按鈕 stopPropagation）
 *   - 六狀態像素風 UI（START / PLAYING / PAUSED / COUNTDOWN / CONFIRM_RESTART / GAME_OVER）
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CharacterRunPreview,
  MiniSpritePreview,
  PauseIcon,
  PixelCheckIcon,
  RestartIcon,
  SoundOffIcon,
  SoundOnIcon,
} from './components/PixelIcons';
import { SpriteDebugView } from './components/SpriteDebugView';
import { soundManager } from './game/audio';
import { CharacterId, CONFIG, GameState } from './game/config';
import { EngineUISnapshot, GameEngine, SafeAreaInsets } from './game/engine';
import {
  loadHighScore,
  loadSelectedCharacter,
  saveSelectedCharacter,
} from './game/storage';

/**
 * 透過暫時 DOM 探針量測 CSS env(safe-area-inset-*) 實際像素值
 */
function measureSafeAreaInsets(): SafeAreaInsets {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { top: 0, right: 0, bottom: 0, left: 0 };
  }
  const probe = document.createElement('div');
  probe.style.position = 'fixed';
  probe.style.top = '0';
  probe.style.left = '0';
  probe.style.visibility = 'hidden';
  probe.style.pointerEvents = 'none';
  probe.style.paddingTop = 'env(safe-area-inset-top, 0px)';
  probe.style.paddingRight = 'env(safe-area-inset-right, 0px)';
  probe.style.paddingBottom = 'env(safe-area-inset-bottom, 0px)';
  probe.style.paddingLeft = 'env(safe-area-inset-left, 0px)';
  document.body.appendChild(probe);
  const cs = window.getComputedStyle(probe);
  const insets: SafeAreaInsets = {
    top: Number.parseFloat(cs.paddingTop) || 0,
    right: Number.parseFloat(cs.paddingRight) || 0,
    bottom: Number.parseFloat(cs.paddingBottom) || 0,
    left: Number.parseFloat(cs.paddingLeft) || 0,
  };
  document.body.removeChild(probe);
  return insets;
}

export default function App() {
  // 偵錯模式：網址含 ?sprites 時僅顯示精靈總覽頁
  const isSpritesDebugMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).has('sprites');
  }, []);

  if (isSpritesDebugMode) {
    return <SpriteDebugView />;
  }

  return <AnimalRunGame />;
}

function AnimalRunGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [selectedChar, setSelectedChar] = useState<CharacterId>(() =>
    loadSelectedCharacter()
  );
  const [muted, setMuted] = useState<boolean>(() => soundManager.isMuted());
  const [snapshot, setSnapshot] = useState<EngineUISnapshot>(() => ({
    state: GameState.START,
    score: 0,
    highScore: loadHighScore(),
    countdownValue: CONFIG.COUNTDOWN_SECONDS,
    characterId: loadSelectedCharacter(),
  }));

  // Game Over 按鈕延遲 0.5 秒才可點擊，避免連點誤觸
  const [gameOverLocked, setGameOverLocked] = useState<boolean>(false);

  useEffect(() => {
    if (snapshot.state === GameState.GAME_OVER) {
      setGameOverLocked(true);
      const timer = window.setTimeout(() => {
        setGameOverLocked(false);
      }, CONFIG.GAME_OVER_LOCK_MS);
      return () => window.clearTimeout(timer);
    }
    setGameOverLocked(false);
    return undefined;
  }, [snapshot.state]);

  // 初始化 Canvas 遊戲引擎、監聽 resize / orientationchange / visibilitychange
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const initialChar = loadSelectedCharacter();
    const engine = new GameEngine(canvas, initialChar, (nextSnap) => {
      setSnapshot(nextSnap);
    });
    engineRef.current = engine;

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const insets = measureSafeAreaInsets();
      engine.resize(rect.width, rect.height, insets);
    };

    handleResize();
    engine.startLoop();

    let orientTimer: number | null = null;
    const handleOrientation = () => {
      handleResize();
      // 行動瀏覽器旋轉後網址列伸縮可能延遲一幀，再補算一次
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      orientTimer = window.setTimeout(handleResize, 180);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        engine.pause();
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientation);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 鍵盤輔助（方便桌面檢視測試，不影響手機觸控）
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        if (engine.getState() === GameState.PLAYING) {
          e.preventDefault();
          engine.handleJumpInput();
        }
      } else if (e.code === 'Escape') {
        if (engine.getState() === GameState.PLAYING) {
          engine.pause();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientation);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('keydown', handleKeyDown);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // 對遊戲區 touch 事件 preventDefault（防止下拉重整、雙擊放大與滾動），但略過按鈕元素
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const preventTouch = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, [data-ui-control="true"]')) {
        return;
      }
      e.preventDefault();
    };

    container.addEventListener('touchstart', preventTouch, { passive: false });
    container.addEventListener('touchmove', preventTouch, { passive: false });

    return () => {
      container.removeEventListener('touchstart', preventTouch);
      container.removeEventListener('touchmove', preventTouch);
    };
  }, []);

  /* --------------------------------------------------------------------------
   * 輸入處理：全畫面 pointerdown 觸碰瞬間跳躍，嚴格排除所有按鈕與選單
   * ------------------------------------------------------------------------*/
  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, [data-ui-control="true"]')) {
        return;
      }
      if (snapshot.state === GameState.PLAYING) {
        engineRef.current?.handleJumpInput();
      }
    },
    [snapshot.state]
  );

  const stopUiEvent = useCallback((e: React.SyntheticEvent) => {
    e.stopPropagation();
  }, []);

  /* --------------------------------------------------------------------------
   * UI 控制事件處理
   * ------------------------------------------------------------------------*/
  const handleSelectCharacter = useCallback((id: CharacterId) => {
    setSelectedChar(id);
    saveSelectedCharacter(id);
    engineRef.current?.setCharacter(id);
  }, []);

  const handleStartGame = useCallback(() => {
    // 在玩家第一次點擊「開始遊戲」時建立並 resume AudioContext
    soundManager.unlock();
    engineRef.current?.startNewGame();
  }, []);

  const handleToggleMute = useCallback(() => {
    soundManager.unlock();
    const nextMuted = soundManager.toggleMuted();
    setMuted(nextMuted);
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pause();
  }, []);

  const handleRequestRestart = useCallback(() => {
    engineRef.current?.requestRestartConfirm();
  }, []);

  const handleResume = useCallback(() => {
    soundManager.unlock();
    engineRef.current?.resumeWithCountdown();
  }, []);

  const handleCancelRestart = useCallback(() => {
    engineRef.current?.cancelRestartConfirm();
  }, []);

  const handleConfirmRestart = useCallback(() => {
    soundManager.unlock();
    engineRef.current?.confirmRestart();
  }, []);

  const handlePlayAgain = useCallback(() => {
    if (gameOverLocked) return;
    soundManager.unlock();
    engineRef.current?.startNewGame();
  }, [gameOverLocked]);

  const handleChangeCharacter = useCallback(() => {
    if (gameOverLocked) return;
    engineRef.current?.returnToStart();
  }, [gameOverLocked]);

  const showTopRightControls =
    snapshot.state === GameState.PLAYING ||
    snapshot.state === GameState.PAUSED ||
    snapshot.state === GameState.COUNTDOWN ||
    snapshot.state === GameState.CONFIRM_RESTART;

  return (
    <div
      ref={containerRef}
      onPointerDown={handleStagePointerDown}
      className="relative w-full h-[100dvh] overflow-hidden select-none bg-[#5BB5F0]"
    >
      {/* 遊戲主畫布：低解析度短邊 240 邏輯像素，CSS 像素化放大填滿螢幕 */}
      <canvas
        ref={canvasRef}
        className="pixel-canvas block w-full h-full"
      />

      {/* ====================================================================
          遊戲中右上角三顆按鈕：靜音、暫停、重來（間距 8px，避開安全區）
         ==================================================================== */}
      {showTopRightControls && (
        <div
          data-ui-control="true"
          onPointerDown={stopUiEvent}
          onTouchStart={stopUiEvent}
          className="fixed z-20 flex items-center gap-2"
          style={{
            top: 'calc(env(safe-area-inset-top, 0px) + 8px)',
            right: 'calc(env(safe-area-inset-right, 0px) + 8px)',
          }}
        >
          <button
            type="button"
            onPointerDown={stopUiEvent}
            onClick={(e) => {
              e.stopPropagation();
              handleToggleMute();
            }}
            aria-label={muted ? '取消靜音' : '靜音'}
            title={muted ? '取消靜音' : '靜音'}
            className="pixel-btn w-12 h-12 min-w-[48px] min-h-[48px] bg-[#FFFDF7] flex items-center justify-center"
          >
            {muted ? <SoundOffIcon /> : <SoundOnIcon />}
          </button>

          <button
            type="button"
            onPointerDown={stopUiEvent}
            onClick={(e) => {
              e.stopPropagation();
              handlePause();
            }}
            disabled={
              snapshot.state === GameState.PAUSED ||
              snapshot.state === GameState.CONFIRM_RESTART
            }
            aria-label="暫停"
            title="暫停"
            className="pixel-btn w-12 h-12 min-w-[48px] min-h-[48px] bg-[#FFE04A] flex items-center justify-center"
          >
            <PauseIcon />
          </button>

          <button
            type="button"
            onPointerDown={stopUiEvent}
            onClick={(e) => {
              e.stopPropagation();
              handleRequestRestart();
            }}
            disabled={snapshot.state === GameState.CONFIRM_RESTART}
            aria-label="重來"
            title="重來"
            className="pixel-btn w-12 h-12 min-w-[48px] min-h-[48px] bg-[#FF9E8A] flex items-center justify-center"
          >
            <RestartIcon />
          </button>
        </div>
      )}

      {/* ====================================================================
          START 開始畫面：標題、角色選擇區（三張並排）、操作說明、開始遊戲
         ==================================================================== */}
      {snapshot.state === GameState.START && (
        <div
          data-ui-control="true"
          onPointerDown={stopUiEvent}
          onTouchStart={stopUiEvent}
          className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto"
          style={{
            paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)',
            paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)',
            paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 8px)',
            paddingRight: 'calc(env(safe-area-inset-right, 0px) + 8px)',
          }}
        >
          <div className="w-full max-w-[420px] my-auto flex flex-col items-center gap-2.5 sm:gap-3.5">
            {/* 標題 */}
            <div className="text-center">
              <h1 className="text-3xl sm:text-5xl font-black tracking-wider text-[#FFFDF7] pixel-text-shadow leading-none">
                動物奔跑
              </h1>
              {snapshot.highScore > 0 && (
                <p className="mt-1 text-xs sm:text-sm font-black text-[#FFF3A0] pixel-text-shadow-sm tabular-nums">
                  最高分：{String(snapshot.highScore).padStart(5, '0')}
                </p>
              )}
            </div>

            {/* 角色選擇區：三張並排卡片，每張至少 96px，360px 螢幕完整顯示 */}
            <div className="w-full grid grid-cols-3 gap-2 sm:gap-3 items-stretch px-1">
              {CONFIG.CHARACTERS.map((char) => {
                const isSelected = selectedChar === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onPointerDown={stopUiEvent}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectCharacter(char.id);
                    }}
                    aria-pressed={isSelected}
                    className={`relative min-w-[96px] min-h-[48px] flex flex-col items-center justify-between p-1.5 sm:p-2 text-[#2B2B33] cursor-pointer transition-transform duration-100 ${
                      isSelected
                        ? 'scale-105 z-10 bg-[#FFFDF7] border-4 border-[#FFB703] shadow-[4px_4px_0_#2B2B33] ring-2 ring-[#2B2B33]'
                        : 'bg-[#FFFDF7]/95 pixel-box opacity-95'
                    }`}
                  >
                    {/* 選中勾選記號 */}
                    {isSelected && (
                      <span
                        className="absolute -top-2.5 -right-2.5 w-6 h-6 bg-[#FFE04A] border-2 border-[#2B2B33] flex items-center justify-center"
                        aria-label="已選擇"
                      >
                        <PixelCheckIcon className="w-3.5 h-3.5" />
                      </span>
                    )}

                    {/* 3 倍放大動態奔跑預覽 */}
                    <div
                      className="w-full py-1 flex items-center justify-center border-2 border-[#2B2B33]"
                      style={{ backgroundColor: char.cardBgColor }}
                    >
                      <CharacterRunPreview characterId={char.id} scale={3} />
                    </div>

                    {/* 角色名稱 */}
                    <span className="mt-1 text-sm sm:text-base font-black leading-tight whitespace-nowrap">
                      {char.name}
                    </span>

                    {/* 躲開與收集標示 */}
                    <div className="mt-1 w-full flex flex-col gap-1 text-[11px] font-bold leading-none">
                      <div className="flex items-center justify-between gap-1 bg-[#F4EFE6] border border-[#2B2B33] px-1 py-0.5">
                        <span className="whitespace-nowrap">躲開</span>
                        <MiniSpritePreview
                          characterId={char.id}
                          kind="obstacle"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1 bg-[#EEF7E8] border border-[#2B2B33] px-1 py-0.5">
                        <span className="whitespace-nowrap">收集</span>
                        <MiniSpritePreview
                          characterId={char.id}
                          kind="collectible"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 操作說明 */}
            <div className="w-full bg-[#FFFDF7] pixel-box-sm px-3 py-2 text-center text-xs sm:text-sm font-bold text-[#2B2B33]">
              點擊螢幕跳躍，跳起來吃得分物，躲開障礙物
            </div>

            {/* 開始遊戲大按鈕 */}
            <button
              type="button"
              onPointerDown={stopUiEvent}
              onClick={(e) => {
                e.stopPropagation();
                handleStartGame();
              }}
              className="pixel-btn w-full max-w-[260px] min-h-[52px] bg-[#FFE04A] text-[#2B2B33] text-lg sm:text-xl font-black tracking-wider py-2.5 px-6"
            >
              開始遊戲
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAUSED 暫停選單
         ==================================================================== */}
      {snapshot.state === GameState.PAUSED && (
        <div
          data-ui-control="true"
          onPointerDown={stopUiEvent}
          onTouchStart={stopUiEvent}
          className="fixed inset-0 z-30 bg-[#1B1B22]/45 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[300px] bg-[#FFFDF7] pixel-box p-5 flex flex-col items-center gap-4 text-[#2B2B33]">
            <h2 className="text-2xl font-black tracking-wide">遊戲暫停</h2>
            <div className="w-full flex flex-col gap-3">
              <button
                type="button"
                onPointerDown={stopUiEvent}
                onClick={(e) => {
                  e.stopPropagation();
                  handleResume();
                }}
                className="pixel-btn w-full min-h-[52px] bg-[#7FD48A] text-[#2B2B33] text-lg font-black py-2.5 px-4"
              >
                繼續
              </button>
              <button
                type="button"
                onPointerDown={stopUiEvent}
                onClick={(e) => {
                  e.stopPropagation();
                  handleRequestRestart();
                }}
                className="pixel-btn w-full min-h-[52px] bg-[#FF9E8A] text-[#2B2B33] text-lg font-black py-2.5 px-4"
              >
                重來
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          COUNTDOWN 恢復倒數（3、2、1）
         ==================================================================== */}
      {snapshot.state === GameState.COUNTDOWN && (
        <div
          data-ui-control="true"
          onPointerDown={stopUiEvent}
          onTouchStart={stopUiEvent}
          className="fixed inset-0 z-30 bg-[#1B1B22]/25 flex items-center justify-center pointer-events-auto"
        >
          <div className="pixel-box bg-[#FFE04A] w-28 h-28 flex items-center justify-center">
            <span className="text-6xl font-black text-[#2B2B33] tabular-nums leading-none">
              {snapshot.countdownValue}
            </span>
          </div>
        </div>
      )}

      {/* ====================================================================
          CONFIRM_RESTART 重來確認視窗
         ==================================================================== */}
      {snapshot.state === GameState.CONFIRM_RESTART && (
        <div
          data-ui-control="true"
          onPointerDown={stopUiEvent}
          onTouchStart={stopUiEvent}
          className="fixed inset-0 z-40 bg-[#1B1B22]/55 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[320px] bg-[#FFFDF7] pixel-box p-5 flex flex-col items-center gap-4 text-[#2B2B33] text-center">
            <h2 className="text-xl font-black">重來確認</h2>
            <p className="text-sm font-bold leading-relaxed">
              確定要重來嗎？目前分數將不會保留
            </p>
            <div className="w-full grid grid-cols-2 gap-3">
              <button
                type="button"
                onPointerDown={stopUiEvent}
                onClick={(e) => {
                  e.stopPropagation();
                  handleCancelRestart();
                }}
                className="pixel-btn min-h-[52px] bg-[#E6E0D4] text-[#2B2B33] text-base font-black py-2.5 px-3"
              >
                取消
              </button>
              <button
                type="button"
                onPointerDown={stopUiEvent}
                onClick={(e) => {
                  e.stopPropagation();
                  handleConfirmRestart();
                }}
                className="pixel-btn min-h-[52px] bg-[#FF8A7A] text-[#2B2B33] text-base font-black py-2.5 px-3"
              >
                確定重來
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          GAME_OVER 結束畫面（按鈕延遲 0.5 秒啟用，避免連點誤觸）
         ==================================================================== */}
      {snapshot.state === GameState.GAME_OVER && (
        <div
          data-ui-control="true"
          onPointerDown={stopUiEvent}
          onTouchStart={stopUiEvent}
          className="fixed inset-0 z-30 bg-[#1B1B22]/45 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[320px] bg-[#FFFDF7] pixel-box p-5 flex flex-col items-center gap-4 text-[#2B2B33]">
            <h2 className="text-3xl font-black tracking-wide text-[#E8504E]">
              Game Over
            </h2>

            <div className="w-full bg-[#F4EFE6] border-3 border-[#2B2B33] p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-base font-black">
                <span>本次分數</span>
                <span className="tabular-nums text-xl">
                  {String(snapshot.score).padStart(5, '0')}
                </span>
              </div>
              <div className="h-[2px] bg-[#2B2B33]/20" />
              <div className="flex items-center justify-between text-sm font-bold text-[#4A4A55]">
                <span>最高分</span>
                <span className="tabular-nums text-base font-black text-[#2B2B33]">
                  {String(snapshot.highScore).padStart(5, '0')}
                </span>
              </div>
            </div>

            <div className="w-full flex flex-col gap-3">
              <button
                type="button"
                disabled={gameOverLocked}
                onPointerDown={stopUiEvent}
                onClick={(e) => {
                  e.stopPropagation();
                  handlePlayAgain();
                }}
                className="pixel-btn w-full min-h-[52px] bg-[#FFE04A] text-[#2B2B33] text-lg font-black py-2.5 px-4"
              >
                再玩一次
              </button>
              <button
                type="button"
                disabled={gameOverLocked}
                onPointerDown={stopUiEvent}
                onClick={(e) => {
                  e.stopPropagation();
                  handleChangeCharacter();
                }}
                className="pixel-btn w-full min-h-[52px] bg-[#A3DAF9] text-[#2B2B33] text-lg font-black py-2.5 px-4"
              >
                換角色
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
