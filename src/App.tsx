import React, { useEffect, useMemo, useState } from 'react';
import { applyThemeCssVars, makeTheme } from './theme';
import type { ThemeVariant } from './drop-in';
import { CSS_KEYWORDS, TRADITIONAL, WUXING } from './data/colors';
import { Credits } from './components/Credits';
import { ImageSeedStudio } from './components/ImageSeedStudio';
import { SchemeGallery } from './components/SchemeGallery';
import { FourColorPlatter } from './components/FourColorPlatter';
import { S00, S01, S02, S03, S04 } from './sectionsA';
import { S05, S06, S07, S08, S09, S10, SRef } from './sectionsB';
import type { SiteState } from './state';

const TOC: { id: string; num: string; label: string; extra?: boolean; jump?: boolean }[] = [
  { id: 'top', num: '§', label: '致谢与动手取色', jump: true },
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
      <div className="cn-mobile-toc" aria-label="栏目快捷跳转">
        {TOC.map((t) => <button key={t.id} className={`cn-chip ${active === t.id ? 'on' : ''}`} onClick={() => go(t.id)}>{t.jump ? '↑' : t.num} {t.label}</button>)}
      </div>
      <div className="cn-layout">
        <nav className="cn-side" aria-label="目录">
          <h4>目 录 / CONTENTS</h4>
          {TOC.map((t) => (
            <React.Fragment key={t.id}>
              {t.jump && <div className="cn-toc-divider" />}
              {t.extra && <div className="cn-toc-divider" />}
              <a href={`#${t.id}`} className={`cn-toc ${active === t.id ? 'active' : ''} ${t.extra ? 'is-extra' : ''}`}
                aria-current={active === t.id ? 'location' : undefined}>
                <span className="cn-toc-num">{t.num}</span>
                <span className="cn-toc-label">{t.label}</span>
              </a>
            </React.Fragment>
          ))}
          <p className="cn-note" style={{ marginTop: 22 }}>主题 / 组件来自实验田 drop-in<br />取色由 buildM3Theme 现场生成<br />资料截止 2026 年 12 月</p>
        </nav>
        <main className="cn-main"><div className="cn-wrap">
          <div className="cn-hero">
            <Credits />
            <div className="cn-eyebrow">设计系统 · 色彩命名 · 比较文化</div>
            <h1>色是关系，<br /><em>还是坐标</em></h1>
            <p className="cn-deck">一套把颜色算成坐标的设计语言，内部却仍用「柔和」「鲜活」「果盘」这类名字指认配色的关系。本站从这条缝隙进去，一路聊到「五色—五方」与光谱、色号、HEX 的分野——一份能看、能量、能改的配色小课。</p>
            <div className="cn-meta">
              <span>12 个讲解栏目</span><span>含 1 个额外整合篇</span><span>28+ 个实际色值</span><span>零外部资源</span>
            </div>
          <div className="cn-bridge" data-bridge aria-label="从设计语言到配色名称的引子">
            <span className="cn-eyebrow">引 子 / THE HINGE</span>
            <h3>10 个名字，没有一个指颜色</h3>
            <p className="cn-bridge-names">柔和 · 鲜活 · 表现 · 清冽 · 单色 · 彩虹 · 保真 · 内容 · 果盘 · CMF</p>
            <FourColorPlatter st={st} />
            <p className="cn-platter-hint">这枚<strong>四色拼盘</strong>就是这套语言的样子：四格真实色值由取色引擎当场算出，外圈只是描边；换一套方案名，四格一起换算法，而不是把某一格钉成固定色号。</p>
            <p>这是上面那套取色引擎的十套<strong>方案名</strong>。点「鲜活」，变的不是某个 HEX，而是主色彩度与五个角色的配法；叫「果盘」，只是把色相旋了 −50°。它们描述的是<strong>关系怎么摆</strong>，不是<strong>颜色是哪一个</strong>——和「天水碧」「月白」一样，名字后面并没有钉死一个色值。</p>
            <p>于是这套以坐标著称的语言内部，仍留着一层「靠名字指关系」的用法。这一步把问题从「Google 怎么取色」翻成了「<em>名字到底在锚定什么</em>」；而问题一旦问出来，就不再只是设计系统内部的事：中文的物、时、境、材、工、礼制要回答它，西方的光谱、属性与编号也要回答它。下面 12 栏接的正是这一问。</p>
            <p className="cn-bridge-chain"><span>坐标 · M3E 取色</span><i>→</i><span>名字仍指关系</span><i>→</i><span>中西命名锚点对照</span><i>→</i><span>第 05 章用取色方案收束</span></p>
          </div>

          <div className="cn-verdict">
              <div className="k">本站做法</div>
              <p>顺着上面那一问往下走：每个色名都尽量找出<strong>可核查的实际颜色</strong>并标清证据等级，再用实验田取色引擎把它生成一套明暗可控的设计系统。名字那一端与坐标那一端并排摆着，差别自己看得见。</p>
            </div>
          <div className="cn-studio-slot" aria-label="动手取色" data-try-slot>
            <div className="cn-slot-head"><span className="cn-eyebrow">动 手 取 色 / TRY IT</span><h3>换一个种子，整站重新取色</h3>
              <p>点下面任一方案名，整站换的是<strong>取色规则</strong>而不是某个固定颜色——正好把引子那段话验一遍。也可以上传一张图让像素说话，或直接点色卡；背景可模糊压暗，只作装饰，不参与取色。</p></div>
            <ImageSeedStudio st={st} />
            <SchemeGallery st={st} />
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
