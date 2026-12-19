import React from 'react';
import { Palette } from '../drop-in';
import { EVIDENCE_LABEL, type ColorRecord, type Evidence } from '../data/colors';
import { hctOf, deltaE76, contrastOnWhite, fmt, hslOf } from '../lib/colorMath';

export function Section({ id, num, title, kicker, children }: {
  id: string; num: string; title: string; kicker?: string; children: React.ReactNode;
}) {
  return (
    <section className="cn-section" id={id} data-section={id}>
      <div className="cn-section-head">
        <span className="cn-num">{num}</span>
        <div>
          {kicker && <div className="cn-kicker">{kicker}</div>}
          <h2 className="cn-title">{title}</h2>
        </div>
      </div>
      {children}
    </section>
  );
}

/**
 * 章节导语 = M3 Filled Card（MDC 1.14.0 card/res/values/tokens.xml）
 *  · m3_comp_filled_card_container_color   = ?attr/colorSurfaceContainerHighest
 *  · m3_comp_filled_card_container_shape   = ?attr/shapeAppearanceCornerMedium → 12dp
 *  · m3_comp_filled_card_container_elevation = level0 = 0dp
 *  · m3_comp_filled_card_icon_size         = 24dp（官方 Material Symbols Rounded fill1）
 * MDC 没有「Callout / Note」组件，故取最相近的 filled card 承载导语；
 * 不使用浏览器默认的 blockquote 左边框 / 缩进样式。
 */
export function Lead({ children, icon = true }: { children: React.ReactNode; icon?: boolean }) {
  return (
    <div className="cn-lead">
      {icon && <span className="cn-lead-icon"><Palette size={24} /></span>}
      <p className="cn-lead-text">{children}</p>
    </div>
  );
}

export function Note({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <p className="cn-note" style={style}>{children}</p>;
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`cn-card ${className}`}>{children}</div>;
}

export function EvTag({ e }: { e: Evidence }) {
  return <span className={`cn-ev cn-ev-${e.toLowerCase()}`} title={EVIDENCE_LABEL[e]}>{e}</span>;
}

/** 实际色块：名字 + 真实色值 + 证据等级；点击可设为整站种子 */
export function Swatch({ rec, active, onPick, compact = false }: {
  rec: ColorRecord; active?: boolean; onPick?: (hex: string) => void; compact?: boolean;
}) {
  const h = hctOf(rec.hex);
  const inner = (
    <>
      <span className="cn-swatch-chip" style={{ background: rec.hex }} />
      <span className="cn-swatch-text">
        <span className="cn-swatch-name">{rec.name}<EvTag e={rec.evidence} /></span>
        <span className="cn-swatch-hex">{rec.hex.toUpperCase()}</span>
        {!compact && <span className="cn-swatch-hct">H {fmt(h.hue, 0)}° · C {fmt(h.chroma)} · T {fmt(h.tone, 0)}</span>}
      </span>
    </>
  );
  const cls = `cn-swatch ${active ? 'is-active' : ''} ${onPick ? 'is-pickable' : ''}`;
  return onPick ? (
    <button type="button" className={cls} onClick={() => onPick(rec.hex)} title={`以 ${rec.name} 作为整站取色种子`}>{inner}</button>
  ) : <div className={cls}>{inner}</div>;
}

/** 细微差别放大镜：两个色并排 + ΔE76 / HCT 差 / 白底对比 */
export function CompareLens({ a, b, aLabel, bLabel, insight }: {
  a: string; b: string; aLabel: string; bLabel: string; insight?: string;
}) {
  const ha = hctOf(a), hb = hctOf(b);
  const sa = hslOf(a), sb = hslOf(b);
  const de = deltaE76(a, b);
  return (
    <Card className="cn-lens">
      <div className="cn-lens-pair">
        {[[a, aLabel, ha, sa], [b, bLabel, hb, sb]].map(([hex, label, h, s], i) => (
          <div className="cn-lens-side" key={i}>
            <div className="cn-lens-color" style={{ background: hex as string }}>
              <span className="cn-lens-oncolor">{hex as string}</span>
            </div>
            <div className="cn-lens-meta">
              <strong>{label as string}</strong>
              <span>{(hex as string).toUpperCase()}</span>
              <span>H {fmt((h as typeof ha).hue, 0)}° · C {fmt((h as typeof ha).chroma)} · T {fmt((h as typeof ha).tone, 0)}</span>
              <span>HSL {fmt((s as typeof sa).h, 0)}° / {fmt((s as typeof sa).s, 0)}% / {fmt((s as typeof sa).l, 0)}%</span>
              <span>白底对比 {fmt(contrastOnWhite(hex as string), 2)}:1</span>
            </div>
          </div>
        ))}
      </div>
      <div className="cn-lens-delta">
        <span className="cn-lens-de">ΔE76 <strong>{fmt(de, 1)}</strong></span>
        <span>Δ色相 {fmt(Math.abs(ha.hue - hb.hue), 0)}°</span>
        <span>Δ彩度 {fmt(Math.abs(ha.chroma - hb.chroma), 1)}</span>
        <span>Δtone {fmt(Math.abs(ha.tone - hb.tone), 0)}</span>
      </div>
      {insight && <p className="cn-lens-insight">{insight}</p>}
    </Card>
  );
}

export function KeyValue({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="cn-kv"><span>{k}</span><strong>{v}</strong></div>;
}
