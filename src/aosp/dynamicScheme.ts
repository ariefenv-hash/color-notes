/**
 * AOSP DynamicScheme Engine (ColorSpec2021 + ColorSpec2025 + SchemeCmf + ContrastCurve).
 * Generates full Material 3 / Material 3 Expressive light & dark tokens from any HCT seed.
 */

import {
  Contrast,
  argbFromHex,
  clampDouble,
  hexFromArgb,
  sanitizeDegreesDouble,
} from './colorUtils';
import { DislikeAnalyzer, Hct, TonalPalette } from './hct';

export type SchemeVariant =
  | 'tonal_spot'
  | 'vibrant'
  | 'expressive'
  | 'spritz'
  | 'monochromatic'
  | 'rainbow'
  | 'fidelity'
  | 'content'
  | 'fruit_salad'
  | 'cmf';

export type ColorSpecVersion = '2021' | '2025';
export type ContrastLevel = 0 | 0.5 | 1;

export interface SchemeVariantMeta {
  id: SchemeVariant;
  name: string;
  englishName: string;
  hint: string;
  group: 'themepicker' | 'mcu';
  aospRef: string;
}

export const SCHEME_VARIANTS: SchemeVariantMeta[] = [
  {
    id: 'tonal_spot',
    name: '柔和',
    englishName: 'Tonal Spot',
    hint: '系统默认 · 中等彩度主色与低彩度中性面',
    group: 'themepicker',
    aospRef: 'ColorScheme.kt · TONAL_SPOT',
  },
  {
    id: 'vibrant',
    name: '鲜活',
    englishName: 'Vibrant',
    hint: '高彩度强调 · 放大主辅色相张力',
    group: 'themepicker',
    aospRef: 'ColorScheme.kt · VIBRANT',
  },
  {
    id: 'expressive',
    name: '表现',
    englishName: 'Expressive',
    hint: '大跨度色相旋转 · 鲜明撞色秩序',
    group: 'themepicker',
    aospRef: 'ColorScheme.kt · EXPRESSIVE',
  },
  {
    id: 'spritz',
    name: '清冽',
    englishName: 'Spritz',
    hint: '低彩度微洗 · 克制冷静的灰调表面',
    group: 'themepicker',
    aospRef: 'ColorScheme.kt · SPRITZ',
  },
  {
    id: 'monochromatic',
    name: '单色',
    englishName: 'Monochrome',
    hint: '零彩度纯灰阶 · 仅靠明度阶梯区分层级',
    group: 'mcu',
    aospRef: 'SchemeMonochrome.java',
  },
  {
    id: 'rainbow',
    name: '彩虹',
    englishName: 'Rainbow',
    hint: '高彩度主色配合纯灰中性基底',
    group: 'mcu',
    aospRef: 'SchemeRainbow.java',
  },
  {
    id: 'fidelity',
    name: '保真',
    englishName: 'Fidelity',
    hint: '保留种子真实彩度 · 补色生成第三色',
    group: 'mcu',
    aospRef: 'SchemeFidelity.java',
  },
  {
    id: 'content',
    name: '内容',
    englishName: 'Content',
    hint: '保留种子彩度 · 邻近协调色生成第三色',
    group: 'mcu',
    aospRef: 'SchemeContent.java',
  },
  {
    id: 'fruit_salad',
    name: '果盘',
    englishName: 'Fruit Salad',
    hint: '主色逆旋 −50° · 明快跳跃的多色搭配',
    group: 'mcu',
    aospRef: 'SchemeFruitSalad.java',
  },
  {
    id: 'cmf',
    name: 'CMF',
    englishName: 'Scheme CMF',
    hint: '2025/2026 工业材质色板 · 比例调和中性面',
    group: 'mcu',
    aospRef: 'SchemeCmf.java (ColorSpec2025)',
  },
];

export const KEY_TONE_STEPS = [95, 90, 80, 60, 40, 20] as const;

export interface PaletteSummary {
  hue: number;
  chroma: number;
  tones: { tone: number; hex: string }[];
}

export interface M3Theme {
  seedHex: string;
  variant: SchemeVariant;
  specVersion: ColorSpecVersion;
  contrastLevel: ContrastLevel;
  isDark: boolean;
  isMonochrome: boolean;
  hct: { hue: number; chroma: number; tone: number };

  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  primaryFixed: string;
  primaryFixedDim: string;
  onPrimaryFixed: string;

  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  secondaryFixed: string;
  secondaryFixedDim: string;
  onSecondaryFixed: string;

  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  tertiaryFixed: string;
  tertiaryFixedDim: string;
  onTertiaryFixed: string;

  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;

