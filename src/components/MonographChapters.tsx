import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { M3Theme } from '../aosp/dynamicScheme';
import { MaterialButtonGroup } from '../aosp/components/MaterialButtonGroup';
import {
  ANCHOR_META,
  COORDINATE_COLORS,
  EVIDENCE_LEGEND,
  EvidenceTier,
  FIVE_ELEMENTS,
  HOMONYM_CASES,
  LexicalAnchor,
  TIANQING_NOTE,
  TRADITIONAL_COLORS,
  UNRESOLVED_COLORS,
} from '../data/colorArchive';
import { DualColorLens, EditorialNote, LeadBlock, SectionFrame, SwatchCard } from './ColorPrimitives';

interface WithThemeProps {
  seedHex: string;
  seedName: string;
  setSeed: (hex: string) => void;
  theme: M3Theme;
}

export const Chapter00: React.FC<WithThemeProps> = ({ seedHex, setSeed, theme }) => {
  const relSamples = useMemo(
    () =>
      TRADITIONAL_COLORS.filter((c) =>
        ['天水碧', '月白', '胭脂', '暮山紫'].includes(c.name)
      ),
    []
  );
  const coordSamples = useMemo(() => COORDINATE_COLORS.slice(0, 4), []);

  return (
    <SectionFrame
      id="s00"
      num="00"
      kicker="序章 · 名从物出 vs 名从数出"
      title="先看两份色卡的对峙"
    >
      <p>
        同一屏幕上的两种颜色命名逻辑，其实站在两条截然不同的道路上。左边四枚源自古籍与工艺的传统色名，名称在诞生之初并不指向一个固定像素值；为了让你能在屏幕上真正「看见并测量」它们，本站为其补全了当代公开复原色值（标注为 <strong>C 层</strong>）。右边四枚则是 W3C CSS 规范刚性绑定的关键字（<strong>A 层</strong>），名字本身就是十六进制坐标的别名。
      </p>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div
          style={{
            backgroundColor: 'var(--c-surface-low)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="space-y-3 rounded-2xl border p-4 sm:p-5"
        >
          <div>
            <div className="text-sm font-semibold text-[var(--c-on-surface)]">
              关系性色名 · 名从物出
            </div>
            <div className="mt-0.5 text-xs text-[var(--c-on-surface-variant)]">
              C 层公开复原整理值（当代再编码，并非古代实证）
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {relSamples.map((rec) => (
              <SwatchCard
                key={rec.name}
                record={rec}
                active={seedHex.toUpperCase() === rec.hex.toUpperCase()}
                onPick={setSeed}
                theme={theme}
              />
            ))}
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--c-surface-low)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="space-y-3 rounded-2xl border p-4 sm:p-5"
        >
          <div>
            <div className="text-sm font-semibold text-[var(--c-on-surface)]">
              坐标性色名 · 名从数出
            </div>
            <div className="mt-0.5 text-xs text-[var(--c-on-surface-variant)]">
              A 层 W3C CSS Color Keywords 规范刚性绑定值
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {coordSamples.map((rec) => (
              <SwatchCard
                key={rec.name}
                record={rec}
                active={seedHex.toUpperCase() === rec.hex.toUpperCase()}
                onPick={setSeed}
                theme={theme}
              />
            ))}
          </div>
        </div>
      </div>

      <EditorialNote>
        点击任意一枚色卡，它便会成为整座站点 AOSP 动态取色引擎的「种子」——这不仅是浏览体验，更提前把第 05 章「以关系算法生成坐标」的伏笔埋在你的指尖下。
      </EditorialNote>
    </SectionFrame>
  );
};

export const Chapter01: React.FC = () => {
  const axes = [
    {
      title: '锚点（Anchor）',
      desc: '色名的所指究竟钉在哪里？是自然物象、染材与工艺瞬间，还是可见光波长、三维色立体与数值编码？',
    },
    {
      title: '仲裁权（Authority）',
      desc: '当两人对同一色名产生分歧时由谁裁决？是礼制典籍、染匠口诀与文人诗画，还是物理仪器、国际标准与软件规范？',
    },
    {
      title: '检核方式（Verification）',
      desc: '体系追求哪一种确定性？是工序、材料与语境的可追溯性，还是跨屏幕、跨油墨与跨地域的绝对可重复性？',
    },
  ];

  const tiers = [
    ['第一层 · 基本颜色词', '红、黄、青、白、黑 / red、blue', '日常知觉底座，语义跨度大。'],
    ['第二层 · 派生与修饰', '天青、鹅黄 / navy blue、sky blue', '借物象或方位进一步收窄范围。'],
    ['第三层 · 专名与商号', '天水碧、霁蓝 / PANTONE 185 C', '绑定特定工艺配方或专有色卡。'],
    ['第四层 · 系统 Notation', 'Munsell 5R 4/14 / NCS S 1070-Y10R / #5AA4AE', '彻底坐标化，读码即可复现。'],
  ];

  return (
    <SectionFrame
      id="s01"
      num="01"
      kicker="问题的重设"
      title="值得检验的不是「谁更感性」"
    >
      <LeadBlock>
        「东方重意象、西方重理性」之所以是一个伪命题，是因为它先在脑中预设了结论，再挑出「月白」去对撞「PANTONE 185 C」完成循环印证。把不同层级的命名放在同一张天平上，真正可检验、可比较的只有以下三个维度：
      </LeadBlock>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {axes.map((ax) => (
          <div
            key={ax.title}
            style={{
              backgroundColor: 'var(--c-surface-lowest)',
              borderColor: 'var(--c-outline-variant)',
            }}
            className="rounded-2xl border p-4"
          >
            <h3 className="text-sm font-semibold text-[var(--c-on-surface)]">{ax.title}</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--c-on-surface-variant)]">
              {ax.desc}
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-[var(--c-on-surface)]">
          命名方案至少存在四个层级，跨层对比必然失真
        </h3>
        <div
          style={{
            backgroundColor: 'var(--c-surface-lowest)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="divide-y divide-[var(--c-outline-variant)]/50 rounded-2xl border"
        >
          {tiers.map(([name, ex, note]) => (
            <div key={name} className="grid grid-cols-1 gap-1 px-4 py-3 text-xs sm:grid-cols-12 sm:items-center sm:gap-4">
              <strong className="text-[var(--c-on-surface)] sm:col-span-3">{name}</strong>
              <span className="font-mono text-[var(--c-primary)] sm:col-span-5">{ex}</span>
              <span className="text-[var(--c-on-surface-variant)] sm:col-span-4">{note}</span>
            </div>
          ))}
        </div>
      </div>
    </SectionFrame>
  );
};

const COMPASS_LAYOUT: {
  dir: '东' | '南' | '中' | '西' | '北';
  x: number;
  y: number;
  label: string;
  color: string;
}[] = [
  { dir: '北', x: 96, y: 32, label: '黑', color: '#25262A' },
  { dir: '西', x: 32, y: 96, label: '白', color: '#EEEAE0' },
  { dir: '中', x: 96, y: 96, label: '黄', color: '#C9A227' },
  { dir: '东', x: 160, y: 96, label: '青', color: '#4A7C83' },
  { dir: '南', x: 96, y: 160, label: '赤', color: '#A83B32' },
];

export const Chapter02: React.FC = () => {
  const [selectedDir, setSelectedDir] = useState<'东' | '南' | '中' | '西' | '北'>('东');
  const current = FIVE_ELEMENTS.find((f) => f.direction === selectedDir) ?? FIVE_ELEMENTS[0];

  return (
    <SectionFrame
      id="s02"
      num="02"
      kicker="中国的命名方案 · 五色与五方"
      title="先有宇宙坐标，而后颜色各归其位"
    >
      <LeadBlock>
        《周礼·考工记》以「画缋之事，杂五色」将青、赤、黄、白、黑配属五方与天地；《礼记·玉藻》再以「衣正色，裳间色」把色相秩序转写为礼制尊卑。<strong>五色体系首先不是光学分类，而是宇宙论与政治秩序的视觉化编码。</strong>
      </LeadBlock>

      <div
        style={{
          backgroundColor: 'var(--c-surface-lowest)',
          borderColor: 'var(--c-outline-variant)',
        }}
        className="space-y-5 rounded-2xl border p-5"
      >
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          <div className="flex justify-center md:col-span-5">
            <svg
              viewBox="0 0 192 192"
              className="h-52 w-52 select-none"
              role="img"
              aria-label="五色五方交互罗盘"
            >
              {COMPASS_LAYOUT.map((node) => {
                const active = selectedDir === node.dir;
                const lightLabel = node.label === '白' || node.label === '黄';
                return (
                  <g
                    key={node.dir}
                    onClick={() => setSelectedDir(node.dir)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={node.x - 24}
                      y={node.y - 24}
                      width="48"
                      height="48"
                      rx="14"
                      fill={node.color}
                      stroke={active ? 'var(--c-primary)' : 'var(--c-outline-variant)'}
                      strokeWidth={active ? 3.5 : 1}
                    />
                    <text
                      x={node.x}
                      y={node.y + 5}
                      textAnchor="middle"
                      fontSize="16"
                      fontWeight="700"
                      fill={lightLabel ? '#201F1C' : '#FFFFFF'}
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {node.label}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 37}
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--c-on-surface-variant)"
                    >
                      {node.dir}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="space-y-2.5 md:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-editorial text-xl font-semibold text-[var(--c-on-surface)]">
                {current.name} · {current.elementLabel} · {current.season}
              </h3>
              <span className="font-mono text-xs text-[var(--c-on-surface-variant)]">
                {current.hex} · {current.evidence} 层示意
              </span>
            </div>
            <p className="text-sm font-medium text-[var(--c-primary)]">{current.classic}</p>
            <p className="text-sm text-[var(--c-on-surface-variant)]">{current.note}</p>
            <div className="pt-2">
              <div className="mb-1.5 text-xs text-[var(--c-on-surface-variant)]">
                五色示意色带（D 层结构演示，非古代标准色值）
              </div>
              <div className="grid h-4 grid-cols-5 overflow-hidden rounded-lg border border-[var(--c-outline-variant)]">
                {FIVE_ELEMENTS.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    aria-label={`选择${item.name}方`}
                    onClick={() => item.direction && setSelectedDir(item.direction)}
                    style={{ backgroundColor: item.hex }}
                    className="h-full w-full transition-opacity hover:opacity-90"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <p>
        切忌将「东方偏重感性」简单等同于「中国没有标准化」。恰恰相反，先秦至明清在<strong>礼制等级与染色工艺</strong>上的规范极其严密——《尔雅·释器》分「一染谓之縓，再染谓之赪，三染谓之纁」，历代《舆服志》精确规定品官服色与禁用间色。标准化发生在<strong>工艺流程与社会秩序层面</strong>，而非色度计坐标层面。
      </p>
    </SectionFrame>
  );
};

const ANCHOR_LIST: LexicalAnchor[] = ['境', '物', '时', '材', '工', '礼', '数'];

export const Chapter03: React.FC<WithThemeProps> = ({ seedHex, setSeed, theme }) => {
  const [anchor, setAnchor] = useState<LexicalAnchor>('境');
  const filtered = useMemo(
    () => [...TRADITIONAL_COLORS, ...COORDINATE_COLORS].filter((c) => c.anchors.includes(anchor)),
    [anchor]
  );

  return (
    <SectionFrame
      id="s03"
      num="03"
      kicker="中国的命名方案 · 构词法与「色—材—工」"
      title="取象比类：一次关系性的指称"
    >
      <p>
        中国传统色名的绝大多数高频构式，都拒绝把颜色抽离成孤立的光学属性，而是将它系留于自然物象、节气物候、光线瞬间、染材矿物与制作工序之上。点击下方七类命名锚点，观察同一构词策略落在具体色样上的面貌：
      </p>

      <MaterialButtonGroup
        ariaLabel="筛选色名构词锚点"
        theme={theme}
        size="sm"
        value={anchor}
        onChange={setAnchor}
        options={ANCHOR_LIST.map((a) => ({ id: a, label: a }))}
      />

      <div
        style={{
          backgroundColor: 'var(--c-surface-low)',
          borderColor: 'var(--c-outline-variant)',
        }}
        className="space-y-4 rounded-2xl border p-5"
      >
        <div>
          <h3 className="text-sm font-semibold text-[var(--c-on-surface)]">
            {anchor} · {ANCHOR_META[anchor].title}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--c-on-surface-variant)]">
            {ANCHOR_META[anchor].desc}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.slice(0, 8).map((rec) => (
            <SwatchCard
              key={rec.name + rec.hex}
              record={rec}
              active={seedHex.toUpperCase() === rec.hex.toUpperCase()}
              onPick={setSeed}
              theme={theme}
            />
          ))}
        </div>

        <EditorialNote>
          传统色彩始终受「色—材—工」三角约束：同一味红花或蓝靛，在不同媒染剂（明矾、乌梅、铁浆）、浸染次数与水质下会呈现出截然不同的色调。中国丝绸博物馆「乾隆色谱」复原工程亦明确印证了这一点——色名随工艺而流变。
        </EditorialNote>
      </div>
    </SectionFrame>
  );
};

export const Chapter04: React.FC<WithThemeProps> = ({ seedHex, setSeed, theme }) => {
  const [tier, setTier] = useState<'all' | EvidenceTier>('all');
  const [query, setQuery] = useState('');
  const [homonymIdx, setHomonymIdx] = useState(0);
  const [tianqingPair, setTianqingPair] = useState<[number, number]>([0, 3]);

  const allRecords = useMemo(() => [...TRADITIONAL_COLORS, ...COORDINATE_COLORS], []);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allRecords.filter((rec) => {
      if (tier !== 'all' && rec.evidence !== tier) return false;
      if (!q) return true;
      return `${rec.name} ${rec.hex} ${rec.note} ${rec.source}`.toLowerCase().includes(q);
    });
  }, [allRecords, tier, query]);

  const homonym = HOMONYM_CASES[homonymIdx];
  const tianqingList = useMemo(() => COORDINATE_COLORS.slice(4, 8), []);

  return (
    <SectionFrame
      id="s04"
      num="04"
      kicker="核心考据台 · 从名字到可核查色值"
      title="色值考据台：把区间、同名异色与留白摆上台面"
    >
      <LeadBlock>
        任何现代文献声称「某传统色 = 某 HEX」，本质上都属于<strong>当代再编码</strong>而非古代色度实证。但这不代表我们应该放弃寻找真实样本——恰恰相反，把各处公开可查的复原落点、出处文献、HCT 坐标与彼此的 ΔE 差值并列摆放，「相对色值区间」才能真正被看见。
      </LeadBlock>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <MaterialButtonGroup
          ariaLabel="按证据等级筛选色值"
          theme={theme}
          size="sm"
          value={tier}
          onChange={setTier}
          options={[
            { id: 'all', label: '全部记录' },
            { id: 'A', label: 'A 层 · 规范真值' },
            { id: 'C', label: 'C 层 · 当代复原' },
          ]}
        />

        <div className="relative min-w-[220px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--c-on-surface-variant)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="检索色名、HEX 或出处"
            aria-label="检索色名、HEX 或出处"
            style={{
              backgroundColor: 'var(--c-surface-lowest)',
              borderColor: 'var(--c-outline-variant)',
              color: 'var(--c-on-surface)',
            }}
            className="h-9 w-full rounded-xl border pl-9 pr-3 text-xs focus:outline-2 focus:outline-[var(--c-primary)]"
          />
        </div>
      </div>

      <EditorialNote>
        {EVIDENCE_LEGEND.A} · {EVIDENCE_LEGEND.C} · {EVIDENCE_LEGEND.D}
      </EditorialNote>

      {filtered.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--c-surface-low)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="rounded-2xl border p-6 text-center text-sm text-[var(--c-on-surface-variant)]"
        >
          未检索到匹配的色彩记录，请清空关键词或切换证据层级重试。
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((rec) => (
            <SwatchCard
              key={rec.name + rec.hex}
              record={rec}
              active={seedHex.toUpperCase() === rec.hex.toUpperCase()}
              onPick={setSeed}
              theme={theme}
              showDeltaAgainst={seedHex}
            />
          ))}
        </div>
      )}

      <div className="space-y-3 pt-4">
        <h3 className="text-lg font-semibold text-[var(--c-on-surface)]">同名异色放大镜</h3>
        <MaterialButtonGroup
          ariaLabel="选择同名异色案例"
          theme={theme}
          size="sm"
          value={homonymIdx}
          onChange={setHomonymIdx}
          options={HOMONYM_CASES.map((g, idx) => ({ id: idx, label: g.name }))}
        />
        <DualColorLens
          hexA={homonym.items[0].hex}
          hexB={homonym.items[1].hex}
          labelA={homonym.items[0].name}
          labelB={homonym.items[1].name}
          subA={homonym.items[0].source}
          subB={homonym.items[1].source}
          insight={homonym.insight}
        />
      </div>

      <div className="space-y-3 pt-2">
        <h3 className="text-lg font-semibold text-[var(--c-on-surface)]">
          「天青」在 W3C 坐标里的四个近似落点
        </h3>
        <div className="flex flex-wrap gap-2">
          {tianqingList.map((item, idx) => {
            const active = tianqingPair.includes(idx);
            return (
              <button
                key={item.name}
                type="button"
                onClick={() =>
                  setTianqingPair(([a, b]) => (idx === a || idx === b ? [b, a] : [b, idx]))
                }
                style={{
                  backgroundColor: active ? theme.primary : 'var(--c-surface-container)',
                  color: active ? theme.onPrimary : 'var(--c-on-surface)',
                }}
                className="h-8 rounded-lg px-3 font-mono text-xs font-medium transition-colors"
              >
                {item.name}
              </button>
            );
          })}
        </div>
        <DualColorLens
          hexA={tianqingList[tianqingPair[0]].hex}
          hexB={tianqingList[tianqingPair[1]].hex}
          labelA={tianqingList[tianqingPair[0]].name}
          labelB={tianqingList[tianqingPair[1]].name}
          insight="色相从 180° 游移到 197°，越往后越偏向晴空蓝；白底对比度从 1.29 升至 1.74，皆因同一问题而起：古籍只定义了釉光与天色的意境，具体的 HEX 落点必须由设计师在具体屏幕语境中裁定。"
        />

        <div
          style={{
            backgroundColor: 'var(--c-surface-low)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="rounded-2xl border p-4"
        >
          <div className="text-sm font-semibold text-[var(--c-on-surface)]">
            {TIANQING_NOTE.title}
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--c-on-surface-variant)]">
            {TIANQING_NOTE.text}
          </p>
          <div className="mt-2 text-xs text-[var(--c-on-surface-variant)]">
            来源：{TIANQING_NOTE.source}
          </div>
        </div>
      </div>

      <div className="space-y-2.5 pt-2">
        <h3 className="text-base font-semibold text-[var(--c-on-surface)]">
          如实留白：未找到可核查固定值的条目
        </h3>
        <div
          style={{
            backgroundColor: 'var(--c-surface-lowest)',
            borderColor: 'var(--c-outline-variant)',
          }}
          className="divide-y divide-[var(--c-outline-variant)]/50 rounded-2xl border"
        >
          {UNRESOLVED_COLORS.map((item) => (
            <div key={item.name} className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
              <strong className="text-[var(--c-on-surface)]">{item.name}</strong>
              <span className="text-[var(--c-on-surface-variant)]">{item.reason}</span>
            </div>
          ))}
        </div>
      </div>
    </SectionFrame>
  );
};

