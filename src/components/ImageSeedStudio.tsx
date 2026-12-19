import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { extractWallpaperSeeds, Hct, argbFromHex } from '../drop-in';
import { AospExpressiveSlider } from '../drop-in';
import { AospExpressiveSwitch } from '../drop-in';
import type { SiteState } from '../state';

/**
 * 上传图片 → 模糊 / 压暗当背景 → 从图片像素取主题色。
 *
 * 口径来自两处用户仓库描述：
 *  · sandtrix-vite src/theme/imagePalette.ts 第 7 轮「纯前端、零依赖：canvas 降采样
 *    + 量化直方图 + 打分排序，图片只在本地 canvas 上读一次，不上传服务器」；
 *  · 实验田 drop-in/components/AmbientBackdrop.tsx（loadImage / compressImage /
 *    extractCandidatesFromSrc / 64px 降采样 / blur + darken 背景层）。
 * 候选色由实验田 drop-in/aosp/dynamicColor.ts 的 extractWallpaperSeeds 给出：
 * MCU QuantizerWsmeans(CIELAB) + Score.score() 精确实现，属 A 层算法真值；
 * 不另写一套 HSV 打分，避免与实验田取色链分叉。
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function compressImage(src: string): Promise<string> {
  const img = await loadImage(src);
  const scale = Math.min(1, 1280 / img.width);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.85);
}

async function extractSeeds(src: string): Promise<string[]> {
  const img = await loadImage(src);
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = Math.max(1, Math.round((64 * img.height) / img.width));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  return extractWallpaperSeeds(data, 4);
}

const WAVE = { r: 0.32, g: 0.45, b: 0.72, a: 0.22 };
const SPARK = { r: 1, g: 1, b: 1, a: 0.55 };

export function ImageSeedStudio({ st }: { st: SiteState }) {
  const [src, setSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [candidates, setCandidates] = useState<string[]>([]);
  const [blur, setBlur] = useState(18);
  const [dim, setDim] = useState(45);
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const t = st.theme;

  /* 本站布局决策：讲解站有大段正文直接落在页面底色上（实验田是卡片式布局），
     启用图片背景时给正文/侧栏垫一层半透明 surface，保证文字对比；背景仍透出约 24%。 */
  useEffect(() => {
    document.body.dataset.backdrop = src && enabled ? 'on' : 'off';
    return () => { delete document.body.dataset.backdrop; };
  }, [src, enabled]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setBusy(true);
      try {
        const compressed = await compressImage(reader.result);
        const seeds = await extractSeeds(compressed);
        setSrc(compressed);
        setFileName(file.name);
        setCandidates(seeds);
        setEnabled(true);
        if (seeds.length) st.setSeed(seeds[0]);
      } finally {
        setBusy(false);
        e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const clear = () => {
    setSrc(null); setFileName(''); setCandidates([]); setEnabled(true);
  };

  return (
    <div className="cn-image-studio">
      {src && enabled && typeof document !== 'undefined' && createPortal(
        <>
          <div
            className="cn-backdrop" data-testid="cn-backdrop" aria-hidden="true"
            style={{ backgroundImage: `url(${src})`, filter: `blur(${blur}px)` }}
          />
          <div className="cn-backdrop-dim" aria-hidden="true" style={{ backgroundColor: `rgba(2, 6, 23, ${dim / 100})` }} />
        </>,
        document.body,
      )}

      <div className="cn-image-row">
        <label className="cn-image-upload">
          <input type="file" accept="image/*" onChange={handleUpload} data-testid="cn-image-input" aria-label="上传图片取主题色" />
          <span>{busy ? '正在分析像素…' : src ? '换一张图片' : '选择一张图片'}</span>
        </label>
        {src && <button type="button" className="cn-chip" onClick={clear}>移除背景与候选</button>}
        <span className="cn-image-file">{fileName || '图片只在本地 canvas 读取，不会上传到任何服务器'}</span>
      </div>

      {src && (
        <div className="cn-image-controls">
          <div className="cn-image-switch">
            <AospExpressiveSwitch
              checked={enabled} onChange={setEnabled} ariaLabel="启用图片背景"
              mode="framework" waveColor={WAVE} sparkleColor={SPARK}
              sparkleStrength={0.55} distortionStrength={0.35} systemUiShape="circle"
              speedMultiplier={1} densityScale={1} accentHex={t.primary}
              onPrimaryHex={t.onPrimary} outlineHex={t.outline}
            />
            <span>铺作背景</span>
          </div>
          <div className="cn-image-sliders">
            <AospExpressiveSlider
              label="模糊程度 (backdrop blur)" value={blur} min={0} max={60} step={1}
              size="xs" compact unit="px" accentHex={t.primary} theme={t} onChange={setBlur}
            />
            <AospExpressiveSlider
              label="压暗程度 (overlay)" value={dim} min={0} max={85} step={1}
              size="xs" compact unit="%" accentHex={t.primary} theme={t} onChange={setDim}
            />
          </div>
        </div>
      )}

      {candidates.length > 0 && (
        <div className="cn-image-seeds" data-testid="cn-image-candidates">
          <div className="cn-card-sub">从图片像素取出的候选种子色（MCU QuantizerWsmeans + Score.java）</div>
          <div className="cn-image-seed-grid">
            {candidates.map((hex, i) => {
              const hct = Hct.fromInt(argbFromHex(hex));
              return (
                <button
                  key={`${hex}-${i}`} type="button"
                  className={`cn-image-seed ${st.seed.toLowerCase() === hex.toLowerCase() ? 'on' : ''}`}
                  data-seed={hex}
                  onClick={() => st.setSeed(hex)}
                >
                  <i style={{ background: hex }} />
                  <span className="cn-image-seed-label">Score #{i + 1}</span>
                  <span className="cn-mono">{hex.toUpperCase()}</span>
                  <span className="cn-image-seed-hct">H {Math.round(hct.hue)}° · C {Math.round(hct.chroma)} · T {Math.round(hct.tone)}</span>
                </button>
              );
            })}
          </div>
          <p className="cn-note">点任一候选即把它设为整站种子，整页由 <span className="cn-mono">buildM3Theme</span> 重新取色；背景只作装饰，不参与取色计算。四色预览圆、10 色方案卡与 tone 阶梯会同步跟着变。</p>
        </div>
      )}
    </div>
  );
}
