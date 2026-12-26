import React from 'react';
import { AospRippleSurface } from './AospRippleSurface';
import { hexToRgbaTuple } from '../colorUtils';
import { M3Theme } from '../dynamicScheme';

export interface FloatingToolbarAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}

export interface FloatingToolbarProps {
  theme: M3Theme;
  vibrant?: boolean;
  actions: FloatingToolbarAction[];
  primaryAction?: {
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  };
}

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  theme,
  vibrant = false,
  actions,
  primaryAction,
}) => {
  const containerBg = vibrant ? theme.primaryContainer : theme.surfaceContainerHigh;
  const containerFg = vibrant ? theme.onPrimaryContainer : theme.onSurface;
  const rippleColor = hexToRgbaTuple(containerFg, 0.18);
  const sparkle = { r: 1, g: 1, b: 1, a: 0.45 };

  return (
    <div
      role="toolbar"
      aria-label="AOSP FloatingToolbar"
      style={{
        height: '64px',
        backgroundColor: containerBg,
        color: containerFg,
        borderColor: theme.outlineVariant,
      }}
      className="inline-flex items-center gap-1.5 rounded-full border px-2 shadow-sm transition-colors duration-200"
    >
      {actions.map((act) => (
        <AospRippleSurface
          key={act.id}
          role="button"
          tabIndex={0}
          ariaLabel={act.label}
          ariaPressed={act.active}
          onClick={act.onClick}
          color={rippleColor}
          sparkleColor={sparkle}
          maskRadius={999}
          style={{
            backgroundColor: act.active
              ? vibrant
                ? theme.primary
                : theme.secondaryContainer
              : 'transparent',
            color: act.active
              ? vibrant
                ? theme.onPrimary
                : theme.onSecondaryContainer
              : containerFg,
          }}
          className="inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors"
        >
          {act.icon}
          <span>{act.label}</span>
        </AospRippleSurface>
      ))}

      {primaryAction && (
        <AospRippleSurface
          role="button"
          tabIndex={0}
          onClick={primaryAction.onClick}
          color={hexToRgbaTuple(vibrant ? theme.onPrimary : theme.onPrimary, 0.24)}
          sparkleColor={sparkle}
          maskRadius={16}
          style={{
            backgroundColor: theme.primary,
            color: theme.onPrimary,
          }}
          className="ml-1 inline-flex h-12 items-center gap-2 rounded-2xl px-4 text-xs font-semibold whitespace-nowrap shadow-xs"
        >
          {primaryAction.icon}
          <span>{primaryAction.label}</span>
        </AospRippleSurface>
      )}
    </div>
  );
};