export const Chapter06: React.FC = () => {
  const rows = [
    ['命名锚点', '自然物象、节气瞬间、染材与工序、礼制配属', '光波长、色立体三维坐标、工业编号'],
    ['典型构词', '名从物出：天水碧、月白、暮山紫、秋香', '名从数出：#5AA4AE、Munsell 5R 4/14、chartreuse'],
    ['标准化落点', '礼制秩序与染整工艺流程（正色/间色、染次）', '标准观察者、油墨配方与软件协议版本'],
    ['稳定机制', '依赖文化共识与师徒工艺传承', '依赖光电测量仪器与跨设备色彩管理'],
    ['固有代价', '同名异色，脱离材料与语境难以复现', '剥离材质肌理、光线温度与诗意情境'],
  ];

  const ladder = [
    ['1666', '牛顿 · 棱镜色散', '按折射率拆分白光并划分七色，颜色第一次被彻底锚定在物理光学上。'],
    ['1905', 'Munsell · 三维色立体', '以 Hue / Value / Chroma 建立视觉均匀空间，力求「读谱即得其色」。'],
    ['1931', 'CIE · 标准观察者', '确立 XYZ 与 CIE L*a*b* 数学底座，让跨媒介色差（ΔE）可以计算。'],
    ['1960s+', 'NCS / Pantone / RAL', 'Pantone 管油墨、RAL 管工业涂层；而 NCS 依照「四原色感知相似度」建环，反倒出现了关系性回潮。'],
    ['2011+', 'W3C CSS Color Keywords', '148 个英文命名色与 RGB / HEX 一一锁死，词名彻底沦为数值别名。'],
    ['2021–2026', 'HCT & Material 3 Expressive', '在 CAM16 + CIE L* 的坐标底座之上，重新引入只指关系的方案名，让机器代为调和情感张力与对比度。'],
  ];

  return (
    <SectionFrame
      id="s06"
      num="06"
      kicker="结构对照 · 坐标化的历史阶梯"
      title="每精确一分，材质与情境就剥离一圈"
    >
      <div
        style={{
          backgroundColor: 'var(--c-surface-lowest)',
          borderColor: 'var(--c-outline-variant)',
        }}
        className="overflow-x-auto rounded-2xl border"
      >
        <table className="w-full min-w-[560px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--c-outline-variant)]/60 bg-[var(--c-surface-low)] text-[var(--c-on-surface-variant)]">
              <th className="px-4 py-3 font-semibold">比较维度</th>
              <th className="px-4 py-3 font-semibold">关系性命名体系（传统汉语）</th>
              <th className="px-4 py-3 font-semibold">坐标性命名体系（近现代标准）</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--c-outline-variant)]/40">
            {rows.map(([dim, rel, coord]) => (
              <tr key={dim}>
                <td className="px-4 py-3 font-semibold text-[var(--c-on-surface)]">{dim}</td>
                <td className="px-4 py-3 text-[var(--c-on-surface-variant)]">{rel}</td>
                <td className="px-4 py-3 text-[var(--c-on-surface-variant)]">{coord}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="pt-2 text-lg font-semibold text-[var(--c-on-surface)]">坐标化的六级历史阶梯</h3>
      <div className="divide-y divide-[var(--c-outline-variant)]/50 rounded-2xl border border-[var(--c-outline-variant)] bg-[var(--c-surface-lowest)]">
        {ladder.map(([year, title, desc]) => (
          <div key={year} className="grid grid-cols-1 gap-1.5 px-4 py-3.5 sm:grid-cols-12 sm:gap-4">
            <span className="font-mono text-xs font-semibold text-[var(--c-primary)] sm:col-span-2">
              {year}
            </span>
            <strong className="text-sm text-[var(--c-on-surface)] sm:col-span-4">{title}</strong>
            <span className="text-xs leading-relaxed text-[var(--c-on-surface-variant)] sm:col-span-6">
              {desc}
            </span>
          </div>
        ))}
      </div>
    </SectionFrame>
  );
};

export const Chapter07: React.FC<{ seedHex: string }> = ({ seedHex }) => (
  <SectionFrame
    id="s07"
    num="07"
    kicker="内在精神 · 基本颜色词理论的修正"
    title="色是关系，还是物理属性？"
  >
    <LeadBlock>
      象思维把颜色视作<strong>可感的类比项</strong>，而非剥离后的物理属性。但西方内部同样不是铁板一块：歌德在《色彩论》中坚持颜色生于光与暗的交锋；NCS（自然色彩系统）明确宣告其色环依据人眼感知相似度而非光谱波长排列。
    </LeadBlock>

    <p>
      人类在底层视觉分辨上共享相似的生理起点，分岔发生在「如何切分并命名这些分辨」。Berlin &amp; Kay 早期提出的「基本颜色词（BCT）单线演化律」已在 1976 年后的世界色彩调查（WCS，涵盖 110 种无文字语言、每语 25 位母语者对 330 片 Munsell 色片的命名测试）中被大幅修正——它只能作为<strong>统计倾向</strong>，绝非文化演进的标尺。古汉语的「青」横跨蓝、绿、黑，恰恰证明命名边界取决于文化实践而非纯粹光学。
    </p>

    <DualColorLens
      hexA="#4A7C83"
      hexB="#87CEEB"
      labelA="青（D 层五色示意）"
      labelB="skyblue #87CEEB（A 层规范值）"
      insight={`把「青」与 W3C 的 skyblue 并排，呈现的是两种锚定逻辑的落差，而非视力分辨的高低。（当前整站种子：${seedHex}）`}
    />
  </SectionFrame>
);

export const Chapter08: React.FC = () => {
  const refs = [
    {
      title: '日本 · 双层并存的中介模型',
      body: '「JIS 惯用色名」将日本传统色（如浅葱、萌黄）直接纳入工业坐标规范，实现了文化命名与现代色度表的制度化共存。',
    },
    {
      title: '印度 · 色—情—味联觉网络',
      body: '古典美学《味论（Rasa）》将色彩直接配属给情绪与戏剧基调，同样是关系性锚点，却走出迥异于中国五行五方的路径。',
    },
    {
      title: '伊斯兰世界 · 矿物与贸易线',
      body: '「蓝色文明」对青金石（ultramarine）与钴蓝釉料的极度推崇，表明颜料矿物学与跨地域贸易路线本身也能塑造一套命名语法。',
    },
  ];

  return (
    <SectionFrame
      id="s08"
      num="08"
      kicker="多元参照系 · 打破「外国 = 西方」"
      title="在东西二元之外，看见第三种回答"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {refs.map((r) => (
          <div
            key={r.title}
            style={{
              backgroundColor: 'var(--c-surface-lowest)',
              borderColor: 'var(--c-outline-variant)',
            }}
            className="rounded-2xl border p-4"
          >
            <h3 className="text-sm font-semibold text-[var(--c-on-surface)]">{r.title}</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--c-on-surface-variant)]">
              {r.body}
            </p>
          </div>
        ))}
      </div>
    </SectionFrame>
  );
};

