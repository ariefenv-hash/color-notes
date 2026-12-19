import React from 'react';
import { buildSchemePreviewColors } from '../drop-in';
import type { SiteState } from '../state';

/**
 * 四色拼盘样式 —— A17 ThemePicker ColorOptionIconView 的四象限圆盘。
 *
 * 真源：ColorProvider.kt L246-311 getLight/DarkColorPreview 四色映射，
 *   light = [a1.s600, a1.s600, withLStar(a2.s500, 85), a3.s300]
 *   dark  = [a1.s200, a1.s200, withLStar(a2.s500, 35), a3.s300]
 *   顺序 [左上, 右上, 左下, 右下]（ColorOptionIconView.bindColor），
 *   由实验田 drop-in/aosp/monetStyleSpec.ts 的 buildSchemePreviewColors 现场算出。
 *
 * 与 SchemeGallery 的 10 张方案卡完全同源（同一 gradient 映射），不另写映射。
 * 外圈是 ColorOptionIconView.kt L145-160 的独立 strokeColor 描边，不是第五色；
 * Web 侧沿用 --c-outline-variant，与 cn-scheme-ball 的 3px 描边同口径。
 *
 * 如实标注：CSS conic-gradient 从顶部顺时针的四段依次对应 [c0,c1,c3,c2]，
 * 与 AOSP Path 绘制的 [左上,右上,左下,右下] 存在象限旋转差；四色值逐 hex 一致，
 * 形制属 Web 呈现适配，不冒充逐像素一致。
 */
export function FourColorPlatter({ st, size = 'lg', caption = true }: { st: SiteState; size?: 'lg' | 'sm'; caption?: boolean }) {
  const { colors } = buildSchemePreviewColors(st.seed, st.variant, st.dark);
  // 与 cn-scheme-ball 同一映射：[c0, c1, c3, c2] = 顺时针四段
  const gradient = `conic-gradient(from 0deg, ${colors[0]} 0deg 90deg, ${colors[1]} 90deg 180deg, ${colors[3]} 180deg 270deg, ${colors[2]} 270deg 360deg)`;
  const segments = [colors[0], colors[1], colors[3], colors[2]];

  return (
    <div className={`cn-platter-wrap ${size === 'sm' ? 'sm' : 'lg'}`} data-platter data-colors={colors.join(',')}>
      <div className="cn-platter" data-testid="cn-platter" aria-label="四色拼盘：两格主色、一格次要、一格第三色，外圈为独立描边" style={{ background: gradient }}>
        {segments.map((h, i) => <span key={i} className={`cn-platter-q q${i + 1}`}>{h.slice(1).toUpperCase()}</span>)}
      </div>
      {caption && (
        <div className="cn-platter-cap">
          <div className="cn-card-title">四色拼盘 · 当前方案的真值</div>
          <div className="cn-card-sub">ThemePicker <span className="cn-mono">ColorOptionIconView</span> 四象限 / <span className="cn-mono">ColorProvider.kt</span> 四色映射</div>
          <div className="cn-platter-hexes">
            {colors.map((h, i) => <span key={i} className="cn-mono"><i style={{ background: h }} />{h.toUpperCase()}</span>)}
          </div>
          <p className="cn-note">四色是 <span className="cn-mono">[a1, a1, a2, a3]</span>：两格同一支主色，另两格分别来自次要与第三色板；外圈是独立 <span className="cn-mono">strokeColor</span> 描边，<strong>不是第五色</strong>。四格由 <span className="cn-mono">buildSchemePreviewColors</span> 随种子、方案与明暗实时重算，和下方 10 张方案卡里的四色圆同源。</p>
        </div>
      )}
    </div>
  );
}
