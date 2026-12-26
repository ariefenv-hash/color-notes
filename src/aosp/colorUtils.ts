/**
 * Color math & CIE / WCAG / MCU utility primitives.
 * Aligned with AOSP Material Color Utilities (ColorUtils.java / Contrast.java).
 */

export const WHITE_POINT_D65: readonly [number, number, number] = [95.047, 100.0, 108.883];

const SRGB_TO_XYZ: readonly [readonly number[], readonly number[], readonly number[]] = [
  [0.41233895, 0.35762064, 0.18051042],
  [0.2126, 0.7152, 0.0722],
  [0.01932141, 0.11916382, 0.95034478],
];

const XYZ_TO_SRGB: readonly [readonly number[], readonly number[], readonly number[]] = [
  [3.2413774792388685, -1.5376652402851851, -0.49885366846268053],
  [-0.9691452513005321, 1.8758853451067872, 0.04156585616912061],
  [0.05562093689691305, -0.20395524564742123, 1.0571799111220335],
];

export function clampInt(min: number, max: number, input: number): number {
  if (input < min) return min;
  if (input > max) return max;
  return input | 0;
}

export function clampDouble(min: number, max: number, input: number): number {
  if (input < min) return min;
  if (input > max) return max;
  return input;
}

export function sanitizeDegreesDouble(degrees: number): number {
  const mod = degrees % 360.0;
  return mod < 0 ? mod + 360.0 : mod;
}

