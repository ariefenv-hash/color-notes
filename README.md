# 色名与色值 · 配色小课

在线：https://ariefenv-hash.github.io/color-notes/

> 继实验田（[md3e-try](https://github.com/ariefenv-hash/md3e-try)）之后，另一个专注讲解配色设计知识的小仓库。

## 致谢与溯源（写在一切「本站」叙述之前）

**首先感谢 Google 与 Material Design 团队**制作并开放了 Material 3 / Material 3 Expressive 这一整套设计语言：HCT 感知色彩坐标、TonalPalette tone 阶梯、DynamicScheme 五角色，以及 AOSP、MDC-Android、Material Color Utilities 中可核查的源码与资源真值。本站所有色值、token、组件形制与取色算法的依据都来自这套公开体系。

**关于移植路径**：实验田 `md3e-try` 并没有使用官方成品网页组件，而是把 AOSP 源码、MDC 资源与 MCU 算法逐份取回、按移植标准重新实现了一遍——用「重新扒文件而不用官方网页版」的方式，重新体验了这套设计语言的实现过程。

**本站**只是在上述成果之上加一层关于配色的讲解。功劳归设计语言与其作者，讲解若有偏差归本站。

## 叙事顺序

**介绍并致谢设计语言 → 引子：10 套方案名指关系不指色值 → 中西配色名称探讨（12 栏） → 第 05 章回到 AOSP 取色收束**。

10 个方案名（柔和 / 鲜活 / 表现 / 清冽 / 单色 / 彩虹 / 保真 / 内容 / 果盘 / CMF）是桥而不是色名：它们没有一个钉死 HEX，与「天水碧」「月白」同构。桥与第 05 章各有一枚四色拼盘（ThemePicker `ColorOptionIconView` 四象限 + 独立描边，与方案卡四色圆同源），把「名字在锚定什么」这一问自然越出设计系统。

## 这是什么

以《中外色彩命名体系与精神内核比较报告》为切入点重做的讲解站，共 12 个栏目 + 附：

- **00–04**：两份色卡、问题的重设、五色—五方、取象比类、色值考据台
- **05**：【本站新增的额外整合篇】AOSP 取色实验台（ColorSpec2021/2025、10 变体、contrast level、13 格 tone 阶梯、四支色板六关键 tone、明暗角色 HEX 与实算对比度）
- **06–10**：结构对照、内在精神、参照系、当代转向、结论
- **附**：出处与移植口径

整站配色不是写死的：种子色经 HCT → 五支 TonalPalette → 明暗两套 M3 tokens，摊成 `--c-*` CSS 变量；页面样式只认变量。上传图片由 `QuantizerWsmeans + Score.java` 口径取候选种子，可模糊 / 压暗铺背景（背景不参与取色计算，图片只在本地 canvas 读取）。

## 两个核心做法

**1. 把实际颜色找出来，并标清证据等级**：A（规范/算法真值）、C（公开复原整理值，**当代再编码，非古代色值实证**）、D（示意值）。`src/data/colorArchive.ts` 逐条带出处、HCT 三属性与语境；「同名异色」用 ΔE76 / ΔE2000 / 色相 / 彩度 / tone 差说清细微差别。未找到可核查固定值的一律不补造。考据档案在 `color-notes-research` 包（`color-archive-audited.json` 29 条 + 4 组同名异色、`color-metrics-audit.csv`）。

**2. 05 整合篇：把关系编码成坐标**：名字与出处留在关系层，HEX 与 tone 落在坐标层，两层并存、互不冒充。这正是报告结论「双层记录」的工程落法。

## 与实验田的关系（本轮已核查对齐）

本版由另一条上下文「从头找源码」重构，组件不是 `drop-in/` 原样复制，而是按 AOSP / MDC / MCU 契约重写的一套 `src/aosp/`（13 个引擎/组件文件）。本轮全量核查后，已把与实验田 `drop-in/` 的出入收敛到真值一致：

| 项 | 实验田真值 | 本版 |
|---|---|---|
| 滑块 | 4dp→2dp 竖柄 / 6dp leading space / 4dp stop / XS·M·L 句柄 44·44·68 / compact-xs 32 / 标签 83·117ms / rAF 命令式跟手 | 已对齐；撤销自创 80·120·150ms transition 与逐 pointermove 重渲 |
| 开关 | 52×32dp 轨道 / 16·24·28dp thumb / 40×40 状态层 / `ExpressiveMotionTokens` 弹簧 800·0.6 / touchAction none / 边界橡皮筋 | **逐值复制** `src/drop-in/components/AospExpressiveSwitch.tsx`；`src/aosp/components/MaterialSwitch.tsx` 只做别名与默认值接线 |
| 按钮组 / 分裂按钮 / 浮动工具栏 | 2dp 间距、8→4→50% / 4→12→50% 圆角 morph、64dp 高 | 一致 |
| 涟漪引擎 / GLSL | `RippleEngine.ts` ENTER 450 / EXIT 375、`exitDelayMs` 补满扩散、三套逐值 shader | **逐值复制**，`src/drop-in/aosp/RippleEngine.ts`；`src/aosp/shaders.ts` 只做别名重导出 |
| 形变几何 | `MaterialShapes.java` + `Morph.asCubics()` 七形序列 | **逐值复制**，`src/drop-in/aosp/materialShapes.ts`；`src/aosp/materialShapes.ts` 只补中文标签与 viewBox 缩放 |

**「网页能做的直接逐值复制」**：实验田 `drop-in/` 全套 44 文件已原样放进 `src/drop-in/`（`SHA256SUMS` 可逐项复核）。涟漪时序与着色器、Morph 几何、插值器、弹簧、开关拖拽/点击语义一律由这份副本负责；站点 `src/aosp/shaders.ts` / `materialShapes.ts` / `components/MaterialSwitch.tsx` 只保留别名、元数据与默认值接线，**不再有自写近似实现**。上一版「渲染出空 canvas」「涟漪扩散被打断」随替换消失；本轮「小球移不到边 / 无法打开」也靠把开关换成母版逐值组件修好（详见核查报告第七节）。

## 运行

```bash
npm install --registry=https://mirrors.cloud.tencent.com/npm/
npm run dev                 # http://localhost:3000
npm run verify              # 零依赖静态自检（93 项，含 44 文件逐值哈希）
npm run lint                # tsc --noEmit
npm run build               # dist/，base './' 子路径可用
node scripts/verify-browser.mjs http://127.0.0.1:8899/   # 真 Chrome + Playwright（38 项）
```

**外部字体允许使用**：JetBrains Mono / Noto Serif SC / Plus Jakarta Sans 走 Google Fonts；受限网络下由 `PingFang SC` / `system-ui` / `ui-monospace` 回退栈兜住，不影响页面。除字体域名外无外部请求。AI Studio 模板残留已清（`react-example` / `@google/genai` / `express` / `dotenv` / `DISABLE_HMR` / `copy-unbundled-src-assets` / `.env.example` / `metadata.json` / `bun.lock` 全部不在盘）。

## 目录

```
src/drop-in/        实验田 md3e-try 逐值副本（44 文件 + SHA256SUMS）
src/aosp/           HCT / Quantizer / ColorSpec2021·2025 / SchemeCmf / 色彩工具 + 两个接线层
src/aosp/components/ 7 个表达性组件（涟漪 / 滑块 / 开关 / 按钮组 / 分裂按钮 / 加载指示器 / 浮动工具栏）
src/data/           色值考据结构化数据（A/C/D 分层）
src/components/     章节组件、取色实验台、色卡原语
scripts/            静态自检与真浏览器验收
docs/               历轮考据与核查文档（历史轮次保留当时口径）
```

本轮核查与修复详见 `docs/升级核查报告.md`。
