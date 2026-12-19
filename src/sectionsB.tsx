import React, { useState } from 'react';
import { Section, Lead, Note, Card, CompareLens, KeyValue } from './components/Bits';
import { CSS_KEYWORDS, WUXING } from './data/colors';
import { contrast, deltaE76, fmt, hctOf } from './lib/colorMath';
import { Hct, hexFromArgb, THEME_STYLE_LABELS } from './drop-in';
import { AospExpressiveSlider } from './drop-in';
import { AospExpressiveSwitch } from './drop-in';
import { VARIANTS, VARIANT_SHORT } from './theme';
import { SchemeGallery } from './components/SchemeGallery';
import { FourColorPlatter } from './components/FourColorPlatter';
import { ImageSeedStudio } from './components/ImageSeedStudio';
import type { SiteState } from './state';

const WAVE = { r: 0.32, g: 0.45, b: 0.72, a: 0.22 };
const SPARK = { r: 1, g: 1, b: 1, a: 0.55 };
const TONES = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100];

/* ─────────────── 05 · 额外整合篇：M3E 取色方案与思想 ─────────────── */
export function S05({ st }: { st: SiteState }) {
  const [tone, setTone] = useState(60);
  const t = st.theme;
  const p = t.palettes.primary;
  const toneHex = (tv: number) => hexFromArgb(Hct.from(p.hue, p.chroma, tv).toInt());
  const picked = toneHex(tone);
  const seedHct = hctOf(st.seed);

  return (
    <Section id="s05" num="05" title="整合篇 · 取色：把关系编码成坐标" kicker="额外整合篇目 · md3e 的取色方案与思想">
      <Lead>前四章讲的是「名字怎么锚定颜色」，这一篇回到开头那套设计语言，换个方向问：<strong>给一个颜色，怎么生成一整套可复用的设计系统</strong>。引子里那 10 个「不指颜色只指关系」的方案名，到这一步才露出它们的算法本体——这正是实验田（md3e-try）里 AOSP 17 动态取色引擎做的事，也是本报告「双层记录」结论在工程上的落法。</Lead>
      <p>本站整页配色不是写死的：背景、卡片、文字、描边、滑条与开关的强调色，全部由下面的<em>种子色 → HCT → TonalPalette → DynamicScheme</em>现场算出。你换种子、换变体、切明暗，整页重新取色——这一章的每一个色块，都是算法真值。</p>

      <Card>
        <div className="cn-card-title">取色控制台 · 实验田组件</div>
        <div className="cn-grid g2" style={{ alignItems: 'start' }}>
          <div>
            <div className="cn-card-sub" style={{ marginBottom: 8 }}>种子色（点第 00 / 04 章色卡更换）</div>
            <div className="cn-swatch" style={{ marginBottom: 12 }}>
              <span className="cn-swatch-chip" style={{ background: st.seed }} />
              <span className="cn-swatch-text">
                <span className="cn-swatch-name">{st.seedName}</span>
                <span className="cn-swatch-hex">{st.seed.toUpperCase()}</span>
                <span className="cn-swatch-hct">H {fmt(seedHct.hue, 0)}° · C {fmt(seedHct.chroma)} · T {fmt(seedHct.tone, 0)}</span>
              </span>
            </div>
            <div className="cn-card-sub" style={{ marginBottom: 8 }}>明暗模式（AOSP 17 Switch 组件）</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0 10px' }}>
              <AospExpressiveSwitch
                checked={st.dark} onChange={st.setDark} ariaLabel="切换夜读模式"
                mode="framework" waveColor={WAVE} sparkleColor={SPARK}
                sparkleStrength={0.55} distortionStrength={0.35} systemUiShape="circle"
                speedMultiplier={1} densityScale={1} accentHex={t.primary}
                onPrimaryHex={t.onPrimary} outlineHex={t.outline}
              />
              <span style={{ fontFamily: 'var(--sans)', fontSize: 12 }}>{st.dark ? '深色方案' : '浅色方案'}</span>
            </div>
          </div>
          <div>
            <div className="cn-card-sub" style={{ marginBottom: 8 }}>风格变体（ThemePicker 四选项 + MCU 全量变体）</div>
            <div className="cn-chips">
              {VARIANTS.map((v) => <button key={v} className={`cn-chip ${st.variant === v ? 'on' : ''}`} onClick={() => st.setVariant(v)}>{VARIANT_SHORT[v]}</button>)}
            </div>
            <Note style={{ marginTop: 10 }}>当前：{THEME_STYLE_LABELS[st.variant]}（{st.variant}）。变体决定五个色板的色相旋转与彩度，不决定种子本身。</Note>
          </div>
        </div>
      </Card>

      <h3>社区的 10 色主题方案 · 四色拼盘与预览圆</h3>
      <p>同一个种子能派生出多少种「整套配色」？下面是社区与实验田第 43 轮同源的 10 色方案：前 4 项是 A17 ThemePicker 壁纸取色时给用户的四个选项，后 6 项是 MCU 生成器全量变体。每张卡的四色圆是 <span className="cn-mono">ColorProvider.kt</span> 四色映射的实时算法真值，点卡片即切换整站方案。</p>
      <FourColorPlatter st={st} size="sm" caption={false} />
      <SchemeGallery st={st} />

      <h3>从一张图片取色 · 模糊或压暗当背景</h3>
      <p>动态取色的种子不只来自色卡或壁纸预设，也可以来自你自己上传的一张图。候选色由 MCU <span className="cn-mono">QuantizerWsmeans + Score.java</span> 从像素里评分排序得出；图片同时可以模糊、压暗后铺成全站背景，但<strong>背景不参与取色计算</strong>——关系层与坐标层依旧分开。</p>
      <Card><ImageSeedStudio st={st} /></Card>

      <h3>tone 阶梯：同一支色板的 13 个真实落点</h3>
      <p>实验田的 <span className="cn-mono">TonalPalette</span> 用 HCT 固定色相与彩度，只让 tone 从 0 走到 100。下面是<em>由实验田 Hct.from() 现场算出</em>的 13 个 HEX，不是查表得来的示意值。</p>
      <Card>
        <div className="cn-tones">
          {TONES.map((tv) => (
            <button key={tv} className={`cn-tone ${tone === tv ? 'is-on' : ''}`} onClick={() => setTone(tv)} title={toneHex(tv)}>
              <i style={{ background: toneHex(tv) }} />
              <span>T{tv}</span>
              <span className="cn-tone-hex">{toneHex(tv).slice(1)}</span>
            </button>
          ))}
        </div>
        <Note>点任意一格切换下方滑条的 tone。T0 近黑、T100 近白，中间每一格都是可复制的真实色值；相邻格的 ΔE 差，就是「细微差别」在坐标层的样子。</Note>
        <div style={{ marginTop: 14 }}>
          <AospExpressiveSlider
            label="tone（感知明度）" value={tone} min={0} max={100} step={1}
            size="m" accentHex={t.primary} theme={t} unit="T"
            onChange={setTone}
          />
        </div>
        <div className="cn-kv"><span>当前 tone {tone} 的实际色值</span><strong>{picked.toUpperCase()}</strong></div>
        <div className="cn-kv"><span>与种子色 ΔE76</span><strong>{fmt(deltaE76(picked, st.seed), 1)}</strong></div>
        <div className="cn-kv"><span>白底对比度</span><strong>{fmt(contrast('#FFFFFF', picked), 2)}:1</strong></div>
      </Card>

      <h3>四支色板 · 六个关键 tone</h3>
      <div className="cn-table-wrap">
        <table>
          <thead><tr><th>色板</th><th>H / C</th>{[95, 90, 80, 60, 40, 20].map((x) => <th key={x}>T{x}</th>)}</tr></thead>
          <tbody>
            {(['primary', 'secondary', 'tertiary', 'neutral'] as const).map((k) => {
              const pal = t.palettes[k];
              return (
                <tr key={k}>
                  <td><strong>{k}</strong></td>
                  <td className="cn-mono">{fmt(pal.hue, 0)}° / {fmt(pal.chroma, 1)}</td>
                  {pal.tones.map((x) => (
                    <td key={x.tone} className="cn-mono">
                      <span className="cn-dot" style={{ background: x.hex }} />{x.hex.slice(1)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Note>六个关键 tone 取自 <span className="cn-mono">buildM3Theme</span> 的 KEY_TONE_STEPS；表中 HEX 全部由实验田 <span className="cn-mono">drop-in/aosp/dynamicColor.ts</span> 实时生成。</Note>

      <h3>明暗两套方案 · 实际色值对照</h3>
      <div className="cn-grid g2">
        {[
          { label: '浅色方案', t: st.lightTheme },
          { label: '深色方案', t: st.darkTheme },
        ].map(({ label, t: tt }) => (
          <Card key={label}>
            <div className="cn-card-title">{label}</div>
            {([
              ['primary', tt.primary], ['onPrimary', tt.onPrimary],
              ['primaryContainer', tt.primaryContainer], ['onPrimaryContainer', tt.onPrimaryContainer],
              ['surface', tt.surface], ['onSurface', tt.onSurface],
              ['surfaceContainer', tt.surfaceContainer], ['outline', tt.outline],
            ] as const).map(([k, v]) => (
              <div className="cn-kv" key={k}><span><span className="cn-dot" style={{ background: v }} />{k}</span><strong>{v.toUpperCase()}</strong></div>
            ))}
            <div className="cn-kv"><span>primary / onPrimary 对比</span><strong>{fmt(contrast(tt.primary, tt.onPrimary), 2)}:1</strong></div>
            <div className="cn-kv"><span>surface / onSurface 对比</span><strong>{fmt(contrast(tt.surface, tt.onSurface), 2)}:1</strong></div>
          </Card>
        ))}
      </div>
      <Note>「明色是一方面，对应的实际颜色是另一方面」：这里把两套方案的每个角色都摊成真实 HEX 与实算对比度，方便逐格对照，而不是只看一张效果图。</Note>

      <h3>取色方案的思想</h3>
      <div className="cn-grid g2">
        <Card><div className="cn-card-title">① 先换坐标语言：HCT</div><p style={{ fontSize: 14, lineHeight: 1.95, margin: 0 }}>Hue / Chroma / Tone 是感知三属性。tone 与 CIE L* 对应，彩度是色相平面上的饱和度；把 sRGB 先解成这三值，颜色才能「按人眼等差」排阶梯，而不是按 RGB 数值等差。</p></Card>
        <Card><div className="cn-card-title">② 再建关系：TonalPalette</div><p style={{ fontSize: 14, lineHeight: 1.95, margin: 0 }}>固定 H 与 C，沿 tone 生成一支色板。每一格是坐标，但整支色板是一条<strong>关系</strong>——这正是西方体系内部「关系性回潮」（歌德、NCS）在工程上的实现。</p></Card>
        <Card><div className="cn-card-title">③ 一次生成五支色板</div><p style={{ fontSize: 14, lineHeight: 1.95, margin: 0 }}>从种子派生 primary / secondary / tertiary / neutral / neutralVariant；变体（tonal_spot、expressive、fidelity…）决定色相旋转与彩度分配，再按角色 tone 表落成完整 tokens。</p></Card>
        <Card><div className="cn-card-title">④ 动态取色 = 双层记录</div><p style={{ fontSize: 14, lineHeight: 1.95, margin: 0 }}>一个种子（可来自壁纸、也可来自一个传统色名）生成整套界面配色。名字与出处留在<strong>关系层</strong>，HEX 与 tone 落在<strong>坐标层</strong>，两层并存、互不冒充——与报告结论「双层记录」同构。</p></Card>
      </div>
      <Card>
        <div className="cn-card-title">真值与取证口径</div>
        <KeyValue k="引擎" v="drop-in/aosp/dynamicColor.ts（原样复制自实验田）" />
        <KeyValue k="基准" v="AOSP android-17.0.0_r1 · SystemUI monet / Material Color Utilities" />
        <KeyValue k="变体标签" v="ThemePicker res/values-zh-rCN/strings.xml + MCU 全量变体" />
        <KeyValue k="组件" v="AospExpressiveSlider / AospExpressiveSwitch（实验田组件）" />
        <KeyValue k="10 色方案" v="实验田第 43 轮归档 ≡ sandtrix-vite R11（A13 基线 4 + MCU 全量 6）" />
        <KeyValue k="图片取色" v="drop-in/aosp/dynamicColor.ts · extractWallpaperSeeds（Score.java 精确实现）" />
        <Note style={{ marginTop: 10 }}>整章色值全部是运行时算法真值（A 层），与第 04 章公开复原色值（C 层）严格分开标注。</Note>
      </Card>
    </Section>
  );
}

/* ───────────────────────── 06 · 结构对照 ───────────────────────── */
export function S06() {
  return (
    <Section id="s06" num="06" title="三重分岔：分类、构词、标准化" kicker="结构对照">
      <div className="cn-table-wrap">
        <table>
          <thead><tr><th>维度</th><th>关系性命名（中国主线）</th><th>坐标性命名（西方近现代）</th></tr></thead>
          <tbody>
            <tr><td><strong>分类逻辑</strong></td><td>配属：五方、四时、正色间色</td><td>度量：色相／明度／彩度、三刺激值</td></tr>
            <tr><td><strong>构词法</strong></td><td>名从物出：物、时、境、材、工</td><td>名从数出：编号、Notation、HEX 别名</td></tr>
            <tr><td><strong>标准化</strong></td><td>礼制与工艺：同一套工序与服制</td><td>制度与技术：标准观察者、油墨配方、规范版本</td></tr>
            <tr><td><strong>稳定性</strong></td><td>文化共识型</td><td>制度—技术型</td></tr>
            <tr><td><strong>代价</strong></td><td>同名异色、跨媒介难以复现</td><td>材质、光线与情境从名字里被剥离</td></tr>
          </tbody>
        </table>
      </div>
      <h3>坐标化的四级阶梯</h3>
      <div className="cn-steps">
        {[
          ['1666', '牛顿 · 棱镜', '按折射率分色，也「发明」了七色；颜色锚定在光上。'],
          ['1905', 'Munsell', '色相／明度／彩度三维色立体，希望「读谱即见」；1943 年 OSA renotation。'],
          ['1931', 'CIE', '标准观察者与照明体 → XYZ / Lab，跨媒介色空间的数学底座。'],
          ['1960s→', 'NCS / Pantone / RAL', 'NCS 按感知相似度建色环（关系性回潮）；Pantone 管油墨，RAL 管涂层。'],
          ['2011→', 'W3C CSS', '148 个命名色各自绑定 HEX 与 RGB，名字成为数值别名。'],
        ].map(([y, n, d]) => (
          <div className="cn-step" key={y}><div className="cn-step-year">{y}</div><div className="cn-step-body"><strong>{n}</strong><p>{d}</p></div></div>
        ))}
      </div>
      <Note>报告原句：每一级都提高了一致性，也每一级都把材质、光线与情境从名字中剥离了一圈。</Note>
    </Section>
  );
}

/* ───────────────────────── 07 · 内在精神与理论 ───────────────────────── */
export function S07({ st }: { st: SiteState }) {
  return (
    <Section id="s07" num="07" title="色是关系，还是属性？" kicker="内在精神 · 会通处 · 基本颜色词理论">
      <Lead>象思维里颜色是<strong>可感的类比项</strong>，不是可测的属性项；礼制把颜色当秩序符号；中国色名不可脱离「色—材—工」。但西方内部并非铁板一块：歌德《色彩论》以「光暗交汇」对抗牛顿，NCS 明说色环按感知相似而非波长排列。</Lead>
      <div className="cn-chips" style={{ marginBottom: 14 }}>
        {WUXING.slice(0, 3).map((w) => <span key={w.name} className="cn-chip">正色 · {w.name}</span>)}
        {CSS_KEYWORDS.slice(0, 3).map((c) => <span key={c.name} className="cn-chip">{c.name} · {c.hex}</span>)}
      </div>
      <p>可比对的是三者共享的「基本色直觉」：NCS 的六个基本色、BCT 的演化序列、五色的白黑红黄绿蓝，在人类视觉的基本分辨这一层有共同底座；分岔发生在<em>如何组织与命名这些分辨</em>的上一层。</p>
      <h3>基本颜色词理论：序列是倾向，不是定律</h3>
      <p>Berlin &amp; Kay 的演化序列在教科书中流传的版本早已不是学界当前立场。1976 年起的世界色彩调查（WCS）以 110 种无文字语言、每语 25 位母语者、330 个 Munsell 色片作系统命名与焦点色选择，结果修正了强普适版本。汉语「青」兼指蓝、绿、黑，恰是序列模型难以消化的反例。正确用法是<strong>统计倾向</strong>，不是文化标尺。</p>
      <CompareLens a={WUXING[0].hex} b={CSS_KEYWORDS[7].hex}
        aLabel="青（示意值 D 层）" bLabel="skyblue #87CEEB（A 层）"
        insight="「青」不是一段波长，而是一族关系：东/春/木/蓝绿黑。把它与一个 W3C 命名色并排，看到的是两种锚点的差别，而不是两种「色感」的差别。" />
      <Note>当前整站种子：<span className="cn-mono">{st.seed.toUpperCase()}</span>。上面两张卡的色值一个是示意、一个是规范真值，ΔE 只用于展示「坐标确实不同」，不作文化优劣判断。</Note>
    </Section>
  );
}

/* ───────────────────────── 08 · 参照系 ───────────────────────── */
export function S08() {
  return (
    <Section id="s08" num="08" title="别把「外国」等同于西方" kicker="参照系 · 日本 / 印度 / 伊斯兰世界">
      <div className="cn-grid g3">
        <Card><div className="cn-card-title">日本 · 中介性</div><p style={{ fontSize: 14, lineHeight: 1.9, margin: 0 }}>传统色名 + JIS 惯用色名双层并存数十年；关系性命名与坐标性标准各司其职，是「双层记录」最成熟的现成案例。</p></Card>
        <Card><div className="cn-card-title">印度 · 色—情—味</div><p style={{ fontSize: 14, lineHeight: 1.9, margin: 0 }}>rasa 配属把颜色挂到情感与味觉上，同样是关系性锚点，却不是中国的五方—德运结构。</p></Card>
        <Card><div className="cn-card-title">伊斯兰世界 · 蓝色文明</div><p style={{ fontSize: 14, lineHeight: 1.9, margin: 0 }}>物源派生的构词与釉料、矿物工艺紧密绑定；「蓝色文明」提示材质与贸易路线也能成为命名锚。</p></Card>
      </div>
      <Note>参照系的用处：检验「西方 = 外国」这一默认设定是否成立。本站对照以欧美／西方为主，兼及上述三者，不把任一体系当作普适标尺。</Note>
    </Section>
  );
}

/* ───────────────────────── 09 · 当代转向与限度 ───────────────────────── */
export function S09() {
  return (
    <Section id="s09" num="09" title="再编码：机会与陷阱" kicker="当代转向 · 争议与限度">
      <Lead>2019 年前后，《中国传统色：故宫里的色彩美学》等推动「传统色」进入大众视野：翻阅近 400 部文献、归纳 384 种色名、依节气物候从故宫藏品择取 96 件文物手绘复原。其本质是<strong>用坐标系统为关系性色名建立可复用界面</strong>。</Lead>
      <p>编者本人明确表示：「以象取色，不可能某个颜色名称一定对应某个精确的色值，因为古代的某个颜色名称，其实是对应一个相对的色值区间」；真正的色谱要在「约定俗成」中逐步形成。因此出版物中的 HEX 是<em>整理与复原的当代编码</em>，不是古代色值的考古实证。</p>
      <h3>数字界面的机会与陷阱</h3>
      <p>机会：HEX/RGB 让色名可记录、可检索、跨设备传递。陷阱：屏幕色受色域与校色影响，同一 HEX 在不同设备观感不同；一旦为适配生产把国潮色名固定成 HEX，它就从关系性色名被改造成坐标性色名，材质与工艺信息被剥离。</p>
      <Card>
        <div className="cn-card-title">六件不能断然下结论的事（报告第九章）</div>
        <ul style={{ margin: 0 }}>
          <li>五色能否对应波长与三原色</li><li>中国传统色复原的可靠性</li><li>基本颜色词理论的普适性</li>
          <li>「中国重意象、西方重理性」的循环论证</li><li>「外国」不等同于西方</li><li>色彩命名与色彩感知的关系</li>
        </ul>
      </Card>
      <Note>本站第 04 章所有 C 层色值均按此章口径标注来源；未找到可核查值的一律进 UNRESOLVED 清单，不补造。</Note>
    </Section>
  );
}

/* ───────────────────────── 10 · 结论 ───────────────────────── */
export function S10({ st }: { st: SiteState }) {
  return (
    <Section id="s10" num="10" title="出路在双层记录" kicker="结论">
      <Lead>中国传统色名把颜色锚定在物、时、境、材、工与礼制上；西方近现代把颜色锚定在光谱、属性与编号上。但两套体系都不纯然：中国有《考工记》的形式化配属，西方有 ultramarine、歌德与 NCS 的关系性回潮。</Lead>
      <p>更可行的路径不是造一套取代 Pantone 的「中国色号」，而是建立<strong>双层记录</strong>：用 HEX 记录样本，用色名与出处、材质、工艺、时节一并呈现；用 NCS 或 Munsell 记录传统色样本，用坐标层做<em>转译</em>而非<em>替代</em>。</p>
      <Card>
        <div className="cn-card-title">本站自己就是一份双层记录</div>
        <KeyValue k="关系层" v="色名 / 典籍语境 / 材质工艺 / 证据等级" />
        <KeyValue k="坐标层" v="实际 HEX / HCT 三属性 / ΔE76 / 对比度" />
        <KeyValue k="生成层" v="实验田 buildM3Theme（种子 → 五支色板 → 明暗两套 tokens）" />
        <KeyValue k="当前种子" v={<span className="cn-mono">{st.seedName} {st.seed.toUpperCase()}</span>} />
      </Card>
      <Note>从命名锚点到取色引擎，这一圈走下来会发现：把关系编码成坐标并不必然要丢掉关系——关键是别只留色号，把名字、出处与工艺一起存下来。</Note>
    </Section>
  );
}

/* ───────────────────────── 附 · 来源 ───────────────────────── */
export function SRef() {
  return (
    <Section id="sref" num="附" title="色值来源与证据等级" kicker="可核查出处线索">
      <div className="cn-table-wrap">
        <table>
          <thead><tr><th>层级</th><th>来源</th><th>用途</th></tr></thead>
          <tbody>
            <tr><td><strong>A</strong></td><td>W3C CSS Color Keywords / CSS Color Module Level 4</td><td>坐标性色名的规范真值</td></tr>
            <tr><td><strong>A</strong></td><td>实验田 drop-in/aosp/dynamicColor.ts（AOSP android-17.0.0_r1 · SystemUI monet / MCU 逐值移植）</td><td>tone 阶梯、明暗方案、HCT、对比度</td></tr>
            <tr><td><strong>C</strong></td><td>静安文旅《色彩密码·处暑》、Chinese Color Atlas（555 色）、颜色代码表 ysdaima、中国传统色彩大全（上海市委老干部局转载）、乐知美学二十四节气起色与对照参考、经典国色主题谱库、Adobe Color</td><td>传统色复原／整理 HEX，一律标注为当代再编码</td></tr>
            <tr><td><strong>D</strong></td><td>《中外色彩命名体系与精神内核比较报告》五色示意色带</td><td>结构演示，非标准色值</td></tr>
          </tbody>
        </table>
      </div>
      <h3>母体报告</h3>
      <p>本站以《中外色彩命名体系与精神内核比较报告》（十章 + 附，28 条可核查出处线索，资料截止 2026 年 12 月）为切入点重做讲解，章节顺序与核心判断沿用报告，第 05 章为本站新增的<strong>额外整合篇</strong>。</p>
      <Note>ΔE76 采用 CIE L*a*b*（D65）欧氏距离，与实验田 dynamicColor.ts 的 linearized / 白点同口径；同一 HEX 在不同显色设备与配置文件下观感会有出入，本站数值用于对比演示，正式印刷请以实物打样为准。</Note>
    </Section>
  );
}
