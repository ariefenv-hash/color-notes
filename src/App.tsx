import React, { useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  ColorSpecVersion,
  ContrastLevel,
  SCHEME_VARIANTS,
  SchemeVariant,
  applyM3ThemeToDocument,
  buildM3Theme,
} from './aosp/dynamicScheme';
import { argbFromHex, hexToRgbaTuple } from './aosp/colorUtils';
import { Hct } from './aosp/hct';
import { AospRippleSurface } from './aosp/components/AospRippleSurface';
import { MaterialButtonGroup } from './aosp/components/MaterialButtonGroup';
import {
  CHAPTER_NAV,
  COORDINATE_COLORS,
  FIVE_ELEMENTS,
  TRADITIONAL_COLORS,
} from './data/colorArchive';
import { SchemePlatter } from './components/ColorPrimitives';
import {
  Chapter00,
  Chapter01,
  Chapter02,
  Chapter03,
  Chapter04,
  Chapter06,
  Chapter07,
  Chapter08,
  Chapter09,
  Chapter10,
  ChapterRef,
} from './components/MonographChapters';
import { Chapter05Lab } from './components/Chapter05Lab';

export default function App() {
  const [seedHex, setSeedHex] = useState('#5AA4AE');
  const [variant, setVariant] = useState<SchemeVariant>('tonal_spot');
  const [specVersion, setSpecVersion] = useState<ColorSpecVersion>('2025');
  const [contrastLevel, setContrastLevel] = useState<ContrastLevel>(0);
  const [isDark, setIsDark] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const [scrollPct, setScrollPct] = useState(0);

  const theme = useMemo(
    () => buildM3Theme(seedHex, variant, isDark, specVersion, contrastLevel),
    [seedHex, variant, isDark, specVersion, contrastLevel]
  );

  const lightTheme = useMemo(
    () => buildM3Theme(seedHex, variant, false, specVersion, contrastLevel),
    [seedHex, variant, specVersion, contrastLevel]
  );

  const darkTheme = useMemo(
    () => buildM3Theme(seedHex, variant, true, specVersion, contrastLevel),
    [seedHex, variant, specVersion, contrastLevel]
  );

  useEffect(() => {
    applyM3ThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0 }
    );
    CHAPTER_NAV.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const seedName = useMemo(() => {
    const found = [...TRADITIONAL_COLORS, ...COORDINATE_COLORS, ...FIVE_ELEMENTS].find(
      (c) => c.hex.toLowerCase() === seedHex.toLowerCase()
    );
    return found ? found.name : '自定义取色种子';
  }, [seedHex]);

  const seedHct = useMemo(() => Hct.fromInt(argbFromHex(seedHex)), [seedHex]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[var(--c-surface)] text-[var(--c-on-surface)]">
      {/* Hairline Reading Progress */}
      <div
        aria-hidden="true"
        className="fixed left-0 top-0 z-50 h-[2.5px] bg-[var(--c-primary)] transition-[width] duration-75"
        style={{ width: `${scrollPct}%` }}
      />

      {/* Strict 3-Zone Top Navigation Bar */}
      <header
        style={{
          backgroundColor: 'color-mix(in srgb, var(--c-surface) 88%, transparent)',
          borderColor: 'var(--c-outline-variant)',
        }}
        className="sticky top-0 z-40 border-b backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-8 px-5 sm:px-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('hero');
            }}
            className="font-editorial whitespace-nowrap shrink-0 text-lg font-semibold tracking-tight text-[var(--c-on-surface)]"
          >
            色名与色值
          </a>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav
            aria-label="主导航"
            className="hidden items-center gap-7 text-sm font-medium text-[var(--c-on-surface-variant)] md:flex"
          >
            {[
              { id: 's00', label: '两份色卡' },
              { id: 's04', label: '色值考据' },
              { id: 's05', label: 'AOSP 取色' },
              { id: 's06', label: '结构对照' },
              { id: 'sref', label: '出处口径' },
            ].map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo(link.id);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[var(--c-primary)] ${
                  activeSection === link.id ? 'font-semibold text-[var(--c-primary)]' : ''
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <AospRippleSurface
            role="button"
            tabIndex={0}
            ariaLabel={isDark ? '切换至浅色阅读模式' : '切换至深色阅读模式'}
            onClick={() => setIsDark((d) => !d)}
            color={hexToRgbaTuple(theme.onPrimary, 0.24)}
            maskRadius={999}
            style={{
              backgroundColor: theme.primary,
              color: theme.onPrimary,
            }}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{isDark ? '日读模式' : '夜读模式'}</span>
            </span>
          </AospRippleSurface>
        </div>
      </header>

      {/* Mobile Compact Chapter Strip */}
      <div
        aria-label="章节快速跳转"
        style={{
          backgroundColor: 'var(--c-surface-low)',
          borderColor: 'var(--c-outline-variant)',
        }}
        className="flex gap-1.5 overflow-x-auto border-b px-4 py-2 lg:hidden"
      >
        {CHAPTER_NAV.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              style={{
                backgroundColor: active ? theme.primary : 'transparent',
                color: active ? theme.onPrimary : 'var(--c-on-surface-variant)',
              }}
              className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors"
            >
              {item.num} {item.label}
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Editorial Layout (1380px container) */}
      <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-10 px-5 py-8 sm:px-8 lg:grid-cols-12 lg:py-12">
        {/* Desktop Sidebar TOC */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 space-y-6">
            <div>
              <div className="mb-3 text-xs font-semibold tracking-wider text-[var(--c-on-surface-variant)]">
                专论目录 · CONTENTS
              </div>
              <nav aria-label="章节目录" className="space-y-1">
                {CHAPTER_NAV.map((item) => {
                  const active = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollTo(item.id);
                      }}
                      style={{
                        backgroundColor: active ? 'var(--c-primary-container)' : 'transparent',
                        color: active ? 'var(--c-on-primary-container)' : 'var(--c-on-surface-variant)',
                      }}
                      className={`flex items-baseline gap-3 rounded-xl px-3 py-2 text-[13px] transition-colors hover:text-[var(--c-on-surface)] ${
                        item.extra ? 'font-semibold' : ''
                      }`}
                    >
                      <span className="w-5 shrink-0 font-mono text-xs opacity-75">{item.num}</span>
                      <span className="truncate">{item.label}</span>
                    </a>
                  );
                })}
              </nav>
            </div>

            <div
              style={{
                backgroundColor: 'var(--c-surface-low)',
                borderColor: 'var(--c-outline-variant)',
              }}
              className="space-y-2 rounded-2xl border p-4 text-xs"
            >
              <div className="text-[var(--c-on-surface-variant)]">当前实时驱动种子</div>
              <div className="flex items-center gap-2.5">
                <span
                  className="h-6 w-6 shrink-0 rounded-lg border border-black/15 dark:border-white/20"
                  style={{ backgroundColor: seedHex }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[var(--c-on-surface)]">{seedName}</div>
                  <div className="font-mono text-[11px] tabular-nums text-[var(--c-on-surface-variant)]">
                    {seedHex} · Spec {specVersion}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => scrollTo('s05')}
                className="pt-1 text-left font-medium text-[var(--c-primary)] underline-offset-4 hover:underline"
              >
                前往第 05 章 AOSP 控制台 →
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Column */}
        <main className="min-w-0 lg:col-span-9">
          {/* Hero & Interactive Hinge */}
          <section id="hero" className="scroll-mt-24 pb-10">
            {/* 致谢与溯源：写在一切「本站」叙述之前 */}
            <div
              style={{ backgroundColor: 'var(--c-surface-low)', borderColor: 'var(--c-outline-variant)' }}
              className="mb-8 rounded-3xl border p-5 text-sm leading-[1.85] text-[var(--c-on-surface-variant)] sm:p-6"
            >
              <div className="mb-2 text-xs font-semibold tracking-wide text-[var(--c-primary)]">致谢与溯源 · 写在一切之前</div>
              <p>
                <strong className="text-[var(--c-on-surface)]">首先感谢 Google 与 Material Design 团队</strong>制作并开放了
                Material 3 / Material 3 Expressive 这一整套设计语言：HCT 感知色彩坐标、TonalPalette tone 阶梯、
                DynamicScheme 五角色与 AOSP、MDC-Android、Material Color Utilities 中可核查的源码与资源真值。
                本页所有色值、token、组件形制与取色算法的依据都来自这套公开体系。
              </p>
              <p className="mt-2">
                关于移植路径：实验田（<span className="font-mono">md3e-try</span>）并没有使用官方成品网页组件，
                而是把 AOSP 源码、MDC 资源与 MCU 算法逐份取回、按移植标准重新实现了一遍——
                以「重新扒文件而不用官方网页版」的方式，重新体验了这套设计语言的实现过程。
              </p>
              <p className="mt-2">
                <strong className="text-[var(--c-on-surface)]">本站</strong>只是在上述成果之上加一层关于配色的讲解：
                由这套设计语言引出十个不指颜色的方案名，再顺着「名字在锚定什么」进入中西配色名称的探讨。
                功劳归设计语言与其作者，讲解若有偏差归本站。
              </p>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[var(--c-on-surface-variant)]">
              <span>设计系统</span>
              <span aria-hidden="true">·</span>
              <span>中外色彩命名</span>
              <span aria-hidden="true">·</span>
              <span>AOSP Material 3 Expressive 工程移植</span>
            </div>

            <h1 className="font-editorial text-4xl font-bold leading-[1.18] tracking-tight text-[var(--c-on-surface)] sm:text-5xl">
              色是关系，还是坐标？
            </h1>

            <p className="mt-4 max-w-3xl text-base leading-[1.85] text-[var(--c-on-surface-variant)] sm:text-[17px]">
              现代设计引擎早已能把任何颜色算成精密的感知坐标，可它内部给取色方案起的名字——「柔和」「鲜活」「表现」「果盘」——却没有一个指向固定波长或 HEX。本专论顺着这条缝隙切入，从「五色—五方」与古典构词法一路考据到 CIE / W3C 坐标化阶梯，并在第 05 章以最新版 Android AOSP 动态取色与 Expressive 组件完成工程收束。
            </p>

            {/* Unified Hinge + Live Platter Studio */}
            <div
              style={{
                backgroundColor: 'var(--c-surface-low)',
                borderColor: 'var(--c-outline-variant)',
              }}
              className="mt-8 grid grid-cols-1 gap-6 rounded-3xl border p-6 lg:grid-cols-12"
            >
              <div className="space-y-4 lg:col-span-7">
                <div className="text-xs font-semibold tracking-wide text-[var(--c-primary)]">
                  引子 · 十个不指颜色的名字
                </div>
                <h2 className="font-editorial text-xl font-semibold text-[var(--c-on-surface)]">
                  切换的不是某个 HEX，而是五支色板的关系规则
                </h2>
                <p className="text-sm leading-relaxed text-[var(--c-on-surface-variant)]">
                  点击右侧或下方的方案名，整页配色由 AOSP <span className="font-mono">ColorSpec{specVersion}</span> 引擎现场重算。选「鲜活」，改变的是主辅色相与彩度倍率；选「果盘」，则是将主色逆向旋转 −50°。它们在坐标系统顶端重新复活了「名指关系」的古老智慧。
                </p>

                <MaterialButtonGroup
                  ariaLabel="快速切换 ThemePicker 核心方案"
                  theme={theme}
                  size="sm"
                  value={variant}
                  onChange={setVariant}
                  options={SCHEME_VARIANTS.slice(0, 4).map((v) => ({
                    id: v.id,
                    label: `${v.name} · ${v.englishName}`,
                  }))}
                />

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 font-mono text-xs tabular-nums text-[var(--c-on-surface-variant)]">
                  <span>当前种子：{seedName} {seedHex}</span>
                  <span>
                    H {Math.round(seedHct.hue)}° · C {seedHct.chroma.toFixed(1)} · T {Math.round(seedHct.tone)}
                  </span>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'var(--c-surface-lowest)',
                  borderColor: 'var(--c-outline-variant)',
                }}
                className="flex flex-col justify-center rounded-2xl border p-5 lg:col-span-5"
              >
                <SchemePlatter
                  seedHex={seedHex}
                  variant={variant}
                  isDark={isDark}
                  specVersion={specVersion}
                />
              </div>
            </div>
          </section>

          {/* Chapters 00 - 10 + Appendix */}
          <Chapter00
            seedHex={seedHex}
            seedName={seedName}
            setSeed={(hex) => setSeedHex(hex.toUpperCase())}
            theme={theme}
          />
          <Chapter01 />
          <Chapter02 />
          <Chapter03
            seedHex={seedHex}
            seedName={seedName}
            setSeed={(hex) => setSeedHex(hex.toUpperCase())}
            theme={theme}
          />
          <Chapter04
            seedHex={seedHex}
            seedName={seedName}
            setSeed={(hex) => setSeedHex(hex.toUpperCase())}
            theme={theme}
          />
          <Chapter05Lab
            seedHex={seedHex}
            seedName={seedName}
            setSeed={(hex) => setSeedHex(hex.toUpperCase())}
            variant={variant}
            setVariant={setVariant}
            specVersion={specVersion}
            setSpecVersion={setSpecVersion}
            contrastLevel={contrastLevel}
            setContrastLevel={setContrastLevel}
            isDark={isDark}
            setDark={setIsDark}
            theme={theme}
            lightTheme={lightTheme}
            darkTheme={darkTheme}
          />
          <Chapter06 />
          <Chapter07 seedHex={seedHex} />
          <Chapter08 />
          <Chapter09 />
          <Chapter10 seedName={seedName} seedHex={seedHex} />
          <ChapterRef />

          <footer className="mt-6 border-t border-[var(--c-outline-variant)]/50 pt-8 pb-12 text-xs leading-relaxed text-[var(--c-on-surface-variant)]">
            <p>
              色名与色值 · 配色小课 — 从中外色彩命名比较到 AOSP Material 3 Expressive 动态取色与组件移植。
            </p>
            <p className="mt-1">
              整站色彩系统由 HCT / ColorSpec2025 / SchemeCmf 现场生成；C 层传统色值属当代再编码参照，D 层仅作结构示意，正式印刷请以实物打样为准。
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
