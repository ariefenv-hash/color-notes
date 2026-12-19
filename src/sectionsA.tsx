import React, { useMemo, useState } from 'react';
import { Section, Lead, Note, Card, Swatch, CompareLens, EvTag, KeyValue } from './components/Bits';
import { ALIAS_GROUPS, CSS_KEYWORDS, TIANQING_NOTE, TRADITIONAL, UNRESOLVED, WUXING, EVIDENCE_LABEL, type Anchor, type ColorRecord, type Evidence } from './data/colors';
import { deltaE76, fmt, hctOf } from './lib/colorMath';
import type { SiteState } from './state';

/* ───────────────────────── 00 · 序 ───────────────────────── */
export function S00({ st }: { st: SiteState }) {
  const left = TRADITIONAL.filter((c) => ['天水碧', '月白', '暮山紫', '秋香色'].includes(c.name));
  return (
    <Section id="s00" num="00" title="两份色卡，两种锚点" kicker="序 · 从一份报告出发">
      <Lead>刚才那 10 个方案名把「名字在锚定什么」留在了桌上，这一栏正式接过去。《中外色彩命名体系与精神内核比较报告》的核心判断：分水岭不在「诗意对理性」，而在<strong>命名锚点</strong>——中国以物、时、境、材、工、礼制为锚，西方近现代以光谱、属性、编号为锚。</Lead>
      <p>原报告的首页对照里，左边八个色名刻意不标色值，右边四个 CSS 色名给出规范 HEX。本站把这一步补上：<em>左卡也找出可核查的实际颜色</em>，于是两边都能看、都能量——名字与坐标的差别，才真正看得见。</p>
      <div className="cn-grid g2">
        <Card>
          <div className="cn-card-title">关系性色名 · 名从物出</div>
          <div className="cn-card-sub">实际色值为公开复原／整理值（C 层），是当代再编码，<strong>不是</strong>古代色值实证</div>
          <div className="cn-swatch-grid">
            {left.map((c) => <Swatch key={c.name} rec={c} active={st.seed === c.hex} onPick={st.setSeed} />)}
          </div>
        </Card>
        <Card>
          <div className="cn-card-title">坐标性色名 · 名从数出</div>
          <div className="cn-card-sub">W3C CSS Color Keywords 规范绑定值（A 层），名字只是数值的别名</div>
          <div className="cn-swatch-grid">
            {CSS_KEYWORDS.slice(0, 4).map((c) => <Swatch key={c.name} rec={c} active={st.seed === c.hex} onPick={st.setSeed} />)}
          </div>
        </Card>
      </div>
      <Note>点任意色卡即把它设为整站取色种子：整页配色会由实验田 M3E 取色引擎重新生成。这不是装饰，是第 05 章「整合篇」提前埋下的活线。</Note>
    </Section>
  );
}

/* ───────────────────────── 01 · 问题的重设 ───────────────────────── */
export function S01() {
  return (
    <Section id="s01" num="01" title="可检验的不是「谁更感性」" kicker="问题的重设">
      <p>「东方重意象、西方重理性」是循环论证：先假定结论，再用「月白」对「PANTONE 185 C」互相印证。真正可检验的是三个层次：</p>
      <div className="cn-grid g3">
        <Card><div className="cn-card-title">锚点</div><p style={{ fontSize: 14, lineHeight: 1.9, margin: 0 }}>一个色名的意义由什么来锚定？物象与工艺，还是波长、属性与编号？</p></Card>
        <Card><div className="cn-card-title">权威</div><p style={{ fontSize: 14, lineHeight: 1.9, margin: 0 }}>由谁来仲裁？典籍、礼制、染匠与文人，还是物理学家、标准机构与软件规范？</p></Card>
        <Card><div className="cn-card-title">检核</div><p style={{ fontSize: 14, lineHeight: 1.9, margin: 0 }}>如何被检核？以工序与语境的可追溯性，还是以跨媒介一致的可重复性？</p></Card>
      </div>
      <h3>「色彩命名方案」至少有四层</h3>
      <p>基本颜色词（红、黄、blue）→ 派生与修饰色名（天青、navy blue）→ 专名色（霁蓝、cadmium red、PANTONE 185 C）→ 系统 Notation（Munsell 5R 4/14、NCS S 1070-Y10R、<span className="cn-mono">#7FFF00</span>）。混淆这四层，是多数争论的来源。</p>
    </Section>
  );
}

/* ───────────────────────── 02 · 五色 ───────────────────────── */
const COMPASS = [
  { key: '东', color: '#4A7C83', x: 160, y: 96, label: '青' },
  { key: '南', color: '#A83B32', x: 96, y: 160, label: '赤' },
  { key: '西', color: '#EEEAE0', x: 32, y: 96, label: '白' },
  { key: '北', color: '#25262A', x: 96, y: 32, label: '黑' },
  { key: '中', color: '#C9A227', x: 96, y: 96, label: '黄' },
];
const DIRS = ['东', '南', '中', '西', '北'];

