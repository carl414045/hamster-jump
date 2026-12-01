/**
 * ============================================================================
 * 精靈預先渲染與離屏 Canvas 快取（SpriteCache）
 * ============================================================================
 * 載入時將所有字元矩陣依調色盤繪製成離屏 HTMLCanvasElement 快取，
 * 遊戲迴圈中僅執行 drawImage 與整數位移，確保最佳效能與銳利像素邊緣。
 */

import {
  CharacterConfig,
  CharacterId,
  CONFIG,
  FaceExpression,
  ObstacleSize,
  PaletteMap,
} from './config';
import {
  BUSH_SPRITE,
  CLOUD_SPRITES,
  PIXEL_FONT_5X7,
  SpriteMatrix,
  SUN_SPRITE,
  TREE_SPRITE,
} from './spritesData';

export interface CachedCharacterSprites {
  body: {
    run1: HTMLCanvasElement;
    run2: HTMLCanvasElement;
    jump: HTMLCanvasElement;
  };
  faces: Record<FaceExpression, HTMLCanvasElement>;
  obstacles: Record<ObstacleSize, HTMLCanvasElement>;
  collectible: HTMLCanvasElement;
  collectibleFlash: HTMLCanvasElement;
}

export interface SpriteAtlas {
  characters: Record<CharacterId, CachedCharacterSprites>;
  sun: HTMLCanvasElement;
  clouds: HTMLCanvasElement[];
  bush: HTMLCanvasElement;
  tree: HTMLCanvasElement;
}

/**
 * 將單一字元矩陣渲染成離屏 Canvas（關閉平滑、整數座標）
 */
export function renderMatrixToCanvas(
  matrix: SpriteMatrix,
  palette: PaletteMap,
  overrideColor?: string
): HTMLCanvasElement {
  const height = matrix.length;
  const width = matrix.reduce((max, row) => Math.max(max, row.length), 0);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < height; y++) {
    const row = matrix[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = overrideColor ?? palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  return canvas;
}

let cachedAtlas: SpriteAtlas | null = null;

/**
 * 取得（或首次建立）所有預先渲染的離屏精靈快取
 */
export function getSpriteAtlas(): SpriteAtlas {
  if (cachedAtlas) return cachedAtlas;

  const characters = {} as Record<CharacterId, CachedCharacterSprites>;

  for (const char of CONFIG.CHARACTERS) {
    characters[char.id] = buildCharacterCache(char);
  }

  cachedAtlas = {
    characters,
    sun: renderMatrixToCanvas(SUN_SPRITE, CONFIG.PALETTE.SUN),
    clouds: CLOUD_SPRITES.map((m) =>
      renderMatrixToCanvas(m, CONFIG.PALETTE.CLOUD)
    ),
    bush: renderMatrixToCanvas(BUSH_SPRITE, CONFIG.PALETTE.MID_FOLIAGE),
    tree: renderMatrixToCanvas(TREE_SPRITE, CONFIG.PALETTE.MID_FOLIAGE),
  };

  return cachedAtlas;
}

function buildCharacterCache(char: CharacterConfig): CachedCharacterSprites {
  const { palette, sprites, obstacle, collectible } = char;
  return {
    body: {
      run1: renderMatrixToCanvas(sprites.run1, palette),
      run2: renderMatrixToCanvas(sprites.run2, palette),
      jump: renderMatrixToCanvas(sprites.jump, palette),
    },
    faces: {
      normal: renderMatrixToCanvas(sprites.faces.normal, palette),
      laugh: renderMatrixToCanvas(sprites.faces.laugh, palette),
      hurt: renderMatrixToCanvas(sprites.faces.hurt, palette),
    },
    obstacles: {
      S: renderMatrixToCanvas(obstacle.sprites.S, obstacle.palette),
      M: renderMatrixToCanvas(obstacle.sprites.M, obstacle.palette),
      L: renderMatrixToCanvas(obstacle.sprites.L, obstacle.palette),
    },
    collectible: renderMatrixToCanvas(collectible.sprite, collectible.palette),
    // 得分物被吃到瞬間的純白閃爍精靈
    collectibleFlash: renderMatrixToCanvas(
      collectible.sprite,
      collectible.palette,
      '#FFFFFF'
    ),
  };
}

/**
 * 使用自訂 5×7 像素字型在 Canvas 上繪製文字（支援 0-9, H, I, +, 空白）
 */
export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  shadowColor?: string,
  scale: number = 1
): void {
  const startX = Math.round(x);
  const startY = Math.round(y);
  const charAdvance = 6 * scale; // 5px 字寬 + 1px 字距

  // 若有指定硬邊陰影，先繪製偏移 (scale, scale) 的陰影
  if (shadowColor) {
    ctx.fillStyle = shadowColor;
    for (let i = 0; i < text.length; i++) {
      const glyph = PIXEL_FONT_5X7[text[i]];
      if (!glyph) continue;
      const gx = startX + i * charAdvance + scale;
      const gy = startY + scale;
      for (let row = 0; row < glyph.length; row++) {
        const line = glyph[row];
        for (let col = 0; col < line.length; col++) {
          if (line[col] === '#') {
            ctx.fillRect(gx + col * scale, gy + row * scale, scale, scale);
          }
        }
      }
    }
  }

  ctx.fillStyle = color;
  for (let i = 0; i < text.length; i++) {
    const glyph = PIXEL_FONT_5X7[text[i]];
    if (!glyph) continue;
    const gx = startX + i * charAdvance;
    for (let row = 0; row < glyph.length; row++) {
      const line = glyph[row];
      for (let col = 0; col < line.length; col++) {
        if (line[col] === '#') {
          ctx.fillRect(gx + col * scale, startY + row * scale, scale, scale);
        }
      }
    }
  }
}

/**
 * 計算 5×7 像素文字寬度（邏輯像素）
 */
export function measurePixelText(text: string, scale: number = 1): number {
  if (text.length === 0) return 0;
  return (text.length * 6 - 1) * scale;
}
