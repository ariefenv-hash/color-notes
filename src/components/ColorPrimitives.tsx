import React from 'react';
import { AospRippleSurface } from '../aosp/components/AospRippleSurface';
import {
  contrastRatioFromHex,
  deltaE2000,
  deltaE76,
  hexToRgbaTuple,
  hslFromHex,
} from '../aosp/colorUtils';
import { M3Theme, SchemeVariant, buildSchemePreviewColors } from '../aosp/dynamicScheme';
import { Hct } from '../aosp/hct';
import { argbFromHex } from '../aosp/colorUtils';
import { ColorRecord } from '../data/colorArchive';

export interface SectionFrameProps {
  id: string;
  num: string;
  kicker?: string;
  title: string;
  children: React.ReactNode;
}

export const SectionFrame: React.FC<SectionFrameProps> = ({ id, num, kicker, title, children }) => {
  return (
    <section
      id={id}
      data-section={id}
      className="scroll-mt-24 border-t border-[var(--c-outline-variant)]/50 pt-12 pb-10 first:border-t-0 first:pt-4"
    >
      <header className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-5">
        <span className="font-mono text-sm font-semibold tabular-nums text-[var(--c-primary)]">
          {num}
        </span>
        <div className="min-w-0">
          {kicker && (
            <div className="mb-1 text-xs font-medium tracking-wide text-[var(--c-on-surface-variant)]">
              {kicker}
            </div>
          )}
          <h2 className="font-editorial text-2xl font-semibold leading-snug text-[var(--c-on-surface)] sm:text-[28px]">
            {title}
          </h2>
        </div>
      </header>
      <div className="space-y-6 text-[15.5px] leading-[1.82] text-[var(--c-on-surface)]/92">
        {children}
      </div>
    </section>
  );
};

export const LeadBlock: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      backgroundColor: 'var(--c-surface-low)',
      borderColor: 'var(--c-outline-variant)',
    }}
    className="rounded-2xl border px-5 py-4 text-[15px] leading-[1.82] text-[var(--c-on-surface)]"
  >
    {children}
  </div>
);

export const EditorialNote: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <p className={`text-[13px] leading-relaxed text-[var(--c-on-surface-variant)] ${className}`}>
    {children}
  </p>
);

export interface SwatchCardProps {
  record: ColorRecord;
  active: boolean;
  onPick: (hex: string) => void;
  theme: M3Theme;
  showDeltaAgainst?: string;
}

export const SwatchCard: React.FC<SwatchCardProps> = ({
  record,
  active,
  onPick,
  theme,
  showDeltaAgainst,
}) => {
  const hct = Hct.fromInt(argbFromHex(record.hex));
  const de76 = showDeltaAgainst && showDeltaAgainst.toUpperCase() !== record.hex.toUpperCase()
    ? deltaE76(record.hex, showDeltaAgainst)
    : null;

  return (
    <AospRippleSurface
      role="button"
      tabIndex={0}
      ariaLabel={`将 ${record.name} (${record.hex}) 设为整站取色种子`}
      ariaPressed={active}
      onClick={() => onPick(record.hex)}
      color={hexToRgbaTuple(theme.primary, 0.18)}
      maskRadius={14}
      style={{
        backgroundColor: active ? 'var(--c-primary-container)' : 'var(--c-surface-lowest)',
        borderColor: active ? 'var(--c-primary)' : 'var(--c-outline-variant)',
      }}
      className="group rounded-[14px] border p-3 transition-colors duration-150"
    >
      <div className="flex items-start gap-3">
        <span
          className="h-11 w-11 shrink-0 rounded-xl border border-black/10 dark:border-white/15"
          style={{ backgroundColor: record.hex }}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span
              className="truncate text-sm font-semibold"
              style={{ color: active ? 'var(--c-on-primary-container)' : 'var(--c-on-surface)' }}
            >
              {record.name}
            </span>
            <span
              className="shrink-0 font-mono text-[11px] font-medium"
              style={{
                color: active ? 'var(--c-on-primary-container)' : 'var(--c-on-surface-variant)',
              }}
            >
              {record.evidence} 层
            </span>
          </div>
          <div
            className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[11.5px] tabular-nums"
            style={{
              color: active ? 'var(--c-on-primary-container)' : 'var(--c-on-surface-variant)',
            }}
          >
            <span>{record.hex.toUpperCase()}</span>
            <span aria-hidden="true">·</span>
            <span>
              H {Math.round(hct.hue)}° C {Math.round(hct.chroma)} T {Math.round(hct.tone)}
            </span>
          </div>
          <div
            className="mt-1 truncate text-[11.5px]"
            style={{
              color: active ? 'var(--c-on-primary-container)' : 'var(--c-on-surface-variant)',
              opacity: 0.85,
            }}
          >
            {de76 !== null ? `距当前种子 ΔE76 ${de76.toFixed(1)} · ` : ''}
            {record.source}
          </div>
        </div>
      </div>
    </AospRippleSurface>
  );
};

export interface DualColorLensProps {
  hexA: string;
  hexB: string;
  labelA: string;
  labelB: string;
  subA?: string;
  subB?: string;
  insight?: string;
}

