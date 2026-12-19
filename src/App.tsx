import React, { useEffect, useMemo, useState } from 'react';
import { applyThemeCssVars, makeTheme } from './theme';
import type { ThemeVariant } from './drop-in';
import { CSS_KEYWORDS, TRADITIONAL, WUXING } from './data/colors';
import { Credits } from './components/Credits';
import { S00, S01, S02, S03, S04 } from './sectionsA';
import { S05, S06, S07, S08, S09, S10, SRef } from './sectionsB';
import type { SiteState } from './state';

const TOC: { id: string; num: string; label: string; extra?: boolean }[] = [
  { id: 's00', num: '00', label: '两份色卡' },
  { id: 's01', num: '01', label: '问题的重设' },
  { id: 's02', num: '02', label: '五色—五方' },
  { id: 's03', num: '03', label: '取象比类' },
  { id: 's04', num: '04', label: '色值考据台' },
  { id: 's05', num: '05', label: '整合篇 · 取色', extra: true },
  { id: 's06', num: '06', label: '结构对照' },
  { id: 's07', num: '07', label: '内在精神' },
  { id: 's08', num: '08', label: '参照系' },
  { id: 's09', num: '09', label: '当代转向' },
  { id: 's10', num: '10', label: '结论' },
  { id: 'sref', num: '附', label: '色值来源' },
];

function seedNameOf(hex: string): string {
  const hit = [...TRADITIONAL, ...CSS_KEYWORDS, ...WUXING].find((c) => c.hex.toLowerCase() === hex.toLowerCase());
  return hit ? hit.name : '自定义种子';
}

export default function App() {
  const [seed, setSeedRaw] = useState('#5AA4AE');
  const [variant, setVariant] = useState<ThemeVariant>('tonal_spot');
  const [dark, setDark] = useState(false);
  const [active, setActive] = useState('s00');
  const [progress, setProgress] = useState(0);

  const theme = useMemo(() => makeTheme(seed, variant, dark), [seed, variant, dark]);
  const lightTheme = useMemo(() => makeTheme(seed, variant, false), [seed, variant]);
  const darkTheme = useMemo(() => makeTheme(seed, variant, true), [seed, variant]);

  useEffect(() => { applyThemeCssVars(theme); }, [theme]);

  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
    }, { rootMargin: '-88px 0px -70% 0px', threshold: 0 });
    TOC.forEach((t) => { const el = document.getElementById(t.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const setSeed = (hex: string) => setSeedRaw(hex.toUpperCase());
  const st: SiteState = {
    seed, setSeed, seedName: seedNameOf(seed), variant, setVariant, dark, setDark,
    theme, lightTheme, darkTheme,
  };

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <div id="cn-progress" style={{ width: `${progress}%` }} />
      <header className="cn-topbar">
        <div className="cn-brand">色名与色值 · 配色小课<small>继实验田之后 · 专注配色的设计知识小馆</small></div>
        <span className="cn-seed-tag" title="当前整站取色种子">
          <i className="cn-seed-dot" style={{ background: seed }} />{st.seedName}
        </span>
        <button className="cn-chip" onClick={() => setDark(!dark)} aria-label="切换明暗">{dark ? '日读' : '夜读'}</button>
      </header>
      <div className="cn-mobile-toc">
        {TOC.map((t) => <button key={t.id} className={`cn-chip ${active === t.id ? 'on' : ''}`} onClick={() => go(t.id)}>{t.num} {t.label}</button>)}
      </div>
      <div className="cn-layout">
        <nav className="cn-side" aria-label="目录">
          <h4>目 录 / CONTENTS</h4>
          {TOC.map((t) => (
            <React.Fragment key={t.id}>
              {t.extra && <div className="cn-toc-divider" />}
              <a href={`#${t.id}`} className={`cn-toc ${active === t.id ? 'active' : ''} ${t.extra ? 'is-extra' : ''}`}
                aria-current={active === t.id ? 'location' : undefined}>
                <span className="cn-toc-num">{t.num}</span>
                <span className="cn-toc-label">{t.label}</span>
              </a>
            </React.Fragment>
          ))}
          <p className="cn-note" style={{ marginTop: 22 }}>设计语言致谢 Google 与 Material Design 团队<br />主题 / 组件来自实验田 drop-in<br />取色由 buildM3Theme 现场生成<br />资料截止 2026 年 12 月</p>
        </nav>
        <main className="cn-main"><div className="cn-wrap">
          <div className="cn-hero">
            <Credits />
            <div className="cn-eyebrow">比较文化 · 色彩学 · 设计系统</div>
            <h1>色是关系，<br /><em>还是坐标</em></h1>
            <p className="cn-deck">从「五色—五方」的宇宙配属，到光谱、色号与 HEX 的坐标化，再到 Material 3 Expressive 的取色方案——一份能看、能量、能改的配色小课。</p>
            <div className="cn-meta">
              <span>12 个讲解栏目</span><span>含 1 个额外整合篇</span><span>28+ 个实际色值</span><span>零外部资源</span>
            </div>
            <div className="cn-verdict">
              <div className="k">本站做法</div>
              <p>每个色名都尽量找出<strong>可核查的实际颜色</strong>并标清证据等级；再用实验田取色引擎把它生成一套明暗可控的设计系统。关系层与坐标层并排摆着，差别自己看得见。</p>
            </div>
          </div>

          <S00 st={st} />
          <S01 />
          <S02 />
          <S03 st={st} />
          <S04 st={st} />
          <S05 st={st} />
          <S06 />
          <S07 st={st} />
          <S08 />
          <S09 />
          <S10 st={st} />
          <SRef />

          <footer className="cn-footer">
            色名与色值 · 配色小课 —— 以《中外色彩命名体系与精神内核比较报告》为切入点重做讲解，第 05 章为本站新增的额外整合篇。<br />
            主题与交互组件来自实验田 md3e-try 的 drop-in 自包含包；整站取色由 AOSP 17 / MCU 逐值移植的 dynamicColor.ts 现场生成。<br />
            C 层色值为公开复原／整理值（当代再编码，非古代色值实证）；D 层为示意值。同一 HEX 在不同设备上观感会有出入，正式印刷请以实物打样为准。
          </footer>
        </div></main>
      </div>
    </>
  );
}
