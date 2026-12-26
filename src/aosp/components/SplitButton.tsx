import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AospRippleSurface } from './AospRippleSurface';
import { hexToRgbaTuple } from '../colorUtils';
import { M3Theme } from '../dynamicScheme';

export interface SplitMenuItem {
  id: string;
  label: string;
  detail?: string;
  onSelect: () => void;
}

export interface SplitButtonProps {
  label: string;
  icon?: React.ReactNode;
  onPrimaryClick: () => void;
  menuItems: SplitMenuItem[];
  theme: M3Theme;
  tone?: 'filled' | 'tonal';
}

export const SplitButton: React.FC<SplitButtonProps> = ({
  label,
  icon,
  onPrimaryClick,
  menuItems,
  theme,
  tone = 'filled',
}) => {
  const [open, setOpen] = useState(false);
  const [leadPressed, setLeadPressed] = useState(false);
  const [trailPressed, setTrailPressed] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onOutside);
    return () => window.removeEventListener('pointerdown', onOutside);
  }, [open]);

  // AOSP m3_split_button_inner_corner_size_state_list.xml:
  // spacing = 2dp, outerCorner = 50% (999px), innerCorner: default 4dp / pressed 12dp / checked(open) 50%
  const leadInner = leadPressed ? 12 : 4;
  const trailInner = open ? 999 : trailPressed ? 12 : 4;

  const bg = tone === 'filled' ? theme.primary : theme.secondaryContainer;
  const fg = tone === 'filled' ? theme.onPrimary : theme.onSecondaryContainer;
  const ripple = hexToRgbaTuple(fg, 0.22);

  return (
    <div ref={wrapRef} className="relative inline-flex items-center gap-[2px]">
      <div
        onPointerDown={() => setLeadPressed(true)}
        onPointerUp={() => setLeadPressed(false)}
        onPointerCancel={() => setLeadPressed(false)}
        onPointerLeave={() => setLeadPressed(false)}
      >
        <AospRippleSurface
          role="button"
          tabIndex={0}
          onClick={onPrimaryClick}
          color={ripple}
          maskRadii={[999, leadInner, leadInner, 999]}
          style={{
            backgroundColor: bg,
            color: fg,
            borderTopLeftRadius: '999px',
            borderBottomLeftRadius: '999px',
            borderTopRightRadius: `${leadInner}px`,
            borderBottomRightRadius: `${leadInner}px`,
            transition: 'border-radius 160ms cubic-bezier(0.2, 0, 0, 1)',
          }}
          className="inline-flex h-10 items-center px-4 text-xs font-medium whitespace-nowrap"
        >
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            {icon}
            <span>{label}</span>
          </span>
        </AospRippleSurface>
      </div>

      <div
        onPointerDown={() => setTrailPressed(true)}
        onPointerUp={() => setTrailPressed(false)}
        onPointerCancel={() => setTrailPressed(false)}
        onPointerLeave={() => setTrailPressed(false)}
      >
        <AospRippleSurface
          role="button"
          tabIndex={0}
          ariaLabel="展开更多操作"
          ariaPressed={open}
          onClick={() => setOpen((v) => !v)}
          color={ripple}
          maskRadii={[trailInner, 999, 999, trailInner]}
          style={{
            backgroundColor: bg,
            color: fg,
            borderTopLeftRadius: `${trailInner}px`,
            borderBottomLeftRadius: `${trailInner}px`,
            borderTopRightRadius: '999px',
            borderBottomRightRadius: '999px',
            transition: 'border-radius 180ms cubic-bezier(0.2, 0, 0, 1)',
          }}
          className="inline-flex h-10 w-10 items-center justify-center"
        >
          <ChevronDown
            className="h-4 w-4 transition-transform duration-200"
            style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
            aria-hidden="true"
          />
        </AospRippleSurface>
      </div>

      {open && (
        <div
          role="menu"
          style={{
            backgroundColor: theme.surfaceContainerHigh,
            borderColor: theme.outlineVariant,
            color: theme.onSurface,
          }}
          className="absolute right-0 top-12 z-50 min-w-[210px] rounded-2xl border p-1.5 shadow-lg"
        >
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              onClick={() => {
                item.onSelect();
                setOpen(false);
              }}
              style={{ color: theme.onSurface }}
              className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            >
              <span className="font-medium">{item.label}</span>
              {item.detail && (
                <span className="font-mono text-[11px] opacity-70">{item.detail}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