  surface: string;
  surfaceDim: string;
  surfaceBright: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;

  palettes: {
    primary: PaletteSummary;
    secondary: PaletteSummary;
    tertiary: PaletteSummary;
    neutral: PaletteSummary;
    neutralVariant: PaletteSummary;
  };
}

function rotatedHue(sourceHue: number, hues: number[], rotations: number[]): number {
  if (hues.length === 0) return sanitizeDegreesDouble(sourceHue);
  for (let i = 0; i < hues.length - 1; i++) {
    const thisHue = hues[i];
    const nextHue = hues[i + 1];
    if (thisHue < sourceHue && sourceHue < nextHue) {
      return sanitizeDegreesDouble(sourceHue + rotations[i]);
    }
  }
  return sanitizeDegreesDouble(sourceHue);
}

function isYellowHue(hue: number): boolean {
  return hue >= 60 && hue <= 125;
}

function buildPalettes(
  seed: Hct,
  variant: SchemeVariant,
  specVersion: ColorSpecVersion
): {
  primary: TonalPalette;
  secondary: TonalPalette;
  tertiary: TonalPalette;
  neutral: TonalPalette;
  neutralVariant: TonalPalette;
  error: TonalPalette;
  isMonochrome: boolean;
} {
  const h = seed.hue;
  const c = seed.chroma;
  const is2025 = specVersion === '2025';
  const error = TonalPalette.fromHueAndChroma(25, is2025 ? 88 : 84);

  switch (variant) {
    case 'monochromatic':
      return {
        primary: TonalPalette.fromHueAndChroma(h, 0),
        secondary: TonalPalette.fromHueAndChroma(h, 0),
        tertiary: TonalPalette.fromHueAndChroma(h, 0),
        neutral: TonalPalette.fromHueAndChroma(h, 0),
        neutralVariant: TonalPalette.fromHueAndChroma(h, 0),
        error,
        isMonochrome: true,
      };
    case 'spritz':
      return {
        primary: TonalPalette.fromHueAndChroma(h, is2025 ? 16 : 12),
        secondary: TonalPalette.fromHueAndChroma(h, is2025 ? 10 : 8),
        tertiary: TonalPalette.fromHueAndChroma(h, is2025 ? 18 : 16),
        neutral: TonalPalette.fromHueAndChroma(h, is2025 ? 2.5 : 2),
        neutralVariant: TonalPalette.fromHueAndChroma(h, is2025 ? 3.5 : 2),
        error,
        isMonochrome: false,
      };
    case 'vibrant': {
      const secHue = rotatedHue(
        h,
        [0, 41, 61, 101, 131, 181, 251, 301, 360],
        [18, 15, 10, 12, 15, 18, 15, 12]
      );
      const terHue = rotatedHue(
        h,
        [0, 41, 61, 101, 131, 181, 251, 301, 360],
        [35, 30, 20, 25, 30, 35, 30, 25]
      );
      return {
        primary: TonalPalette.fromHueAndChroma(h, is2025 ? Math.max(c, 160) : 200),
        secondary: TonalPalette.fromHueAndChroma(secHue, is2025 ? 32 : 24),
        tertiary: TonalPalette.fromHueAndChroma(terHue, is2025 ? 40 : 32),
        neutral: TonalPalette.fromHueAndChroma(h, is2025 ? 12 : 10),
        neutralVariant: TonalPalette.fromHueAndChroma(h, is2025 ? 16 : 12),
        error,
        isMonochrome: false,
      };
    }
    case 'expressive': {
      const priHue = sanitizeDegreesDouble(h + (is2025 ? 240 : 240));
      const secHue = rotatedHue(
        h,
        [0, 21, 51, 121, 151, 191, 271, 321, 360],
        [45, 95, 45, 20, 45, 90, 45, 45]
      );
      const terHue = rotatedHue(
        h,
        [0, 21, 51, 121, 151, 191, 271, 321, 360],
        [120, 120, 20, 45, 20, 15, 20, 120]
      );
      return {
        primary: TonalPalette.fromHueAndChroma(priHue, is2025 ? 48 : 40),
        secondary: TonalPalette.fromHueAndChroma(secHue, is2025 ? 28 : 24),
        tertiary: TonalPalette.fromHueAndChroma(terHue, is2025 ? 38 : 32),
        neutral: TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h + 15), is2025 ? 10 : 8),
        neutralVariant: TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h + 15), is2025 ? 14 : 12),
        error,
        isMonochrome: false,
      };
    }
    case 'rainbow':
      return {
        primary: TonalPalette.fromHueAndChroma(h, is2025 ? 52 : 48),
        secondary: TonalPalette.fromHueAndChroma(h, 16),
        tertiary: TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h + 60), 24),
        neutral: TonalPalette.fromHueAndChroma(h, 0),
        neutralVariant: TonalPalette.fromHueAndChroma(h, 0),
        error,
        isMonochrome: false,
      };
    case 'fidelity': {
      const compHue = sanitizeDegreesDouble(h + 180);
      const comp = DislikeAnalyzer.fixIfDisliked(Hct.from(compHue, c, seed.tone));
      return {
        primary: TonalPalette.fromHueAndChroma(h, c),
        secondary: TonalPalette.fromHueAndChroma(h, Math.max(c - 32, c * 0.5)),
        tertiary: TonalPalette.fromHct(comp),
        neutral: TonalPalette.fromHueAndChroma(h, c / 8),
        neutralVariant: TonalPalette.fromHueAndChroma(h, c / 8 + 4),
        error,
        isMonochrome: false,
      };
    }
    case 'content': {
      const terHue = sanitizeDegreesDouble(h + 60);
      const ter = DislikeAnalyzer.fixIfDisliked(Hct.from(terHue, Math.max(c * 0.72, 28), seed.tone));
      return {
        primary: TonalPalette.fromHueAndChroma(h, c),
        secondary: TonalPalette.fromHueAndChroma(h, Math.max(c - 32, c * 0.5)),
        tertiary: TonalPalette.fromHct(ter),
        neutral: TonalPalette.fromHueAndChroma(h, c / 8),
        neutralVariant: TonalPalette.fromHueAndChroma(h, c / 8 + 4),
        error,
        isMonochrome: false,
      };
    }
    case 'fruit_salad':
      return {
        primary: TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h - 50), 48),
        secondary: TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h - 50), 36),
        tertiary: TonalPalette.fromHueAndChroma(h, 36),
        neutral: TonalPalette.fromHueAndChroma(h, 10),
        neutralVariant: TonalPalette.fromHueAndChroma(h, 16),
        error,
        isMonochrome: false,
      };
    case 'cmf': {
      const secHue = sanitizeDegreesDouble(h + 24);
      const terHue = sanitizeDegreesDouble(h + 150);
      return {
        primary: TonalPalette.fromHueAndChroma(h, clampDouble(28, 78, c * 1.05)),
        secondary: TonalPalette.fromHueAndChroma(secHue, clampDouble(14, 34, c * 0.45)),
        tertiary: TonalPalette.fromHueAndChroma(terHue, clampDouble(20, 44, c * 0.58)),
        neutral: TonalPalette.fromHueAndChroma(h, clampDouble(3, 9, c * 0.14)),
        neutralVariant: TonalPalette.fromHueAndChroma(h, clampDouble(6, 14, c * 0.22)),
        error,
        isMonochrome: false,
      };
    }
    case 'tonal_spot':
    default: {
      const primaryChroma = is2025 ? (isYellowHue(h) ? 44 : 40) : 36;
      return {
        primary: TonalPalette.fromHueAndChroma(h, primaryChroma),
        secondary: TonalPalette.fromHueAndChroma(h, is2025 ? 18 : 16),
        tertiary: TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h + 60), is2025 ? 28 : 24),
        neutral: TonalPalette.fromHueAndChroma(h, is2025 ? 7 : 6),
        neutralVariant: TonalPalette.fromHueAndChroma(h, is2025 ? 10 : 8),
        error,
        isMonochrome: false,
      };
    }
  }
}