export function S02() {
  const [dir, setDir] = useState('东');
  const rec = WUXING.find((w) => w.direction === dir)!;
  return (
    <Section id="s02" num="02" title="先有宇宙坐标，才有颜色" kicker="中国的命名方案 · 五色—五方">
      <Lead>《周礼·考工记》「杂五色」把青赤白黑玄黄配五方与天地；《礼记·玉藻》「衣正色，裳间色」再把色相秩序转写为服制秩序。<strong>五色不是光学分类，是宇宙—政治分类。</strong></Lead>
      <Card>
        <div className="cn-compass">
          <svg viewBox="0 0 192 192" role="img" aria-label="五色五方配属示意">
            {DIRS.map((d) => {
              const c = COMPASS.find((v) => v.key === d)!;
              return (
                <g key={d} onClick={() => setDir(d)} style={{ cursor: 'pointer' }}>
                  <rect x={c.x - 26} y={c.y - 26} width="52" height="52" rx="14"
                    fill={c.color} stroke={dir === d ? 'var(--c-primary)' : 'var(--c-outline-variant)'} strokeWidth={dir === d ? 4 : 1} />
                  <text x={c.x} y={c.y + 6} textAnchor="middle" fontSize="17" fontWeight="700"
                    fill={['白', '黄'].includes(c.label) ? '#2b2a28' : '#ffffff'} fontFamily="var(--serif)">{c.label}</text>
                  <text x={c.x} y={c.y + 40} textAnchor="middle" fontSize="10" fill="var(--c-on-surface-variant)" fontFamily="var(--sans)">{d}</text>
                </g>
              );
            })}
            <text x="96" y="188" textAnchor="middle" fontSize="9" fill="var(--c-on-surface-variant)" fontFamily="var(--sans)">点击方位查看配属</text>
          </svg>
          <div className="cn-compass-info">
            <strong>{rec.name} · {rec.direction}方 · {rec.season}</strong><br />
            {rec.classic}<br />
            {rec.note}<br />
            <span className="cn-mono">{rec.hex.toUpperCase()}</span> <EvTag e={rec.evidence} /> {rec.source}
          </div>
        </div>
        <div className="cn-fiveband" aria-label="五色示意色带">
          {WUXING.map((w) => <i key={w.name} style={{ background: w.hex }} />)}
        </div>
        <Note>青 · 赤 · 黄 · 白 · 黑：报告给出的示意色带，明确标注「非标准色值」（D 层）。典籍给的是方位与德运配属，不是色度值；所以这一格只能是结构演示。</Note>
      </Card>
      <h3>形式化的一面</h3>
      <p>凡过度对偶都该警惕：中国的五色配属并非不讲「序」，《考工记》的方位配属恰是一套高度形式化的结构，另有《尔雅·释器》的染次分级、历代舆服志的制度化规定。标准化发生在<em>礼制与工艺层面</em>，而非色值层面。</p>
    </Section>
  );
}

/* ───────────────────────── 03 · 构词法 ───────────────────────── */
const ANCHORS: Anchor[] = ['物', '时', '境', '材', '工', '礼', '数'];
const ANCHOR_DESC: Record<Anchor, string> = {
  物: '取自然物与器物之象：月、藕、暮山',
  时: '取时令节气：秋、立秋、霜降',
  境: '取瞬间情境：雨霁、烟光凝、天光映水',
  材: '取染材与颜料：靛、朱、胭脂',
  工: '取工艺与媒染：染次、露染、釉色',
  礼: '取礼制配属：五方、正色间色',
  数: '取坐标与编号：HEX、色号、Notation',
};

export function S03({ st }: { st: SiteState }) {
  const [anchor, setAnchor] = useState<Anchor>('境');
  const pool = useMemo(() => [...TRADITIONAL, ...CSS_KEYWORDS], []);
  const items = pool.filter((c) => c.anchors?.includes(anchor));
  return (
    <Section id="s03" num="03" title="取象比类：一次关系性指称" kicker="中国的命名方案 · 构词法">
      <p>中国传统色名的多数高频构式，是把颜色挂在自然物、器物、矿物、染材、时令与诗意瞬间上；所指由物象、工艺与语境共同约束。点下面的锚点，看同一类构词落在实际颜色上是什么样。</p>
      <div className="cn-chips" style={{ marginBottom: 14 }}>
        {ANCHORS.map((a) => <button key={a} className={`cn-chip ${anchor === a ? 'on' : ''}`} onClick={() => setAnchor(a)}>{a}</button>)}
      </div>
      <Card><div className="cn-card-title">{anchor} · {ANCHOR_DESC[anchor]}</div>
        <div className="cn-swatch-grid">
          {items.slice(0, 8).map((c) => <Swatch key={c.name + c.hex} rec={c} active={st.seed === c.hex} onPick={st.setSeed} />)}
        </div>
        <Note>色名不可脱离「色—材—工」：同一染材在不同媒染剂、浸染次数、季节下得不同色，名随工艺走。中国丝绸博物馆「乾隆色谱」复原也指出，同一染色物料在不同工艺阶段与染匠操作下色值存在显著差异。</Note>
      </Card>
    </Section>
  );
}

