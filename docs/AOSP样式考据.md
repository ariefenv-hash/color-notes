# AOSP 样式考据：章节导语该长什么样

## 问题

讲解站初版用 `.cn-lead { border-left: 3px solid … }` 承载章节导语，视觉上就是浏览器 `<blockquote>` 默认的灰色竖线 + 缩进，被指出「浏览器默认样式不好看」。要求换成 AOSP 里的对应样式；没有直接对应就找相近的。

## 结论：MDC / M3 没有「Callout / Note」组件，取最相近的 **Filled Card**

在 MDC-Android 1.14.0 与 AOSP 17 真源集中检索，没有承载「一段强调说明文字」的专用组件（M3 规范有 Banner，但 MDC-Android 未实现，AOSP Settings 里也没有同名可移植件）。最相近且真值完备的是 **`MaterialCardView` 的 Filled Card 变体**：

> `mdc-android/1.14.0/lib/java/com/google/android/material/card/res/values/tokens.xml`
> （Version 34.0.0，Generated from token set `md.comp.filled-card`）

| Token | 真值 | 本站落法 |
|---|---|---|
| `m3_comp_filled_card_container_color` | `?attr/colorSurfaceContainerHighest` | `background: var(--c-surface-highest)` |
| `m3_comp_filled_card_container_shape` | `?attr/shapeAppearanceCornerMedium` | `border-radius: 12px` |
| `m3_comp_filled_card_container_elevation` | `@dimen/m3_sys_elevation_level0` | `box-shadow: none`（0dp） |
| `m3_comp_filled_card_icon_size` | `24dp` | 官方 Material Symbols Rounded fill1 图标 24×24 |
| `m3_comp_filled_card_hover/focus/pressed/dragged_state_layer_opacity` | 指向 `m3_sys_state_*_state_layer_opacity` | **未启用**：导语是静态容器，不冒充交互态 |

支撑真值：

- `shape/res/values/tokens.xml`：`m3_sys_shape_corner_value_medium = 12dp`（`ShapeAppearance.M3.Sys.Shape.Corner.Medium` 的 cornerSize），故 `shapeAppearanceCornerMedium` → **12dp**
- `elevation/res/values/tokens.xml`：`m3_sys_elevation_level0 = 0dp`
- `card/res/values/dimens.xml`：`m3_card_stroke_width = 1dp`（属 outlined card，filled card 不用）
- `card/res/values/tokens.xml` 另给出 `m3_comp_outlined_card_container_color = ?attr/colorSurface`、`m3_comp_outlined_card_outline_width = 1dp`、`m3_comp_outlined_card_outline_color = ?attr/colorOutlineVariant` —— 本站的普通 `.cn-card` 沿用相近口径（`surface-container` + `outline-variant` 1px），与导语的 filled 口径区分

### 文字与图标

- `typography/res/values/tokens.xml`：`TextAppearance.M3.Sys.Typescale.BodyLarge` = `16sp` / `lineHeight 24sp` / `letterSpacing 0.03125` → 导语正文
- `TextAppearance.M3.Sys.Typescale.TitleMedium` = `16sp` / `lineHeight 24sp` / `letterSpacing 0.009375` → 小节标题（`h3`），去掉原先的 `border-left` 竖线
- 图标色取 `colorOnSurfaceVariant`（M3 icon 口径）；图标本体是实验田 `drop-in/icons/materialSymbols.ts` 内联的官方 `Palette` 路径数据（viewBox `0 -960 960 960`，fill1，24px 栅格），与 AOSP SystemUI / M3 官方演示同源
- 导语内 `<strong>` 用 `colorPrimary` 强调，属本站语义强调，不是 card token 真值

## 结果

- 竖线（`border-left`）、缩进、半圆角拼接全部移除，换成 **12dp 圆角的 `surfaceContainerHighest` 色块 + 24dp 官方图标 + BodyLarge 文字**
- `h3` 从「竖线 + 17px」改为 **TitleMedium 16sp/24sp + `colorPrimary`**，不再出现任何 blockquote 式竖线
- 七个用到 `<Lead>` 的栏目（00 / 02 / 04 / 05 / 07 / 09 / 10）统一生效；响应式与明暗切到 `--c-*` 变量，深色方案自动跟随

## 如实边界

- 这是「**相近**」而非「**直接对应**」：M3 没有 Callout 组件，Filled Card 是在真值完备、语义最贴近的前提下选的承载件；容器色、圆角、高程、图标尺寸、正文排版都按 token 真值，只有内边距（16px/18px）与图标色属本站布局决策。
- `m3_sys_state_*_state_layer_opacity` 的具体数值未在本次取回的真源集中命中，故未启用 state layer，也没有编造数值。
- 真源副本落在 `docs/reference/mdc-1.14.0/`，逐文件 sha256 见同目录 `SHA256SUMS`。
