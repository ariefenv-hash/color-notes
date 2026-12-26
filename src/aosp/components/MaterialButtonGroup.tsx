import React, { useState } from 'react';
import { AospRippleSurface } from './AospRippleSurface';
import { hexToRgbaTuple } from '../colorUtils';
import { M3Theme } from '../dynamicScheme';

export interface ButtonGroupOption<T extends string | number> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export interface MaterialButtonGroupProps<T extends string | number> {
  options: ButtonGroupOption<T>[];
  value: T;
  onChange: (value: T) => void;
  theme: M3Theme;
  ariaLabel: string;
  connected?: boolean;
  bounceSqueeze?: boolean;
  size?: 'sm' | 'md';
}

export function MaterialButtonGroup<T extends string | number>({
  options,
  value,
  onChange,
  theme,
  ariaLabel,
  connected = true,
  bounceSqueeze = true,
  size = 'md',
}: MaterialButtonGroupProps<T>) {
  const [pressedIdx, setPressedIdx] = useState<number | null>(null);

  const ripplePrimary = hexToRgbaTuple(theme.primary, 0.22);
  const rippleOnPrimary = hexToRgbaTuple(theme.onPrimary, 0.24);
  const sparkle = { r: 1, g: 1, b: 1, a: 0.45 };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center ${connected ? 'gap-[2px]' : 'gap-2'}`}
    >
      {options.map((opt, idx) => {
        const isSelected = opt.id === value;
        const isPressed = pressedIdx === idx;
        const isFirst = idx === 0;
        const isLast = idx === options.length - 1;

        // Connected corner rules per m3_button_group_tokens.xml:
        // outer = 50% (999px), inner default = 8dp, pressed = 4dp, checked = 50% (999px)
        const innerR = isSelected ? 999 : isPressed ? 4 : 8;
        const tl = !connected || isSelected || isFirst ? 999 : innerR;
        const bl = !connected || isSelected || isFirst ? 999 : innerR;
        const tr = !connected || isSelected || isLast ? 999 : innerR;
        const br = !connected || isSelected || isLast ? 999 : innerR;

        // Width-conservation bounceable squeeze: pressed item expands slightly (+6%), adjacent shrink (-3%)
        let flexGrow = 1;
        if (bounceSqueeze && pressedIdx !== null) {
          if (idx === pressedIdx) flexGrow = 1.14;
          else if (Math.abs(idx - pressedIdx) === 1) flexGrow = 0.93;
        }

        return (
          <div
            key={String(opt.id)}
            style={{
              flexGrow,
              transition: 'flex-grow 200ms cubic-bezier(0.2, 0, 0, 1)',
            }}
            onPointerDown={() => setPressedIdx(idx)}
            onPointerUp={() => setPressedIdx(null)}
            onPointerCancel={() => setPressedIdx(null)}
            onPointerLeave={() => setPressedIdx((prev) => (prev === idx ? null : prev))}
          >
            <AospRippleSurface
              role="button"
              tabIndex={0}
              ariaPressed={isSelected}
              onClick={() => onChange(opt.id)}
              color={isSelected ? rippleOnPrimary : ripplePrimary}
              sparkleColor={sparkle}
              maskRadii={[tl, tr, br, bl]}
              style={{
                borderTopLeftRadius: `${tl}px`,
                borderTopRightRadius: `${tr}px`,
                borderBottomRightRadius: `${br}px`,
                borderBottomLeftRadius: `${bl}px`,
                backgroundColor: isSelected ? theme.primary : theme.surfaceContainerHigh,
                color: isSelected ? theme.onPrimary : theme.onSurface,
                transition:
                  'border-radius 160ms cubic-bezier(0.2, 0, 0, 1), background-color 160ms ease, color 160ms ease',
              }}
              className={`flex items-center justify-center whitespace-nowrap font-medium ${
                size === 'sm' ? 'h-9 px-3.5 text-xs' : 'h-10 px-4 text-xs'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                {opt.icon}
                <span>{opt.label}</span>
              </span>
            </AospRippleSurface>
          </div>
        );
      })}
    </div>
  );
}
