/**
 * ============================================================================
 * CONFIG（全域設定、調色盤、角色資料與可調遊戲數值）
 * ============================================================================
 * 所有遊戲物理、速度、關卡生成、碰撞盒、角色設定皆集中於此。
 * 日後新增角色只需於 CONFIG.CHARACTERS 新增一筆資料即可。
 */

import {
  BAMBOO_SHOOT_SPRITE,
  BAMBOO_SPRITES,
  CACTUS_SPRITES,
  CharacterSpritesData,
  HAMSTER_SPRITES,
  LEMON_TART_SPRITE,
  ObstacleSpritesData,
  PANDA_SPRITES,
  PILLAR_SPRITES,
  POLAR_BEAR_SPRITES,
  SpriteMatrix,
  SUNFLOWER_SEED_SPRITE,
} from './spritesData';

/* ----------------------------------------------------------------------------
 * 狀態機定義（至少包含六種核心狀態）
 * --------------------------------------------------------------------------*/
export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  COUNTDOWN = 'COUNTDOWN',
  CONFIRM_RESTART = 'CONFIRM_RESTART',
  GAME_OVER = 'GAME_OVER',
}

export type ObstacleSize = 'S' | 'M' | 'L';
export type FaceExpression = 'normal' | 'laugh' | 'hurt';
export type CharacterId = 'hamster' | 'panda' | 'polarbear';

export type PaletteMap = Record<string, string>;

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  accentColor: string;
  cardBgColor: string;
  palette: PaletteMap;
  sprites: CharacterSpritesData;
  obstacle: {
    name: string;
    palette: PaletteMap;
    sprites: ObstacleSpritesData;
  };
  collectible: {
    name: string;
    palette: PaletteMap;
    sprite: SpriteMatrix;
    /** 是否在表面繪製定時閃爍星光像素（檸檬塔） */
    hasTwinkle?: boolean;
    twinkleOffset?: { x: number; y: number };
    particleColors: readonly string[];
    particleShape: 'star' | 'leaf';
  };
}

/* ----------------------------------------------------------------------------
 * 集中調色盤（彩色明亮、1px 深色同色系輪廓、無漸層）
 * --------------------------------------------------------------------------*/
