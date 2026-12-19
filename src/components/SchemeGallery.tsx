import React from 'react';
import { buildSchemePreviewColors } from '../drop-in';
import type { ThemeVariant } from '../drop-in';
import type { SiteState } from '../state';

/** 社区 10 色主题方案（sandtrix-vite src/theme/imagePalette.ts SCHEME_VARIANTS + 实验田第 43 轮归档） */
export const SCHEME_VARIANTS: { id: ThemeVariant; name: string; hint: string; group: 'a13' | 'mcu' }[] = [
  { id: 'tonal_spot', name: '柔和', hint: '系统默认 · 低彩度中性面', group: 'a13' },
  { id: 'vibrant', name: '鲜活', hint: '主色高彩度 · 高频强调', group: 'a13' },
  { id: 'expressive', name: '表现', hint: '色相旋转 · 大胆撞色', group: 'a13' },
  { id: 'spritz', name: '清冽', hint: '低彩度 · 冷静灰调', group: 'a13' },
  { id: 'monochromatic', name: '单色', hint: 'MCU 全量 · 零彩度灰阶', group: 'mcu' },
  { id: 'rainbow', name: '彩虹', hint: 'MCU 全量 · 高彩度主色', group: 'mcu' },
  { id: 'fidelity', name: '保真', hint: 'MCU 全量 · 补色第三色', group: 'mcu' },
  { id: 'content', name: '内容', hint: 'MCU 全量 · 邻色第三色', group: 'mcu' },
  { id: 'fruit_salad', name: '果盘', hint: 'MCU 全量 · 色相 −50°', group: 'mcu' },
  { id: 'cmf', name: 'CMF', hint: 'MCU 2026 · 单源比例色板', group: 'mcu' },
];

/**
 * 四色预览圆 = ThemePicker ColorProvider.kt L246-311 getLight/DarkColorPreview 映射，
 * 由实验田 drop-in/aosp/monetStyleSpec.ts 的 buildSchemePreviewColors 现场算出：
 *   light = [a1.s600, a1.s600, withLStar(a2.s500,85), a3.s300]
 *   dark  = [a1.s200, a1.s200, withLStar(a2.s500,35), a3.s300]
 * 顺序 [左上, 右上, 左下, 右下]（ColorOptionIconView.bindColor）；外圈是独立描边，不是第五色。
 */
export function SchemeGallery({ st }: { st: SiteState }) {
  return (
    <div className="cn-schemes">
      {SCHEME_VARIANTS.map((v) => {
        const { colors } = buildSchemePreviewColors(st.seed, v.id, st.dark);
        const on = st.variant === v.id;
        return (
          <button
            key={v.id}
            type="button"
            className={`cn-scheme ${on ? 'on' : ''}`}
            data-variant={v.id}
            data-group={v.group}
            aria-pressed={on}
            onClick={() => st.setVariant(v.id)}
          >
            <span
              className="cn-scheme-ball"
              data-colors={colors.join(',')}
              style={{ background: `conic-gradient(from 0deg, ${colors[0]} 0deg 90deg, ${colors[1]} 90deg 180deg, ${colors[3]} 180deg 270deg, ${colors[2]} 270deg 360deg)` }}
              aria-hidden="true"
            />
            <span className="cn-scheme-info">
              <span className="cn-scheme-name">{v.name}<span className="cn-scheme-id">{v.id}</span></span>
              <span className="cn-scheme-hint">{v.hint}</span>
              <span className={`cn-scheme-group ${v.group}`}>{v.group === 'a13' ? 'A13 基线 · ThemePicker' : 'MCU 全量 · 社区拓展'}</span>
            </span>
          </button>
        );
      })}
      <p className="cn-schemes-note">
        前 4 项取自 A17 ThemePicker <span className="cn-mono">ColorProvider.kt L71-74 styleList</span>（CoreSpec 为 A13
        <span className="cn-mono"> ColorScheme.kt</span>）；后 6 项是 MCU 生成器全量变体（<span className="cn-mono">ColorSpec2021.java L1283-1466</span>、
        <span className="cn-mono">SchemeCmf.java</span>）。Web 端无 Android overlay 权限门禁，10 种都是纯计算、可自由切换。四色圆随种子与明暗实时重算。
      </p>
    </div>
  );
}
