import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  RippleMode,
  RippleSession,
  RgbaFloat,
  SystemUiShape,
  getClampedDpr,
  getRippleEngine,
} from '../shaders';

export interface AospRippleSurfaceProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  mode?: RippleMode;
  color?: RgbaFloat;
  sparkleColor?: RgbaFloat;
  sparkleStrength?: number;
  distortionStrength?: number;
  systemUiShape?: SystemUiShape;
  hasMask?: boolean;
  maskRadius?: number;
  maskRadii?: [number, number, number, number];
  maxRadiusOverride?: number | null;
  speedMultiplier?: number;
  densityScale?: number;
  centered?: boolean;
  unboundedPadding?: number;
  onClick?: (e: React.MouseEvent<HTMLDivElement> | React.KeyboardEvent<HTMLDivElement>) => void;
  role?: string;
  tabIndex?: number;
  ariaLabel?: string;
  ariaPressed?: boolean;
  disabled?: boolean;
}

const DEFAULT_COLOR: RgbaFloat = { r: 0.25, g: 0.45, b: 0.65, a: 0.22 };
const DEFAULT_SPARKLE: RgbaFloat = { r: 1, g: 1, b: 1, a: 0.55 };

function parseCornerValue(raw: string | undefined, w: number, h: number, fallback: number): number {
  if (!raw) return fallback;
  const first = raw.trim().split(' ')[0];
  if (first.endsWith('%')) {
    const pct = parseFloat(first);
    return Number.isFinite(pct) ? (pct / 100) * Math.min(w, h) : fallback;
  }
  const px = parseFloat(first);
  return Number.isFinite(px) ? px : fallback;
}

function readComputedRadii(
  el: HTMLElement,
  w: number,
  h: number,
  fallback: [number, number, number, number]
): [number, number, number, number] {
  const cs = getComputedStyle(el);
  return [
    parseCornerValue(cs.borderTopLeftRadius, w, h, fallback[0]),
    parseCornerValue(cs.borderTopRightRadius, w, h, fallback[1]),
    parseCornerValue(cs.borderBottomRightRadius, w, h, fallback[2]),
    parseCornerValue(cs.borderBottomLeftRadius, w, h, fallback[3]),
  ];
}

