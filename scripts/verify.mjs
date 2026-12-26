#!/usr/bin/env node
/** 零依赖静态自检：致谢前置 / 章节与方案闭合 / 零外链 / 模板残留 / 实验田真值一致 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));
let n = 0;
const ck = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };

console.log('1) 致谢与叙事顺序…');
const app = read('src/App.tsx');
ck('致谢先于 hero 标题', () => assert.ok(app.indexOf('致谢与溯源') < app.indexOf('色是关系，还是坐标？')));
ck('感谢 Google 与 Material Design 团队', () => assert.match(app, /首先感谢 Google.*Material Design 团队/s));
ck('实验田「重新扒文件」移植路径', () => assert.ok(app.includes('md3e-try') && app.includes('重新扒文件而不用官方网页版')));
ck('引子为十个不指颜色的名字', () => assert.ok(app.includes('引子 · 十个不指颜色的名字')));

console.log('2) 章节与取色方案闭合…');
const archive = read('src/data/colorArchive.ts');
const dyn = read('src/aosp/dynamicScheme.ts');
ck('13 项章节导航', () => {
  const nav = archive.slice(archive.indexOf('CHAPTER_NAV'), archive.indexOf('CHAPTER_NAV') + 2500);
  assert.ok((nav.match(/id: '/g) || []).length >= 13);
});
ck('10 套 DynamicScheme 变体', () => assert.equal((dyn.match(/aospRef: '/g) || []).length, 10));
ck('ColorSpec2021 / 2025 双代际', () => assert.ok(dyn.includes("'2021' | '2025'") && dyn.includes('is2025')));
ck('三层证据分级在盘', () => assert.ok(/'A' \| 'C' \| 'D'|A \/ C \/ D/.test(archive) || archive.includes("'C'")));
ck('C 层免责声明', () => assert.ok(archive.includes('当代再编码') || app.includes('当代再编码')));

console.log('3) 零外链与部署…');
const html = read('index.html');
const vite = read('vite.config.ts');
ck('index.html 无 Google Fonts / 外链', () => {
  assert.ok(!html.includes('fonts.googleapis') && !html.includes('fonts.gstatic'));
  assert.ok(!html.includes('rel="stylesheet" href="http'));
});
ck('vite base 为相对路径', () => assert.match(vite, /base:\s*'\.\/'/));

console.log('4) 模板残留与依赖清洁…');
for (const f of ['.env.example', 'metadata.json', 'bun.lock']) ck('无模板文件 ' + f, () => assert.ok(!exists(f)));
const pkg = read('package.json');
for (const s of ['@google/genai', 'express', 'dotenv', '"esbuild"', 'tsx', 'DISABLE_HMR', 'copy-unbundled-src-assets'])
  ck('无模板依赖/块 ' + s, () => assert.ok(!pkg.includes(s) && !vite.includes(s)));
ck('包名非 react-example', () => assert.ok(!pkg.includes('react-example')));
ck('.gitignore 不豁免 .env.example', () => assert.ok(!read('.gitignore').includes('!.env.example')));

console.log('5) 与实验田 drop-in 真值一致…');
const slider = read('src/aosp/components/ExpressiveSlider.tsx');
const sw = read('src/aosp/components/MaterialSwitch.tsx');
ck('滑块 4dp→2dp / 6dp 断隙 / 4dp stop', () =>
  assert.ok(slider.includes('THUMB_WIDTH_REST = 4') && slider.includes('THUMB_WIDTH_PRESSED = 2') &&
    slider.includes('THUMB_TRACK_GAP = 6') && slider.includes('STOP_INDICATOR_SIZE = 4')));
ck('滑块 XS/M/L 句柄高 44/44/68', () => {
  assert.match(slider, /xs:\s*\{[^}]*handleHeight:\s*44[^}]*\}/s);
  assert.match(slider, /m:\s*\{[^}]*handleHeight:\s*44[^}]*\}/s);
  assert.match(slider, /l:\s*\{[^}]*handleHeight:\s*68[^}]*\}/s);
});
ck('滑块 compact-xs 32dp', () => assert.match(slider, /compact && size === 'xs' \? 32/));
ck('滑块无自创位置/宽度 transition', () =>
  assert.ok(!slider.includes('transition: \'width') && !slider.includes('transition: dragging')));
ck('滑块标签 83/117ms', () => assert.match(slider, /LABEL_IN_DURATION_MS = 83/) && assert.match(slider, /LABEL_OUT_DURATION_MS = 117/));
ck('滑块 rAF 命令式跟手', () => assert.ok(slider.includes('requestAnimationFrame(applyDragFrame)')));
ck('开关 52×32 / 40 状态层 / 16→36 行程', () =>
  assert.ok(sw.includes('TRACK_W = 52') && sw.includes('TRACK_H = 32') &&
    sw.includes('RIPPLE_BOX = 40') && sw.includes('REST_RIGHT = TRACK_W - TRACK_H / 2')));
ck('开关弹簧为 ExpressiveMotionTokens 800/0.6', () =>
  assert.ok(sw.includes('STIFFNESS = 800') && sw.includes('DAMPING_RATIO = 0.6') && sw.includes('2 * DAMPING_RATIO * Math.sqrt')));
ck('开关 16/24/28dp thumb', () => assert.match(sw, /thumbDiameter = pressed \? 28 : checked \|\| showIcons \? 24 : 16/));

console.log(`\n静态自检 ${n}/${n} PASSED`);
