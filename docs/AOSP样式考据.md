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

## 第 2 轮：侧栏目录选中态 = M3 Navigation Drawer active indicator

### 问题与"应用场景"

荧光笔圈出的是目录里「04 色值考据台」的当前项：浅色块 + 左侧 2px 竖线（`border-left-color: var(--c-primary)`），观感仍是浏览器默认的选中/引用条。用户指出 MD3e 里**有对应应用场景**。

确实有，而且就在实验田自己的组件里：`drop-in/components/M3StructuralComponentsGallery.tsx` 的 **`NavigationDrawerDemo`**（以及 `NavigationBarDemo` / `NavigationRailDemo`）——「在侧边导航里标示当前所在项」。侧栏目录与 navigation drawer 的 item 是同一个语义，故按该组件口径重做。

### 真值（MDC-Android 1.14.0）

> `mdc-android/1.14.0/lib/java/com/google/android/material/navigation/res/values/tokens.xml`
> （Generated from token set `md.comp.navigation-drawer`）

| Token | 真值 | 本站落法 |
|---|---|---|
| `m3_comp_navigation_drawer_active_indicator_color` | `?attr/colorSecondaryContainer` | `background: var(--c-secondary-container)` |
| `ShapeAppearance.M3.Comp.NavigationDrawer.ActiveIndicator.Shape` | parent `ShapeAppearance.M3.Sys.Shape.Corner.Full`（cornerSize 50%） | `border-radius: 9999px` 全圆角 pill |
| `m3_comp_navigation_drawer_active_label_text_color` | `?attr/colorOnSecondaryContainer` | 选中文字色 |
| `m3_comp_navigation_drawer_inactive_label_text_color` | `?attr/colorOnSurfaceVariant` | 未选中文字色 |
| `m3_comp_navigation_drawer_label_text_type` | `?attr/textAppearanceLabelLarge` | 14sp / 20sp / letterSpacing .00714286 |
| `m3_comp_navigation_drawer_active_hover/focus/pressed_label_text_color` | `?attr/colorOnSecondaryContainer` | 选中态文字不随 hover 变 |
| `m3_comp_navigation_drawer_inactive_hover/focus/pressed_label_text_color` | `?attr/colorOnSurface` | hover 时文字变 `onSurface` |

实验田 `NavigationDrawerDemo` 的同款几何与状态层（第 25 轮复核过的口径）：

| 项 | 值 | 来源 |
|---|---|---|
| 指示条高 | **56dp** | ◇ M3 规范默认，tokens 未含几何（实验田注释已标注） |
| `marginInline` | **12dp** | `m3_navigation_item_shape_inset_start/end` |
| `paddingInline` | 16dp · `gap` 12dp | 实验田 drawer item |
| 图标位 | 24×24dp | `m3_comp_nav_rail_item_icon_size`、M3 icon 栅格 |
| hover state layer | `onSecondaryContainer@0.08` / `onSurface@0.08` | `STATE_LAYER.hover = 0.08`（`m3_sys_state_hover_state_layer_opacity`） |
| 分隔线 | 1px `outlineVariant`，`marginInline 28` / `marginBlock 8` | 实验田 `drawerBody` 的 divider |

`navigationrail/res/values/tokens.xml` 交叉印证：`m3_comp_nav_rail_item_active_indicator_color = ?attr/colorSecondaryContainer`、`...Item.ActiveIndicator.Shape parent = Corner.Full`、`..._active_label_text_color = ?attr/colorSecondary`、`..._icon_size = 24dp`、`..._short_container_height = 56dp`、`..._vertical_active_indicator_height/width = 32dp/56dp`。

### 改动

- `.cn-toc` 去掉 `border-left: 2px solid transparent` 与 active 的 `border-left-color`，改 56dp 高、`9999px` 全圆角、`marginInline 12` / `paddingInline 16` / `gap 12` 的 pill
- 数字放进 24×24 图标位（`.cn-toc-num`），标签用 LabelLarge 14/20 并带省略号；`aria-current="location"` 补上"当前所在位置"语义
- 选中/未选中文字色、hover 状态层、分隔线都按上表；移动端目录芯片 `.cn-mobile-toc .cn-chip.on` 从 Filled button 的 `primary/onPrimary` 同步为 `secondaryContainer/onSecondaryContainer`
- 侧栏宽 224→240px 以容纳 pill 的 inset + padding，标题 `margin-left: 28px` 对齐 divider

### 结果

荧光笔那块从「竖线 + 浅色块」变成**完整的 secondaryContainer 全圆角指示胶囊**，与实验田 NavigationDrawerDemo 的选中项同源；明暗、变体、换种子都会让指示条跟随 `--c-*` 重新取色。

## 如实边界

- 这是「**相近**」而非「**直接对应**」：M3 没有 Callout 组件，Filled Card 是在真值完备、语义最贴近的前提下选的承载件；容器色、圆角、高程、图标尺寸、正文排版都按 token 真值，只有内边距（16px/18px）与图标色属本站布局决策。
- `m3_sys_state_*_state_layer_opacity` 的具体数值未在本次取回的真源集中命中，故未启用 state layer，也没有编造数值。
- 指示条高 56dp 是 M3 规范默认值，**未在 MDC 1.14.0 的 tokens 中找到该几何量**（实验田注释已用 ◇ 标注），本站沿用实验田同款口径，不冒充 token 真值；`m3_sys_state_hover_state_layer_opacity` 取实验田 `STATE_LAYER.hover = 0.08`。
- 侧栏目录是「文字目录」，与 navigation drawer 的「图标 + 文字」item 形制相近但不等价：24dp 图标位放的是栏目序号（非官方图标），属本站适配；序号字号 11px 也不是 icon token 真值。
- 真源副本 **8 份**落在 `docs/reference/mdc-1.14.0/`（card / shape / elevation / typography / navigation / navigationrail / listitem），逐文件 sha256 见同目录 `SHA256SUMS`。
