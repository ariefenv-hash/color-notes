import React, { useCallback, useEffect, useRef, useState } from 'react';
import { M3Theme } from '../dynamicScheme';

/**
 * AOSP / MDC-Android 1.14.0 表达性滑块 —— 与实验田 md3e-try `drop-in/components/AospExpressiveSlider.tsx`
 * 同一组真值（sources/mdc-android/.../slider/res/values/tokens.xml + BaseSlider.java）：
 *   m3_comp_slider_active_handle_width 4dp（press ×0.5 = 2dp，THUMB_WIDTH_PRESSED_RATIO=.5f，L3460
 *   updateThumbWidthWhenPressed 立即 invalidate，源码无宽度过渡）
 *   m3_comp_slider_active_handle_leading_space (thumbTrackGapSize) 6dp
 *   m3_comp_slider_stop_indicator_size 4dp
 *   XS 16/44 · M 40/44 · L 56/68（m3_comp_slider_{xsmall,medium,large}_* / handle_height）
 * 拖动跟手性同样按实验田第 21 轮修复口径：BaseSlider 中唯一动画是 TooltipDrawable 进出场
 * (L285-286: 83ms DECELERATE / 117ms FAST_OUT_LINEAR_IN)，手柄与两段轨道由触摸事件直接
 * updateThumbPosition → invalidate，1:1 跟手、零过渡。此处用 rAF 合并 pointermove 并命令式写
 * DOM，避免「自创 width/left transition + 每个 pointermove 重渲整棵 React 树」的旧缺陷复现。
 */
export type SliderSize = 'xs' | 'm' | 'l';

export interface ExpressiveSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  size?: SliderSize;
  unit?: string;
  icon?: React.ReactNode;
  showStops?: boolean;
  compact?: boolean;
  accentHex?: string;
  theme?: M3Theme;
  onChange: (value: number) => void;
}

const SIZE_TOKENS: Record<
  SliderSize,
  { trackHeight: number; handleHeight: number; outerRadius: number; innerRadius: number; iconSize: number }
> = {
  xs: { trackHeight: 16, handleHeight: 44, outerRadius: 8, innerRadius: 2, iconSize: 0 },
  m: { trackHeight: 40, handleHeight: 44, outerRadius: 12, innerRadius: 4, iconSize: 20 },
  l: { trackHeight: 56, handleHeight: 68, outerRadius: 16, innerRadius: 4, iconSize: 24 },
};

const THUMB_WIDTH_REST = 4;
const THUMB_WIDTH_PRESSED = 2;
const THUMB_TRACK_GAP = 6;
const STOP_INDICATOR_SIZE = 4;

/** AnimationUtils.java L43：DECELERATE_INTERPOLATOR = f(t)=1-(1-t)²（linear() 逐点复刻） */
const LABEL_IN_EASING =
  'linear(0, 0.19, 0.36, 0.51, 0.64, 0.75, 0.84, 0.91, 0.96, 0.99, 1)';
/** FAST_OUT_LINEAR_IN = androidx PathInterpolator(0.4, 0, 1, 1) */
const LABEL_OUT_EASING = 'cubic-bezier(0.4, 0, 1, 1)';
const LABEL_IN_DURATION_MS = 83;
const LABEL_OUT_DURATION_MS = 117;

