/**
 * ============================================================================
 * 偵錯模式：精靈總覽頁（網址含 ?sprites 時顯示）
 * ============================================================================
 * 以 6 倍放大、關閉平滑、藍天背景並排顯示：
 *   - 所有角色的跑步幀（run1 / run2）、跳躍幀（jump）
 *   - 三種獨立臉部疊圖層（正常 / 大笑 / 受傷）與疊合預覽
 *   - 所有障礙物尺寸（S / M / L）與得分物
 */

import React, { useEffect, useRef } from 'react';
import { CONFIG, FaceExpression, ObstacleSize } from '../game/config';
import { getSpriteAtlas } from '../game/spriteCache';

const DEBUG_SCALE = 6;

interface ZoomSpriteCardProps {
  label: string;
  source: HTMLCanvasElement;
  overlay?: HTMLCanvasElement;
  overlayOffset?: { x: number; y: number };
}

const ZoomSpriteCard: React.FC<ZoomSpriteCardProps> = ({
  label,
  source,
  overlay,
  overlayOffset,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = source.width;
    canvas.height = source.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0);
    if (overlay && overlayOffset) {
      ctx.drawImage(overlay, overlayOffset.x, overlayOffset.y);
    }
  }, [source, overlay, overlayOffset]);

  return (
    <div className="flex flex-col items-center gap-2 bg-[#7CC8F5] pixel-box-sm p-3">
      <div className="flex items-end justify-center min-h-[168px] min-w-[72px]">
        <canvas
          ref={canvasRef}
          className="pixel-canvas block"
          style={{
            width: `${source.width * DEBUG_SCALE}px`,
            height: `${source.height * DEBUG_SCALE}px`,
          }}
        />
      </div>
      <div className="text-center text-xs font-bold text-[#2B2B33] bg-[#FFFDF7] border-2 border-[#2B2B33] px-2 py-0.5 whitespace-nowrap">
        {label} ({source.width}×{source.height})
      </div>
    </div>
  );
};

export const SpriteDebugView: React.FC = () => {
  const atlas = getSpriteAtlas();

  useEffect(() => {
    document.documentElement.classList.add('debug-scroll');
    document.body.classList.add('debug-scroll');
    return () => {
      document.documentElement.classList.remove('debug-scroll');
      document.body.classList.remove('debug-scroll');
    };
  }, []);

  const faceLabels: Record<FaceExpression, string> = {
    normal: '臉部：正常',
    laugh: '臉部：大笑',
    hurt: '臉部：受傷',
  };

  const sizeList: ObstacleSize[] = ['S', 'M', 'L'];
  const faceList: FaceExpression[] = ['normal', 'laugh', 'hurt'];

  return (
    <div className="min-h-screen bg-[#7CC8F5] text-[#2B2B33] p-4 sm:p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 bg-[#FFFDF7] pixel-box p-4">
        <div>
          <h1 className="text-2xl font-black tracking-wide">
            動物奔跑 — 精靈總覽頁（6× 放大檢查）
          </h1>
          <p className="text-sm font-bold text-[#4A4A55] mt-1">
            藍天背景（#7CC8F5）· 關閉平滑 · 檢查輪廓、臉部錨點與障礙物/得分物尺寸
          </p>
        </div>
        <a
          href={window.location.pathname}
          className="pixel-btn bg-[#FFE04A] text-[#2B2B33] font-black px-4 py-2 text-sm min-h-[48px] inline-flex items-center"
        >
          返回遊戲
        </a>
      </header>

      <div className="space-y-8">
        {CONFIG.CHARACTERS.map((char) => {
          const cached = atlas.characters[char.id];
          return (
            <section
              key={char.id}
              className="bg-[#A3DAF9] pixel-box p-4 space-y-4"
            >
              <h2 className="text-xl font-black bg-[#FFFDF7] inline-block px-3 py-1 border-3 border-[#2B2B33]">
                {char.name}（障礙物：{char.obstacle.name} ／ 得分物：
                {char.collectible.name}）
              </h2>

              {/* 身體姿勢幀（疊合正常臉，方便確認整體效果）+ 純身體幀 */}
              <div>
                <h3 className="text-sm font-black mb-2">
                  姿勢精靈（含正常臉疊合）
                </h3>
                <div className="flex flex-wrap gap-3">
                  <ZoomSpriteCard
                    label={`${char.name} 跑步 1`}
                    source={cached.body.run1}
                    overlay={cached.faces.normal}
                    overlayOffset={char.sprites.faceAnchor.run1}
                  />
                  <ZoomSpriteCard
                    label={`${char.name} 跑步 2`}
                    source={cached.body.run2}
                    overlay={cached.faces.normal}
                    overlayOffset={char.sprites.faceAnchor.run2}
                  />
                  <ZoomSpriteCard
                    label={`${char.name} 跳躍`}
                    source={cached.body.jump}
                    overlay={cached.faces.normal}
                    overlayOffset={char.sprites.faceAnchor.jump}
                  />
                  <ZoomSpriteCard
                    label={`${char.name} 大笑預覽`}
                    source={cached.body.run1}
                    overlay={cached.faces.laugh}
                    overlayOffset={char.sprites.faceAnchor.run1}
                  />
                  <ZoomSpriteCard
                    label={`${char.name} 受傷預覽`}
                    source={cached.body.run1}
                    overlay={cached.faces.hurt}
                    overlayOffset={char.sprites.faceAnchor.run1}
                  />
                </div>
              </div>

              {/* 獨立臉部疊圖層 */}
              <div>
                <h3 className="text-sm font-black mb-2">獨立臉部疊圖層</h3>
                <div className="flex flex-wrap gap-3">
                  {faceList.map((expr) => (
                    <ZoomSpriteCard
                      key={expr}
                      label={`${char.name} ${faceLabels[expr]}`}
                      source={cached.faces[expr]}
                    />
                  ))}
                </div>
              </div>

              {/* 障礙物三尺寸 + 得分物 */}
              <div>
                <h3 className="text-sm font-black mb-2">
                  障礙物（S / M / L）與得分物
                </h3>
                <div className="flex flex-wrap gap-3">
                  {sizeList.map((sz) => (
                    <ZoomSpriteCard
                      key={sz}
                      label={`${char.obstacle.name} ${sz}`}
                      source={cached.obstacles[sz]}
                    />
                  ))}
                  <ZoomSpriteCard
                    label={`得分物：${char.collectible.name}`}
                    source={cached.collectible}
                  />
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