const PALETTE = {
  // 背景：藍天草原
  SKY_BANDS: ['#5BB5F0', '#7CC8F5', '#A3DAF9', '#CBEBFB'] as const,
  SUN: {
    Y: '#FFD84A',
    H: '#FFF3A0',
    O: '#F4A922',
  },
  CLOUD: {
    W: '#FFFFFF',
    S: '#DDEFFB',
  },
  FAR_HILL: '#8CD17D',
  FAR_HILL_HIGHLIGHT: '#A4DE95',
  MID_FOLIAGE: {
    M: '#5DB85A',
    H: '#7ED473',
    D: '#469648',
    T: '#8A5A2B',
  },
  GRASS_TOP: '#8AD66E',
  GRASS_BODY: '#5CB85C',
  GRASS_SHADOW: '#44994A',
  FLOWER_COLORS: ['#FFD84A', '#FF8FB3', '#FFFFFF'] as const,
  DIRT_BODY: '#A0693D',
  DIRT_DETAIL: '#7B4F2B',

  // UI 與分數像素字型色票
  HUD_TEXT: '#FFFFFF',
  HUD_HI: '#FFF3A0',
  HUD_SHADOW: '#2B2B33',
  FLOAT_PLUS_TEN: '#FFE04A',
  FLOAT_OUTLINE: '#2B2B33',

  // 角色 1：倉鼠
  HAMSTER: {
    O: '#8A5A2B', // 輪廓
    C: '#FFF3E0', // 奶油
    A: '#E8A96B', // 橘
    D: '#C98448', // 深橘
    P: '#F29CA3', // 腮紅/內耳/口內
    E: '#2B1D14', // 眼/鼻
    W: '#FFFFFF', // 高光
  },
  // 角色 2：熊貓
  PANDA: {
    O: '#1B1B22', // 輪廓
    W: '#FFFFFF', // 白
    S: '#D8DCE6', // 白暗部
    K: '#2B2B33', // 黑（耳、眼圈、四肢）
    G: '#4A4A55', // 胸前深灰寬帶
    N: '#1F1F26', // 鼻/嘴
    P: '#FFA0B4', // 腮紅與口內
  },
  // 角色 3：小白熊（北極熊）
  POLAR_BEAR: {
    O: '#3F6485', // 冰雪感輪廓
    W: '#FFFFFF', // 白
    B: '#CFE3F2', // 淡藍暗部
    N: '#1F1F26', // 眼/鼻
    I: '#F6B5B0', // 淡粉內耳
    R: '#E8504E', // 紅圍巾
    D: '#B83A3A', // 圍巾暗部
    P: '#FFA0B4', // 腮紅與口內
  },

  // 障礙物：仙人掌
  CACTUS: {
    O: '#1E5228', // 深綠輪廓
    M: '#3F9F4F', // 主色
    D: '#2F7A3C', // 深部
    L: '#7FD48A', // 亮部
    S: '#F5F0DC', // 刺
    F: '#FF8FB3', // 小粉花
  },
  // 障礙物：竹子
  BAMBOO: {
    O: '#1E4A22', // 深綠輪廓
    M: '#7AC35A', // 主色
    G: '#4E9A3F', // 中深綠
    D: '#2F6F2F', // 竹節深色
    L: '#B5E88A', // 亮綠葉
  },
  // 障礙物：石柱（圓柱）
  PILLAR: {
    O: '#4A4640', // 輪廓
    B: '#C9C2B8', // 本體
    L: '#E6E0D4', // 左側受光亮面
    D: '#8F887C', // 右側背光暗面
    M: '#6FB35A', // 青苔
  },

  // 得分物：葵花子
  SUNFLOWER_SEED: {
    O: '#1B1B1B', // 輪廓
    K: '#2B2B2B', // 黑條紋
    W: '#F5F0DC', // 白條紋
  },
  // 得分物：竹筍
  BAMBOO_SHOOT: {
    O: '#5A4222', // 輪廓
    S: '#E8D3A0', // 殼
    D: '#C9A56A', // 暗部
    V: '#8A6A3A', // 紋路
    T: '#B5D98A', // 尖端
  },
  // 得分物：檸檬塔
  LEMON_TART: {
    O: '#8A5A2B', // 輪廓
    C: '#D9A15B', // 塔皮
    D: '#B07A3A', // 塔皮暗部
    F: '#FFE04A', // 內餡
    H: '#FFF3A0', // 內餡高光
    W: '#FFFFFF', // 白色高光點
    L: '#FFD84A', // 檸檬片
    M: '#5FBF5A', // 薄荷葉
    G: '#3D8F3A', // 薄荷葉暗部
  },
} as const;

/* ----------------------------------------------------------------------------
 * 角色設定陣列（日後新增角色只需在此新增一筆）
 * --------------------------------------------------------------------------*/
