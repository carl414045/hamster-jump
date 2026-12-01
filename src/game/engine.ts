/**
 * ============================================================================
 * 動物奔跑 — Canvas 遊戲核心引擎
 * ============================================================================
 * 模組分區：
 *   1. 型別與狀態快照
 *   2. 狀態機（START / PLAYING / PAUSED / COUNTDOWN / CONFIRM_RESTART / GAME_OVER）
 *   3. 輸入處理（pointerdown 跳躍緩衝 0.12s，無二段跳）
 *   4. 關卡生成（障礙物與得分物規則、新手保護、不重疊間距保證）
 *   5. 更新邏輯（固定上限 deltaTime 50ms、物理、動畫、粒子、飄字）
 *   6. 碰撞偵測（統一 AABB 碰撞盒）
 *   7. 繪圖（低解析度 240 短邊、整數座標、視差藍天草原、5×7 像素計分）
 */

import { soundManager } from './audio';
import {
  CharacterConfig,
  CharacterId,
  CONFIG,
  FaceExpression,
  GameState,
  getCharacterById,
  ObstacleSize,
} from './config';
import {
  drawPixelText,
  getSpriteAtlas,
  measurePixelText,
  SpriteAtlas,
} from './spriteCache';
import { loadHighScore, saveHighScore } from './storage';

/* ----------------------------------------------------------------------------
 * 1. 型別與狀態快照（供 React UI 訂閱顯示）
 * --------------------------------------------------------------------------*/
export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface EngineUISnapshot {
  state: GameState;
  score: number;
  highScore: number;
  countdownValue: number;
  characterId: CharacterId;
}

interface ObstacleEntity {
  id: number;
  x: number; // 碰撞盒中心 X
  size: ObstacleSize;
  hitboxW: number;
  hitboxH: number;
  visualW: number;
  visualH: number;
}

interface CollectibleEntity {
  id: number;
  x: number; // 中心 X
  baseHeight: number; // 離地中心高度
  bobPhase: number;
  collected: boolean;
  flashTimer: number; // 碰到後閃爍計時
}

interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'star' | 'leaf';
}

interface FloatingTextEntity {
  x: number;
  startY: number;
  text: string;
  elapsed: number;
  duration: number;
}

interface CloudItem {
  x: number;
  y: number;
  variant: number; // 0, 1, 2 三種大小
}

interface FoliageItem {
  x: number;
  isTree: boolean;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private atlas: SpriteAtlas;
  private onSnapshot: (snapshot: EngineUISnapshot) => void;

  // 邏輯畫布與裝置尺寸
  private logicalW = 240;
  private logicalH = 426;
  private cssW = 360;
  private cssH = 640;
  private groundY = 307;
  private playerX = 48;
  private safeInsets: SafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

  // 狀態機與主迴圈
  private state: GameState = GameState.START;
  private rafId: number | null = null;
  private lastTimestamp = 0;

  // 角色與分數
  private character: CharacterConfig;
  private score = 0;
  private distanceScoreAccum = 0;
  private bonusScore = 0;
  private highScore = 0;

  // 玩家物理與動畫狀態
  private playerY = 0; // 離地高度（>= 0）
  private playerVy = 0;
  private onGround = true;
  private jumpBufferTimer = 0;
  private runAnimTimer = 0;
  private runFrame: 0 | 1 = 0;
  private laughTimer = 0;

  // 速度與關卡生成狀態
  private speed: number = CONFIG.INITIAL_SPEED;
  private elapsedPlayTime = 0;
  private firstObstacleTimer: number = CONFIG.FIRST_OBSTACLE_DELAY;
  private firstObstacleSpawned = false;
  private distanceToNextSpawn = 0;
  private lastObstacleRightVisualX = -9999;
  private nextEntityId = 1;

  // 場景實體
  private obstacles: ObstacleEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private particles: ParticleEntity[] = [];
  private floatingTexts: FloatingTextEntity[] = [];

  // 背景視差捲動狀態
  private bgScrollTime = 0;
  private groundOffset = 0;
  private farHillOffset = 0;
  private clouds: CloudItem[] = [];
  private foliage: FoliageItem[] = [];