export const Chapter09: React.FC = () => {
  const openQuestions = [
    '「五色」能否与可见光谱波长或三原色作一对一映射？',
    '当代传统色复原色谱的色值究竟有多少考古可靠性？',
    '基本颜色词演化序列在多大程度上具有跨文化普适性？',
    '如何跳出「中国重意象、西方重理性」的循环论证？',
    '如何在比较视野中避免把「外国」简化为「近现代西方」？',
    '语言命名究竟在多大程度上塑造（或仅切分）色彩感知？',
  ];

  return (
    <SectionFrame
      id="s09"
      num="09"
      kicker="当代转向 · 再编码的机会与陷阱"
      title="把传统色写进 HEX，是便利，也是驯化"
    >
      <LeadBlock>
        近年来，《中国传统色：故宫里的色彩美学》等整理工程翻检近四百部典籍、梳理三百八十余个色名并对照文物手绘复原。这类工作的实质，是<strong>用现代坐标系统为关系性色名架设可检索引用的数字界面</strong>。
      </LeadBlock>

      <p>
        机会显而易见：HEX 与 RGB 让传统色名得以进入软件、印刷与日常设计工作流。陷阱也如影随形：一旦把某诗意色名强行钉死为单一 HEX，它便被驯化成了坐标性色名——不同屏幕的色域差异会让同一 HEX 失真，而染材、釉层、光影与织物肌理也会从名字里悄然退场。
      </p>

      <div
        style={{
          backgroundColor: 'var(--c-surface-low)',
          borderColor: 'var(--c-outline-variant)',
        }}
        className="rounded-2xl border p-5"
      >
        <div className="mb-3 text-sm font-semibold text-[var(--c-on-surface)]">
          需要保持审慎、不可草率定论的六个敞口问题
        </div>
        <ol className="grid grid-cols-1 gap-2 pl-5 text-[13.5px] leading-relaxed text-[var(--c-on-surface-variant)] list-decimal sm:grid-cols-2 sm:gap-x-8">
          {openQuestions.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ol>
      </div>
    </SectionFrame>
  );
};

export const Chapter10: React.FC<{ seedName: string; seedHex: string }> = ({
  seedName,
  seedHex,
}) => (
  <SectionFrame
    id="s10"
    num="10"
    kicker="全篇收束"
    title="出路不在替代，而在「双层记录」"
  >
    <LeadBlock>
      解决传统色名跨媒介失真的可行方案，不是另造一套取代 Pantone 的封闭编号，而是建立<strong>双层记录（Double-Layer Recording）</strong>：以坐标层（HEX / HCT / NCS）精准锚定实体样本的测量值，同时完整保留关系层（色名、出处、染材、工艺与时令语境）。
    </LeadBlock>

    <div
      style={{
        backgroundColor: 'var(--c-surface-lowest)',
        borderColor: 'var(--c-outline-variant)',
      }}
      className="divide-y divide-[var(--c-outline-variant)]/50 rounded-2xl border text-xs"
    >
      <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-semibold text-[var(--c-on-surface)]">关系层（文化与工艺语境）</span>
        <span className="text-[var(--c-on-surface-variant)]">色名 / 典籍出处 / 材质工艺 / 证据等级 A·C·D</span>
      </div>
      <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-semibold text-[var(--c-on-surface)]">坐标层（可测可复现数据）</span>
        <span className="font-mono text-[var(--c-on-surface-variant)]">HEX / HCT / ΔE76 · ΔE2000 / WCAG 对比度</span>
      </div>
      <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-semibold text-[var(--c-on-surface)]">生成层（AOSP M3 Expressive）</span>
        <span className="font-mono text-[var(--c-primary)]">
          当前活体种子：{seedName} {seedHex} → 五支 TonalPalette 实时驱动全站
        </span>
      </div>
    </div>
  </SectionFrame>
);

export const ChapterRef: React.FC = () => (
  <SectionFrame
    id="sref"
    num="附"
    kicker="考据来源 · 算法与移植口径"
    title="色值证据层级与 AOSP 组件移植基准"
  >
    <div
      style={{
        backgroundColor: 'var(--c-surface-lowest)',
        borderColor: 'var(--c-outline-variant)',
      }}
      className="overflow-x-auto rounded-2xl border"
    >
      <table className="w-full min-w-[560px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-[var(--c-outline-variant)]/60 bg-[var(--c-surface-low)] text-[var(--c-on-surface-variant)]">
            <th className="px-4 py-3 font-semibold">层级</th>
            <th className="px-4 py-3 font-semibold">公开来源与技术依据</th>
            <th className="px-4 py-3 font-semibold">在本站承担的角色</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--c-outline-variant)]/40">
          <tr>
            <td className="px-4 py-3 font-mono font-semibold text-[var(--c-primary)]">A</td>
            <td className="px-4 py-3 text-[var(--c-on-surface)]">
              W3C CSS Color Module Level 4；AOSP Material Color Utilities（ColorSpec2021 / ColorSpec2025 / SchemeCmf / QuantizerWsmeans / Score）
            </td>
            <td className="px-4 py-3 text-[var(--c-on-surface-variant)]">
              坐标性色名真值、HCT 运算、13 阶色板与明暗对比度验证
            </td>
          </tr>
          <tr>
            <td className="px-4 py-3 font-mono font-semibold text-[var(--c-primary)]">A</td>
            <td className="px-4 py-3 text-[var(--c-on-surface)]">
              AOSP / MDC-Android 1.14+ / Compose M3 Expressive（RippleShader.java、BaseSlider、MaterialSwitch、MaterialButtonGroup、SplitButton、MaterialShapes、FloatingToolbar）
            </td>
            <td className="px-4 py-3 text-[var(--c-on-surface-variant)]">
              第 05 章与全站交互控件的几何尺寸、弹簧物理与着色器移植基准
            </td>
          </tr>
          <tr>
            <td className="px-4 py-3 font-mono font-semibold text-[var(--c-primary)]">C</td>
            <td className="px-4 py-3 text-[var(--c-on-surface)]">
              静安文旅《色彩密码》、Chinese Color Atlas、中国传统色彩大全、二十四节气起色整理、经典国色谱库、ysdaima、Adobe Color
            </td>
            <td className="px-4 py-3 text-[var(--c-on-surface-variant)]">
              传统色当代再编码 HEX（仅作相对区间参照，不冒充古代实证）
            </td>
          </tr>
          <tr>
            <td className="px-4 py-3 font-mono font-semibold text-[var(--c-primary)]">D</td>
            <td className="px-4 py-3 text-[var(--c-on-surface)]">五色—五方示意色带</td>
            <td className="px-4 py-3 text-[var(--c-on-surface-variant)]">
              先秦方位与德运结构演示，非标准色度值
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <EditorialNote>
      色差 ΔE76 与 ΔE2000 均采用 CIE L*a*b*（D65 标准照明体）计算，与 AOSP HCT 内部白点口径完全一致。同一十六进制色值在不同显示面板与色彩配置文件下观感会有差异，正式印刷请以实物打样为准。
    </EditorialNote>
  </SectionFrame>
);
