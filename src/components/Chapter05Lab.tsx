import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  Volume2,
  Waves,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  ColorSpecVersion,
  ContrastLevel,
  M3Theme,
  SCHEME_VARIANTS,
  SchemeVariant,
} from '../aosp/dynamicScheme';
import {
  contrastRatioFromHex,
  deltaE2000,
  deltaE76,
  hexToRgbaTuple,
  argbFromHex,
} from '../aosp/colorUtils';
import { Hct } from '../aosp/hct';
import { ScoredSeed, extractSeedsFromRgba } from '../aosp/quantizer';
import { RIPPLE_FRAGMENT_SHADER } from '../aosp/shaders';
import { AospRippleSurface } from '../aosp/components/AospRippleSurface';
import { ExpressiveSlider } from '../aosp/components/ExpressiveSlider';
import { FloatingToolbar } from '../aosp/components/FloatingToolbar';
import { LoadingIndicator } from '../aosp/components/LoadingIndicator';
import { MaterialButtonGroup } from '../aosp/components/MaterialButtonGroup';
import { MaterialSwitch } from '../aosp/components/MaterialSwitch';
import { SplitButton } from '../aosp/components/SplitButton';
import { SAMPLE_ARTWORK_PRESETS } from '../data/colorArchive';
import { LeadBlock, SchemePlatter, SectionFrame } from './ColorPrimitives';

const TONE_STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100] as const;

const AOSP_SOURCE_SNIPPETS = [
  {
    id: 'colorspec',
    label: 'ColorSpec2025 & SchemeCmf',
    path: 'frameworks/base / material-color-utilities · ColorSpec2025.java & SchemeCmf.java',
    code: `// AOSP ColorSpec2025 与 SchemeCmf 动态角色映射核心逻辑
// 1) HCT 将人眼感知的色相 (CAM16 Hue)、彩度 (CAM16 Chroma) 与明度 (CIE L* Tone) 解耦
// 2) ContrastCurve 根据对比度档位 (0.0 / 0.5 / 1.0) 动态缩放前景与背景的 Tone 差：
//    |Tone_bg - Tone_fg| >= 40  => 严格保证 WCAG >= 3.0:1
//    |Tone_bg - Tone_fg| >= 50  => 严格保证 WCAG >= 4.5:1 (AA 正文)
// 3) ColorSpec2025 针对黄色区 (H 60°–125°) 收紧亮面与主色 Tone，并引入 Fixed / FixedDim 角色：
primary        = ContrastCurve(40, 40, 30, 20)  // Light; Dark 为 (80, 80, 85, 90)
primaryFixed   = TonalPalette.primary.tone(90)  // 跨明暗模式保持一致的固定强调底
surfaceLowest  = TonalPalette.neutral.tone(isDark ? 4 : 100)
surfaceHigh    = TonalPalette.neutral.tone(isDark ? 17 : 92)`,
  },
  {
    id: 'ripple',
    label: 'RippleShader.java (WebGL2)',
    path: 'frameworks/base/graphics/java/android/graphics/drawable/RippleShader.java → GLSL ES 3.00',
    code: RIPPLE_FRAGMENT_SHADER,
  },
  {
    id: 'shapes',
    label: 'MaterialShapes & Morph',
    path: 'material-components-android 1.14.0 · MaterialShapes.java + androidx.graphics.shapes',
    code: `// AOSP Expressive LoadingIndicator 7 形变序列：
// SoftBurst -> Cookie9 -> Pentagon -> Pill -> Sunny -> Cookie4 -> Oval
// 每种几何均先以 radial normalize(shape, radial = true) 归一化到 [0, 1] 包围盒，
// 再通过重采样对齐 24 段三次贝塞尔控制点，确保任意相邻两形之间无拓扑撕裂地连续形变。
public static final RoundedPolygon SOFT_BURST = normalize(star(10, 1.0f, 0.77f, 0.20f), true);
public static final RoundedPolygon COOKIE_9   = normalize(star(9,  1.0f, 0.80f, 0.50f), true);
public static final RoundedPolygon PENTAGON   = normalize(regularPolygon(5, 0.32f), true);`,
  },
  {
    id: 'controls',
    label: 'Switch / Slider / SplitButton',
    path: 'res/xml/m3_comp_switch.xml · m3_comp_slider.xml · m3_split_button_inner_corner_size_state_list.xml',
    code: `// 1. MaterialSwitch (52×32dp track):
//    thumb: 16dp (unchecked no-icon) / 24dp (with-icon or checked) -> 28dp (pressed)
//    state-layer: 40×40dp constrained ripple + pointer drag-snap threshold
// 2. BaseSlider (m3_comp_slider):
//    handle: 4dp rest -> 2dp pressed (0.5x) | track gap: 6dp | end stop dot: 4dp
// 3. MaterialButtonGroup.Connected & SplitButton:
//    gap: 2dp | outerCorner: 50% | innerCorner: 8dp (4dp pressed / 50% checked)
//    SplitButton innerCorner: 4dp default -> 12dp pressed -> 50% menu open`,
  },
];

export interface Chapter05LabProps {
  seedHex: string;
  seedName: string;
  setSeed: (hex: string) => void;
  variant: SchemeVariant;
  setVariant: (v: SchemeVariant) => void;
  specVersion: ColorSpecVersion;
  setSpecVersion: (s: ColorSpecVersion) => void;
  contrastLevel: ContrastLevel;
  setContrastLevel: (c: ContrastLevel) => void;
  isDark: boolean;
  setDark: (d: boolean) => void;
  theme: M3Theme;
  lightTheme: M3Theme;
  darkTheme: M3Theme;
}