function contrastCurveTone(
  low: number,
  normal: number,
  medium: number,
  high: number,
  contrastLevel: ContrastLevel
): number {
  if (contrastLevel <= 0) return normal;
  if (contrastLevel <= 0.5) {
    return normal + ((medium - normal) * contrastLevel) / 0.5;
  }
  return medium + ((high - medium) * (contrastLevel - 0.5)) / 0.5;
}

function ensureForegroundContrast(
  bgPalette: TonalPalette,
  bgTone: number,
  fgPalette: TonalPalette,
  desiredFgTone: number,
  minRatio: number
): { bg: string; fg: string; fgTone: number } {
  const bgHct = bgPalette.getHct(bgTone);
  const bgHex = hexFromArgb(bgHct.toInt());
  let fgHct = fgPalette.getHct(desiredFgTone);
  let fgHex = hexFromArgb(fgHct.toInt());

  if (Contrast.ratioOfTones(bgHct.tone, fgHct.tone) < minRatio) {
    const lighter = Contrast.lighter(bgHct.tone, minRatio);
    const darker = Contrast.darker(bgHct.tone, minRatio);
    let bestTone = desiredFgTone;
    if (bgHct.tone < 55) {
      bestTone = lighter >= 0 ? lighter : darker >= 0 ? darker : 100;
    } else {
      bestTone = darker >= 0 ? darker : lighter >= 0 ? lighter : 0;
    }
    fgHct = fgPalette.getHct(bestTone);
    fgHex = hexFromArgb(fgHct.toInt());
  }

  return { bg: bgHex, fg: fgHex, fgTone: fgHct.tone };
}