export function sanitizeDegreesInt(degrees: number): number {
  const mod = degrees % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function differenceDegrees(a: number, b: number): number {
  return 180.0 - Math.abs(Math.abs(a - b) - 180.0);
}

export function rotationDirection(from: number, to: number): number {
  const increasingDifference = sanitizeDegreesDouble(to - from);
  return increasingDifference <= 180.0 ? 1.0 : -1.0;
}

export function lerp(start: number, stop: number, amount: number): number {
  return (1.0 - amount) * start + amount * stop;
}

export function matrixMultiply(
  row: readonly [number, number, number],
  matrix: readonly [readonly number[], readonly number[], readonly number[]]
): [number, number, number] {
  const a = row[0] * matrix[0][0] + row[1] * matrix[0][1] + row[2] * matrix[0][2];
  const b = row[0] * matrix[1][0] + row[1] * matrix[1][1] + row[2] * matrix[1][2];
  const c = row[0] * matrix[2][0] + row[1] * matrix[2][1] + row[2] * matrix[2][2];
  return [a, b, c];
}

export function argbFromRgb(red: number, green: number, blue: number): number {
  return ((255 << 24) | ((red & 255) << 16) | ((green & 255) << 8) | (blue & 255)) >>> 0;
}

export function redFromArgb(argb: number): number {
  return (argb >> 16) & 255;
}

export function greenFromArgb(argb: number): number {
  return (argb >> 8) & 255;
}

export function blueFromArgb(argb: number): number {
  return argb & 255;
}

export function argbFromHex(hex: string): number {
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const parsed = parseInt(clean.slice(0, 6), 16);
  if (!Number.isFinite(parsed)) return 0xff5aa4ae;
  return (0xff000000 | parsed) >>> 0;
}

export function hexFromArgb(argb: number): string {
  const r = redFromArgb(argb).toString(16).padStart(2, '0');
  const g = greenFromArgb(argb).toString(16).padStart(2, '0');
  const b = blueFromArgb(argb).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`.toUpperCase();
}

export function hexToRgbaTuple(hex: string, alpha = 1): { r: number; g: number; b: number; a: number } {
  const argb = argbFromHex(hex);
  return {
    r: redFromArgb(argb) / 255,
    g: greenFromArgb(argb) / 255,
    b: blueFromArgb(argb) / 255,
    a: alpha,
  };
}

export function linearized(rgbComponent: number): number {
  const normalized = rgbComponent / 255.0;
  if (normalized <= 0.040449936) {
    return (normalized / 12.92) * 100.0;
  }
  return Math.pow((normalized + 0.055) / 1.055, 2.4) * 100.0;
}

export function delinearized(rgbComponent: number): number {
  const normalized = rgbComponent / 100.0;
  let delinearizedVal = 0.0;
  if (normalized <= 0.0031308) {
    delinearizedVal = normalized * 12.92;
  } else {
    delinearizedVal = 1.055 * Math.pow(normalized, 1.0 / 2.4) - 0.055;
  }
  return clampInt(0, 255, Math.round(delinearizedVal * 255.0));
}

export function argbFromLinrgb(linrgb: readonly [number, number, number]): number {
  const r = delinearized(linrgb[0]);
  const g = delinearized(linrgb[1]);
  const b = delinearized(linrgb[2]);
  return argbFromRgb(r, g, b);
}

export function xyzFromArgb(argb: number): [number, number, number] {
  const r = linearized(redFromArgb(argb));
  const g = linearized(greenFromArgb(argb));
  const b = linearized(blueFromArgb(argb));
  return matrixMultiply([r, g, b], SRGB_TO_XYZ);
}

export function argbFromXyz(x: number, y: number, z: number): number {
  const linearRgb = matrixMultiply([x, y, z], XYZ_TO_SRGB);
  return argbFromLinrgb(linearRgb);
}

export function labF(t: number): number {
  const e = 216.0 / 24389.0;
  const kappa = 24389.0 / 27.0;
  return t > e ? Math.cbrt(t) : (kappa * t + 16.0) / 116.0;
}

export function labInvf(ft: number): number {
  const e = 216.0 / 24389.0;
  const kappa = 24389.0 / 27.0;
  const ft3 = ft * ft * ft;
  return ft3 > e ? ft3 : (116.0 * ft - 16.0) / kappa;
}

export function labFromArgb(argb: number): [number, number, number] {
  const [x, y, z] = xyzFromArgb(argb);
  const fx = labF(x / WHITE_POINT_D65[0]);
  const fy = labF(y / WHITE_POINT_D65[1]);
  const fz = labF(z / WHITE_POINT_D65[2]);
  return [116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz)];
}

export function argbFromLab(l: number, a: number, b: number): number {
  const fy = (l + 16.0) / 116.0;
  const fx = a / 500.0 + fy;
  const fz = fy - b / 200.0;
  const x = labInvf(fx) * WHITE_POINT_D65[0];
  const y = labInvf(fy) * WHITE_POINT_D65[1];
  const z = labInvf(fz) * WHITE_POINT_D65[2];
  return argbFromXyz(x, y, z);
}

export function yFromLstar(lstar: number): number {
  return 100.0 * labInvf((lstar + 16.0) / 116.0);
}

export function lstarFromY(y: number): number {
  return labF(y / 100.0) * 116.0 - 16.0;
}

export function lstarFromArgb(argb: number): number {
  const y = xyzFromArgb(argb)[1];
  return 116.0 * labF(y / 100.0) - 16.0;
}

export function argbFromLstar(lstar: number): number {
  const y = yFromLstar(lstar);
  const component = delinearized(y);
  return argbFromRgb(component, component, component);
}

export function contrastRatioFromHex(hexA: string, hexB: string): number {
  const y1 = xyzFromArgb(argbFromHex(hexA))[1] / 100.0;
  const y2 = xyzFromArgb(argbFromHex(hexB))[1] / 100.0;
  const lighter = Math.max(y1, y2);
  const darker = Math.min(y1, y2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function deltaE76(hexA: string, hexB: string): number {
  const [l1, a1, b1] = labFromArgb(argbFromHex(hexA));
  const [l2, a2, b2] = labFromArgb(argbFromHex(hexB));
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export function deltaE2000(hexA: string, hexB: string): number {
  const [L1, a1, b1] = labFromArgb(argbFromHex(hexA));
  const [L2, a2, b2] = labFromArgb(argbFromHex(hexB));
  const avgL = (L1 + L2) / 2.0;
  const c1 = Math.hypot(a1, b1);
  const c2 = Math.hypot(a2, b2);
  const avgC = (c1 + c2) / 2.0;
  const avgC7 = Math.pow(avgC, 7);
  const g = 0.5 * (1.0 - Math.sqrt(avgC7 / (avgC7 + Math.pow(25, 7))));
  const a1p = a1 * (1.0 + g);
  const a2p = a2 * (1.0 + g);
  const c1p = Math.hypot(a1p, b1);
  const c2p = Math.hypot(a2p, b2);
  const avgCp = (c1p + c2p) / 2.0;

  const hAngle = (b: number, ap: number): number => {
    if (b === 0 && ap === 0) return 0;
    const deg = (Math.atan2(b, ap) * 180.0) / Math.PI;
    return deg >= 0 ? deg : deg + 360.0;
  };
  const h1p = hAngle(b1, a1p);
  const h2p = hAngle(b2, a2p);

  let dHp = 0;
  if (c1p * c2p !== 0) {
    if (Math.abs(h2p - h1p) <= 180) dHp = h2p - h1p;
    else if (h2p - h1p > 180) dHp = h2p - h1p - 360;
    else dHp = h2p - h1p + 360;
  }
  const dLp = L2 - L1;
  const dCp = c2p - c1p;
  const dHpTerm = 2.0 * Math.sqrt(c1p * c2p) * Math.sin(((dHp / 2.0) * Math.PI) / 180.0);

  let avgHp = h1p + h2p;
  if (c1p * c2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) avgHp = (h1p + h2p) / 2.0;
    else if (h1p + h2p < 360) avgHp = (h1p + h2p + 360) / 2.0;
    else avgHp = (h1p + h2p - 360) / 2.0;
  }

  const rad = Math.PI / 180.0;
  const t =
    1.0 -
    0.17 * Math.cos((avgHp - 30) * rad) +
    0.24 * Math.cos(2 * avgHp * rad) +
    0.32 * Math.cos((3 * avgHp + 6) * rad) -
    0.2 * Math.cos((4 * avgHp - 63) * rad);
  const dTheta = 30.0 * Math.exp(-Math.pow((avgHp - 275) / 25.0, 2));
  const avgCp7 = Math.pow(avgCp, 7);
  const rC = 2.0 * Math.sqrt(avgCp7 / (avgCp7 + Math.pow(25, 7)));
  const avgLMinus50Sq = Math.pow(avgL - 50, 2);
  const sL = 1.0 + (0.015 * avgLMinus50Sq) / Math.sqrt(20.0 + avgLMinus50Sq);
  const sC = 1.0 + 0.045 * avgCp;
  const sH = 1.0 + 0.015 * avgCp * t;
  const rT = -Math.sin(2.0 * dTheta * rad) * rC;

  return Math.sqrt(
    Math.pow(dLp / sL, 2) +
      Math.pow(dCp / sC, 2) +
      Math.pow(dHpTerm / sH, 2) +
      rT * (dCp / sC) * (dHpTerm / sH)
  );
}

export function hslFromHex(hex: string): { h: number; s: number; l: number } {
  const argb = argbFromHex(hex);
  const r = redFromArgb(argb) / 255;
  const g = greenFromArgb(argb) / 255;
  const b = blueFromArgb(argb) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = 60 * (((g - b) / d) % 6);
        break;
      case g:
        h = 60 * ((b - r) / d + 2);
        break;
      default:
        h = 60 * ((r - g) / d + 4);
        break;
    }
  }
  return { h: (h + 360) % 360, s: s * 100, l: l * 100 };
}

export class Contrast {
  static ratioOfYs(y1: number, y2: number): number {
    const lighter = y1 > y2 ? y1 : y2;
    const darker = lighter === y2 ? y1 : y2;
    return (lighter + 5.0) / (darker + 5.0);
  }

  static ratioOfTones(toneA: number, toneB: number): number {
    const t1 = clampDouble(0.0, 100.0, toneA);
    const t2 = clampDouble(0.0, 100.0, toneB);
    return Contrast.ratioOfYs(yFromLstar(t1), yFromLstar(t2));
  }

  static lighter(tone: number, ratio: number): number {
    if (tone < 0.0 || tone > 100.0) return -1.0;
    const darkY = yFromLstar(tone);
    const lightY = ratio * (darkY + 5.0) - 5.0;
    if (lightY < 0.0 || lightY > 100.0) return -1.0;
    const realContrast = Contrast.ratioOfYs(lightY, darkY);
    const delta = Math.abs(realContrast - ratio);
    if (realContrast < ratio && delta > 0.04) return -1.0;
    const returnValue = lstarFromY(lightY) + 0.4;
    if (returnValue < 0 || returnValue > 100) return -1.0;
    return returnValue;
  }

  static darker(tone: number, ratio: number): number {
    if (tone < 0.0 || tone > 100.0) return -1.0;
    const lightY = yFromLstar(tone);
    const darkY = (lightY + 5.0) / ratio - 5.0;
    if (darkY < 0.0 || darkY > 100.0) return -1.0;
    const realContrast = Contrast.ratioOfYs(lightY, darkY);
    const delta = Math.abs(realContrast - ratio);
    if (realContrast < ratio && delta > 0.04) return -1.0;
    const returnValue = lstarFromY(darkY) - 0.4;
    if (returnValue < 0 || returnValue > 100) return -1.0;
    return returnValue;
  }

  static lighterUnsafe(tone: number, ratio: number): number {
    const lighterSafe = Contrast.lighter(tone, ratio);
    return lighterSafe < 0.0 ? 100.0 : lighterSafe;
  }

  static darkerUnsafe(tone: number, ratio: number): number {
    const darkerSafe = Contrast.darker(tone, ratio);
    return darkerSafe < 0.0 ? 0.0 : darkerSafe;
  }
}
