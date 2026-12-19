#!/usr/bin/env node
/** 零依赖静态自检：数据闭合 / 章节完整 / 零外链 / drop-in 自包含 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));

console.log('1) drop-in 自包含检查…');
execFileSync(process.execPath, ['src/drop-in/verify.mjs'], { cwd: ROOT, stdio: 'pipe' });
assert.ok(exists('src/drop-in/aosp/dynamicColor.ts'), 'dynamicColor.ts must be present');

console.log('2) 色值数据闭合…');
const colors = read('src/data/colors.ts');
const hexes = colors.match(/#[0-9A-Fa-f]{6}\b/g) || [];
assert.ok(hexes.length >= 28, `expected >=28 documented HEX, got ${hexes.length}`);
for (const h of hexes) assert.match(h, /^#[0-9A-Fa-f]{6}$/);
for (const key of ['WUXING', 'TRADITIONAL', 'ALIAS_GROUPS', 'CSS_KEYWORDS', 'TIANQING_NOTE', 'UNRESOLVED', 'EVIDENCE_LABEL']) {
  assert.ok(colors.includes(`export const ${key}`) || colors.includes(`export type ${key}`), `missing export ${key}`);
}
assert.ok(colors.includes('不是古代色值实证'), 'C-layer disclaimer must be present');

console.log('3) 章节与目录一致…');
const app = read('src/App.tsx');
const a = read('src/sectionsA.tsx');
const b = read('src/sectionsB.tsx');
const toc = [...app.matchAll(/\{ id: '(s\d+|sref)'/g)].map((m) => m[1]);
const secs = [...`${a}${b}`.matchAll(/<Section id="(s\d+|sref)"/g)].map((m) => m[1]);
assert.equal(toc.length, 12, 'TOC must have 12 entries');
for (const id of toc) assert.ok(secs.includes(id), `TOC entry ${id} has no section`);
for (const id of secs) assert.ok(toc.includes(id), `section ${id} missing in TOC`);
assert.equal(app.match(/extra: true/g)?.length, 1, 'exactly one extra integrated chapter');

console.log('4) 零外部资源 / 无别名残留…');
const html = read('index.html');
const css = read('src/index.css');
const allSrc = `${app}${a}${b}${read('src/components/Bits.tsx')}${read('src/theme.ts')}${read('src/lib/colorMath.ts')}`;
assert.equal(/https?:\/\//.test(html.replace(/xmlns='http:\/\/www\.w3\.org\/2000\/svg'/g, '')), false, 'index.html must not load external URLs');
assert.equal(/https?:\/\//.test(css), false, 'index.css must not load external URLs');
assert.equal(/@\//.test(allSrc), false, 'no @/ alias in site source');
assert.ok(allSrc.includes("from './drop-in'") || b.includes("from './drop-in'"), 'site must consume the drop-in package');

console.log('5) AOSP 样式考据闭合 · 导语 / 目录选中态…');
const leadCss = css.slice(css.indexOf('.cn-section .cn-lead'), css.indexOf('.cn-section p.cn-note'));
assert.equal(/border-left/.test(leadCss), false, 'lead must not use blockquote-style border-left');
assert.match(leadCss, /border-radius: 12px/, 'filled card shape = shapeAppearanceCornerMedium 12dp');
assert.match(leadCss, /var\(--c-surface-highest\)/, 'filled card color = colorSurfaceContainerHighest');
assert.match(leadCss, /box-shadow: none/, 'filled card elevation = level0');
assert.match(leadCss, /border: 0/, 'filled card has no stroke');
const bits = read('src/components/Bits.tsx');
assert.match(bits, /<Palette size=\{24\}/, '24dp official Material Symbol icon');
assert.match(bits, /m3_comp_filled_card_container_color/, 'token provenance in component comment');
const tocCss = css.slice(css.indexOf('.cn-toc {'), css.indexOf('.cn-mobile-toc'));
assert.equal(/border-left/.test(tocCss), false, 'toc must not use browser-default border-left');
assert.match(tocCss, /height: 56px/, 'drawer active indicator 56dp');
assert.match(tocCss, /border-radius: 9999px/, 'Corner.Full pill shape');
assert.match(tocCss, /margin-inline: 12px/, 'm3_navigation_item_shape_inset_start/end');
assert.match(tocCss, /padding-inline: 16px/, 'drawer item padding');
assert.match(tocCss, /var\(--c-secondary-container\)/, 'active indicator = colorSecondaryContainer');
assert.match(tocCss, /var\(--c-on-secondary-container\)/, 'active label = colorOnSecondaryContainer');
assert.match(tocCss, /font-size: 14px; line-height: 20px/, 'label text type = LabelLarge');
assert.match(css, /\.cn-toc-divider/, 'drawer-style divider as standalone element');
assert.match(read('src/App.tsx'), /cn-toc-divider/, 'divider rendered in TOC');
assert.match(read('src/App.tsx'), /aria-current/, 'current-location semantics');
const navSrc = read('docs/reference/mdc-1.14.0/navigation_tokens.xml');
assert.match(navSrc, /m3_comp_navigation_drawer_active_indicator_color">\?attr\/colorSecondaryContainer/);
assert.match(navSrc, /ShapeAppearance\.M3\.Comp\.NavigationDrawer\.ActiveIndicator\.Shape" parent="ShapeAppearance\.M3\.Sys\.Shape\.Corner\.Full"/);
assert.match(navSrc, /m3_comp_navigation_drawer_label_text_type">\?attr\/textAppearanceLabelLarge/);
assert.ok(exists('docs/AOSP样式考据.md'), 'AOSP style research doc');
const refDir = 'docs/reference/mdc-1.14.0';
const sums = read(`${refDir}/SHA256SUMS`).trim().split('\n');
assert.equal(sums.length, 8, '8 real-source copies');
for (const line of sums) {
  const [sha, name] = line.trim().split(/\s+/);
  assert.equal(execFileSync('sha256sum', [`${refDir}/${name}`], { cwd: ROOT, encoding: 'utf8' }).split(' ')[0], sha, `sha mismatch ${name}`);
}

console.log('6) 取色引擎接线…');
const theme = read('src/theme.ts');
assert.match(theme, /buildM3Theme\(/, 'theme must be generated by buildM3Theme');
assert.match(theme, /applyThemeCssVars/, 'theme must expose css var application');
assert.match(b, /AospExpressiveSlider/, 'integrated chapter must use lab slider component');
assert.match(b, /AospExpressiveSwitch/, 'integrated chapter must use lab switch component');

console.log('7) 致谢前置 / 10 色方案 / 图片取色 / 社区副本…');
const credits = read('src/components/Credits.tsx');
assert.match(credits, /Google 与 Material Design 团队/, 'credit to the design-language authors');
assert.match(credits, /重新扒文件，而不是用官方网页版/, 'transplant path stated');
assert.match(credits, /不是官方页面/, 'not the official web build');
assert.match(app, /<Credits \/>/, 'credits rendered');
assert.ok(app.indexOf('<Credits />') < app.indexOf('cn-eyebrow'), 'credits precede hero content');
assert.match(credits, /data-credits-anchor/, 'credits anchor present');
assert.match(credits, /HCT/, 'design language explained via HCT');
assert.match(credits, /TonalPalette/, 'tonal palettes explained');
assert.match(credits, /DynamicScheme/, 'dynamic scheme explained');
assert.match(credits, /cn-credits-sum/, 'hinge foreshadowed in credits card');
assert.equal((app.match(/cn-credits--slim/g) || []).length, 0, 'no duplicated slim credits');
assert.equal((app.match(/<Credits \/>/g) || []).length, 1, 'exactly one credits render');
assert.ok(/cn-studio-slot/.test(read('src/App.tsx')), 'try slot rendered in App shell');
assert.ok(!/cn-section[^>]*>\s*<div className="cn-studio-slot/.test(read('src/App.tsx')), 'try slot is not nested inside a section');
assert.match(app, /data-bridge/, 'hinge bridge rendered');
assert.ok(app.indexOf('data-bridge') > app.indexOf('<Credits />'), 'bridge follows the design-language intro');
assert.ok(app.indexOf('data-bridge') < app.indexOf('data-try-slot'), 'bridge precedes the try slot');
const bridge = app.slice(app.indexOf('data-bridge'), app.indexOf('data-try-slot'));
for (const n of ['柔和','鲜活','表现','清冽','单色','彩虹','保真','内容','果盘','CMF'])
  assert.ok(bridge.includes(n), `scheme name ${n} present in hinge`);
assert.equal((bridge.match(/<span>/g) || []).length, 4, '4-step narrative chain');
assert.match(a, /刚才那 10 个方案名/, 'section 00 picks up the hinge');
assert.match(b, /回到开头那套设计语言/, 'section 05 loops back to the intro');
assert.ok(exists('docs/叙事衔接重排.md'), 'narrative restructure doc');
const readme = read('README.md');
assert.ok(readme.indexOf('## 致谢与溯源') < readme.indexOf('## 这是什么'), 'README credits precede project description');
assert.ok(readme.indexOf('## 致谢与溯源') < readme.indexOf('继实验田'), 'README credits precede mention of our lab');
const schemes = read('src/components/SchemeGallery.tsx');
assert.equal((schemes.match(/\{ id: '/g) || []).length, 10, '10 community scheme variants');
assert.equal((schemes.match(/group: 'a13' \}/g) || []).length, 4, '4 A13 baseline variants');
assert.equal((schemes.match(/group: 'mcu' \}/g) || []).length, 6, '6 MCU variants');
assert.match(schemes, /buildSchemePreviewColors\(/, 'four-color preview from real engine');
assert.match(schemes, /conic-gradient/, 'four-quadrant preview ball');
assert.match(b, /<SchemeGallery st=\{st\}/, 'gallery mounted in integrated chapter');
const studio = read('src/components/ImageSeedStudio.tsx');
assert.match(studio, /extractWallpaperSeeds/, 'MCU Score-based image seed extraction');
assert.match(studio, /createPortal/, 'backdrop portal');
assert.match(studio, /blur\(\$\{blur\}px\)/, 'blur control');
assert.match(studio, /rgba\(2, 6, 23,/, 'dim overlay');
assert.match(studio, /不.*上传到任何服务器|不会上传到任何服务器/, 'local-only image');
assert.match(b, /<ImageSeedStudio st=\{st\}/, 'studio mounted in integrated chapter');
console.log('7d) 四色拼盘样式…');
const platter = read('src/components/FourColorPlatter.tsx');
assert.match(platter, /buildSchemePreviewColors\(/, 'platter uses the same real engine');
assert.match(platter, /conic-gradient/, 'four-quadrant conic gradient');
assert.match(platter, /strokeColor/, 'outer stroke is documented');
assert.match(platter, /不是第五色/, 'outer stroke is not a fifth color');
assert.match(platter, /象限旋转差/, 'Web shape adaptation disclosed');
assert.ok(schemes.includes('conic-gradient(from 0deg, ${colors[0]} 0deg 90deg, ${colors[1]} 90deg 180deg, ${colors[3]} 180deg 270deg, ${colors[2]} 270deg 360deg)') && platter.includes('conic-gradient(from 0deg, ${colors[0]} 0deg 90deg, ${colors[1]} 90deg 180deg, ${colors[3]} 180deg 270deg, ${colors[2]} 270deg 360deg)'), 'platter and scheme ball share one gradient mapping');
assert.match(app, /<FourColorPlatter st=\{st\} \/>/, 'platter in hinge bridge');
assert.match(b, /<FourColorPlatter st=\{st\} size="sm"/, 'small platter in chapter 05');
assert.match(css, /\.cn-platter\{/, 'platter style present');
assert.match(css, /border:3px solid var\(--c-outline-variant\)/, 'outer stroke token');
assert.ok(exists('docs/叙事衔接重排.md'), 'narrative doc');

assert.match(css, /#root \{ position: relative; z-index: 1; \}/, 'content above backdrop');
assert.ok(exists('docs/图片取色与10方案考据.md'), 'provenance doc');
const cDir = 'docs/reference/community-schemes';
const cSums = read(`${cDir}/SHA256SUMS`).trim().split('\n');
assert.equal(cSums.length, 3, '3 repository-description copies');
for (const line of cSums) {
  const [sha, name] = line.trim().split(/\s+/);
  assert.equal(execFileSync('sha256sum', [`${cDir}/${name}`], { cwd: ROOT, encoding: 'utf8' }).split(' ')[0], sha, `sha mismatch ${name}`);
}

console.log('ALL CHECKS PASSED!');
