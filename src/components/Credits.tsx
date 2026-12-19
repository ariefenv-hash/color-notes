import React from 'react';

/**
 * 致谢与溯源 —— 摆在一切「本站 / 实验田」叙述之前。
 * 叙事顺序：先感谢设计语言的作者，再说明移植路径，最后才说这个讲解小馆。
 */
export function Credits() {
  return (
    <section className="cn-credits" aria-label="致谢与溯源">
      <div className="cn-credits-head">
        <span className="cn-credits-kicker">致 谢 / CREDITS</span>
        <h2>先感谢做设计语言的人</h2>
      </div>
      <ol className="cn-credits-list">
        <li>
          <span className="cn-credits-n">01</span>
          <div>
            <strong>Google 与 Material Design 团队</strong>
            <p>制作并开放了 Material 3 / Material 3 Expressive 这一整套设计语言，以及 AOSP、MDC-Android、Material Color Utilities 中可核查的源码与资源真值。本站所有色值、token、组件形制与取色算法的依据，都来自这套公开体系。</p>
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
            <strong>这个讲解小馆</strong>
            <p>本站只是在上述移植成果之上，加一层关于配色的讲解：主题与组件来自实验田 <span className="cn-mono">drop-in/</span> 自包含包，取色由 <span className="cn-mono">buildM3Theme</span> 现场生成。功劳归设计语言与其作者，讲解若有偏差归本站。</p>
          </div>
        </li>
      </ol>
    </section>
  );
}