export const AospRippleSurface: React.FC<AospRippleSurfaceProps> = ({
  children,
  className = '',
  style,
  mode = 'framework',
  color = DEFAULT_COLOR,
  sparkleColor = DEFAULT_SPARKLE,
  sparkleStrength = 0.35,
  distortionStrength = 0.8,
  systemUiShape = 'circle',
  hasMask = true,
  maskRadius = 16,
  maskRadii,
  maxRadiusOverride = null,
  speedMultiplier = 1,
  densityScale = 1.8,
  centered = false,
  unboundedPadding = 20,
  onClick,
  role = 'button',
  tabIndex = 0,
  ariaLabel,
  ariaPressed,
  disabled = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sessionsRef = useRef<RippleSession[]>([]);
  const coordsMapRef = useRef(new WeakMap<RippleSession, { nx: number; ny: number }>());
  const activeSessionRef = useRef<RippleSession | null>(null);
  const rafRef = useRef<number | null>(null);
  const nextIdRef = useRef(1);
  const [cssPulse, setCssPulse] = useState<{ x: number; y: number; key: number } | null>(null);

  const propsRef = useRef({
    mode,
    color,
    sparkleColor,
    sparkleStrength,
    distortionStrength,
    systemUiShape,
    hasMask,
    maskRadius,
    maskRadii,
    maxRadiusOverride,
    speedMultiplier,
    densityScale,
    centered,
    unboundedPadding,
  });

  useEffect(() => {
    propsRef.current = {
      mode,
      color,
      sparkleColor,
      sparkleStrength,
      distortionStrength,
      systemUiShape,
      hasMask,
      maskRadius,
      maskRadii,
      maxRadiusOverride,
      speedMultiplier,
      densityScale,
      centered,
      unboundedPadding,
    };
  });

  const scheduleDraw = useCallback(() => {
    if (rafRef.current !== null) return;
    const tick = () => {
      const el = containerRef.current;
      const canvas = canvasRef.current;
      if (!el || !canvas) {
        rafRef.current = null;
        return;
      }
      const cfg = propsRef.current;
      const now = performance.now();
      const sessions = sessionsRef.current;
      const rect = el.getBoundingClientRect();
      const pad = cfg.hasMask ? 0 : cfg.unboundedPadding;
      const w = Math.max(1, rect.width + pad * 2);
      const h = Math.max(1, rect.height + pad * 2);
      const dpr = getClampedDpr(2);
      const baseRadii: [number, number, number, number] = cfg.maskRadii ?? [
        cfg.maskRadius,
        cfg.maskRadius,
        cfg.maskRadius,
        cfg.maskRadius,
      ];
      const resolvedRadii = cfg.hasMask ? readComputedRadii(el, rect.width, rect.height, baseRadii) : baseRadii;

      for (const s of sessions) {
        s.config.dpr = dpr;
        s.config.width = w;
        s.config.height = h;
        s.config.originX = w * 0.5;
        s.config.originY = h * 0.5;
        s.config.hasMask = cfg.hasMask;
        s.config.maskRadius = resolvedRadii[0];
        s.config.maskRadii = resolvedRadii;
        s.config.color = cfg.color;
        s.config.sparkleColor = cfg.sparkleColor;
        s.config.sparkleStrength = cfg.sparkleStrength;
        s.config.distortionStrength = cfg.distortionStrength;
        s.config.speedMultiplier = cfg.speedMultiplier;
        s.config.densityScale = cfg.densityScale;
        const norm = coordsMapRef.current.get(s);
        if (norm) {
          s.config.touchX = cfg.centered ? w * 0.5 : norm.nx * w;
          s.config.touchY = cfg.centered ? h * 0.5 : norm.ny * h;
        }
      }

      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const engine = getRippleEngine();
      engine.renderSessions(sessions, w, h, dpr, now);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, cw, ch);
        if (sessions.length > 0 && engine.isSupported()) {
          ctx.drawImage(engine.canvas, 0, 0, cw, ch, 0, 0, cw, ch);
        }
      }

      sessionsRef.current = sessions.filter((s) => !s.finished);
      if (sessionsRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx?.clearRect(0, 0, cw, ch);
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const spawnRipple = (localX: number, localY: number, rectW: number, rectH: number): RippleSession => {
    const cfg = propsRef.current;
    const el = containerRef.current;
    const dpr = getClampedDpr(2);
    const pad = cfg.hasMask ? 0 : cfg.unboundedPadding;
    const w = Math.max(1, rectW + pad * 2);
    const h = Math.max(1, rectH + pad * 2);
    const ox = w * 0.5;
    const oy = h * 0.5;
    const baseRadii: [number, number, number, number] = cfg.maskRadii ?? [
      cfg.maskRadius,
      cfg.maskRadius,
      cfg.maskRadius,
      cfg.maskRadius,
    ];
    const resolvedRadii = cfg.hasMask && el ? readComputedRadii(el, rectW, rectH, baseRadii) : baseRadii;
    if (sessionsRef.current.length >= 8) sessionsRef.current.shift();

    const tx = cfg.centered ? ox : localX + pad;
    const ty = cfg.centered ? oy : localY + pad;
    const session = new RippleSession(
      nextIdRef.current++,
      {
        mode: cfg.mode,
        touchX: tx,
        touchY: ty,
        originX: ox,
        originY: oy,
        width: w,
        height: h,
        dpr,
        maxRadiusOverride: cfg.maxRadiusOverride,
        color: cfg.color,
        sparkleColor: cfg.sparkleColor,
        sparkleStrength: cfg.sparkleStrength,
        distortionStrength: cfg.distortionStrength,
        systemUiShape: cfg.systemUiShape,
        hasMask: cfg.hasMask,
        maskRadius: resolvedRadii[0],
        maskRadii: resolvedRadii,
        densityScale: cfg.densityScale,
        speedMultiplier: cfg.speedMultiplier,
      },
      performance.now()
    );

    coordsMapRef.current.set(session, { nx: tx / w, ny: ty / h });
    sessionsRef.current.push(session);
    activeSessionRef.current = session;

    if (!getRippleEngine().isSupported()) {
      setCssPulse({ x: localX, y: localY, key: nextIdRef.current });
      window.setTimeout(() => setCssPulse(null), 320);
    } else {
      scheduleDraw();
    }
    return session;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    spawnRipple(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
  };

  const handleRelease = () => {
    if (activeSessionRef.current) {
      activeSessionRef.current.release(performance.now());
      activeSessionRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const s = spawnRipple(rect.width * 0.5, rect.height * 0.5, rect.width, rect.height);
      window.setTimeout(() => s.release(performance.now()), 130);
      onClick?.(e);
    }
  };

  const pad = hasMask ? 0 : unboundedPadding;

  return (
    <div
      ref={containerRef}
      role={role}
      tabIndex={disabled ? -1 : tabIndex}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      aria-disabled={disabled || undefined}
      onPointerDown={handlePointerDown}
      onPointerUp={handleRelease}
      onPointerCancel={handleRelease}
      onPointerLeave={handleRelease}
      onKeyDown={handleKeyDown}
      onClick={disabled ? undefined : onClick}
      style={style}
      className={`relative select-none ${disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--c-primary)] ${hasMask ? 'overflow-hidden' : 'overflow-visible'} ${className}`}
    >
      <div className="relative z-10">{children}</div>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          top: -pad,
          left: -pad,
          width: `calc(100% + ${pad * 2}px)`,
          height: `calc(100% + ${pad * 2}px)`,
        }}
        className="pointer-events-none absolute z-20"
      />
      {cssPulse && (
        <span
          key={cssPulse.key}
          aria-hidden="true"
          style={{
            left: cssPulse.x,
            top: cssPulse.y,
            backgroundColor: `rgba(${Math.round(color.r * 255)}, ${Math.round(color.g * 255)}, ${Math.round(color.b * 255)}, ${color.a})`,
          }}
          className="pointer-events-none absolute z-20 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 transition-transform duration-300 scale-125"
        />
      )}
    </div>
  );
};