export const DualColorLens: React.FC<DualColorLensProps> = ({
  hexA,
  hexB,
  labelA,
  labelB,
  subA,
  subB,
  insight,
}) => {
  const hctA = Hct.fromInt(argbFromHex(hexA));
  const hctB = Hct.fromInt(argbFromHex(hexB));
  const hslA = hslFromHex(hexA);
  const hslB = hslFromHex(hexB);
  const de76 = deltaE76(hexA, hexB);
  const de00 = deltaE2000(hexA, hexB);
  const hueDiff = Math.min(Math.abs(hctA.hue - hctB.hue), 360 - Math.abs(hctA.hue - hctB.hue));

  const sides = [
    { hex: hexA, label: labelA, sub: subA, hct: hctA, hsl: hslA },
    { hex: hexB, label: labelB, sub: subB, hct: hctB, hsl: hslB },
  ];

  return (
    <div
      style={{
        backgroundColor: 'var(--c-surface-lowest)',
        borderColor: 'var(--c-outline-variant)',
      }}
      className="overflow-hidden rounded-2xl border"
    >
      <div className="grid grid-cols-1 divide-y divide-[var(--c-outline-variant)]/50 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        {sides.map((s) => {
          const whiteRatio = contrastRatioFromHex('#FFFFFF', s.hex);
          const inkRatio = contrastRatioFromHex('#181C1D', s.hex);
          const fgOnColor = s.hct.tone > 62 ? '#181C1D' : '#FFFFFF';
          return (
            <div key={s.label + s.hex} className="p-4">
              <div
                style={{ backgroundColor: s.hex, color: fgOnColor }}
                className="flex h-24 items-end justify-between rounded-xl border border-black/10 p-3 dark:border-white/10"
              >
                <span className="text-sm font-semibold">{s.label}</span>
                <span className="font-mono text-xs font-medium">{s.hex.toUpperCase()}</span>
              </div>
              <div className="mt-3 space-y-1 text-xs text-[var(--c-on-surface-variant)]">
                {s.sub && <div className="text-[var(--c-on-surface)]">{s.sub}</div>}
                <div className="font-mono tabular-nums">
                  HCT: H {Math.round(s.hct.hue)}° · C {s.hct.chroma.toFixed(1)} · T {Math.round(s.hct.tone)}
                </div>
                <div className="font-mono tabular-nums">
                  HSL: {Math.round(s.hsl.h)}° / {Math.round(s.hsl.s)}% / {Math.round(s.hsl.l)}%
                </div>
                <div className="font-mono tabular-nums">
                  对比度: 白底 {whiteRatio.toFixed(2)}:1 · 深墨 {inkRatio.toFixed(2)}:1
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{ backgroundColor: 'var(--c-surface-low)' }}
        className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[var(--c-outline-variant)]/50 px-4 py-2.5 font-mono text-xs tabular-nums text-[var(--c-on-surface-variant)]"
      >
        <span className="font-semibold text-[var(--c-primary)]">ΔE76 {de76.toFixed(1)}</span>
        <span>ΔE2000 {de00.toFixed(1)}</span>
        <span>Δ色相 {hueDiff.toFixed(0)}°</span>
        <span>Δ彩度 {Math.abs(hctA.chroma - hctB.chroma).toFixed(1)}</span>
        <span>ΔTone {Math.abs(hctA.tone - hctB.tone).toFixed(0)}</span>
      </div>

      {insight && (
        <div className="border-t border-[var(--c-outline-variant)]/40 px-4 py-3 text-[13.5px] leading-relaxed text-[var(--c-on-surface-variant)]">
          {insight}
        </div>
      )}
    </div>
  );
};

export interface SchemePlatterProps {
  seedHex: string;
  variant: SchemeVariant;
  isDark: boolean;
  specVersion: '2021' | '2025';
  compact?: boolean;
}

export const SchemePlatter: React.FC<SchemePlatterProps> = ({
  seedHex,
  variant,
  isDark,
  specVersion,
  compact = false,
}) => {
  const { colors, strokeColor } = buildSchemePreviewColors(seedHex, variant, isDark, specVersion);
  // Quadrant order matches AOSP ColorOptionIconView: top-right, bottom-right, bottom-left, top-left
  const bg = `conic-gradient(from 0deg, ${colors[0]} 0deg 90deg, ${colors[1]} 90deg 180deg, ${colors[3]} 180deg 270deg, ${colors[2]} 270deg 360deg)`;

  if (compact) {
    return (
      <span
        className="inline-block h-11 w-11 shrink-0 rounded-full border-2"
        style={{ background: bg, borderColor: strokeColor }}
        aria-hidden="true"
      />
    );
  }

  const labels = ['primaryContainer', 'primary', 'secondaryContainer', 'tertiaryContainer'];

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div
        className="relative h-28 w-28 shrink-0 rounded-full border-[3px]"
        style={{ background: bg, borderColor: strokeColor }}
        role="img"
        aria-label="AOSP ColorOptionIconView 四象限取色拼盘"
      >
        <span className="absolute right-2.5 top-5 rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
          {colors[0].slice(1)}
        </span>
        <span className="absolute bottom-5 right-2.5 rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
          {colors[1].slice(1)}
        </span>
        <span className="absolute bottom-5 left-2.5 rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
          {colors[3].slice(1)}
        </span>
        <span className="absolute left-2.5 top-5 rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
          {colors[2].slice(1)}
        </span>
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="text-xs font-medium text-[var(--c-on-surface-variant)]">
          ThemePicker · ColorProvider.kt 四色映射真值
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-xs tabular-nums">
          {colors.map((hex, i) => (
            <div key={labels[i]} className="flex items-center gap-2 truncate">
              <span
                className="h-3 w-3 shrink-0 rounded-sm border border-black/15 dark:border-white/20"
                style={{ backgroundColor: hex }}
                aria-hidden="true"
              />
              <span className="truncate text-[var(--c-on-surface-variant)]">{labels[i]}</span>
              <span className="ml-auto font-semibold text-[var(--c-on-surface)]">{hex}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
