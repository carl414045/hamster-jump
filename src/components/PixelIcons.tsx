/**
 * ============================================================================
 * 像素風 inline SVG 圖示與精靈預覽元件
 * ============================================================================
 * 所有 SVG 均使用 shapeRendering="crispEdges" 確保銳利像素邊緣。
 */

import React, { useEffect, useRef } from 'react';
import { CharacterId, CONFIG, getCharacterById } from '../game/config';
import { getSpriteAtlas } from '../game/spriteCache';

interface IconProps {
  className?: string;
}

export const SoundOnIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 16 16"
    className={className}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <path
      fill="#2B2B33"
      d="M2 6h3l3-3h2v10H8l-3-3H2V6zm9 1h1v2h-1V7zm2-2h1v6h-1V5z"
    />
  </svg>
);

export const SoundOffIcon: React.FC<IconProps> = ({
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 16 16"
    className={className}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <path fill="#2B2B33" d="M2 6h3l3-3h2v10H8l-3-3H2V6z" />
    <path
      fill="#E8504E"
      d="M11 5h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1V5z"
    />
  </svg>
);

export const PauseIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 16 16"
    className={className}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="4" height="10" fill="#2B2B33" />
    <rect x="9" y="3" width="4" height="10" fill="#2B2B33" />
  </svg>
);

export const RestartIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 16 16"
    className={className}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <path
      fill="#2B2B33"
      d="M7 2h4v2H7v1H5v2H4v3h1v2h2v1h4v-1h1v-2h2v3h-2v1h-1v1H6v-1H4v-2H3v-1H2V6h1V5h1V3h3V2z"
    />
    <path fill="#2B2B33" d="M10 1h2v1h1v1h1v2h-4V1z" />
  </svg>
);

export const PixelCheckIcon: React.FC<IconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 12 12"
    className={className}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <path
      fill="#2B2B33"
      d="M1 6h2v2h2v2H3V8H1V6zm4 2h2V6h2V4h2V2H9v2H7v2H5v2z"
    />
  </svg>
);

/**
 * 角色卡片專用：3 倍放大、動態跑步預覽 Canvas（每 0.1 秒交替跑步 2 幀並疊加正常臉）
 */
interface CharacterRunPreviewProps {
  characterId: CharacterId;
  scale?: number;
}

export const CharacterRunPreview: React.FC<CharacterRunPreviewProps> = ({
  characterId,
  scale = 3,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const atlas = getSpriteAtlas();
    const charConfig = getCharacterById(characterId);
    const cached = atlas.characters[characterId];

    // 統一畫布邏輯格 26×26，置中底部對齊，使三張卡片視覺高度一致
    const logicalW = 26;
    const logicalH = 26;
    canvas.width = logicalW;
    canvas.height = logicalH;

    let frame: 0 | 1 = 0;

    const draw = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, logicalW, logicalH);
      const poseKey = frame === 0 ? 'run1' : 'run2';
      const body = cached.body[poseKey];
      const face = cached.faces.normal;
      const anchor = charConfig.sprites.faceAnchor[poseKey];
      const dx = Math.floor((logicalW - body.width) / 2);
      const dy = logicalH - body.height;
      ctx.drawImage(body, dx, dy);
      ctx.drawImage(face, dx + anchor.x, dy + anchor.y);
    };

    draw();
    const timer = window.setInterval(() => {
      frame = frame === 0 ? 1 : 0;
      draw();
    }, CONFIG.RUN_FRAME_INTERVAL * 1000);

    return () => window.clearInterval(timer);
  }, [characterId]);

  const displayPx = 26 * scale;

  return (
    <canvas
      ref={canvasRef}
      className="pixel-canvas block mx-auto"
      style={{ width: `${displayPx}px`, height: `${displayPx}px` }}
      aria-hidden="true"
    />
  );
};

/**
 * 角色卡片用小型精靈縮圖（躲開：障礙物 / 收集：得分物）
 */
interface MiniSpritePreviewProps {
  characterId: CharacterId;
  kind: 'obstacle' | 'collectible';
}

export const MiniSpritePreview: React.FC<MiniSpritePreviewProps> = ({
  characterId,
  kind,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const atlas = getSpriteAtlas();
    const cached = atlas.characters[characterId];
    const src = kind === 'obstacle' ? cached.obstacles.S : cached.collectible;

    const box = 18;
    canvas.width = box;
    canvas.height = box;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, box, box);

    const dx = Math.floor((box - src.width) / 2);
    const dy =
      kind === 'obstacle'
        ? box - src.height
        : Math.floor((box - src.height) / 2);
    ctx.drawImage(src, dx, dy);
  }, [characterId, kind]);

  return (
    <canvas
      ref={canvasRef}
      className="pixel-canvas inline-block shrink-0"
      style={{ width: '20px', height: '20px' }}
      aria-hidden="true"
    />
  );
};