  // 倒數與震動效果
  private countdownTimer = 0;
  private lastCountdownInt = 3;
  private shakeTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    initialCharacterId: CharacterId,
    onSnapshot: (snapshot: EngineUISnapshot) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('無法初始化 2D Canvas 繪圖環境');
    }
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.atlas = getSpriteAtlas();
    this.character = getCharacterById(initialCharacterId);
    this.highScore = loadHighScore();
    this.onSnapshot = onSnapshot;

    this.initBackgroundProps();
    this.emitSnapshot();
  }

  /* ==========================================================================
   * 生命週期與畫面尺寸計算
   * ========================================================================*/
  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      // 單次 deltaTime 上限 50ms，避免切分頁或卡頓導致穿透
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DELTA_TIME);
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resize(cssW: number, cssH: number, safeInsets: SafeAreaInsets): void {
    const safeW = Math.max(1, cssW);
    const safeH = Math.max(1, cssH);
    this.cssW = safeW;
    this.cssH = safeH;
    this.safeInsets = safeInsets;

    // 短邊固定為 240 邏輯像素，另一邊依螢幕比例計算
    if (safeW <= safeH) {
      this.logicalW = CONFIG.LOGICAL_SHORT_SIDE;
      this.logicalH = Math.max(
        CONFIG.LOGICAL_SHORT_SIDE,
        Math.round(CONFIG.LOGICAL_SHORT_SIDE * (safeH / safeW))
      );
    } else {
      this.logicalH = CONFIG.LOGICAL_SHORT_SIDE;
      this.logicalW = Math.max(
        CONFIG.LOGICAL_SHORT_SIDE,
        Math.round(CONFIG.LOGICAL_SHORT_SIDE * (safeW / safeH))
      );
    }

    this.canvas.width = this.logicalW;
    this.canvas.height = this.logicalH;
    this.ctx.imageSmoothingEnabled = false;

    this.groundY = Math.round(this.logicalH * CONFIG.GROUND_Y_RATIO);
    this.playerX = Math.round(this.logicalW * CONFIG.PLAYER_X_RATIO);

    this.ensureBackgroundCoverage();
    this.render();
  }

  /* ==========================================================================
   * 2. 狀態機控制 API
   * ========================================================================*/
  public getState(): GameState {
    return this.state;
  }

  public setCharacter(id: CharacterId): void {
    this.character = getCharacterById(id);
    this.emitSnapshot();
  }

  public startNewGame(): void {
    this.resetRunState();
    this.state = GameState.PLAYING;
    this.emitSnapshot();
  }

  public returnToStart(): void {
    this.resetRunState();
    this.state = GameState.START;
    this.emitSnapshot();
  }

  public pause(): void {
    if (
      this.state === GameState.PLAYING ||
      this.state === GameState.COUNTDOWN
    ) {
      this.state = GameState.PAUSED;
      this.emitSnapshot();
    }
  }

  public requestRestartConfirm(): void {
    if (
      this.state === GameState.PLAYING ||
      this.state === GameState.PAUSED ||
      this.state === GameState.COUNTDOWN
    ) {
      this.state = GameState.CONFIRM_RESTART;
      this.emitSnapshot();
    }
  }

  public cancelRestartConfirm(): void {
    if (this.state === GameState.CONFIRM_RESTART) {
      // 取消回到暫停選單
      this.state = GameState.PAUSED;
      this.emitSnapshot();
    }
  }

  public confirmRestart(): void {
    this.resetRunState();
    this.state = GameState.PLAYING;
    this.emitSnapshot();
  }

  public resumeWithCountdown(): void {
    if (this.state !== GameState.PAUSED) return;
    this.countdownTimer = CONFIG.COUNTDOWN_SECONDS;
    this.lastCountdownInt = CONFIG.COUNTDOWN_SECONDS;
    this.state = GameState.COUNTDOWN;
    this.emitSnapshot();
  }

  private resetRunState(): void {
    this.score = 0;
    this.distanceScoreAccum = 0;
    this.bonusScore = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.onGround = true;
    this.jumpBufferTimer = 0;
    this.runAnimTimer = 0;
    this.runFrame = 0;
    this.laughTimer = 0;
    this.speed = CONFIG.INITIAL_SPEED;
    this.elapsedPlayTime = 0;
    this.firstObstacleTimer = CONFIG.FIRST_OBSTACLE_DELAY;
    this.firstObstacleSpawned = false;
    this.distanceToNextSpawn = 0;
    this.lastObstacleRightVisualX = -9999;
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.shakeTimer = 0;
  }

  /* ==========================================================================
   * 3. 輸入處理（跳躍與落地前 0.12 秒緩衝，不做二段跳）
   * ========================================================================*/
  public handleJumpInput(): void {
    if (this.state !== GameState.PLAYING) return;

    // 若 AudioContext 被系統暫停，於點擊時重新 resume
    soundManager.unlock();

    if (this.onGround) {
      this.executeJump();
    } else {
      // 空中點擊寫入跳躍緩衝，若於 0.12 秒內落地則立即起跳
      this.jumpBufferTimer = CONFIG.JUMP_BUFFER_SECONDS;
    }
  }

  private executeJump(): void {
    this.playerVy = CONFIG.JUMP_VELOCITY;
    this.onGround = false;
    this.jumpBufferTimer = 0;
  }

  /* ==========================================================================
   * 4. 關卡生成（障礙物與得分物）
   * ========================================================================*/
  private initBackgroundProps(): void {
    this.clouds = [
      { x: 26, y: 34, variant: 1 },
      { x: 118, y: 20, variant: 0 },
      { x: 196, y: 46, variant: 2 },
      { x: 292, y: 28, variant: 1 },
      { x: 380, y: 42, variant: 0 },
    ];
    this.foliage = [
      { x: 24, isTree: true },
      { x: 78, isTree: false },
      { x: 148, isTree: true },
      { x: 215, isTree: false },
      { x: 288, isTree: false },
      { x: 356, isTree: true },
      { x: 430, isTree: false },
    ];
  }

  private ensureBackgroundCoverage(): void {
    const maxCloudY = Math.max(58, Math.round(this.groundY * 0.44));
    for (let i = 0; i < this.clouds.length; i++) {
      if (this.clouds[i].y > maxCloudY) {
        this.clouds[i].y = 18 + ((i * 19) % Math.max(24, maxCloudY - 22));
      }
    }
    const maxCloudX = this.clouds.reduce((m, c) => Math.max(m, c.x), 0);
    if (maxCloudX < this.logicalW + 60) {
      this.clouds.push({
        x: this.logicalW + 40,
        y: 26 + ((this.clouds.length * 17) % Math.max(24, maxCloudY - 26)),
        variant: this.clouds.length % 3,
      });
    }
    const maxFoliageX = this.foliage.reduce((m, f) => Math.max(m, f.x), 0);
    if (maxFoliageX < this.logicalW + 80) {
      this.foliage.push({
        x: this.logicalW + 52,
        isTree: this.foliage.length % 2 === 0,
      });
    }
  }

  private spawnObstacleGroup(): void {
    const isBeginner =
      this.elapsedPlayTime < CONFIG.BEGINNER_PROTECTION_SECONDS;

    // 選擇尺寸等級：前 8 秒只出現單一 S 或 M；之後出現 S/M/L
    let size: ObstacleSize;
    if (isBeginner) {
      size = Math.random() < 0.55 ? 'S' : 'M';
    } else {
      const r = Math.random();
      if (r < 0.36) size = 'S';
      else if (r < 0.72) size = 'M';
      else size = 'L';
    }

    // 允許 S/M 雙並排（間隔 4px），L 只單獨出現；新手期不出現雙並排
    const isDouble =
      !isBeginner &&
      (size === 'S' || size === 'M') &&
      Math.random() < CONFIG.DOUBLE_OBSTACLE_CHANCE;

    const hb = CONFIG.OBSTACLE_HITBOXES[size];
    const sprite = this.atlas.characters[this.character.id].obstacles[size];
    const visualW = sprite.width;
    const visualH = sprite.height;

    // 生成位置在畫面右側外
    const spawnLeftEdge = this.logicalW + 14;
    const firstCenterX = spawnLeftEdge + Math.ceil(visualW / 2);

    const newGroup: ObstacleEntity[] = [
      {
        id: this.nextEntityId++,
        x: firstCenterX,
        size,
        hitboxW: hb.width,
        hitboxH: hb.height,
        visualW,
        visualH,
      },
    ];

    let groupLeftVisualX = firstCenterX - visualW / 2;
    let groupRightVisualX = firstCenterX + visualW / 2;
    let groupCenterX = firstCenterX;

    if (isDouble) {
      const secondCenterX =
        firstCenterX + hb.width + CONFIG.DOUBLE_OBSTACLE_GAP;
      newGroup.push({
        id: this.nextEntityId++,
        x: secondCenterX,
        size,
        hitboxW: hb.width,
        hitboxH: hb.height,
        visualW,
        visualH,
      });
      groupRightVisualX = secondCenterX + visualW / 2;
      groupCenterX = (firstCenterX + secondCenterX) / 2;
    }

    for (const obs of newGroup) {
      this.obstacles.push(obs);
    }

    // 嘗試生成得分物（每個間隙 60% 機率）
    this.maybeSpawnCollectible(
      this.lastObstacleRightVisualX,
      groupLeftVisualX,
      groupCenterX,
      visualH
    );

    this.lastObstacleRightVisualX = groupRightVisualX;

    // 計算與下一個障礙物的距離：
    // 最小間距 = 當前速度 * (滯空時間 + 0.35 秒) + 隨機 0.2~0.9 秒
    const minGap =
      this.speed * (CONFIG.AIR_TIME + CONFIG.OBSTACLE_MIN_GAP_EXTRA_TIME);
    const randFactor =
      CONFIG.OBSTACLE_RANDOM_GAP_MIN_TIME +
      Math.random() *
        (CONFIG.OBSTACLE_RANDOM_GAP_MAX_TIME -
          CONFIG.OBSTACLE_RANDOM_GAP_MIN_TIME);
    let totalGap = minGap + this.speed * randFactor;

    if (isBeginner) {
      totalGap *= CONFIG.BEGINNER_GAP_MULTIPLIER;
    }

    const groupWidth = groupRightVisualX - groupLeftVisualX;
    this.distanceToNextSpawn = groupWidth + totalGap;
  }

  private maybeSpawnCollectible(
    prevRightVisualX: number,
    nextLeftVisualX: number,
    nextGroupCenterX: number,
    nextObstacleVisualH: number
  ): void {
    if (Math.random() >= CONFIG.COLLECTIBLE_SPAWN_CHANCE) return;

    const colSprite = this.atlas.characters[this.character.id].collectible;
    const colHalfW = Math.ceil(colSprite.width / 2);
    const colHalfH = Math.ceil(colSprite.height / 2);
    const placeOverObstacle =
      Math.random() < CONFIG.COLLECTIBLE_OVER_OBSTACLE_RATIO;

    if (placeOverObstacle) {
      // 50% 位於下一個障礙物正上方，離地 40~46 像素，且與障礙物邊緣至少相距 10 像素
      const desiredHeight =
        CONFIG.COLLECTIBLE_OVER_OBS_HEIGHT_MIN +
        Math.random() *
          (CONFIG.COLLECTIBLE_OVER_OBS_HEIGHT_MAX -
            CONFIG.COLLECTIBLE_OVER_OBS_HEIGHT_MIN);
      const minClearHeight =
        nextObstacleVisualH +
        colHalfH +
        CONFIG.COLLECTIBLE_MIN_CLEARANCE +
        CONFIG.COLLECTIBLE_BOB_AMPLITUDE;
      const baseHeight = Math.round(Math.max(desiredHeight, minClearHeight));

      this.collectibles.push({
        id: this.nextEntityId++,
        x: Math.round(nextGroupCenterX),
        baseHeight,
        bobPhase: Math.random() * Math.PI * 2,
        collected: false,
        flashTimer: 0,
      });
    } else {
      // 50% 位於間隙中（距離前一個障礙物 45%），僅在間隙 >= speed * (airTime + 0.6) 時生成
      if (prevRightVisualX <= -5000) return;

      const actualGap = nextLeftVisualX - prevRightVisualX;
      const minGapForCollectible =
        this.speed * (CONFIG.AIR_TIME + CONFIG.COLLECTIBLE_GAP_MIN_EXTRA_TIME);
      if (actualGap < minGapForCollectible) return;

      const candidateX = Math.round(
        prevRightVisualX + actualGap * CONFIG.COLLECTIBLE_GAP_POSITION_RATIO
      );

      // 確保與前後障礙物邊緣皆至少相距 10 像素
      const leftClear =
        candidateX - colHalfW >=
        prevRightVisualX + CONFIG.COLLECTIBLE_MIN_CLEARANCE;
      const rightClear =
        candidateX + colHalfW <=
        nextLeftVisualX - CONFIG.COLLECTIBLE_MIN_CLEARANCE;
      if (!leftClear || !rightClear) return;

      const baseHeight = Math.round(
        CONFIG.COLLECTIBLE_AIR_HEIGHT_MIN +
          Math.random() *
            (CONFIG.COLLECTIBLE_AIR_HEIGHT_MAX -
              CONFIG.COLLECTIBLE_AIR_HEIGHT_MIN)
      );

      this.collectibles.push({
        id: this.nextEntityId++,
        x: candidateX,
        baseHeight,
        bobPhase: Math.random() * Math.PI * 2,
        collected: false,
        flashTimer: 0,
      });
    }
  }

  /* ==========================================================================
   * 5. 更新邏輯（依狀態機嚴格隔離）
   * ========================================================================*/
  private update(dt: number): void {
    // PAUSED 與 CONFIRM_RESTART：遊戲完全凍結，不更新任何物件與動畫
    if (
      this.state === GameState.PAUSED ||
      this.state === GameState.CONFIRM_RESTART
    ) {
      return;
    }

    // COUNTDOWN：世界凍結，只倒數 3、2、1
    if (this.state === GameState.COUNTDOWN) {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.countdownTimer = 0;
        this.state = GameState.PLAYING;
        this.emitSnapshot();
      } else {
        const nextInt = Math.ceil(this.countdownTimer);
        if (nextInt !== this.lastCountdownInt) {
          this.lastCountdownInt = nextInt;
          this.emitSnapshot();
        }
      }
      return;
    }

    // GAME_OVER：畫面停止捲動，僅衰減震動與現有粒子/飄字
    if (this.state === GameState.GAME_OVER) {
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }
      this.updateParticlesAndFloats(dt);
      return;
    }

    // START：背景與角色悠閒奔跑展示，無障礙物、無計分、無碰撞
    if (this.state === GameState.START) {
      this.bgScrollTime += dt;
      this.scrollBackground(CONFIG.INITIAL_SPEED * 0.45, dt);
      this.advanceRunAnimation(dt);
      return;
    }

    // ====================== PLAYING 狀態 ======================
    this.bgScrollTime += dt;
    this.elapsedPlayTime += dt;

    // 速度隨時間緩慢增加至上限
    this.speed = Math.min(
      CONFIG.MAX_SPEED,
      CONFIG.INITIAL_SPEED +
        this.elapsedPlayTime * CONFIG.SPEED_INCREMENT_PER_SEC
    );

    const dx = this.speed * dt;

    // 1) 捲動背景與地面
    this.scrollBackground(this.speed, dt);

    // 2) 更新玩家跳躍物理與跳躍緩衝
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (!this.onGround) {
      this.playerVy -= CONFIG.GRAVITY * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.onGround = true;
        // 若落地前 0.12 秒內有緩衝點擊，落地瞬間立刻起跳
        if (this.jumpBufferTimer > 0) {
          this.executeJump();
        }
      }
    }

    // 3) 跑步動畫與大笑表情計時
    if (this.onGround) {
      this.advanceRunAnimation(dt);
    }
    if (this.laughTimer > 0) {
      this.laughTimer = Math.max(0, this.laughTimer - dt);
    }

    // 4) 移動障礙物並回收離開畫面物件
    this.lastObstacleRightVisualX -= dx;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= dx;
      if (obs.x + obs.visualW / 2 < -8) {
        this.obstacles.splice(i, 1);
      }
    }

    // 5) 移動得分物、浮動與閃爍回收
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const col = this.collectibles[i];
      col.x -= dx;
      col.bobPhase += CONFIG.COLLECTIBLE_BOB_SPEED * dt;
      if (col.collected) {
        col.flashTimer -= dt;
        if (col.flashTimer <= 0) {
          this.collectibles.splice(i, 1);
          continue;
        }
      }
      if (col.x < -20) {
        this.collectibles.splice(i, 1);
      }
    }

    // 6) 關卡生成計時與距離推進
    if (!this.firstObstacleSpawned) {
      this.firstObstacleTimer -= dt;
      if (this.firstObstacleTimer <= 0) {
        this.firstObstacleSpawned = true;
        this.spawnObstacleGroup();
      }
    } else {
      this.distanceToNextSpawn -= dx;
      if (this.distanceToNextSpawn <= 0) {
        this.spawnObstacleGroup();
      }
    }

    // 7) 距離計分（每前進 20 邏輯像素 +1 分）
    this.distanceScoreAccum += dx;
    const distancePoints = Math.floor(
      this.distanceScoreAccum / CONFIG.DISTANCE_PER_POINT
    );
    const nextScore = distancePoints + this.bonusScore;
    if (nextScore !== this.score) {
      this.score = nextScore;
      this.syncHighScore();
    }

    // 8) 粒子與飄字更新
    this.updateParticlesAndFloats(dt);

    // 9) 碰撞偵測（先得分物、再障礙物）
    this.checkCollisions();
  }

  private advanceRunAnimation(dt: number): void {
    this.runAnimTimer += dt;
    if (this.runAnimTimer >= CONFIG.RUN_FRAME_INTERVAL) {
      this.runAnimTimer -= CONFIG.RUN_FRAME_INTERVAL;
      this.runFrame = this.runFrame === 0 ? 1 : 0;
    }
  }

  private scrollBackground(currentSpeed: number, dt: number): void {
    this.groundOffset += currentSpeed * CONFIG.PARALLAX.GROUND * dt;
    this.farHillOffset += currentSpeed * CONFIG.PARALLAX.FAR_HILL * dt;

    // 雲朵 0.1x 捲動並循環
    const cloudDx = currentSpeed * CONFIG.PARALLAX.CLOUD * dt;
    const maxCloudY = Math.max(58, Math.round(this.groundY * 0.44));
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.x -= cloudDx;
      const w = this.atlas.clouds[c.variant].width;
      if (c.x + w < -6) {
        const rightmost = this.clouds.reduce(
          (m, item) => Math.max(m, item.x),
          this.logicalW
        );
        c.x = Math.max(this.logicalW + 10, rightmost + 48 + Math.random() * 44);
        c.y = Math.round(16 + Math.random() * Math.max(20, maxCloudY - 22));
        c.variant = Math.floor(Math.random() * this.atlas.clouds.length);
      }
    }

    // 中景灌木與小樹 0.5x 捲動並循環
    const foliageDx = currentSpeed * CONFIG.PARALLAX.MID_FOLIAGE * dt;
    for (let i = 0; i < this.foliage.length; i++) {
      const f = this.foliage[i];
      f.x -= foliageDx;
      if (f.x < -20) {
        const rightmost = this.foliage.reduce(
          (m, item) => Math.max(m, item.x),
          this.logicalW
        );
        f.x = Math.max(this.logicalW + 8, rightmost + 42 + Math.random() * 48);
        f.isTree = Math.random() < 0.45;
      }
    }
  }

  private updateParticlesAndFloats(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt; // 輕微重力弧線
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.elapsed += dt;
      if (ft.elapsed >= ft.duration) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  /* ==========================================================================
   * 6. 碰撞偵測（統一碰撞盒：玩家 16×18、障礙物 S/M/L、得分物 14×14）
   * ========================================================================*/
  private checkCollisions(): void {
    const pHalfW = CONFIG.PLAYER_HITBOX.width / 2;
    const pLeft = this.playerX - pHalfW;
    const pRight = this.playerX + pHalfW;
    const pBottom = this.groundY - this.playerY;
    const pTop = pBottom - CONFIG.PLAYER_HITBOX.height;

    // 1) 檢查得分物碰撞
    const colHalfW = CONFIG.COLLECTIBLE_HITBOX.width / 2;
    const colHalfH = CONFIG.COLLECTIBLE_HITBOX.height / 2;
    for (let i = 0; i < this.collectibles.length; i++) {
      const col = this.collectibles[i];
      if (col.collected) continue;
      const bobY = Math.round(
        Math.sin(col.bobPhase) * CONFIG.COLLECTIBLE_BOB_AMPLITUDE
      );
      const centerY = this.groundY - col.baseHeight + bobY;
      const cLeft = col.x - colHalfW;
      const cRight = col.x + colHalfW;
      const cTop = centerY - colHalfH;
      const cBottom = centerY + colHalfH;

      if (
        pRight > cLeft &&
        pLeft < cRight &&
        pBottom > cTop &&
        pTop < cBottom
      ) {
        this.onCollectItem(col, centerY);
      }
    }

    // 2) 檢查障礙物碰撞
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      const oLeft = obs.x - obs.hitboxW / 2;
      const oRight = obs.x + obs.hitboxW / 2;
      const oBottom = this.groundY;
      const oTop = this.groundY - obs.hitboxH;

      if (
        pRight > oLeft &&
        pLeft < oRight &&
        pBottom > oTop &&
        pTop < oBottom
      ) {
        this.triggerGameOver();
        return;
      }
    }
  }

  private onCollectItem(col: CollectibleEntity, centerY: number): void {
    col.collected = true;
    col.flashTimer = CONFIG.COLLECTIBLE_FLASH_DURATION;

    // +10 分並更新最高分
    this.bonusScore += CONFIG.COLLECTIBLE_POINTS;
    this.score =
      Math.floor(this.distanceScoreAccum / CONFIG.DISTANCE_PER_POINT) +
      this.bonusScore;
    this.syncHighScore();

    // 角色大笑 0.8 秒（再次得分重新計時）
    this.laughTimer = CONFIG.LAUGH_DURATION;

    // 播放金幣音效
    soundManager.playCoin();

    // 噴出對應顏色像素粒子（單次最多 8 顆，全場上限 24 顆）
    this.spawnCollectParticles(col.x, centerY);

    // 角色頭上跳出像素 +10
    const bodySprite = this.atlas.characters[this.character.id].body.run1;
    this.floatingTexts.push({
      x: this.playerX,
      startY: this.groundY - this.playerY - bodySprite.height - 6,
      text: `+${CONFIG.COLLECTIBLE_POINTS}`,
      elapsed: 0,
      duration: CONFIG.FLOAT_TEXT_DURATION,
    });
  }

  private spawnCollectParticles(x: number, y: number): void {
    const colors = this.character.collectible.particleColors;
    const shape = this.character.collectible.particleShape;
    const count = CONFIG.PARTICLE_BURST_MAX;

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= CONFIG.PARTICLE_GLOBAL_MAX) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 28 + Math.random() * 44;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 24,
        life: 0.35 + Math.random() * 0.22,
        maxLife: 0.55,
        color: colors[i % colors.length],
        shape,
      });
    }
  }

  private triggerGameOver(): void {
    this.state = GameState.GAME_OVER;
    this.laughTimer = 0;
    this.shakeTimer = CONFIG.SHAKE_DURATION;
    this.syncHighScore();

    // 若裝置支援震動則短暫震動 100ms，不支援時絕不報錯
    try {
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function'
      ) {
        navigator.vibrate(CONFIG.VIBRATE_MS);
      }
    } catch {
      // 忽略不支援震動或權限錯誤
    }

    this.emitSnapshot();
  }

  private syncHighScore(): void {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      saveHighScore(this.highScore);
    }
  }

  private emitSnapshot(): void {
    this.onSnapshot({
      state: this.state,
      score: this.score,
      highScore: this.highScore,
      countdownValue: Math.max(1, Math.ceil(this.countdownTimer)),
      characterId: this.character.id,
    });
  }

  /* ==========================================================================
   * 7. 繪圖（全整數座標、關閉平滑、彩色像素風藍天草原）
   * ========================================================================*/
  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // 計算 Game Over 短暫畫面震動偏移
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const ratio = this.shakeTimer / CONFIG.SHAKE_DURATION;
      const amp = Math.ceil(CONFIG.SHAKE_INTENSITY * ratio);
      shakeX = Math.round((Math.random() * 2 - 1) * amp);
      shakeY = Math.round((Math.random() * 2 - 1) * amp);
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    this.drawSkyAndSun(ctx);
    this.drawClouds(ctx);
    this.drawFarHills(ctx);
    this.drawMidFoliage(ctx);
    this.drawGround(ctx);
    this.drawObstacles(ctx);
    this.drawCollectibles(ctx);
    this.drawPlayer(ctx);
    this.drawParticles(ctx);
    this.drawFloatingTexts(ctx);

    ctx.restore();

    // 遊戲中（含暫停、倒數、確認視窗、Game Over）繪製左上角 5×7 像素分數
    if (this.state !== GameState.START) {
      this.drawScoreHud(ctx);
    }
  }

  private drawSkyAndSun(ctx: CanvasRenderingContext2D): void {
    const bands = CONFIG.PALETTE.SKY_BANDS;
    const skyH = this.groundY;
    const bandH = Math.ceil(skyH / bands.length);

    for (let i = 0; i < bands.length; i++) {
      const y = i * bandH;
      const h = i === bands.length - 1 ? skyH - y : bandH;
      if (h <= 0) continue;
      ctx.fillStyle = bands[i];
      ctx.fillRect(0, y, this.logicalW, h);
    }

    // 右上方固定像素太陽（避開安全區與右上角按鈕列）
    const scaleX = this.logicalW / this.cssW;
    const scaleY = this.logicalH / this.cssH;
    const safeTopLogical = Math.round(this.safeInsets.top * scaleY);
    const safeRightLogical = Math.round(this.safeInsets.right * scaleX);
    const sun = this.atlas.sun;
    const sunX = Math.round(this.logicalW - safeRightLogical - sun.width - 14);
    const sunY = Math.min(
      Math.max(18, safeTopLogical + 46),
      Math.max(18, Math.round(this.groundY * 0.34))
    );
    ctx.drawImage(sun, sunX, sunY);
  }

  private drawClouds(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      const sprite = this.atlas.clouds[c.variant];
      ctx.drawImage(sprite, Math.round(c.x), Math.round(c.y));
    }
  }

  private drawFarHills(ctx: CanvasRenderingContext2D): void {
    // 階梯狀遠山像素剪影（無平滑斜線，純像素階梯）
    const stepW = 8; // 每 8 邏輯像素一階，營造俐落像素感
    const hillPattern = [
      10, 12, 16, 20, 22, 22, 18, 14, 12, 10, 14, 18, 24, 28, 28, 24, 20, 16,
      12, 10, 12, 16, 18, 16, 12, 10, 14, 20, 24, 20, 16, 12,
    ];
    const patternLen = hillPattern.length;
    const totalCyclePx = patternLen * stepW;
    const offset = ((Math.floor(this.farHillOffset) % totalCyclePx) + totalCyclePx) % totalCyclePx;
    const startIdx = Math.floor(offset / stepW);
    const fineShift = offset % stepW;
    const stepsVisible = Math.ceil(this.logicalW / stepW) + 2;

    for (let i = 0; i < stepsVisible; i++) {
      const h = hillPattern[(startIdx + i) % patternLen];
      const x = Math.round(i * stepW - fineShift);
      const y = this.groundY - h;
      ctx.fillStyle = CONFIG.PALETTE.FAR_HILL;
      ctx.fillRect(x, y, stepW, h);
      // 頂端 2px 淡亮綠邊
      ctx.fillStyle = CONFIG.PALETTE.FAR_HILL_HIGHLIGHT;
      ctx.fillRect(x, y, stepW, 2);
    }
  }

  private drawMidFoliage(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.foliage.length; i++) {
      const f = this.foliage[i];
      const sprite = f.isTree ? this.atlas.tree : this.atlas.bush;
      ctx.drawImage(
        sprite,
        Math.round(f.x),
        Math.round(this.groundY - sprite.height)
      );
    }
  }

  private drawGround(ctx: CanvasRenderingContext2D): void {
    const gy = this.groundY;
    const w = this.logicalW;
    const h = this.logicalH;
    const grassHeight = 10;

    // 1) 草地基底與高光列
    ctx.fillStyle = CONFIG.PALETTE.GRASS_TOP;
    ctx.fillRect(0, gy, w, 2);
    ctx.fillStyle = CONFIG.PALETTE.GRASS_BODY;
    ctx.fillRect(0, gy + 2, w, grassHeight - 3);
    ctx.fillStyle = CONFIG.PALETTE.GRASS_SHADOW;
    ctx.fillRect(0, gy + grassHeight - 1, w, 1);

    // 2) 泥土層
    const dirtY = gy + grassHeight;
    ctx.fillStyle = CONFIG.PALETTE.DIRT_BODY;
    ctx.fillRect(0, dirtY, w, Math.max(0, h - dirtY));

    // 3) 循環捲動的草叢、小花（黃/粉/白）與泥土小石點
    const tileW = 32;
    const offset = ((Math.floor(this.groundOffset) % tileW) + tileW) % tileW;
    const startTile = Math.floor(this.groundOffset / tileW);
    const tileCount = Math.ceil(w / tileW) + 2;

    for (let i = 0; i < tileCount; i++) {
      const tileId = startTile + i;
      const baseX = Math.round(i * tileW - offset);
      const hash = Math.abs((tileId * 73 + 19) % 12);

      // 草叢小葉尖
      ctx.fillStyle = CONFIG.PALETTE.GRASS_TOP;
      ctx.fillRect(baseX + 4, gy - 1, 1, 1);
      ctx.fillRect(baseX + 6, gy - 2, 1, 2);
      ctx.fillRect(baseX + 20, gy - 1, 1, 1);
      ctx.fillRect(baseX + 22, gy - 1, 1, 1);

      // 草地上的黃、粉、白色小花
      if (hash % 2 === 0) {
        const flowerColor =
          CONFIG.PALETTE.FLOWER_COLORS[
            hash % CONFIG.PALETTE.FLOWER_COLORS.length
          ];
        const fx = baseX + 10 + (hash % 12);
        const fy = gy + 3 + (hash % 3);
        ctx.fillStyle = flowerColor;
        ctx.fillRect(fx, fy, 2, 2);
        ctx.fillStyle = CONFIG.PALETTE.GRASS_SHADOW;
        ctx.fillRect(fx, fy + 2, 1, 1);
      }

      // 泥土層小石點與短紋路（隨畫面底部延伸）
      ctx.fillStyle = CONFIG.PALETTE.DIRT_DETAIL;
      for (let rowY = dirtY + 5; rowY < h - 2; rowY += 16) {
        const rowSeed = Math.abs((tileId * 31 + rowY * 7) % 24);
        ctx.fillRect(baseX + rowSeed, rowY, 3, 2);
        ctx.fillRect(baseX + ((rowSeed + 13) % 27), rowY + 6, 2, 1);
        ctx.fillRect(baseX + ((rowSeed + 21) % 28), rowY + 10, 4, 1);
      }
    }
  }

  private drawObstacles(ctx: CanvasRenderingContext2D): void {
    const charSprites = this.atlas.characters[this.character.id];
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      const sprite = charSprites.obstacles[obs.size];
      const drawX = Math.round(obs.x - sprite.width / 2);
      const drawY = Math.round(this.groundY - sprite.height);
      ctx.drawImage(sprite, drawX, drawY);
    }
  }

  private drawCollectibles(ctx: CanvasRenderingContext2D): void {
    const charSprites = this.atlas.characters[this.character.id];
    const hasTwinkle = Boolean(this.character.collectible.hasTwinkle);
    const twinkleOffset = this.character.collectible.twinkleOffset;
    // 星光定時閃爍（每 0.65 秒亮 0.28 秒）
    const twinkleOn =
      hasTwinkle && Math.floor(this.bgScrollTime / 0.35) % 2 === 0;

    for (let i = 0; i < this.collectibles.length; i++) {
      const col = this.collectibles[i];
      const sprite = col.collected
        ? charSprites.collectibleFlash
        : charSprites.collectible;
      const bobY = Math.round(
        Math.sin(col.bobPhase) * CONFIG.COLLECTIBLE_BOB_AMPLITUDE
      );
      const centerY = this.groundY - col.baseHeight + bobY;
      const drawX = Math.round(col.x - sprite.width / 2);
      const drawY = Math.round(centerY - sprite.height / 2);
      ctx.drawImage(sprite, drawX, drawY);

      // 檸檬塔表面星光閃爍像素
      if (!col.collected && twinkleOn && twinkleOffset) {
        const sx = drawX + twinkleOffset.x;
        const sy = drawY + twinkleOffset.y;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx, sy, 1, 1);
        ctx.fillStyle = '#FFF3A0';
        ctx.fillRect(sx - 1, sy, 1, 1);
        ctx.fillRect(sx + 1, sy, 1, 1);
        ctx.fillRect(sx, sy - 1, 1, 1);
        ctx.fillRect(sx, sy + 1, 1, 1);
      }
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const charSprites = this.atlas.characters[this.character.id];
    const poseKey: 'run1' | 'run2' | 'jump' = !this.onGround
      ? 'jump'
      : this.runFrame === 0
      ? 'run1'
      : 'run2';

    const bodyCanvas = charSprites.body[poseKey];
    const expression: FaceExpression =
      this.state === GameState.GAME_OVER
        ? 'hurt'
        : this.laughTimer > 0
        ? 'laugh'
        : 'normal';
    const faceCanvas = charSprites.faces[expression];
    const anchor = this.character.sprites.faceAnchor[poseKey];

    // 底部對齊地面（含地面 1px 草地貼合），水平置中於 playerX
    const drawX = Math.round(this.playerX - bodyCanvas.width / 2);
    const drawY = Math.round(this.groundY - this.playerY - bodyCanvas.height + 1);

    // 地面投影（純像素色塊，隨高度縮小，無透明漸層）
    const shadowHalfW = this.playerY > 30 ? 4 : this.playerY > 12 ? 6 : 8;
    ctx.fillStyle = CONFIG.PALETTE.GRASS_SHADOW;
    ctx.fillRect(
      Math.round(this.playerX - shadowHalfW),
      this.groundY,
      shadowHalfW * 2,
      2
    );

    ctx.drawImage(bodyCanvas, drawX, drawY);
    ctx.drawImage(faceCanvas, drawX + anchor.x, drawY + anchor.y);
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      ctx.fillStyle = p.color;

      if (p.shape === 'star') {
        if (p.life > p.maxLife * 0.45) {
          // 3×3 像素星星十字
          ctx.fillRect(px, py - 1, 1, 3);
          ctx.fillRect(px - 1, py, 3, 1);
        } else {
          ctx.fillRect(px, py, 2, 2);
        }
      } else {
        // 葉片像素形狀
        ctx.fillRect(px, py, 2, 1);
        ctx.fillRect(px + 1, py + 1, 2, 1);
      }
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      const progress = Math.min(1, ft.elapsed / ft.duration);
      const y = Math.round(ft.startY - CONFIG.FLOAT_TEXT_RISE * progress);
      const w = measurePixelText(ft.text, 1);
      const x = Math.round(ft.x - w / 2);

      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - progress);
      drawPixelText(
        ctx,
        ft.text,
        x,
        y,
        CONFIG.PALETTE.FLOAT_PLUS_TEN,
        CONFIG.PALETTE.FLOAT_OUTLINE,
        1
      );
      ctx.restore();
    }
  }

  private drawScoreHud(ctx: CanvasRenderingContext2D): void {
    const scaleX = this.logicalW / this.cssW;
    const scaleY = this.logicalH / this.cssH;

    const padLeft = Math.round((this.safeInsets.left + 10) * scaleX);
    const padTop = Math.round((this.safeInsets.top + 12) * scaleY);

    // 右上角 3 顆 48px 按鈕 + 2 個 8px 間距 + 右邊距 10px ≈ 174 CSS px
    const rightButtonsCssW = 48 * 3 + 8 * 2 + 12 + this.safeInsets.right;
    const rightReservedLogicalW = Math.ceil(rightButtonsCssW * scaleX);
    const availableLogicalW = this.logicalW - padLeft - rightReservedLogicalW - 4;

    const hiStr = `HI ${String(Math.min(99999, this.highScore)).padStart(
      CONFIG.SCORE_DIGITS,
      '0'
    )}`;
    const curStr = String(Math.min(99999, this.score)).padStart(
      CONFIG.SCORE_DIGITS,
      '0'
    );
    const singleLine = `${hiStr}  ${curStr}`;
    const singleLineW = measurePixelText(singleLine, 1);

    if (singleLineW <= availableLogicalW) {
      // 單行顯示：HI 00000  00000
      drawPixelText(
        ctx,
        hiStr,
        padLeft,
        padTop,
        CONFIG.PALETTE.HUD_HI,
        CONFIG.PALETTE.HUD_SHADOW,
        1
      );
      const curX = padLeft + measurePixelText(`${hiStr}  `, 1);
      drawPixelText(
        ctx,
        curStr,
        curX,
        padTop,
        CONFIG.PALETTE.HUD_TEXT,
        CONFIG.PALETTE.HUD_SHADOW,
        1
      );
    } else {
      // 窄螢幕（例如 320px）自動改為兩行，確保與右上角按鈕絕不重疊
      drawPixelText(
        ctx,
        hiStr,
        padLeft,
        padTop,
        CONFIG.PALETTE.HUD_HI,
        CONFIG.PALETTE.HUD_SHADOW,
        1
      );
      drawPixelText(
        ctx,
        curStr,
        padLeft,
        padTop + 10,
        CONFIG.PALETTE.HUD_TEXT,
        CONFIG.PALETTE.HUD_SHADOW,
        1
      );
    }
  }
}
