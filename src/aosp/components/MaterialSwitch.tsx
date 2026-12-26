/**
 * 开关接线层 —— 不再保留任何自写近似实现。
 *
 * 实验田 `md3e-try` 的 `drop-in/components/AospExpressiveSwitch.tsx` 已逐值复制在
 * `src/drop-in/components/`（44 文件 + SHA256SUMS）。本文件只做名字/类型别名与
 * 站点默认值接线（母版把若干 params 定为必填），不含任何拖拽/弹簧/时序逻辑。
 *
 * 母版已解决的两类实机问题（AOSP/MDC 真值 + 第 24/36 轮加固）：
 *   - `touchAction: 'none'` + `onContextMenu` 屏蔽：移动端手指微抖不再被浏览器
 *     抢去滚动派发 pointercancel，点击能正常派生 click → `onChange(!checked)`；
 *   - `pointerdown` 停弹簧、`DRAG_DEAD_ZONE=4` 前不接管位置、边界 30% 橡皮筋
 *     与 ±6px 过冲、rAF 命令式写 DOM、甩动 vx 判定、`CLICK_SUPPRESS_WINDOW_MS=600`
 *     防派生 click 二次切换、`pointercancel` 回弹原状态：拖拽期小球能走到边。
 */
import React from 'react';
import {
  AospExpressiveSwitch,
  type AospExpressiveSwitchProps,
} from '../../drop-in/components/AospExpressiveSwitch';

/** 站点调用点不需要逐个补母版必填参数；主题色按站点 `--c-*` 变量接线 */
type SiteProps = Omit<
  AospExpressiveSwitchProps,
  | 'sparkleStrength'
  | 'distortionStrength'
  | 'systemUiShape'
  | 'speedMultiplier'
  | 'densityScale'
  | 'inactiveTrackHex'
  | 'thumbUncheckedHex'
  | 'thumbUncheckedIconHex'
> &
  Partial<
    Pick<
      AospExpressiveSwitchProps,
      | 'sparkleStrength'
      | 'distortionStrength'
      | 'systemUiShape'
      | 'speedMultiplier'
      | 'densityScale'
      | 'inactiveTrackHex'
      | 'thumbUncheckedHex'
      | 'thumbUncheckedIconHex'
    >
  >;

export type MaterialSwitchProps = SiteProps;

export const MaterialSwitch: React.FC<SiteProps> = (props) => (
  <AospExpressiveSwitch
    sparkleStrength={0.45}
    distortionStrength={0.35}
    systemUiShape="circle"
    speedMultiplier={1}
    densityScale={1}
    inactiveTrackHex="var(--c-surface-highest)"
    thumbUncheckedHex="var(--c-outline)"
    thumbUncheckedIconHex="var(--c-surface-lowest)"
    {...props}
  />
);
