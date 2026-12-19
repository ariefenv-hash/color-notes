/**
 * 整站主题 · 由实验田 drop-in/aosp/dynamicColor.ts 的 buildM3Theme 现场生成
 *
 * 这不是一套写死的配色：站点当前的背景、卡片、文字、主色、描边、
 * 滑条与开关的强调色，全部来自选定的「种子色」经 HCT → TonalPalette →
 * DynamicScheme 计算出的 M3 tokens。切换种子色 / 变体 / 明暗，
 * 整站重新取色 —— 页面本身就是第 05 章「整合篇」的活演示。
 */
import { buildM3Theme, THEME_STYLE_LABELS, type M3ThemeTokens, type ThemeVariant } from './drop-in';

export { THEME_STYLE_LABELS };

export const VARIANTS: ThemeVariant[] = [
  'tonal_spot', 'vibrant', 'expressive', 'fidelity', 'content', 'monochromatic', 'rainbow', 'fruit_salad', 'spritz', 'cmf',
];

export const VARIANT_SHORT: Record<ThemeVariant, string> = {
  tonal_spot: '主色点缀', spritz: '中性', vibrant: '鲜艳', expressive: '炫彩',
  monochromatic: '单色', rainbow: '彩虹', fidelity: '保真', content: '内容',
  fruit_salad: '果盘', cmf: 'CMF',
};

export function makeTheme(seedHex: string, variant: ThemeVariant, dark: boolean): M3ThemeTokens {
  return buildM3Theme(seedHex, variant, dark);
}

/** 把 M3 tokens 摊成 CSS 自定义属性；页面样式只认这些变量，不认硬编码色值 */
export function themeCssVars(t: M3ThemeTokens): Record<string, string> {
  return {
    '--c-primary': t.primary,
    '--c-on-primary': t.onPrimary,
    '--c-primary-container': t.primaryContainer,
    '--c-on-primary-container': t.onPrimaryContainer,
    '--c-secondary': t.secondary,
    '--c-on-secondary': t.onSecondary,
    '--c-secondary-container': t.secondaryContainer,
    '--c-on-secondary-container': t.onSecondaryContainer,
    '--c-tertiary': t.tertiary,
    '--c-on-tertiary': t.onTertiary,
    '--c-tertiary-container': t.tertiaryContainer,
    '--c-on-tertiary-container': t.onTertiaryContainer,
    '--c-surface': t.surface,
    '--c-surface-lowest': t.surfaceContainerLowest,
    '--c-surface-low': t.surfaceContainerLow,
    '--c-surface-container': t.surfaceContainer,
    '--c-surface-high': t.surfaceContainerHigh,
    '--c-surface-highest': t.surfaceContainerHighest,
    '--c-on-surface': t.onSurface,
    '--c-on-surface-variant': t.onSurfaceVariant,
    '--c-outline': t.outline,
    '--c-outline-variant': t.outlineVariant,
    '--c-inverse-surface': t.inverseSurface,
    '--c-inverse-on-surface': t.inverseOnSurface,
    '--c-inverse-primary': t.inversePrimary,
  };
}

export function applyThemeCssVars(t: M3ThemeTokens): void {
  const root = document.documentElement;
  const vars = themeCssVars(t);
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.style.colorScheme = t.isDark ? 'dark' : 'light';
}
