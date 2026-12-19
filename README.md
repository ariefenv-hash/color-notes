# 色名与色值 · 配色小课

> 继实验田（[md3e-try](https://github.com/ariefenv-hash/md3e-try)）之后，另一个专注讲解配色设计知识的小仓库。

在线：https://ariefenv-hash.github.io/color-notes/

## 这是什么

以《中外色彩命名体系与精神内核比较报告》（十章 + 附，28 条可核查出处线索）为切入点重做的讲解站，共 12 个栏目。章节顺序与核心判断沿用母体报告：

- **00–04**：两份色卡、问题的重设、五色—五方、取象比类、**色值考据台**
- **05**：【本站新增的额外整合篇】[M3E 取色方案与思想](#05-整合篇)
- **06–10**：结构对照、内在精神、参照系、当代转向、结论
- **附**：色值来源与证据等级

主题与交互组件全部来自实验田 `drop-in/` 自包含包（原样复制，44 文件），包括 `dynamicColor.ts`（AOSP android-17.0.0_r1 · SystemUI monet / MCU 逐值移植）、`AospExpressiveSlider`、`AospExpressiveSwitch`。零外部资源、零图标包、`file://` 可用。

## 两个核心做法

### 1. 把实际颜色找出来，并标清证据等级

报告里左卡的关系性色名刻意不标色值，因为「古色名对应的是相对的色值区间而非精确色值」。本站把这一步补上——每个色名尽量找出可核查的实际 HEX，同时严格分层：

| 层级 | 含义 | 例子 |
|---|---|---|
| **A** | 规范原文 / 仓内算法真值 | W3C CSS Keywords、`buildM3Theme` 现场生成的 tone 阶梯 |
| **C** | 公开复原／整理值（**当代再编码，非古代色值实证**） | 静安文旅天水碧 `#5AA4AE`、Chinese Color Atlas 月白 `#D6ECF0` |
| **D** | 示意值（结构演示，不冒充标准） | 报告 hero 的五色色带 |

`src/data/colors.ts` 逐条带出处、HCT 三属性、语境与锚点；「同名异色放大镜」把同一色名在不同来源的落点并排摆出，用 ΔE76 / Δ色相 / Δ彩度 / Δtone 与白底对比度把「看起来差不多」说清。未找到可核查固定值的一律进 `UNRESOLVED`，不补造。

### 2. 05 整合篇：把关系编码成坐标

整页配色不是写死的。种子色经 `buildM3Theme` → HCT → 五支 TonalPalette → 明暗两套 M3 tokens，摊成 `--c-*` CSS 变量；页面样式只认变量，不认硬编码色值。

点任意色卡即把它设为整站种子；控制台可切 10 种风格变体与明暗方案。tone 阶梯 13 格、四支色板六关键 tone、明暗方案逐角色 HEX 与实算对比度，全部是运行时算法真值（A 层），与第 04 章的公开复原值（C 层）严格分开标注。

这正是报告结论「**双层记录**」的工程落法：名字与出处留在关系层，HEX 与 tone 落在坐标层，两层并存、互不冒充。

## 运行

```bash
npm install --registry=https://mirrors.cloud.tencent.com/npm/
npm run dev          # http://localhost:3000
npm run verify       # 零依赖静态自检
npm run lint         # tsc --noEmit
npm run build        # dist/
node scripts/verify-browser.mjs http://127.0.0.1:8899/   # 真 Chrome + Playwright 验收（需先起静态服务）
```

`dist/` 可直接双击 `index.html` 或丢到任意静态托管；`vite.config.ts` 使用 `base: './'`，子路径部署可用。

## 目录

```
src/
  data/colors.ts       色值考据数据（A/C/D 分层 + 出处 + 同名异色组）
  lib/colorMath.ts     ΔE76 / 对比度 / HSL（与实验田同口径）
  theme.ts             整站主题由 buildM3Theme 生成 → CSS 变量
  components/Bits.tsx  讲解站通用展示件（含 M3 Filled Card 导语）
  sectionsA.tsx        00–04 章
  sectionsB.tsx        05 整合篇 + 06–10 + 附
  App.tsx              壳 / 目录 / 进度
  drop-in/             实验田自包含包（原样复制，44 文件）
docs/
  AOSP样式考据.md     导语 / 目录选中态的 AOSP/MDC 真源考据
  讲解设计说明.md       栏目结构、取舍与验收口径
  色值考据.md           C 层色值逐条出处与「同名异色」对照
  verify-browser.json  54 项真浏览器验收的机器可读证据
  reference/mdc-1.14.0/  MDC 8 份真源副本（card/shape/elevation/typography/navigation/…）+ SHA256SUMS
scripts/
  verify.mjs           零依赖静态自检
  verify-browser.mjs   真浏览器验收
```

## 取舍与边界（如实说明）

- C 层色值来自公开媒体、色卡站与整理资料，彼此可能不一致；这是「同名异色」的演示材料，不是权威色库。正式印刷请以实物打样为准。
- 同一 HEX 在不同显色设备与配置文件下观感会有出入；本站数值用于对比演示。
- ΔE76 用 CIE L*a*b*（D65）欧氏距离，与 `dynamicColor.ts` 的 `linearized` / 白点同口径；它是「可计算差值」，不等于「感知差异」的完整模型。
- `drop-in/` 整体依赖 `react` / `react-dom` 与 Tailwind v4 原子类；本站已提供这两者，新项目按 `src/drop-in/README.md` 三步接入即可。
- 侧栏目录选中态用 M3 **Navigation Drawer active indicator**（实验田 `NavigationDrawerDemo` 同款应用场景），56dp 高未 token 化、序号占 24dp 图标位属本站适配，见 `docs/AOSP样式考据.md`。
- 导语用的是 M3 **Filled Card**（MDC 无 Callout 组件，属「相近」而非「直接对应」）；容器色/圆角/高程/图标尺寸/排版按 token 真值，内边距与图标色属本站布局决策。state layer 数值未在真源集中命中，未启用也未编造。
- 母体报告的三张 matplotlib 图未搬入：本站改为可读、可交互、可核查的色卡与 ΔE 放大镜，避免位图在窄屏与深色下失真。

## 纪律

沿用实验田第 40 轮：提改动时，对被改动板块请直接全量核查。本站 `npm run verify` 把「数据闭合 / 章节与目录一致 / 零外链 / 取色引擎接线 / drop-in 自包含」固化成静态断言；浏览器验收覆盖取色交互、组件渲染、6 视口响应式与零报错。