export const ExpressiveSlider: React.FC<ExpressiveSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  size = 'm',
  unit = '',
  icon,
  showStops = false,
  compact = false,
  accentHex,
  theme,
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLDivElement | null>(null);
  const inactiveRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const valueTextRef = useRef<HTMLSpanElement | null>(null);
  const dragRef = useRef<{ active: boolean; rect: DOMRect | null; x: number; raf: number | null }>({
    active: false,
    rect: null,
    x: 0,
    raf: null,
  });

  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [trackWidth, setTrackWidth] = useState(300);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) setTrackWidth(entry.contentRect.width);
    });
    ro.observe(el);
    setTrackWidth(el.getBoundingClientRect().width || 300);
    return () => ro.disconnect();
  }, []);

  const span = Math.max(0.0001, max - min);
  const clamped = Math.max(min, Math.min(max, value));
  const fraction = (clamped - min) / span;
  const pct = fraction * 100;

  const snapValue = useCallback(
    (rawFraction: number) => {
      const f = Math.max(0, Math.min(1, rawFraction));
      let next = min + f * span;
      if (step > 0) next = min + Math.round((next - min) / step) * step;
      return Math.max(min, Math.min(max, Number(next.toFixed(4))));
    },
    [min, max, span, step]
  );

  const format = useCallback(
    (v: number) => (unit === 'T' ? `T${Math.round(v)}` : `${Math.round(v * 10) / 10}${unit}`),
    [unit]
  );

  /** 拖动帧：命令式写全部视觉 + 每帧至多一次向父级提交（BaseSlider 1:1 跟手语义）。 */
  const applyDragFrame = useCallback(() => {
    const drag = dragRef.current;
    drag.raf = null;
    if (!drag.active || !drag.rect) return;
    const raw = (drag.x - drag.rect.left) / Math.max(1, drag.rect.width);
    const next = snapValue(raw);
    const f = (next - min) / span;
    const p = f * 100;
    const halfGap = THUMB_WIDTH_PRESSED * 0.5 + THUMB_TRACK_GAP;
    const box = trackRef.current;
    if (box) {
      const w = box.getBoundingClientRect().width || 300;
      if (activeRef.current) activeRef.current.style.width = `max(0px, calc(${p}% - ${halfGap}px))`;
      if (inactiveRef.current) inactiveRef.current.style.left = `calc(${p}% + ${halfGap}px)`;
      if (handleRef.current) handleRef.current.style.left = `clamp(2px, ${p}%, calc(100% - 2px))`;
      if (tooltipRef.current) tooltipRef.current.style.left = `clamp(18px, ${p}%, calc(100% - 18px))`;
      void w;
    }
    if (tooltipRef.current) tooltipRef.current.textContent = format(next);
    if (valueTextRef.current) valueTextRef.current.textContent = format(next);
    if (next !== value) onChange(next);
  }, [snapValue, min, span, format, value, onChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = trackRef.current?.getBoundingClientRect() ?? null;
    dragRef.current = { active: true, rect, x: e.clientX, raf: null };
    setPressed(true);
    applyDragFrame(); // 首帧立即生效，与 Android ACTION_DOWN 即 invalidate 一致
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    drag.x = e.clientX;
    if (drag.raf === null) drag.raf = requestAnimationFrame(applyDragFrame);
  };

  const handlePointerEnd = () => {
    const drag = dragRef.current;
    drag.active = false;
    if (drag.raf !== null) cancelAnimationFrame(drag.raf);
    drag.raf = null;
    setPressed(false);
  };

  useEffect(
    () => () => {
      const drag = dragRef.current;
      if (drag.raf !== null) cancelAnimationFrame(drag.raf);
    },
    []
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(max, clamped + step);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(min, clamped - step);
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    if (next !== null) {
      e.preventDefault();
      onChange(Number(next.toFixed(4)));
    }
  };

  const tokens = SIZE_TOKENS[size];
  const handleWidth = pressed ? THUMB_WIDTH_PRESSED : THUMB_WIDTH_REST;
  const effectiveHandleHeight = compact && size === 'xs' ? 32 : tokens.handleHeight;
  const halfGap = handleWidth * 0.5 + THUMB_TRACK_GAP;
  const wrapperHeight = compact
    ? Math.max(effectiveHandleHeight, 36)
    : Math.max(effectiveHandleHeight, 44);

  const primary = accentHex ?? theme?.primary ?? 'var(--c-primary)';
  const onPrimary = theme?.onPrimary ?? 'var(--c-on-primary)';
  const inactiveBg = theme?.secondaryContainer ?? 'var(--c-secondary-container)';
  const badgeBg = theme?.inverseSurface ?? 'var(--c-inverse-surface)';
  const badgeFg = theme?.inverseOnSurface ?? 'var(--c-inverse-on-surface)';

  const stopOffset = tokens.trackHeight * 0.5;
  const handlePx = fraction * trackWidth;
  const stopPx = Math.max(0, trackWidth - stopOffset);
  const showEndStop = fraction < 0.995 && Math.abs(stopPx - handlePx) > halfGap + 3;

  const ticks: number[] = [];
  if (showStops && step > 0 && span / step <= 16) {
    const count = Math.round(span / step);
    for (let i = 1; i < count; i++) ticks.push(i / count);
  }

  const formattedVal = format(clamped);

  return (
    <div className={compact ? 'space-y-1' : 'space-y-2'}>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-[var(--c-on-surface-variant)]">{label}</span>
        <span ref={valueTextRef} className="font-mono font-semibold tabular-nums text-[var(--c-on-surface)]">
          {formattedVal}
        </span>
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamped}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={handleKeyDown}
        style={{ height: `${wrapperHeight}px` }}
        className="relative flex cursor-pointer touch-none select-none items-center overflow-visible focus-visible:outline-none"
      >
        {/* Active track —— 位置无 transition，源码即时生效 */}
        <div
          ref={activeRef}
          style={{
            height: `${tokens.trackHeight}px`,
            width: `max(0px, calc(${pct}% - ${halfGap}px))`,
            backgroundColor: primary,
            borderTopLeftRadius: `${tokens.outerRadius}px`,
            borderBottomLeftRadius: `${tokens.outerRadius}px`,
            borderTopRightRadius: `${tokens.innerRadius}px`,
            borderBottomRightRadius: `${tokens.innerRadius}px`,
          }}
          className="relative flex items-center overflow-hidden"
        >
          {icon && size !== 'xs' && (
            <span
              className="pointer-events-none ml-3 flex shrink-0 items-center justify-center"
              style={{ width: `${tokens.iconSize}px`, height: `${tokens.iconSize}px`, color: onPrimary }}
            >
              {icon}
            </span>
          )}
        </div>

        {/* Inactive track —— 位置无 transition */}
        <div
          ref={inactiveRef}
          style={{
            height: `${tokens.trackHeight}px`,
            left: `calc(${pct}% + ${halfGap}px)`,
            right: 0,
            backgroundColor: inactiveBg,
            borderTopLeftRadius: `${tokens.innerRadius}px`,
            borderBottomLeftRadius: `${tokens.innerRadius}px`,
            borderTopRightRadius: `${tokens.outerRadius}px`,
            borderBottomRightRadius: `${tokens.outerRadius}px`,
          }}
          className="absolute"
        />

        {/* End stop indicator */}
        {showEndStop && (
          <span
            aria-hidden="true"
            style={{
              width: `${STOP_INDICATOR_SIZE}px`,
              height: `${STOP_INDICATOR_SIZE}px`,
              right: `${stopOffset - STOP_INDICATOR_SIZE * 0.5}px`,
              backgroundColor: primary,
            }}
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full opacity-90"
          />
        )}

        {/* Stepped ticks */}
        {ticks.map((t) => {
          if (Math.abs(t - fraction) < 0.045) return null;
          const isPassed = t <= fraction;
          return (
            <span
              key={t}
              aria-hidden="true"
              style={{
                left: `calc(${t * 100}% - 2px)`,
                width: `${STOP_INDICATOR_SIZE}px`,
                height: `${STOP_INDICATOR_SIZE}px`,
                backgroundColor: isPassed ? onPrimary : primary,
              }}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full opacity-85"
            />
          );
        })}

        {/* Floating Value Indicator Pill —— 83/117ms 只动 opacity/transform，位置与手柄 1:1 */}
        <div
          ref={tooltipRef}
          aria-hidden="true"
          style={{
            left: `clamp(18px, ${pct}%, calc(100% - 18px))`,
            bottom: `calc(50% + ${effectiveHandleHeight * 0.5 + 8}px)`,
            backgroundColor: badgeBg,
            color: badgeFg,
            transition: pressed
              ? `opacity ${LABEL_IN_DURATION_MS}ms ${LABEL_IN_EASING}, transform ${LABEL_IN_DURATION_MS}ms ${LABEL_IN_EASING}`
              : `opacity ${LABEL_OUT_DURATION_MS}ms ${LABEL_OUT_EASING}, transform ${LABEL_OUT_DURATION_MS}ms ${LABEL_OUT_EASING}`,
          }}
          className={`pointer-events-none absolute z-40 -translate-x-1/2 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums shadow-sm ${
            pressed ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-1 scale-90 opacity-0'
          }`}
        >
          {formattedVal}
        </div>

        {/* 4dp → 2dp 竖柄，无宽度动画（updateThumbWidthWhenPressed 即时生效） */}
        <div
          ref={handleRef}
          aria-hidden="true"
          style={{
            left: `clamp(2px, ${pct}%, calc(100% - 2px))`,
            width: `${handleWidth}px`,
            height: `${effectiveHandleHeight}px`,
            backgroundColor: primary,
            boxShadow: focused ? '0 0 0 3px color-mix(in srgb, var(--c-primary) 35%, transparent)' : undefined,
          }}
          className="pointer-events-none absolute top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 rounded-full"
        />
      </div>
    </div>
  );
};