export const Chapter05Lab: React.FC<Chapter05LabProps> = ({
  seedHex,
  seedName,
  setSeed,
  variant,
  setVariant,
  specVersion,
  setSpecVersion,
  contrastLevel,
  setContrastLevel,
  isDark,
  setDark,
  theme,
  lightTheme,
  darkTheme,
}) => {
  const [toneVal, setToneVal] = useState(60);

  // Image color extraction studio
  const [backdropUrl, setBackdropUrl] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState('');
  const [candidates, setCandidates] = useState<ScoredSeed[]>([]);
  const [enableBackdrop, setEnableBackdrop] = useState(true);
  const [blurPx, setBlurPx] = useState(20);
  const [dimPct, setDimPct] = useState(48);
  const [extracting, setExtracting] = useState(false);

  // AOSP Expressive component showcase states
  const [mainSwitchOn, setMainSwitchOn] = useState(true);
  const [iconSwitchOn, setIconSwitchOn] = useState(true);
  const [dotSwitchOn, setDotSwitchOn] = useState(false);
  const [sliderMedia, setSliderMedia] = useState(64);
  const [sliderBright, setSliderBright] = useState(75);
  const [sliderHaptic, setSliderHaptic] = useState(3);
  const [groupMode, setGroupMode] = useState<'hct' | 'lab' | 'rgb'>('hct');
  const [loadingContained, setLoadingContained] = useState(true);
  const [loadingRunning, setLoadingRunning] = useState(true);
  const [activeShape, setActiveShape] = useState({ aosp: 'MaterialShapes.SOFT_BURST', label: '柔光星芒' });
  const [toolbarVibrant, setToolbarVibrant] = useState(false);
  const [toolbarActionNote, setToolbarActionNote] = useState('点击工具栏按钮体验 AOSP 水波纹与配色联动');
  const [sourceTab, setSourceTab] = useState('colorspec');
  const [copiedCode, setCopiedCode] = useState(false);

  const primaryPalette = theme.palettes.primary;
  const toneHex = Hct.from(primaryPalette.hue, primaryPalette.chroma, toneVal).toInt();
  const toneHexStr = `#${((toneHex >>> 0) & 0xffffff).toString(16).padStart(6, '0').toUpperCase()}`;
  const seedHct = Hct.fromInt(argbFromHex(seedHex));

  const runExtractionFromDataUrl = useCallback(
    async (dataUrl: string, label: string) => {
      setExtracting(true);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = dataUrl;
        });
        const sampleCanvas = document.createElement('canvas');
        sampleCanvas.width = 64;
        sampleCanvas.height = Math.max(1, Math.round((64 * img.height) / Math.max(1, img.width)));
        const ctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(img, 0, 0, sampleCanvas.width, sampleCanvas.height);
          const { data } = ctx.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height);
          const scored = extractSeedsFromRgba(data, 4);
          setCandidates(scored);
          setBackdropUrl(dataUrl);
          setSourceLabel(label);
          setEnableBackdrop(true);
          if (scored.length > 0) setSeed(scored[0].hex);
        }
      } finally {
        setExtracting(false);
      }
    },
    [setSeed]
  );

  const handlePresetArtwork = (presetId: string) => {
    const preset = SAMPLE_ARTWORK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    preset.renderToCanvas(ctx, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    void runExtractionFromDataUrl(dataUrl, `预设画稿 · ${preset.name}`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void runExtractionFromDataUrl(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    document.body.dataset.backdrop = backdropUrl && enableBackdrop ? 'on' : 'off';
    return () => {
      delete document.body.dataset.backdrop;
    };
  }, [backdropUrl, enableBackdrop]);

  const activeSnippet = AOSP_SOURCE_SNIPPETS.find((s) => s.id === sourceTab) ?? AOSP_SOURCE_SNIPPETS[0];
  const rippleWave = hexToRgbaTuple(theme.primary, 0.22);
  const rippleOnPrimary = hexToRgbaTuple(theme.onPrimary, 0.25);
  const sparkle = { r: 1, g: 1, b: 1, a: 0.5 };

  const activeVariantMeta = SCHEME_VARIANTS.find((v) => v.id === variant) ?? SCHEME_VARIANTS[0];

  return (
    <SectionFrame
      id="s05"
      num="05"
      kicker="整合篇 · 从关系到可计算坐标的工程转译"
      title="把关系编成算法：AOSP Material 3 Expressive 取色与组件移植"
    >
      {backdropUrl &&
        enableBackdrop &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 -z-20 scale-105 bg-cover bg-center transition-all duration-300"
              style={{ backgroundImage: `url(${backdropUrl})`, filter: `blur(${blurPx}px)` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 -z-10 transition-colors duration-300"
              style={{ backgroundColor: `rgba(10, 14, 18, ${dimPct / 100})` }}
            />
          </>,
          document.body
        )}

      <LeadBlock>
        前四章拆解了「名字如何锚定颜色」：传统色靠<strong>物象、时令、工艺与礼制</strong>定名，现代规范则把名字纯化为<strong>坐标别名</strong>。但若把视角转回现代设计工程，一个反常识的事实浮现出来：<strong>整套系统越是高度坐标化，顶端反而越依赖「关系性命名」</strong>。给界面一个「天水碧 #5AA4AE」，它并不能直接变成一整套可用界面——真正决定五支色板怎么旋转、明暗反差怎么分配的，是「柔和（Tonal Spot）」「表现（Expressive）」「果盘（Fruit Salad）」这些只指关系、不指固定色值的算法策略。
      </LeadBlock>

      <p>
        整座页面正是这一机制的活体样本：你在任一章节点击色卡，或在本章切换方案与对比度，全站背景、容器阶梯、文字对比度、WebGL2 触控水波纹与滑块形变都会由 <strong>AOSP Material Color Utilities（ColorSpec2021 / ColorSpec2025 + SchemeCmf）</strong> 现场重算——没有任何静态写死的配色表。
      </p>

      {/* 05.1 Global Dynamic Color Control Console */}
      <div
        style={{
          backgroundColor: 'var(--c-surface-lowest)',
          borderColor: 'var(--c-outline-variant)',
        }}
        className="rounded-2xl border p-5 sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[var(--c-on-surface)]">
              05.1 · 动态取色总控台（Seed → Spec → Contrast → Dark Mode）
            </h3>
            <p className="mt-0.5 text-xs text-[var(--c-on-surface-variant)]">
              对比 Android 12–15（ColorSpec 2021）与 Android 16+ Expressive（ColorSpec 2025）的色相/对比度策略差异
            </p>
          </div>
          <SplitButton
            label="重置天水碧"
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            onPrimaryClick={() => {
              setSeed('#5AA4AE');
              setVariant('tonal_spot');
              setSpecVersion('2025');
              setContrastLevel(0);
            }}
            theme={theme}
            menuItems={[
              {
                id: 'tianshui',
                label: '天水碧 · 柔和默认',
                detail: '#5AA4AE',
                onSelect: () => {
                  setSeed('#5AA4AE');
                  setVariant('tonal_spot');
                },
              },
              {
                id: 'yanzhi',
                label: '胭脂 · 表现撞色',
                detail: '#9D2933',
                onSelect: () => {
                  setSeed('#9D2933');
                  setVariant('expressive');
                },
              },
              {
                id: 'qiuxiang',
                label: '秋香色 · CMF 2025',
                detail: '#D9B611',
                onSelect: () => {
                  setSeed('#D9B611');
                  setVariant('cmf');
                  setSpecVersion('2025');
                },
              },
              {
                id: 'mushan',
                label: '暮山紫 · 鲜活高对比',
                detail: '#A4ABD6',
                onSelect: () => {
                  setSeed('#A4ABD6');
                  setVariant('vibrant');
                  setContrastLevel(0.5);
                },
              },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div
              style={{
                backgroundColor: 'var(--c-surface-low)',
                borderColor: 'var(--c-outline-variant)',
              }}
              className="flex items-center gap-3.5 rounded-xl border p-3.5"
            >
              <span
                className="h-12 w-12 shrink-0 rounded-xl border border-black/10 dark:border-white/15"
                style={{ backgroundColor: seedHex }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-[var(--c-on-surface)]">
                    当前种子 · {seedName}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[var(--c-primary)]">
                    {seedHex}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-xs tabular-nums text-[var(--c-on-surface-variant)]">
                  H {Math.round(seedHct.hue)}° · C {seedHct.chroma.toFixed(1)} · T {Math.round(seedHct.tone)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--c-outline-variant)]/60 px-4 py-3">
              <div>
                <div className="text-sm font-medium text-[var(--c-on-surface)]">
                  明暗极性（MaterialSwitch）
                </div>
                <div className="text-xs text-[var(--c-on-surface-variant)]">
                  {isDark ? '深色模式 · Surface Tone 6' : '浅色模式 · Surface Tone 98'}
                </div>
              </div>
              <MaterialSwitch
                checked={isDark}
                onChange={setDark}
                ariaLabel="切换浅色或深色动态方案"
                mode="framework"
                waveColor={rippleWave}
                sparkleColor={sparkle}
                accentHex={theme.primary}
                onPrimaryHex={theme.onPrimary}
                outlineHex={theme.outline}
              />
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div>
              <div className="mb-2 text-xs font-medium text-[var(--c-on-surface-variant)]">
                AOSP 规范代际（ColorSpec 2021 vs ColorSpec 2025）
              </div>
              <MaterialButtonGroup
                ariaLabel="选择 AOSP ColorSpec 规范版本"
                theme={theme}
                value={specVersion}
                onChange={setSpecVersion}
                options={[
                  { id: '2021', label: 'ColorSpec 2021 (A12–15 基线)' },
                  { id: '2025', label: 'ColorSpec 2025 (M3 Expressive)' },
                ]}
              />
            </div>

            <div>
              <div className="mb-2 text-xs font-medium text-[var(--c-on-surface-variant)]">
                无障碍对比度曲线（ContrastLevel · ContrastCurve）
              </div>
              <MaterialButtonGroup
                ariaLabel="选择 ContrastLevel 对比度档位"
                theme={theme}
                value={contrastLevel}
                onChange={setContrastLevel}
                options={[
                  { id: 0, label: '标准 0.0 (≥4.5:1)' },
                  { id: 0.5, label: '增强 0.5 (≥5.5:1)' },
                  { id: 1, label: '高对比 1.0 (≥7.0:1 AAA)' },
                ]}
              />
            </div>

            <p className="text-xs leading-relaxed text-[var(--c-on-surface-variant)]">
              提示：试试把种子切到高明度的「秋香色 #D9B611」或「凝脂 #F5F2E9」，再切换{' '}
              <span className="font-mono">ColorSpec 2025</span> 与{' '}
              <span className="font-mono">高对比 1.0</span>——算法会自动压低主色 Tone 并修正{' '}
              <span className="font-mono">onPrimary</span>，确保读数依然严格满足 WCAG AA/AAA。
            </p>
          </div>
        </div>
      </div>

      {/* 05.2 Stage 1: QuantizerWsmeans + Score */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-[var(--c-on-surface)]">
          05.2 · 流水线第一站：像素聚类与主色评分（QuantizerWsmeans + Score）
        </h3>
        <p>
          在进入坐标系之前，系统往往先面对一张壁纸或器物照片。AOSP 不直接取平均色（平均色通常会塌缩成浑浊的灰褐色），而是先以{' '}
          <span className="font-mono text-[13.5px]">QuantizerWsmeans</span> 在 CIE L*a*b* 空间对像素聚类，再交由{' '}
          <span className="font-mono text-[13.5px]">Score.java</span> 综合「色相扇区占比（70%）」与「彩度激励（30%）」排序筛选，同时强制候选色之间的色相夹角拉开，避免给出四个几乎相同的颜色。
        </p>

        <div
          style={{
            backgroundColor: 'var(--c-surface-lowest)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="space-y-4 rounded-2xl border p-5"
        >
          <div className="flex flex-wrap items-center gap-3">
            <label
              style={{
                backgroundColor: theme.primary,
                color: theme.onPrimary,
              }}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-90"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{extracting ? '正在聚类评分…' : backdropUrl ? '上传其他本地图片' : '上传本地图片取色'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="sr-only"
                aria-label="上传本地图片提取主题种子色"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              {SAMPLE_ARTWORK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetArtwork(preset.id)}
                  style={{
                    backgroundColor: 'var(--c-surface-container)',
                    color: 'var(--c-on-surface)',
                    borderColor: 'var(--c-outline-variant)',
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium whitespace-nowrap transition-colors hover:opacity-85"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-[var(--c-primary)]" aria-hidden="true" />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>

            {backdropUrl && (
              <button
                type="button"
                onClick={() => {
                  setBackdropUrl(null);
                  setSourceLabel('');
                  setCandidates([]);
                }}
                className="ml-auto text-xs font-medium text-[var(--c-primary)] underline-offset-4 hover:underline"
              >
                移除背景与候选
              </button>
            )}
          </div>

          <div className="text-xs text-[var(--c-on-surface-variant)]">
            {sourceLabel
              ? `当前取色源：${sourceLabel}（全部在本地 Canvas 像素运算，不上传服务器；环境模糊背景仅作视觉氛围，不参与二次取色）`
              : '点选上方预设画稿或上传任意本地图片，立即运行 MCU QuantizerWsmeans + Score 提取候选种子。'}
          </div>

          {backdropUrl && (
            <div className="grid grid-cols-1 gap-5 border-t border-[var(--c-outline-variant)]/50 pt-4 sm:grid-cols-12">
              <div className="flex items-center justify-between gap-3 sm:col-span-4">
                <span className="text-xs font-medium text-[var(--c-on-surface)]">铺作全站氛围背景</span>
                <MaterialSwitch
                  checked={enableBackdrop}
                  onChange={setEnableBackdrop}
                  ariaLabel="铺作全站氛围背景"
                  mode="framework"
                  waveColor={rippleWave}
                  sparkleColor={sparkle}
                  accentHex={theme.primary}
                  onPrimaryHex={theme.onPrimary}
                  outlineHex={theme.outline}
                />
              </div>
              <div className="sm:col-span-4">
                <ExpressiveSlider
                  label="背景模糊半径"
                  value={blurPx}
                  min={0}
                  max={60}
                  step={1}
                  size="xs"
                  compact
                  unit="px"
                  theme={theme}
                  onChange={setBlurPx}
                />
              </div>
              <div className="sm:col-span-4">
                <ExpressiveSlider
                  label="暗色压暗遮罩"
                  value={dimPct}
                  min={0}
                  max={85}
                  step={1}
                  size="xs"
                  compact
                  unit="%"
                  theme={theme}
                  onChange={setDimPct}
                />
              </div>
            </div>
          )}

          {candidates.length > 0 && (
            <div className="grid grid-cols-1 gap-3 border-t border-[var(--c-outline-variant)]/50 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              {candidates.map((cand, idx) => {
                const isSel = cand.hex.toLowerCase() === seedHex.toLowerCase();
                return (
                  <AospRippleSurface
                    key={`${cand.hex}-${idx}`}
                    role="button"
                    tabIndex={0}
                    ariaPressed={isSel}
                    onClick={() => setSeed(cand.hex)}
                    color={rippleWave}
                    maskRadius={14}
                    style={{
                      backgroundColor: isSel ? 'var(--c-primary-container)' : 'var(--c-surface-low)',
                      borderColor: isSel ? 'var(--c-primary)' : 'var(--c-outline-variant)',
                    }}
                    className="rounded-[14px] border p-3 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-10 w-10 shrink-0 rounded-lg border border-black/10"
                        style={{ backgroundColor: cand.hex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--c-on-surface)]">
                          <span>Score #{idx + 1}</span>
                          <span className="font-mono">{cand.hex}</span>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--c-on-surface-variant)]">
                          H {Math.round(cand.hct.hue)}° · C {Math.round(cand.hct.chroma)} · T{' '}
                          {Math.round(cand.hct.tone)}
                        </div>
                      </div>
                    </div>
                  </AospRippleSurface>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 05.3 Stage 2 & 3: 10 Variants + HCT 13-tone ladder + Light/Dark Audit */}
      <div className="space-y-5">
        <h3 className="text-lg font-semibold text-[var(--c-on-surface)]">
          05.3 · 流水线第二、三站：10 套关系策略与 HCT 13 阶明度梯
        </h3>
        <p>
          选定种子后，<strong>DynamicScheme</strong> 把同一个种子色送进十种截然不同的关系规则：前 4 项对应 Android 系统壁纸取色器（ThemePicker）的四色盘选项，后 6 项来自 MCU 完整色板生成器（含最新的 2025/2026 <span className="font-mono text-[13.5px]">SchemeCmf</span> 工业材质比例色板）。每张卡片上的四格圆盘由 <span className="font-mono text-[13.5px]">ColorProvider.kt</span> 算法现场渲染——切换方案时，变化的不是某个固定 HEX，而是整套五支色板的旋转与彩度约束。
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SCHEME_VARIANTS.map((item) => {
            const active = variant === item.id;
            return (
              <AospRippleSurface
                key={item.id}
                role="button"
                tabIndex={0}
                ariaPressed={active}
                onClick={() => setVariant(item.id)}
                color={rippleWave}
                maskRadius={16}
                style={{
                  backgroundColor: active ? 'var(--c-primary-container)' : 'var(--c-surface-lowest)',
                  borderColor: active ? 'var(--c-primary)' : 'var(--c-outline-variant)',
                }}
                className="flex items-center gap-3.5 rounded-2xl border p-3.5 transition-colors"
              >
                <SchemePlatter
                  seedHex={seedHex}
                  variant={item.id}
                  isDark={isDark}
                  specVersion={specVersion}
                  compact
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className="text-sm font-semibold"
                      style={{
                        color: active ? 'var(--c-on-primary-container)' : 'var(--c-on-surface)',
                      }}
                    >
                      {item.name} · {item.englishName}
                    </span>
                    <span
                      className="shrink-0 font-mono text-[11px]"
                      style={{
                        color: active ? 'var(--c-on-primary-container)' : 'var(--c-on-surface-variant)',
                      }}
                    >
                      {item.group === 'themepicker' ? 'ThemePicker' : 'MCU 全量'}
                    </span>
                  </div>
                  <div
                    className="mt-0.5 truncate text-xs"
                    style={{
                      color: active ? 'var(--c-on-primary-container)' : 'var(--c-on-surface-variant)',
                    }}
                  >
                    {item.hint}
                  </div>
                  <div
                    className="mt-0.5 font-mono text-[11px] opacity-75"
                    style={{
                      color: active ? 'var(--c-on-primary-container)' : 'var(--c-on-surface-variant)',
                    }}
                  >
                    {item.aospRef}
                  </div>
                </div>
              </AospRippleSurface>
            );
          })}
        </div>

        {/* 13-tone HCT ladder */}
        <div
          style={{
            backgroundColor: 'var(--c-surface-lowest)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="space-y-4 rounded-2xl border p-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-[var(--c-on-surface)]">
                主色板 TonalPalette 13 阶真实落点（当前：{activeVariantMeta.name}）
              </div>
              <div className="text-xs text-[var(--c-on-surface-variant)]">
                HCT 的核心工程价值在于可预测的对比度：任意两阶若 |ΔTone| ≥ 40，对比度必 ≥ 3.0:1；|ΔTone| ≥ 50，必 ≥ 4.5:1。
              </div>
            </div>
            <span className="font-mono text-xs tabular-nums text-[var(--c-on-surface-variant)]">
              H {Math.round(primaryPalette.hue)}° · C {primaryPalette.chroma.toFixed(1)}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-13">
            {TONE_STEPS.map((tStep) => {
              const hex = `#${((Hct.from(primaryPalette.hue, primaryPalette.chroma, tStep).toInt() >>> 0) & 0xffffff)
                .toString(16)
                .padStart(6, '0')
                .toUpperCase()}`;
              const isSelected = toneVal === tStep;
              return (
                <button
                  key={tStep}
                  type="button"
                  onClick={() => setToneVal(tStep)}
                  style={{
                    borderColor: isSelected ? 'var(--c-primary)' : 'var(--c-outline-variant)',
                    backgroundColor: isSelected ? 'var(--c-primary-container)' : 'transparent',
                  }}
                  className="flex flex-col items-center rounded-xl border p-1.5 text-center transition-colors"
                >
                  <span
                    className="h-7 w-full rounded-md border border-black/10 dark:border-white/10"
                    style={{ backgroundColor: hex }}
                    aria-hidden="true"
                  />
                  <span className="mt-1 font-mono text-[10.5px] font-semibold tabular-nums text-[var(--c-on-surface)]">
                    T{tStep}
                  </span>
                  <span className="font-mono text-[9.5px] tabular-nums text-[var(--c-on-surface-variant)]">
                    {hex.slice(1)}
                  </span>
                </button>
              );
            })}
          </div>

          <ExpressiveSlider
            label="连续探测感知明度 Tone（AOSP BaseSlider · 4dp→2dp 按压形变）"
            value={toneVal}
            min={0}
            max={100}
            step={1}
            size="m"
            unit="T"
            icon={<Sun className="h-5 w-5" />}
            theme={theme}
            onChange={setToneVal}
          />

          <div className="grid grid-cols-2 gap-3 border-t border-[var(--c-outline-variant)]/50 pt-3 font-mono text-xs tabular-nums sm:grid-cols-4">
            <div>
              <span className="block text-[11px] text-[var(--c-on-surface-variant)]">当前阶色值</span>
              <strong className="text-[var(--c-on-surface)]">{toneHexStr}</strong>
            </div>
            <div>
              <span className="block text-[11px] text-[var(--c-on-surface-variant)]">与种子色 ΔE76 / ΔE00</span>
              <strong className="text-[var(--c-on-surface)]">
                {deltaE76(toneHexStr, seedHex).toFixed(1)} / {deltaE2000(toneHexStr, seedHex).toFixed(1)}
              </strong>
            </div>
            <div>
              <span className="block text-[11px] text-[var(--c-on-surface-variant)]">白底对比度 (#FFFFFF)</span>
              <strong className="text-[var(--c-on-surface)]">
                {contrastRatioFromHex('#FFFFFF', toneHexStr).toFixed(2)}:1
              </strong>
            </div>
            <div>
              <span className="block text-[11px] text-[var(--c-on-surface-variant)]">深底对比度 (#121415)</span>
              <strong className="text-[var(--c-on-surface)]">
                {contrastRatioFromHex('#121415', toneHexStr).toFixed(2)}:1
              </strong>
            </div>
          </div>
        </div>

        {/* 4 Palettes x 6 Key Tones */}
        <div
          style={{
            backgroundColor: 'var(--c-surface-lowest)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="overflow-x-auto rounded-2xl border"
        >
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--c-outline-variant)]/60 bg-[var(--c-surface-low)] text-[var(--c-on-surface-variant)]">
                <th className="px-4 py-3 font-semibold">色板角色</th>
                <th className="px-3 py-3 font-mono font-semibold">H / C</th>
                {[95, 90, 80, 60, 40, 20].map((t) => (
                  <th key={t} className="px-3 py-3 font-mono font-semibold">
                    T{t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--c-outline-variant)]/40 font-mono tabular-nums">
              {(['primary', 'secondary', 'tertiary', 'neutral'] as const).map((key) => {
                const pal = theme.palettes[key];
                return (
                  <tr key={key}>
                    <td className="px-4 py-3 font-sans font-semibold text-[var(--c-on-surface)]">
                      {key}
                    </td>
                    <td className="px-3 py-3 text-[var(--c-on-surface-variant)]">
                      {Math.round(pal.hue)}° / {pal.chroma.toFixed(1)}
                    </td>
                    {pal.tones.map((cell) => (
                      <td key={cell.tone} className="px-3 py-3">
                        <div className="inline-flex items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-sm border border-black/15 dark:border-white/15"
                            style={{ backgroundColor: cell.hex }}
                            aria-hidden="true"
                          />
                          <span className="text-[var(--c-on-surface)]">{cell.hex.slice(1)}</span>
                        </div>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Light vs Dark Token & Contrast Audit */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { title: '浅色方案 Token 核验', t: lightTheme },
            { title: '深色方案 Token 核验', t: darkTheme },
          ].map(({ title, t }) => {
            const priRatio = contrastRatioFromHex(t.primary, t.onPrimary);
            const surfRatio = contrastRatioFromHex(t.surface, t.onSurface);
            const rows: [string, string][] = [
              ['primary', t.primary],
              ['onPrimary', t.onPrimary],
              ['primaryContainer', t.primaryContainer],
              ['primaryFixed', t.primaryFixed],
              ['surface', t.surface],
              ['surfaceContainer', t.surfaceContainer],
              ['onSurface', t.onSurface],
              ['outline', t.outline],
            ];
            return (
              <div
                key={title}
                style={{
                  backgroundColor: 'var(--c-surface-lowest)',
                  borderColor: 'var(--c-outline-variant)',
                }}
                className="rounded-2xl border p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--c-on-surface)]">{title}</span>
                  <span className="font-mono text-[11px] text-[var(--c-on-surface-variant)]">
                    Spec {t.specVersion} · C={t.contrastLevel}
                  </span>
                </div>
                <div className="divide-y divide-[var(--c-outline-variant)]/40 text-xs">
                  {rows.map(([tokenName, hex]) => (
                    <div key={tokenName} className="flex items-center justify-between py-2 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-2 text-[var(--c-on-surface-variant)]">
                        <span
                          className="h-3.5 w-3.5 rounded-sm border border-black/15 dark:border-white/20"
                          style={{ backgroundColor: hex }}
                          aria-hidden="true"
                        />
                        {tokenName}
                      </span>
                      <strong className="text-[var(--c-on-surface)]">{hex}</strong>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-4 border-t border-[var(--c-outline-variant)]/50 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[var(--c-on-surface)]">
                    {priRatio >= 4.5 ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                    )}
                    <span>primary 对比 {priRatio.toFixed(2)}:1 {priRatio >= 4.5 ? 'AA 通过' : '偏低'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[var(--c-on-surface)]">
                    {surfRatio >= 4.5 ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                    )}
                    <span>surface 对比 {surfRatio.toFixed(2)}:1 {surfRatio >= 4.5 ? 'AA 通过' : '偏低'}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 05.4 Stage 4: Latest AOSP Material 3 Expressive Component Porting Showcase */}
      <div className="space-y-5 pt-2">
        <div>
          <h3 className="text-lg font-semibold text-[var(--c-on-surface)]">
            05.4 · 流水线第四站：AOSP 最新版 Material 3 Expressive 组件移植实验室
          </h3>
          <p className="mt-1 text-sm text-[var(--c-on-surface-variant)]">
            将动态算出的角色坐标注入按 AOSP / MDC-Android 1.14+ / Compose M3 Expressive 规范逐值移植的交互组件：包含 WebGL2 AGSL 水波纹着色器、弹簧拖拽开关、4dp→2dp 形变滑块、宽度守恒挤压按钮组、7 形变加载器与 64dp 浮动工具栏。
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: BaseSlider Showcase */}
          <div
            style={{
              backgroundColor: 'var(--c-surface-lowest)',
              borderColor: 'var(--c-outline-variant)',
            }}
            className="space-y-5 rounded-2xl border p-5 lg:col-span-7"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-[var(--c-on-surface)]">
                  BaseSlider · Expressive 带手柄滑块（m3_comp_slider）
                </h4>
                <p className="mt-0.5 text-xs text-[var(--c-on-surface-variant)]">
                  4dp 手柄按压收窄至 2dp（0.5×），保持 6dp 轨道断隙与 4dp 尾端 stop dot；拖动时弹出 inverseSurface 数值徽标。
                </p>
              </div>
              <span className="font-mono text-[11px] text-[var(--c-on-surface-variant)]">
                gap 6dp · handle 4→2dp
              </span>
            </div>

            <div className="space-y-4">
              <ExpressiveSlider
                label="XS 16dp 连续滑块（媒体音量）"
                value={sliderMedia}
                min={0}
                max={100}
                step={1}
                size="xs"
                unit="%"
                theme={theme}
                onChange={setSliderMedia}
              />
              <ExpressiveSlider
                label="M 40dp 内嵌图标滑块（屏幕亮度）"
                value={sliderBright}
                min={0}
                max={100}
                step={1}
                size="m"
                unit="%"
                icon={<Sun className="h-5 w-5" />}
                theme={theme}
                onChange={setSliderBright}
              />
              <ExpressiveSlider
                label="L 56dp 分段步进滑块（触感反馈档位）"
                value={sliderHaptic}
                min={0}
                max={5}
                step={1}
                size="l"
                showStops
                unit=" 档"
                icon={<Volume2 className="h-6 w-6" />}
                theme={theme}
                onChange={setSliderHaptic}
              />
            </div>
          </div>

          {/* Right: MaterialSwitch & MainSwitchPreference */}
          <div
            style={{
              backgroundColor: 'var(--c-surface-lowest)',
              borderColor: 'var(--c-outline-variant)',
            }}
            className="flex flex-col justify-between gap-4 rounded-2xl border p-5 lg:col-span-5"
          >
            <div>
              <h4 className="text-sm font-semibold text-[var(--c-on-surface)]">
                MaterialSwitch · 52×32dp 弹簧拖拽开关
              </h4>
              <p className="mt-0.5 text-xs text-[var(--c-on-surface-variant)]">
                未选 16dp 圆点 → 带图标/选中 24dp → 按压 28dp + 40×40dp 约束态水波纹；按住滑块可左右拖拽吸附。
              </p>
            </div>

            <AospRippleSurface
              role="button"
              tabIndex={0}
              ariaPressed={mainSwitchOn}
              onClick={() => setMainSwitchOn((v) => !v)}
              color={mainSwitchOn ? rippleOnPrimary : rippleWave}
              sparkleColor={sparkle}
              maskRadius={28}
              style={{
                backgroundColor: mainSwitchOn ? theme.primary : theme.surfaceContainerHigh,
                color: mainSwitchOn ? theme.onPrimary : theme.onSurface,
              }}
              className="rounded-[28px] px-5 py-4 transition-colors"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">自适应表达性触控反馈</div>
                  <div className="truncate text-xs opacity-80">
                    {mainSwitchOn ? 'MainSwitchPreference · 已开启' : '已关闭'}
                  </div>
                </div>
                <MaterialSwitch
                  checked={mainSwitchOn}
                  onChange={setMainSwitchOn}
                  ariaLabel="自适应表达性触控反馈主开关"
                  showIcons
                  mode="framework"
                  waveColor={mainSwitchOn ? rippleOnPrimary : rippleWave}
                  sparkleColor={sparkle}
                  accentHex={mainSwitchOn ? theme.onPrimary : theme.primary}
                  onPrimaryHex={theme.primary}
                  outlineHex={theme.outline}
                />
              </div>
            </AospRippleSurface>

            <div className="divide-y divide-[var(--c-outline-variant)]/50 rounded-xl border border-[var(--c-outline-variant)]/70">
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--c-on-surface)]">
                    带状态图标开关 (24→28dp)
                  </div>
                  <div className="text-xs text-[var(--c-on-surface-variant)]">
                    m3_comp_switch_thumb_icon
                  </div>
                </div>
                <MaterialSwitch
                  checked={iconSwitchOn}
                  onChange={setIconSwitchOn}
                  ariaLabel="带状态图标开关"
                  showIcons
                  mode="framework"
                  waveColor={rippleWave}
                  sparkleColor={sparkle}
                  accentHex={theme.primary}
                  onPrimaryHex={theme.onPrimary}
                  outlineHex={theme.outline}
                />
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--c-on-surface)]">
                    无图标圆点开关 (16→24→28dp)
                  </div>
                  <div className="text-xs text-[var(--c-on-surface-variant)]">
                    未选 16dp · 选中 24dp · 按下 28dp
                  </div>
                </div>
                <MaterialSwitch
                  checked={dotSwitchOn}
                  onChange={setDotSwitchOn}
                  ariaLabel="无图标圆点开关"
                  showIcons={false}
                  mode="framework"
                  waveColor={rippleWave}
                  sparkleColor={sparkle}
                  accentHex={theme.primary}
                  onPrimaryHex={theme.onPrimary}
                  outlineHex={theme.outline}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: MaterialButtonGroup + LoadingIndicator + FloatingToolbar */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* MaterialButtonGroup & FloatingToolbar */}
          <div
            style={{
              backgroundColor: 'var(--c-surface-lowest)',
              borderColor: 'var(--c-outline-variant)',
            }}
            className="space-y-5 rounded-2xl border p-5 lg:col-span-7"
          >
            <div>
              <h4 className="text-sm font-semibold text-[var(--c-on-surface)]">
                MaterialButtonGroup (Connected Squeeze) & FloatingToolbar (64dp)
              </h4>
              <p className="mt-0.5 text-xs text-[var(--c-on-surface-variant)]">
                按住按钮组任一项时触发宽度守恒挤压（邻项微缩），内圆角在 8dp → 4dp（按下）→ 50%（选中）之间切换；下方 64dp 浮动工具栏支持 Standard / Vibrant 双容器切换。
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--c-on-surface-variant)]">
                当前坐标系检验模式：{' '}
                <span className="font-mono text-[var(--c-primary)]">{groupMode.toUpperCase()}</span>
              </div>
              <MaterialButtonGroup
                ariaLabel="选择色彩空间检验视角"
                theme={theme}
                value={groupMode}
                onChange={setGroupMode}
                options={[
                  { id: 'hct', label: 'HCT 感知坐标' },
                  { id: 'lab', label: 'CIE L*a*b* 欧氏空间' },
                  { id: 'rgb', label: 'sRGB / HEX 编码' },
                ]}
              />
            </div>

            <div className="space-y-3 border-t border-[var(--c-outline-variant)]/50 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--c-on-surface-variant)]">
                  FloatingToolbarLayout（64dp · {toolbarVibrant ? 'Vibrant · primaryContainer' : 'Standard · surfaceContainer'}）
                </span>
                <button
                  type="button"
                  onClick={() => setToolbarVibrant((v) => !v)}
                  className="text-xs font-medium text-[var(--c-primary)] underline-offset-4 hover:underline"
                >
                  切换 {toolbarVibrant ? 'Standard' : 'Vibrant'} 风格
                </button>
              </div>

              <div className="overflow-x-auto pb-1">
                <FloatingToolbar
                  theme={theme}
                  vibrant={toolbarVibrant}
                  actions={[
                    {
                      id: 'hct',
                      label: '色相',
                      icon: <Sparkles className="h-4 w-4" />,
                      active: groupMode === 'hct',
                      onClick: () => {
                        setGroupMode('hct');
                        setToolbarActionNote('已切换至 HCT 感知空间检验视角');
                      },
                    },
                    {
                      id: 'layers',
                      label: '阶梯',
                      icon: <Layers className="h-4 w-4" />,
                      active: groupMode === 'lab',
                      onClick: () => {
                        setGroupMode('lab');
                        setToolbarActionNote('已切换至 CIE L*a*b* ΔE 色差视角');
                      },
                    },
                    {
                      id: 'ripple',
                      label: '水波',
                      icon: <Waves className="h-4 w-4" />,
                      active: groupMode === 'rgb',
                      onClick: () => {
                        setGroupMode('rgb');
                        setToolbarActionNote('已切换至 sRGB / HEX 硬件编码视角');
                      },
                    },
                  ]}
                  primaryAction={{
                    label: isDark ? '切浅色' : '切深色',
                    icon: <SlidersHorizontal className="h-4 w-4" />,
                    onClick: () => {
                      setDark(!isDark);
                      setToolbarActionNote(`已由 FloatingToolbar 主动作切换至${!isDark ? '深色' : '浅色'}模式`);
                    },
                  }}
                />
              </div>

              <div className="text-xs text-[var(--c-on-surface-variant)]">{toolbarActionNote}</div>
            </div>
          </div>

          {/* LoadingIndicator (MaterialShapes Morph) */}
          <div
            style={{
              backgroundColor: 'var(--c-surface-lowest)',
              borderColor: 'var(--c-outline-variant)',
            }}
            className="flex flex-col justify-between gap-4 rounded-2xl border p-5 lg:col-span-5"
          >
            <div>
              <h4 className="text-sm font-semibold text-[var(--c-on-surface)]">
                LoadingIndicator · MaterialShapes 多边形连续形变
              </h4>
              <p className="mt-0.5 text-xs text-[var(--c-on-surface-variant)]">
                移植自 Compose M3 Expressive 与 MDC <span className="font-mono">MaterialShapes.java</span>，在 7 个归一化圆角多边形之间无撕裂连续插值。
              </p>
            </div>

            <div
              style={{ backgroundColor: 'var(--c-surface-low)' }}
              className="flex items-center justify-between gap-4 rounded-2xl p-4"
            >
              <LoadingIndicator
                theme={theme}
                contained={loadingContained}
                running={loadingRunning}
                size={68}
                onShapeChange={(aosp, label) => setActiveShape({ aosp, label })}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[var(--c-on-surface)]">
                  当前形态 · {activeShape.label}
                </div>
                <div className="mt-0.5 truncate font-mono text-xs text-[var(--c-primary)]">
                  {activeShape.aosp}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLoadingRunning((r) => !r)}
                    style={{
                      backgroundColor: 'var(--c-surface-container-highest, var(--c-surface-highest))',
                      color: 'var(--c-on-surface)',
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
                  >
                    {loadingRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{loadingRunning ? '暂停观察' : '继续形变'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoadingContained((c) => !c)}
                    style={{
                      backgroundColor: 'var(--c-surface-container-highest, var(--c-surface-highest))',
                      color: 'var(--c-on-surface)',
                    }}
                    className="inline-flex h-8 items-center rounded-lg px-3 text-xs font-medium"
                  >
                    {loadingContained ? '无容器模式' : '容器模式'}
                  </button>
                </div>
              </div>
            </div>

            <div className="text-xs leading-relaxed text-[var(--c-on-surface-variant)]">
              序列：SoftBurst → Cookie9 → Pentagon → Pill → Sunny → Cookie4 → Oval（24 段三次贝塞尔重采样对齐）。
            </div>
          </div>
        </div>

        {/* AOSP Source & Porting Contract Viewer */}
        <div
          style={{
            backgroundColor: 'var(--c-surface-lowest)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="overflow-hidden rounded-2xl border"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--c-outline-variant)]/60 px-4 py-3">
            <MaterialButtonGroup
              ariaLabel="选择 AOSP 移植源码与规范片段"
              theme={theme}
              size="sm"
              connected={false}
              bounceSqueeze={false}
              value={sourceTab}
              onChange={setSourceTab}
              options={AOSP_SOURCE_SNIPPETS.map((s) => ({ id: s.id, label: s.label }))}
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(activeSnippet.code);
                  setCopiedCode(true);
                  window.setTimeout(() => setCopiedCode(false), 1600);
                } catch {
                  // ignore clipboard restrictions
                }
              }}
              style={{
                borderColor: 'var(--c-outline-variant)',
                color: 'var(--c-on-surface)',
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedCode ? '已复制' : '复制片段'}</span>
            </button>
          </div>
          <div
            style={{ backgroundColor: 'var(--c-surface-low)' }}
            className="border-b border-[var(--c-outline-variant)]/50 px-4 py-2 font-mono text-xs text-[var(--c-on-surface-variant)] truncate"
          >
            {activeSnippet.path}
          </div>
          <pre className="max-h-72 overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            <code>{activeSnippet.code}</code>
          </pre>
        </div>
      </div>
    </SectionFrame>
  );
};
