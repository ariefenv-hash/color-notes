import React, { useEffect, useRef, useState } from 'react';
import { EXPRESSIVE_LOADING_SHAPES, morphShapeToSvgPath } from '../materialShapes';
import { M3Theme } from '../dynamicScheme';

export interface LoadingIndicatorProps {
  theme: M3Theme;
  contained?: boolean;
  running?: boolean;
  size?: number;
  onShapeChange?: (shapeName: string, label: string) => void;
}

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  theme,
  contained = true,
  running = true,
  size = 56,
  onShapeChange,
}) => {
  // 几何由实验田逐值 Morph 序列生成（src/drop-in/aosp/materialShapes.ts），
  // morphFraction = 形状索引 + 段内进度，与 MDC AnimatorDelegate 的 650ms/形一致。
  const [pathD, setPathD] = useState(() => morphShapeToSvgPath(0, 48));
  const [rotation, setRotation] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      return;
    }

    const totalShapes = EXPRESSIVE_LOADING_SHAPES.length;
    const stepMs = 650;

    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const elapsed = now - startRef.current;
      const continuous = elapsed / stepMs;
      const idx = Math.floor(continuous) % totalShapes;
      const localT = continuous - Math.floor(continuous);
      // Expressive spring-like easing
      const eased =
        localT < 0.5
          ? 4 * localT * localT * localT
          : 1 - Math.pow(-2 * localT + 2, 3) / 2;

      setPathD(morphShapeToSvgPath(idx + eased, 48));
      setRotation((elapsed * 0.055) % 360);
      setActiveIndex(idx);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [running]);

  useEffect(() => {
    const def = EXPRESSIVE_LOADING_SHAPES[activeIndex];
    onShapeChange?.(def.aospName, def.label);
  }, [activeIndex, onShapeChange]);

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: contained ? theme.primaryContainer : 'transparent',
      }}
      className="relative inline-flex items-center justify-center rounded-full transition-colors duration-200"
      role="status"
      aria-label="Material 3 Expressive 形状形变加载指示器"
    >
      <svg
        width={size * 0.72}
        height={size * 0.72}
        viewBox="0 0 48 48"
        style={{ transform: `rotate(${rotation}deg)` }}
        aria-hidden="true"
      >
        <path
          d={pathD}
          fill={contained ? theme.onPrimaryContainer : theme.primary}
        />
      </svg>
    </div>
  );
};
