/**
 * 涟漪引擎接线层 —— 不再保留任何自定义近似实现。
 *
 * 全部 WebGL2 / GLSL / AOSP 时序真值来自实验田 `md3e-try` 的 `drop-in/aosp/`
 * （`RippleEngine.ts` + `shaders.ts` + `interpolators.ts`，44 文件逐值复制在 `src/drop-in/`）：
 *   - RippleShader.java L42-47：ENTER 450ms / EXIT 375ms / NOISE 7000ms
 *   - RippleForeground：`computeState()` 的 `exitDelayMs = max(450 - timePassedAtRelease, 0)`
 *     —— 抬起时若 enter 未完成，先把扩散跑满再开始退出，不打断涟漪
 *   - RippleDrawable.java L157：MAX_RIPPLES = 10
 *   - RippleShader.java L139 / L195：radius×2.3、densityScale 2.1
 *   - 插值器 FAST_OUT_SLOW_IN / LINEAR / STANDARD 由 `interpolators.ts` 逐值复刻
 *
 * 本文件只做类型/函数别名，供站点组件以原接口驱动母版引擎；
 * 渲染、时序、着色器一律由 `src/drop-in/aosp/RippleEngine.ts` 负责。
 */
export {
  AOSP_MAX_RIPPLES,
  RippleSession,
  getSharedRippleRenderer as getRippleEngine,
  effectiveRasterDpr as getClampedDpr,
  type AospRippleEngineMode as RippleMode,
  type RippleColorRGBA as RgbaFloat,
  type SystemUiRippleShape as SystemUiShape,
  type RippleSessionConfig,
} from '../drop-in/aosp/RippleEngine';

/** 源码展示用：直接指向母版逐值 GLSL，不再展示已退役的自写 shader */
export { FRAMEWORK_FRAGMENT_SHADER_GLSL as RIPPLE_FRAGMENT_SHADER } from '../drop-in/aosp/shaders';