const CHARACTERS: readonly CharacterConfig[] = [
  {
    id: 'hamster',
    name: '倉鼠',
    accentColor: '#E8A96B',
    cardBgColor: '#FFF8EC',
    palette: PALETTE.HAMSTER,
    sprites: HAMSTER_SPRITES,
    obstacle: {
      name: '仙人掌',
      palette: PALETTE.CACTUS,
      sprites: CACTUS_SPRITES,
    },
    collectible: {
      name: '葵花子',
      palette: PALETTE.SUNFLOWER_SEED,
      sprite: SUNFLOWER_SEED_SPRITE,
      particleColors: ['#FFE04A', '#FFF9DB', '#FFFFFF'],
      particleShape: 'star',
    },
  },
  {
    id: 'panda',
    name: '熊貓',
    accentColor: '#5DB85A',
    cardBgColor: '#F3FAF1',
    palette: PALETTE.PANDA,
    sprites: PANDA_SPRITES,
    obstacle: {
      name: '竹子',
      palette: PALETTE.BAMBOO,
      sprites: BAMBOO_SPRITES,
    },
    collectible: {
      name: '竹筍',
      palette: PALETTE.BAMBOO_SHOOT,
      sprite: BAMBOO_SHOOT_SPRITE,
      particleColors: ['#7AC35A', '#B5E88A', '#4E9A3F'],
      particleShape: 'leaf',
    },
  },
  {
    id: 'polarbear',
    name: '小白熊',
    accentColor: '#E8504E',
    cardBgColor: '#F0F8FF',
    palette: PALETTE.POLAR_BEAR,
    sprites: POLAR_BEAR_SPRITES,
    obstacle: {
      name: '石柱',
      palette: PALETTE.PILLAR,
      sprites: PILLAR_SPRITES,
    },
    collectible: {
      name: '檸檬塔',
      palette: PALETTE.LEMON_TART,
      sprite: LEMON_TART_SPRITE,
      hasTwinkle: true,
      twinkleOffset: { x: 11, y: 2 },
      particleColors: ['#FFE04A', '#FFF3A0', '#FFFFFF'],
      particleShape: 'star',
    },
  },
] as const;

/* ----------------------------------------------------------------------------
 * 物理推算常數
 * --------------------------------------------------------------------------*/
const JUMP_HEIGHT = 52; // 最大跳躍高度（邏輯像素）
const GRAVITY = 900; // 重力加速度（邏輯像素/秒²）
const JUMP_VELOCITY = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT); // 起跳初速（≈ 305.94 像素/秒）
const AIR_TIME = (2 * JUMP_VELOCITY) / GRAVITY; // 滯空時間（≈ 0.68 秒）

