/**
 * 颜色计算 · 口径与实验田 drop-in/aosp/dynamicColor.ts 对齐
 *
 * - linearized() / WHITE_POINT_D65 = [95.047, 100.0, 108.883] 与 dynamicColor.ts 同值
 * - Lab 为 CIE 1976 L*a*b*（D65），ΔE 用 ΔE76（欧氏距离）
 * - contrastRatioHex 直接调用实验田导出的 contrastRatioHex，不另写一份
 * - HCT 三属性直接调用实验田 Hct.fromInt，不另写一份
 *
 * 这样「细微差别」的数字与 M3E 取色引擎用的是同一套底层。
 */
import { argbFromHex, Hct, contrastRatioHex } from '../drop-in';

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '').trim();
  const s = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
  ];
}

/** 与 dynamicColor.ts linearized() 同式（sRGB → linear RGB） */
export function linearized(rgbComponent: number): number {
  const normalized = rgbComponent / 255.0;
  return normalized <= 0.040449936
    ? normalized / 12.92 * 100.0
    : Math.pow((normalized + 0.055) / 1.055, 2.4) * 100.0;
}

const WHITE_POINT_D65: [number, number, number] = [95.047, 100.0, 108.883];
const SRGB_TO_XYZ = [
  [0.41233895, 0.35762064, 0.18051042],
  [0.2126, 0.7152, 0.0722],
  [0.01932141, 0.11916382, 0.95034478],
];

function labF(t: number): number {
  const e = 216 / 24389;
  const kappa = 24389 / 27;
  return t > e ? Math.cbrt(t) : (kappa * t + 16) / 116;
}

export function hexToLab(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  const [lr, lg, lb] = [linearized(r), linearized(g), linearized(b)];
  const x = SRGB_TO_XYZ[0][0] * lr + SRGB_TO_XYZ[0][1] * lg + SRGB_TO_XYZ[0][2] * lb;
  const y = SRGB_TO_XYZ[1][0] * lr + SRGB_TO_XYZ[1][1] * lg + SRGB_TO_XYZ[1][2] * lb;
  const z = SRGB_TO_XYZ[2][0] * lr + SRGB_TO_XYZ[2][1] * lg + SRGB_TO_XYZ[2][2] * lb;
  const [fx, fy, fz] = [labF(x / WHITE_POINT_D65[0]), labF(y / WHITE_POINT_D65[1]), labF(z / WHITE_POINT_D65[2])];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE76(a: string, b: string): number {
  const [l1, a1, b1] = hexToLab(a);
  const [l2, a2, b2] = hexToLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export function hctOf(hex: string): { hue: number; chroma: number; tone: number } {
  const h = Hct.fromInt(argbFromHex(hex));
  return { hue: h.hue, chroma: h.chroma, tone: h.tone };
}

export function lstarOf(hex: string): number {
  return hexToLab(hex)[0];
}

export function contrast(a: string, b: string): number {
  return contrastRatioHex(a, b);
}

export function contrastOnWhite(hex: string): number {
  return contrastRatioHex('#FFFFFF', hex);
}

export function hslOf(hex: string): { h: number; s: number; l: number } {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0, s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r: h = 60 * (((g - b) / d) % 6); break;
      case g: h = 60 * ((b - r) / d + 2); break;
      default: h = 60 * ((r - g) / d + 4);
    }
  }
  return { h: (h + 360) % 360, s: s * 100, l: l * 100 };
}

export function fmt(n: number, digits = 1): string {
  return Number.isFinite(n) ? n.toFixed(digits) : '—';
}