/* ───────────────────────── 04 · 色值考据台 ───────────────────────── */
export function S04({ st }: { st: SiteState }) {
  const [q, setQ] = useState('');
  const [ev, setEv] = useState<Evidence | 'all'>('all');
  const [aliasIdx, setAliasIdx] = useState(0);
  const [nearPair, setNearPair] = useState<[number, number]>([0, 1]);

  const all = useMemo(() => [...TRADITIONAL, ...CSS_KEYWORDS], []);
  const list = all.filter((c) =>
    (ev === 'all' || c.evidence === ev) &&
    (!q || `${c.name}${c.hex}${c.note}${c.source}`.toLowerCase().includes(q.toLowerCase())));

  const alias = ALIAS_GROUPS[aliasIdx];
  const near = CSS_KEYWORDS.slice(4, 8);
  return (
    <Section id="s04" num="04" title="色值考据台：把实际颜色找出来" kicker="核心栏目 · 名字 → 颜色 → 数字">
      <Lead>报告说「某色 = 某 HEX」只能视为<strong>当代再编码</strong>，不是考古实证。但「不是实证」不等于「不必找」：把每个色名能核查到的实际颜色、出处、HCT 三属性与差值并排摆出来，反而把「相对的色值区间」讲得最清楚。</Lead>
      <div className="cn-chips" style={{ marginBottom: 12 }}>
        {(['all', 'A', 'C', 'D'] as const).map((e) => (
          <button key={e} className={`cn-chip ${ev === e ? 'on' : ''}`} onClick={() => setEv(e)}>
            {e === 'all' ? '全部' : `${e} 层`}
          </button>
        ))}
        <input className="cn-chip" style={{ minWidth: 170, flex: 1, outline: 'none', cursor: 'text' }}
          placeholder="搜索色名 / HEX / 出处" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Note>{EVIDENCE_LABEL.A}　·　{EVIDENCE_LABEL.C}　·　{EVIDENCE_LABEL.D}</Note>
      <div className="cn-swatch-grid" style={{ marginTop: 14 }}>
        {list.map((c) => (
          <div key={c.name + c.hex}>
            <Swatch rec={c} active={st.seed === c.hex} onPick={st.setSeed} />
            <div className="cn-swatch-hct" style={{ paddingLeft: 8, marginTop: 3 }}>
              {c.hex !== st.seed && <>与当前种子 ΔE76 <strong>{fmt(deltaE76(c.hex, st.seed), 1)}</strong> · </>}
              {c.source}
            </div>
          </div>
        ))}
      </div>
      <Note>点色卡设为种子；每行末尾给出该色与当前种子色的 ΔE76，用来快速判断「看起来差不多」到底差多少。</Note>

      <h3>同名异色放大镜</h3>
      <div className="cn-chips" style={{ marginBottom: 12 }}>
        {ALIAS_GROUPS.map((g, i) => <button key={g.name} className={`cn-chip ${aliasIdx === i ? 'on' : ''}`} onClick={() => setAliasIdx(i)}>{g.name}</button>)}
      </div>
      <CompareLens a={alias.items[0].hex} b={alias.items[1].hex}
        aLabel={alias.items[0].name} bLabel={alias.items[1].name} insight={alias.insight} />
      <Note>ΔE76 用 CIE L*a*b*（D65）欧氏距离，与实验田 dynamicColor.ts 的 linearized / 白点同口径；HCT 三属性直接由实验田 Hct.fromInt 给出。</Note>

      <h3>「天青」的四个近似落点</h3>
      <div className="cn-chips" style={{ marginBottom: 12 }}>
        {near.map((c, i) => (
          <button key={c.name} className={`cn-chip ${nearPair.includes(i) ? 'on' : ''}`}
            onClick={() => setNearPair(([a, b]) => a === i ? [b, a] : [a === nearPair[0] ? b : a, i])}>
            {c.name}
          </button>
        ))}
      </div>
      <CompareLens a={near[nearPair[0]].hex} b={near[nearPair[1]].hex}
        aLabel={near[nearPair[0]].name} bLabel={near[nearPair[1]].name}
        insight="点上面两个色名切换对比对象。色相从 180° 走到 197°，越往下越蓝；白底对比 1.29 → 1.74，都在说明同一件事：没有标准答案，只有设计判断。" />
      <Card>
        <div className="cn-card-title">{TIANQING_NOTE.title}</div>
        <p style={{ fontSize: 14, lineHeight: 1.95, margin: 0 }}>{TIANQING_NOTE.text}</p>
        <Note style={{ marginTop: 10 }}>来源：{TIANQING_NOTE.source}</Note>
      </Card>

      <h3>如实留口：没找到可核查固定值的</h3>
      {UNRESOLVED.map((u) => <KeyValue key={u.name} k={u.name} v={<span style={{ fontSize: 12, fontWeight: 400 }}>{u.reason}</span>} />)}
    </Section>
  );
}

/** 供整合篇引用：当前种子的 HCT 简述 */
export function SeedBrief({ st }: { st: SiteState }) {
  const h = hctOf(st.seed);
  return <span className="cn-mono">{st.seed.toUpperCase()} · H {fmt(h.hue, 0)}° C {fmt(h.chroma)} T {fmt(h.tone, 0)}</span>;
}