export const CONFIG = {
  // 畫面與渲染
  LOGICAL_SHORT_SIDE: 240,
  GROUND_Y_RATIO: 0.72,
  PLAYER_X_RATIO: 0.2,
  MAX_DELTA_TIME: 0.05, // 單次 deltaTime 上限 50ms

  // 物理與輸入
  JUMP_HEIGHT,
  GRAVITY,
  JUMP_VELOCITY,
  AIR_TIME,
  JUMP_BUFFER_SECONDS: 0.12, // 落地前 0.12 秒內點擊緩衝

  // 速度曲線
  INITIAL_SPEED: 100, // 初始 100 像素/秒
  SPEED_INCREMENT_PER_SEC: 1.5, // 每秒增加 1.5
  MAX_SPEED: 200, // 上限 200 像素/秒

  // 角色動畫與表情
  RUN_FRAME_INTERVAL: 0.1, // 跑步 2 幀每 0.1 秒交替
  LAUGH_DURATION: 0.8, // 得分大笑 0.8 秒
  SHAKE_DURATION: 0.28, // Game Over 畫面震動時間
  SHAKE_INTENSITY: 4, // 震動幅度（邏輯像素）
  VIBRATE_MS: 100, // 裝置震動毫秒

  // 統一碰撞盒（全角色共用）
  PLAYER_HITBOX: { width: 16, height: 18 },
  OBSTACLE_HITBOXES: {
    S: { width: 10, height: 16 },
    M: { width: 12, height: 24 },
    L: { width: 14, height: 30 },
  } as Record<ObstacleSize, { width: number; height: number }>,
  COLLECTIBLE_HITBOX: { width: 14, height: 14 },

  // 關卡生成規則
  FIRST_OBSTACLE_DELAY: 1.5, // 開始 1.5 秒後出現第一個障礙物
  BEGINNER_PROTECTION_SECONDS: 8, // 前 8 秒新手保護
  BEGINNER_GAP_MULTIPLIER: 1.3, // 新手保護間距增加 30%
  OBSTACLE_MIN_GAP_EXTRA_TIME: 0.35, // 最小間距 = speed * (airTime + 0.35)
  OBSTACLE_RANDOM_GAP_MIN_TIME: 0.2, // 隨機間距下限係數
  OBSTACLE_RANDOM_GAP_MAX_TIME: 0.9, // 隨機間距上限係數
  DOUBLE_OBSTACLE_CHANCE: 0.32, // S/M 雙並排出現機率（新手期後）
  DOUBLE_OBSTACLE_GAP: 4, // 雙並排間隔 4 像素

  // 得分物生成規則
  COLLECTIBLE_SPAWN_CHANCE: 0.6, // 每個間隙 60% 機率出現
  COLLECTIBLE_OVER_OBSTACLE_RATIO: 0.5, // 50% 在下一個障礙物正上方，50% 在間隙中
  COLLECTIBLE_GAP_MIN_EXTRA_TIME: 0.6, // 間隙中生成需滿足間隙 >= speed * (airTime + 0.6)
  COLLECTIBLE_GAP_POSITION_RATIO: 0.45, // 距離前一個障礙物 45% 位置
  COLLECTIBLE_AIR_HEIGHT_MIN: 34, // 一般空中離地中心高度下限
  COLLECTIBLE_AIR_HEIGHT_MAX: 44, // 一般空中離地中心高度上限
  COLLECTIBLE_OVER_OBS_HEIGHT_MIN: 40, // 障礙物正上方離地中心高度下限
  COLLECTIBLE_OVER_OBS_HEIGHT_MAX: 46, // 障礙物正上方離地中心高度上限
  COLLECTIBLE_MIN_CLEARANCE: 10, // 與障礙物視覺邊緣至少相距 10 像素
  COLLECTIBLE_BOB_AMPLITUDE: 2, // 上下浮動振幅（邏輯像素）
  COLLECTIBLE_BOB_SPEED: 4.5, // 浮動頻率（rad/s）
  COLLECTIBLE_FLASH_DURATION: 0.1, // 被碰到時閃一下消失時間

  // 粒子與飄字
  PARTICLE_BURST_MAX: 8, // 單次最多 8 顆
  PARTICLE_GLOBAL_MAX: 24, // 全場上限 24 顆
  FLOAT_TEXT_RISE: 24, // +10 向上飄 24 像素
  FLOAT_TEXT_DURATION: 0.6, // +10 持續 0.6 秒

  // 計分
  DISTANCE_PER_POINT: 20, // 每前進 20 邏輯像素 +1 分
  COLLECTIBLE_POINTS: 10, // 碰到得分物 +10 分
  SCORE_DIGITS: 5,

  // 流程與 UI 時間
  COUNTDOWN_SECONDS: 3, // 暫停繼續倒數 3 秒
  GAME_OVER_LOCK_MS: 500, // Game Over 按鈕延遲 0.5 秒才可點擊

  // 背景視差倍率
  PARALLAX: {
    CLOUD: 0.1,
    FAR_HILL: 0.25,
    MID_FOLIAGE: 0.5,
    GROUND: 1.0,
  },

  // 音效設定（金幣方波合成）
  AUDIO: {
    COIN_FREQ_1: 988, // B5
    COIN_DUR_1: 0.06, // 60ms
    COIN_FREQ_2: 1319, // E6
    COIN_DUR_2: 0.24, // 240ms
    COIN_GAIN: 0.16,
  },

  // localStorage 鍵名
  STORAGE_KEYS: {
    HIGH_SCORE: 'animal_run_high_score_v1',
    CHARACTER: 'animal_run_character_v1',
    MUTED: 'animal_run_muted_v1',
  },

  DEFAULT_CHARACTER_ID: 'hamster' as CharacterId,
  PALETTE,
  CHARACTERS,
} as const;

export function getCharacterById(id: string): CharacterConfig {
  return (
    CONFIG.CHARACTERS.find((c) => c.id === id) ??
    CONFIG.CHARACTERS[0]
  );
}