function summarizePalette(palette: TonalPalette): PaletteSummary {
  return {
    hue: palette.hue,
    chroma: palette.chroma,
    tones: KEY_TONE_STEPS.map((tone) => ({
      tone,
      hex: hexFromArgb(palette.tone(tone)),
    })),
  };
}

export function buildM3Theme(
  seedHex: string,
  variant: SchemeVariant,
  isDark: boolean,
  specVersion: ColorSpecVersion = '2025',
  contrastLevel: ContrastLevel = 0
): M3Theme {
  const seedArgb = argbFromHex(seedHex);
  const seedHct = Hct.fromInt(seedArgb);
  const { primary, secondary, tertiary, neutral, neutralVariant, error, isMonochrome } = buildPalettes(
    seedHct,
    variant,
    specVersion
  );

  const is2025 = specVersion === '2025';
  const minTextContrast = contrastLevel >= 1 ? 7.0 : contrastLevel >= 0.5 ? 5.5 : 4.5;
  const minHeadingContrast = contrastLevel >= 1 ? 7.0 : 4.5;

  // Surface tones (ColorSpec2025 refines surface hierarchy slightly brighter in light / deeper in dark)
  const surfTone = isDark ? (is2025 ? 6 : 6) : is2025 ? 98 : 98;
  const surfDimTone = isDark ? 6 : is2025 ? 87 : 87;
  const surfBrightTone = isDark ? 24 : 98;
  const surfLowestTone = isDark ? 4 : 100;
  const surfLowTone = isDark ? 10 : 96;
  const surfContTone = isDark ? 12 : 94;
  const surfHighTone = isDark ? 17 : 92;
  const surfHighestTone = isDark ? 22 : 90;

  const surface = hexFromArgb(neutral.tone(surfTone));
  const surfaceDim = hexFromArgb(neutral.tone(surfDimTone));
  const surfaceBright = hexFromArgb(neutral.tone(surfBrightTone));
  const surfaceContainerLowest = hexFromArgb(neutral.tone(surfLowestTone));
  const surfaceContainerLow = hexFromArgb(neutral.tone(surfLowTone));
  const surfaceContainer = hexFromArgb(neutral.tone(surfContTone));
  const surfaceContainerHigh = hexFromArgb(neutral.tone(surfHighTone));
  const surfaceContainerHighest = hexFromArgb(neutral.tone(surfHighestTone));

  const onSurfacePair = ensureForegroundContrast(
    neutral,
    isDark ? surfHighestTone : surfHighestTone,
    neutral,
    isDark ? 92 : 10,
    Math.max(7.0, minTextContrast)
  );

  const onSurfaceVariantPair = ensureForegroundContrast(
    neutral,
    isDark ? surfTone : surfTone,
    neutralVariant,
    contrastCurveTone(30, isDark ? 80 : 30, isDark ? 85 : 25, isDark ? 92 : 15, contrastLevel),
    minTextContrast
  );

  const outlineTone = contrastCurveTone(
    50,
    isDark ? 60 : 50,
    isDark ? 70 : 40,
    isDark ? 82 : 25,
    contrastLevel
  );
  const outlineVariantTone = contrastCurveTone(
    80,
    isDark ? 30 : 80,
    isDark ? 45 : 65,
    isDark ? 60 : 45,
    contrastLevel
  );

  const outline = hexFromArgb(neutralVariant.tone(outlineTone));
  const outlineVariant = hexFromArgb(neutralVariant.tone(outlineVariantTone));

  const inverseSurfaceTone = isDark ? 90 : 20;
  const inverseSurface = hexFromArgb(neutral.tone(inverseSurfaceTone));
  const inverseOnSurface = ensureForegroundContrast(
    neutral,
    inverseSurfaceTone,
    neutral,
    isDark ? 20 : 95,
    4.5
  ).fg;

  // Primary, Secondary, Tertiary with ContrastCurve & ColorSpec2025 yellow protection
  const priBaseTone = isMonochrome
    ? isDark
      ? 88
      : 22
    : isDark
    ? contrastCurveTone(80, 80, 85, 90, contrastLevel)
    : contrastCurveTone(40, is2025 && isYellowHue(primary.hue) ? 36 : 40, 30, 20, contrastLevel);

  const priPair = ensureForegroundContrast(
    primary,
    priBaseTone,
    primary,
    isMonochrome ? (isDark ? 12 : 98) : isDark ? 20 : 100,
    minHeadingContrast
  );

  const priContTone = isMonochrome
    ? isDark
      ? 24
      : 90
    : isDark
    ? contrastCurveTone(30, 30, 35, 42, contrastLevel)
    : contrastCurveTone(90, is2025 ? 90 : 90, 82, 74, contrastLevel);

  const priContPair = ensureForegroundContrast(
    primary,
    priContTone,
    primary,
    isDark ? 92 : 12,
    minTextContrast
  );

  const secTone = isDark
    ? contrastCurveTone(80, 80, 85, 90, contrastLevel)
    : contrastCurveTone(40, 40, 30, 20, contrastLevel);
  const secPair = ensureForegroundContrast(secondary, secTone, secondary, isDark ? 20 : 100, minHeadingContrast);

  const secContTone = isDark
    ? contrastCurveTone(30, 30, 35, 42, contrastLevel)
    : contrastCurveTone(90, 90, 82, 74, contrastLevel);
  const secContPair = ensureForegroundContrast(
    secondary,
    secContTone,
    secondary,
    isDark ? 92 : 12,
    minTextContrast
  );

  const terTone = isDark
    ? contrastCurveTone(80, 80, 85, 90, contrastLevel)
    : contrastCurveTone(40, 40, 30, 20, contrastLevel);
  const terPair = ensureForegroundContrast(tertiary, terTone, tertiary, isDark ? 20 : 100, minHeadingContrast);

  const terContTone = isDark
    ? contrastCurveTone(30, 30, 35, 42, contrastLevel)
    : contrastCurveTone(90, 90, 82, 74, contrastLevel);
  const terContPair = ensureForegroundContrast(
    tertiary,
    terContTone,
    tertiary,
    isDark ? 92 : 12,
    minTextContrast
  );

  const errTone = isDark ? 80 : 40;
  const errPair = ensureForegroundContrast(error, errTone, error, isDark ? 20 : 100, 4.5);
  const errContTone = isDark ? 30 : 90;
  const errContPair = ensureForegroundContrast(error, errContTone, error, isDark ? 90 : 10, 4.5);

  const primaryFixed = hexFromArgb(primary.tone(90));
  const primaryFixedDim = hexFromArgb(primary.tone(80));
  const onPrimaryFixed = ensureForegroundContrast(primary, 90, primary, 10, 4.5).fg;

  const secondaryFixed = hexFromArgb(secondary.tone(90));
  const secondaryFixedDim = hexFromArgb(secondary.tone(80));
  const onSecondaryFixed = ensureForegroundContrast(secondary, 90, secondary, 10, 4.5).fg;

  const tertiaryFixed = hexFromArgb(tertiary.tone(90));
  const tertiaryFixedDim = hexFromArgb(tertiary.tone(80));
  const onTertiaryFixed = ensureForegroundContrast(tertiary, 90, tertiary, 10, 4.5).fg;

  const inversePrimary = hexFromArgb(primary.tone(isDark ? 40 : 80));

  return {
    seedHex: hexFromArgb(seedArgb),
    variant,
    specVersion,
    contrastLevel,
    isDark,
    isMonochrome,
    hct: { hue: seedHct.hue, chroma: seedHct.chroma, tone: seedHct.tone },
    primary: priPair.bg,
    onPrimary: priPair.fg,
    primaryContainer: priContPair.bg,
    onPrimaryContainer: priContPair.fg,
    primaryFixed,
    primaryFixedDim,
    onPrimaryFixed,
    secondary: secPair.bg,
    onSecondary: secPair.fg,
    secondaryContainer: secContPair.bg,
    onSecondaryContainer: secContPair.fg,
    secondaryFixed,
    secondaryFixedDim,
    onSecondaryFixed,
    tertiary: terPair.bg,
    onTertiary: terPair.fg,
    tertiaryContainer: terContPair.bg,
    onTertiaryContainer: terContPair.fg,
    tertiaryFixed,
    tertiaryFixedDim,
    onTertiaryFixed,
    error: errPair.bg,
    onError: errPair.fg,
    errorContainer: errContPair.bg,
    onErrorContainer: errContPair.fg,
    surface,
    surfaceDim,
    surfaceBright,
    surfaceContainerLowest,
    surfaceContainerLow,
    surfaceContainer,
    surfaceContainerHigh,
    surfaceContainerHighest,
    onSurface: onSurfacePair.fg,
    onSurfaceVariant: onSurfaceVariantPair.fg,
    outline,
    outlineVariant,
    inverseSurface,
    inverseOnSurface,
    inversePrimary,
    palettes: {
      primary: summarizePalette(primary),
      secondary: summarizePalette(secondary),
      tertiary: summarizePalette(tertiary),
      neutral: summarizePalette(neutral),
      neutralVariant: summarizePalette(neutralVariant),
    },
  };
}

