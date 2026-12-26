import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { RippleMode, RippleSession, RgbaFloat, SystemUiShape, getClampedDpr, getRippleEngine } from '../shaders';

export interface MaterialSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
  showIcons?: boolean;
  disabled?: boolean;
  mode?: RippleMode;
  waveColor?: RgbaFloat;
  sparkleColor?: RgbaFloat;
  sparkleStrength?: number;
  distortionStrength?: number;
  systemUiShape?: SystemUiShape;
  speedMultiplier?: number;
  densityScale?: number;
  accentHex?: string;
  onPrimaryHex?: string;
  inactiveTrackHex?: string;
  outlineHex?: string;
  thumbUncheckedHex?: string;
  thumbUncheckedIconHex?: string;
}

const TRACK_W = 52;
const TRACK_H = 32;
const RIPPLE_BOX = 40;
const RIPPLE_HALF = RIPPLE_BOX / 2;
const REST_LEFT = TRACK_H / 2; // 16px
const REST_RIGHT = TRACK_W - TRACK_H / 2; // 36px
const SPRING_EASE = 'cubic-bezier(0.2, 0, 0, 1)';

export const MaterialSwitch: React.FC<MaterialSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
  showIcons = true,
  disabled = false,
  mode = 'framework',
  waveColor = { r: 0.25, g: 0.45, b: 0.65, a: 0.22 },
  sparkleColor = { r: 1, g: 1, b: 1, a: 0.5 },
  sparkleStrength = 0.45,
  distortionStrength = 0.35,
  systemUiShape = 'circle',
  speedMultiplier = 1,
  densityScale = 1,
  accentHex,
  onPrimaryHex = '#ffffff',
  inactiveTrackHex,
  outlineHex,
  thumbUncheckedHex,
  thumbUncheckedIconHex,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const thumbRef = useRef<HTMLSpanElement | null>(null);
  const rippleWrapRef = useRef<HTMLSpanElement | null>(null);
  const sessionsRef = useRef<RippleSession[]>([]);
  const activeSessionRef = useRef<RippleSession | null>(null);
  const rippleRafRef = useRef<number | null>(null);
  const springRafRef = useRef<number | null>(null);
  const nextIdRef = useRef(1);

  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const checkedRef = useRef(checked);
  const springState = useRef({ value: checked ? REST_RIGHT : REST_LEFT, velocity: 0, target: checked ? REST_RIGHT : REST_LEFT });
  const dragState = useRef({
    pointerId: -1,
    startX: 0,
    restCenter: REST_LEFT,
    curCenter: REST_LEFT,
    maxAbsDx: 0,
    dragging: false,
  });

  const applyThumbPosition = useCallback((cx: number, isChecked: boolean) => {
    const borderOffset = isChecked ? 0 : 2;
    if (thumbRef.current) {
      thumbRef.current.style.left = `${cx - borderOffset}px`;
    }
    if (rippleWrapRef.current) {
      rippleWrapRef.current.style.left = `${cx - borderOffset - RIPPLE_HALF}px`;
    }
    if (canvasRef.current) {
      canvasRef.current.style.left = `${cx - borderOffset - RIPPLE_HALF}px`;
    }
  }, []);

  useLayoutEffect(() => {
    checkedRef.current = checked;
    const target = checked ? REST_RIGHT : REST_LEFT;
    springState.current.target = target;
    if (!dragState.current.dragging) {
      // 实验田同源真值：androidx compose material3 ExpressiveMotionTokens.kt L28-29
      // SpringFastSpatialStiffness = 800 / Damping = 0.6；
      // 物理方程 F = -k·x - c·v, c = 2·ζ·√k（SpringSimulation.kt L62-68），
      // 半隐式欧拉 + 2 子步与实验田 `stepSpring` 同构，不再用自创 620/36 与 exp 阻尼。
      if (springRafRef.current !== null) cancelAnimationFrame(springRafRef.current);
      const STIFFNESS = 800;
      const DAMPING_RATIO = 0.6;
      const C = 2 * DAMPING_RATIO * Math.sqrt(STIFFNESS);
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.032, (now - last) / 1000);
        last = now;
        const st = springState.current;
        const h = dt / 2;
        for (let i = 0; i < 2; i++) {
          const accel = -STIFFNESS * (st.value - st.target) - C * st.velocity;
          st.velocity += accel * h;
          st.value += st.velocity * h;
        }
        applyThumbPosition(st.value, checkedRef.current);
        if (Math.abs(st.target - st.value) < 0.02 && Math.abs(st.velocity) < 0.1) {
          st.value = st.target;
          st.velocity = 0;
          applyThumbPosition(st.target, checkedRef.current);
          springRafRef.current = null;
          return;
        }
        springRafRef.current = requestAnimationFrame(step);
      };
      springRafRef.current = requestAnimationFrame(step);
    }
  }, [checked, applyThumbPosition]);

  useEffect(() => {
    return () => {
      if (springRafRef.current !== null) cancelAnimationFrame(springRafRef.current);
      if (rippleRafRef.current !== null) cancelAnimationFrame(rippleRafRef.current);
    };
  }, []);

  const drawRipples = useCallback(() => {
    if (rippleRafRef.current !== null) return;
    const tick = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rippleRafRef.current = null;
        return;
      }
      const now = performance.now();
      const dpr = getClampedDpr(2);
      const cw = Math.round(RIPPLE_BOX * dpr);
      const ch = Math.round(RIPPLE_BOX * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      const engine = getRippleEngine();
      engine.renderSessions(sessionsRef.current, RIPPLE_BOX, RIPPLE_BOX, dpr, now);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, cw, ch);
        if (sessionsRef.current.length > 0 && engine.isSupported()) {
          ctx.drawImage(engine.canvas, 0, 0, cw, ch, 0, 0, cw, ch);
        }
      }
      sessionsRef.current = sessionsRef.current.filter((s) => !s.finished);
      if (sessionsRef.current.length > 0) {
        rippleRafRef.current = requestAnimationFrame(tick);
      } else {
        ctx?.clearRect(0, 0, cw, ch);
        rippleRafRef.current = null;
      }
    };
    rippleRafRef.current = requestAnimationFrame(tick);
  }, []);

  const triggerConstrainedRipple = () => {
    if (sessionsRef.current.length >= 6) sessionsRef.current.shift();
    const s = new RippleSession(
      nextIdRef.current++,
      {
        mode,
        touchX: RIPPLE_HALF,
        touchY: RIPPLE_HALF,
        originX: RIPPLE_HALF,
        originY: RIPPLE_HALF,
        width: RIPPLE_BOX,
        height: RIPPLE_BOX,
        dpr: getClampedDpr(2),
        maxRadiusOverride: RIPPLE_HALF,
        color: { ...waveColor, a: waveColor.a * 0.8 },
        sparkleColor,
        sparkleStrength,
        distortionStrength,
        systemUiShape: systemUiShape === 'rounded_box' ? 'circle' : systemUiShape,
        hasMask: true,
        maskRadius: RIPPLE_HALF,
        maskRadii: [RIPPLE_HALF, RIPPLE_HALF, RIPPLE_HALF, RIPPLE_HALF],
        densityScale,
        speedMultiplier,
      },
      performance.now()
    );
    sessionsRef.current.push(s);
    activeSessionRef.current = s;
    drawRipples();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rest = checked ? REST_RIGHT : REST_LEFT;
    dragState.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      restCenter: rest,
      curCenter: rest,
      maxAbsDx: 0,
      dragging: true,
    };
    setPressed(true);
    triggerConstrainedRipple();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const ds = dragState.current;
    if (!ds.dragging || ds.pointerId !== e.pointerId) return;
    const dx = e.clientX - ds.startX;
    ds.maxAbsDx = Math.max(ds.maxAbsDx, Math.abs(dx));
    const clamped = Math.max(REST_LEFT, Math.min(REST_RIGHT, ds.restCenter + dx));
    ds.curCenter = clamped;
    springState.current.value = clamped;
    applyThumbPosition(clamped, checkedRef.current);
  };

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const ds = dragState.current;
    if (!ds.dragging || ds.pointerId !== e.pointerId) return;
    ds.dragging = false;
    setPressed(false);
    if (activeSessionRef.current) {
      activeSessionRef.current.release(performance.now());
      activeSessionRef.current = null;
    }
    if (cancelled) {
      onChange(checkedRef.current);
      return;
    }
    if (ds.maxAbsDx < 4) {
      onChange(!checkedRef.current);
    } else {
      const mid = (REST_LEFT + REST_RIGHT) / 2;
      const next = ds.curCenter >= mid;
      if (next !== checkedRef.current) {
        onChange(next);
      } else {
        // Snap back via spring
        springState.current.target = checkedRef.current ? REST_RIGHT : REST_LEFT;
        applyThumbPosition(springState.current.target, checkedRef.current);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      triggerConstrainedRipple();
      window.setTimeout(() => {
        activeSessionRef.current?.release(performance.now());
        activeSessionRef.current = null;
      }, 110);
      onChange(!checked);
    }
  };

  // AOSP m3_comp_switch thumb diameter rules:
  // Unchecked without icon: 16dp | Unchecked with icon: 24dp | Checked: 24dp | Pressed: 28dp
  const thumbDiameter = pressed ? 28 : checked || showIcons ? 24 : 16;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishDrag(e, false)}
      onPointerCancel={(e) => finishDrag(e, true)}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onKeyDown={handleKeyDown}
      style={{
        width: `${TRACK_W}px`,
        height: `${TRACK_H}px`,
        backgroundColor: checked ? accentHex || 'var(--c-primary)' : inactiveTrackHex || 'var(--c-surface-highest)',
        borderColor: checked ? 'transparent' : outlineHex || 'var(--c-outline)',
      }}
      className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--c-primary)] ${
        disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'
      } ${checked ? 'border-0' : 'border-2'}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          top: `calc(50% - ${RIPPLE_HALF}px)`,
          width: `${RIPPLE_BOX}px`,
          height: `${RIPPLE_BOX}px`,
        }}
        className="pointer-events-none absolute z-20"
      />
      {(hovered || focused) && (
        <span
          ref={rippleWrapRef}
          aria-hidden="true"
          style={{
            top: `calc(50% - ${RIPPLE_HALF}px)`,
            width: `${RIPPLE_BOX}px`,
            height: `${RIPPLE_BOX}px`,
            backgroundColor: checked ? onPrimaryHex : outlineHex || 'var(--c-on-surface)',
            opacity: focused ? 0.14 : 0.08,
          }}
          className="pointer-events-none absolute z-20 rounded-full transition-opacity duration-150"
        />
      )}
      <span
        ref={thumbRef}
        aria-hidden="true"
        style={{
          width: `${thumbDiameter}px`,
          height: `${thumbDiameter}px`,
          backgroundColor: checked
            ? onPrimaryHex
            : thumbUncheckedHex || 'var(--c-outline)',
          color: checked
            ? accentHex || 'var(--c-primary)'
            : thumbUncheckedIconHex || 'var(--c-surface-lowest)',
          transform: 'translate(-50%, -50%)',
          transition: `width 140ms ${SPRING_EASE}, height 140ms ${SPRING_EASE}, background-color 90ms linear`,
        }}
        className="pointer-events-none absolute top-1/2 z-30 flex items-center justify-center rounded-full shadow-xs"
      >
        {showIcons &&
          (checked ? (
            <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
          ) : (
            <X className="h-3.5 w-3.5 stroke-[2.4]" aria-hidden="true" />
          ))}
      </span>
    </button>
  );
};
