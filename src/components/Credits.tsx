import React from 'react';

/**
 * 设计语言介绍与致谢 —— 摆在一切「本站 / 实验田」叙述之前。
 * 叙事顺序：先介绍并感谢设计语言的作者，再说明移植路径，最后才说这个讲解小馆。
 * 本卡承担「先主要介绍 Google 的设计语言」这一步，并埋下「名字 vs 坐标」的伏笔。
 */
export function Credits() {
  return (
    <section className="cn-credits" aria-label="设计语言介绍与致谢" data-credits-anchor>
      <div className="cn-credits-head">
        <span className="cn-credits-kicker">设计语言 / THE LANGUAGE</span>
        <h2>先把颜色变成可计算的坐标</h2>
      </div>
      <ol className="cn-credits-list">
        <li>
          <span className="cn-credits-n">01</span>
          <div>
            <strong>Google 与 Material Design 团队：Material 3 / Material 3 Expressive</strong>
            <p>这套设计语言把颜色从「叫什么」搬到了「第几度色相、第几级彩度、第几级 tone」：以 <span className="cn-mono">HCT</span> 描述单个颜色，用五支 <span className="cn-mono">TonalPalette</span> 铺出 0–100 的 tone 阶梯，再由 <span className="cn-mono">DynamicScheme</span> 把 primary / secondary / tertiary / neutral / neutral-variant 五个角色分配给明暗两套 token。AOSP、MDC-Android 与 Material Color Utilities 里的这些源码与资源，都是可逐值核查的公开真值。本站所有色值、token、组件形制与取色算法的依据，都来自这套体系。</p>
          </div>
        </li>
        <li>
          <span className="cn-credits-n">02</span>
          <div>
            <strong>移植路径：重新扒文件，而不是用官方网页版</strong>
            <p>实验田（<span className="cn-mono">md3e-try</span>）没有调用官方成品网页组件，而是把 AOSP 源码、MDC 资源与 MCU 算法逐份取回、按移植标准重新实现了一遍，用这种方式重新体验了这套设计语言的实现过程。这里展示的是那条路径上的成果，不是官方页面。</p>
          </div>
        </li>
        <li>
          <span className="cn-credits-n">03</span>
          <div>
            <strong>致谢，然后才是这个讲解小馆</strong>
            <p>功劳归设计语言与其作者。本站只是在上述移植成果之上，加一层关于配色的讲解：主题与组件来自实验田 <span className="cn-mono">drop-in/</span> 自包含包，取色由 <span className="cn-mono">buildM3Theme</span> 现场生成。讲解若有偏差归本站。</p>
          </div>
        </li>
      </ol>
      <p className="cn-credits-sum">一句话：这套语言让颜色有了坐标。可就在它内部，给取色方案起的名字却一个 HEX 都不指——下面从这条缝隙切进去。</p>
    </section>
  );
}