/**
 * Matches AOSP ThemePicker ColorProvider.kt / ColorOptionIconView four-quadrant platter:
 * [accent1, accent1, accent2, accent3]
 */
export function buildSchemePreviewColors(
  seedHex: string,
  variant: SchemeVariant,
  isDark: boolean,
  specVersion: ColorSpecVersion = '2025'
): { colors: [string, string, string, string]; strokeColor: string } {
  const theme = buildM3Theme(seedHex, variant, isDark, specVersion, 0);
  return {
    colors: [
      theme.primaryContainer,
      theme.primary,
      theme.secondaryContainer,
      theme.tertiaryContainer,
    ],
    strokeColor: theme.outlineVariant,
  };
}

export function applyM3ThemeToDocument(theme: M3Theme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme.isDark);
  root.style.colorScheme = theme.isDark ? 'dark' : 'light';

  const vars: Record<string, string> = {
    '--c-primary': theme.primary,
    '--c-on-primary': theme.onPrimary,
    '--c-primary-container': theme.primaryContainer,
    '--c-on-primary-container': theme.onPrimaryContainer,
    '--c-primary-fixed': theme.primaryFixed,
    '--c-primary-fixed-dim': theme.primaryFixedDim,
    '--c-on-primary-fixed': theme.onPrimaryFixed,
    '--c-secondary': theme.secondary,
    '--c-on-secondary': theme.onSecondary,
    '--c-secondary-container': theme.secondaryContainer,
    '--c-on-secondary-container': theme.onSecondaryContainer,
    '--c-tertiary': theme.tertiary,
    '--c-on-tertiary': theme.onTertiary,
    '--c-tertiary-container': theme.tertiaryContainer,
    '--c-on-tertiary-container': theme.onTertiaryContainer,
    '--c-error': theme.error,
    '--c-on-error': theme.onError,
    '--c-error-container': theme.errorContainer,
    '--c-on-error-container': theme.onErrorContainer,
    '--c-surface': theme.surface,
    '--c-surface-dim': theme.surfaceDim,
    '--c-surface-bright': theme.surfaceBright,
    '--c-surface-lowest': theme.surfaceContainerLowest,
    '--c-surface-low': theme.surfaceContainerLow,
    '--c-surface-container': theme.surfaceContainer,
    '--c-surface-high': theme.surfaceContainerHigh,
    '--c-surface-highest': theme.surfaceContainerHighest,
    '--c-on-surface': theme.onSurface,
    '--c-on-surface-variant': theme.onSurfaceVariant,
    '--c-outline': theme.outline,
    '--c-outline-variant': theme.outlineVariant,
    '--c-inverse-surface': theme.inverseSurface,
    '--c-inverse-on-surface': theme.inverseOnSurface,
    '--c-inverse-primary': theme.inversePrimary,
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
}
