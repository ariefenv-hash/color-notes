/**
 * 形变几何接线层 —— 不再保留任何自定义近似实现。
 *
 * 七形与 Morph 三次贝塞尔插值全部来自实验田 `md3e-try` 的
 * `drop-in/aosp/materialShapes.ts`（逐值复制在 `src/drop-in/aosp/`）：
 *   `LOADING_INDICATOR_SHAPES` / `LOADING_INDICATOR_MORPHS` /
 *   `getLoadingIndicatorMorphCubics()` / `cubicsToSvgPath()`
 * 对应 MDC-Android 1.14.0 `MaterialShapes.java` + androidx.graphics.shapes
 * `Morph.asCubics()`，形状已按 DrawingDelegate L134-143 做 normalize(radial=true,
 * RectF(-1,-1,1,1))。
 *
 * 本文件只补站点所需的中文标签 / AOSP 名元数据，以及把归一化坐标映射到 SVG viewBox。
 */
import {
  LOADING_INDICATOR_SHAPES,
  cubicsToSvgPath,
  getLoadingIndicatorMorphCubics,
} from '../drop-in/aosp/materialShapes';

export interface MaterialShapeDef {
  id: string;
  label: string;
  aospName: string;
}

const META: { label: string; aospName: string }[] = [
  { label: '柔光星芒', aospName: 'MaterialShapes.SOFT_BURST' },
  { label: '九瓣曲奇', aospName: 'MaterialShapes.COOKIE_9' },
  { label: '圆角五边形', aospName: 'MaterialShapes.PENTAGON' },
  { label: '胶囊矩形', aospName: 'MaterialShapes.PILL' },
  { label: '八角晴阳', aospName: 'MaterialShapes.SUNNY' },
  { label: '四瓣曲奇', aospName: 'MaterialShapes.COOKIE_4' },
  { label: '椭圆', aospName: 'MaterialShapes.OVAL' },
];

/** 与母版 LOADING_INDICATOR_SHAPES 顺序逐项对应（7 个） */
export const EXPRESSIVE_LOADING_SHAPES: MaterialShapeDef[] = LOADING_INDICATOR_SHAPES.map(
  (s, i) => ({ id: s.id, label: META[i].label, aospName: META[i].aospName })
);

/**
 * 按母版 Morph 序列取形：morphFraction = 形状索引 + 段内进度（0..7 循环）。
 * 返回值是原始三次贝塞尔（非折线采样、非二次拟合），再按 viewBox 缩放平移。
 */
export function morphShapeToSvgPath(morphFraction: number, size = 48): string {
  const { cubics } = getLoadingIndicatorMorphCubics(morphFraction);
  const scale = (size - 8) * 0.5; // 归一化半径 1 → (size-8)/2，留 4px 内边距
  return cubicsToSvgPath(cubics, scale, size * 0.5, size * 0.5);
}
