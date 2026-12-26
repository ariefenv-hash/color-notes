#!/usr/bin/env node
/** 真浏览器验收：node scripts/verify-browser.mjs [URL]（需先 build 并起静态服务） */
const URL_ARG = process.argv[2] || 'http://127.0.0.1:8899/';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('/opt/yb/runtimes/node/24/lib/node_modules/playwright/index.mjs')); }

const results = [];
const ck = (n, ok, d = '') => results.push({ n, ok, detail: String(d) });
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = [], fails = [], http = [], ext = [];
const FONT_HOST = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
p.on('pageerror', e => errs.push(String(e)));
p.on('requestfailed', r => { if (!FONT_HOST.test(r.url())) fails.push(r.url().slice(0, 100)); });
p.on('response', r => { if (r.status() >= 400 && !FONT_HOST.test(r.url())) http.push(r.status() + ' ' + r.url().slice(0, 100)); });
p.on('request', r => { const u = r.url(); if (!u.startsWith(URL_ARG) && !FONT_HOST.test(u)) ext.push(u.slice(0, 100)); });

await p.goto(URL_ARG, { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(1400);
const text = await p.evaluate(() => document.body.innerText);
ck('页面渲染', (await p.locator('h1').count()) > 0, await p.title());
ck('零 pageerror', errs.length === 0, errs.slice(0, 3));
ck('零非字体请求失败', fails.length === 0, fails.slice(0, 3));
ck('零非字体 HTTP>=400', http.length === 0, http.slice(0, 3));
ck('外部请求仅字体域名', ext.length === 0, ext.slice(0, 3));
ck('外部字体链接在盘', await p.locator('link[href*="fonts.googleapis.com/css2"]').count() > 0);
ck('字体回退栈生效', await p.evaluate(() => getComputedStyle(document.body).fontFamily.includes('system-ui')));
ck('致谢前置且含 Google', text.includes('首先感谢 Google') && text.indexOf('致谢与溯源') < text.indexOf('色是关系，还是坐标？'));
ck('致谢含实验田移植路径', text.includes('md3e-try') && text.includes('重新扒文件而不用官方网页版'));
ck('13 个章节', await p.locator('section[id]').count() === 13);
ck('10 方案名齐全', ['柔和','鲜活','表现','清冽','单色','彩虹','保真','内容','果盘','CMF'].every(k => text.includes(k)));
ck('4 枚实验田竖柄滑块', await p.locator('[role="slider"]').count() === 4);
ck('零原生 range', await p.locator('input[type="range"]').count() === 0);

const sl = await p.locator('[role="slider"]').evaluateAll(els => els.map(el => {
  const h = el.querySelector('div.z-30'), cs = h && getComputedStyle(h);
  const a = el.children[0], i = el.children[1];
  return { w: cs?.width, h: cs?.height, bg: cs?.backgroundColor, trans: cs?.transitionDuration,
    gap: +(i.getBoundingClientRect().left - a.getBoundingClientRect().right).toFixed(1),
    aT: getComputedStyle(a).transitionDuration, iT: getComputedStyle(i).transitionDuration };
}));
ck('竖柄宽 4px', sl.every(s => s.w === '4px'), sl.map(s => s.w));
ck('竖柄高 44/44/44/68', sl.map(s => s.h).join(',') === '44px,44px,44px,68px', sl.map(s => s.h));
ck('16px 断隙', sl.every(s => s.gap >= 14 && s.gap <= 18), sl.map(s => s.gap));
ck('竖柄无宽度过渡', sl.every(s => s.trans === '0s'), sl.map(s => s.trans));
ck('轨道无位置过渡', sl.every(s => s.aT === '0s' && s.iT === '0s'));
ck('竖柄取主题角色色', sl.every(s => s.bg?.startsWith('rgb')));

const first = p.locator('[role="slider"]').first();
await first.scrollIntoViewIfNeeded(); await p.waitForTimeout(250);
const n0 = await first.getAttribute('aria-valuenow');
await first.focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
ck('键盘可改值', n0 !== await first.getAttribute('aria-valuenow'), n0 + '->' + await first.getAttribute('aria-valuenow'));
const box = await first.boundingBox(); const b0 = await first.getAttribute('aria-valuenow');
await p.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
await p.mouse.down(); await p.waitForTimeout(120);
await p.mouse.move(box.x + box.width * 0.78, box.y + box.height / 2, { steps: 8 });
await p.waitForTimeout(300); await p.mouse.up(); await p.waitForTimeout(250);
ck('拖动跟手可改值', b0 !== await first.getAttribute('aria-valuenow'), b0 + '->' + await first.getAttribute('aria-valuenow'));

const sw = p.locator('[role="switch"]').first();
const pr0 = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-primary'));
await sw.click(); await p.waitForTimeout(500);
const pr1 = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-primary'));
ck('明暗切换重算主题', pr0 !== pr1, pr0 + '->' + pr1);
for (const w of [375, 768, 1280]) {
  await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(250);
  ck(w + 'px 零溢出', await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) === 0);
}
ck('WebGL2 可用', await p.evaluate(() => !!document.createElement('canvas').getContext('webgl2')));
ck('涟漪 canvas 存在', await p.locator('canvas').count() > 20, await p.locator('canvas').count());

// ===== 涟漪扩散不被打断（AOSP ENTER 450 / EXIT 375 + exitDelay） =====
const host = p.locator('[role="button"]').filter({ has: p.locator('canvas') }).first();
await host.scrollIntoViewIfNeeded(); await p.waitForTimeout(250);
const hb = await host.boundingBox();
const cx = hb.x + hb.width / 2, cy = hb.y + hb.height / 2;
const sample = () => host.evaluate(d => {
  const c = d.querySelector('canvas'), ctx = c.getContext('2d');
  const im = ctx.getImageData(0, 0, c.width, c.height).data;
  let cnt = 0, maxR = 0; const mx = c.width / 2, my = c.height / 2;
  for (let j = 0; j < im.length; j += 4) {
    if (im[j + 3] > 3) { cnt++; const px = (j / 4) % c.width, py = Math.floor((j / 4) / c.width); maxR = Math.max(maxR, Math.hypot(px - mx, py - my)); }
  }
  return { cnt, maxR: Math.round(maxR) };
});
await p.mouse.move(cx, cy);
const t0 = Date.now();
await p.mouse.down();
await p.waitForTimeout(45);
const atRelease = await sample();
await p.mouse.up(); // 典型快速点击
const trace = [];
for (let i = 0; i < 12; i++) { await p.waitForTimeout(60); trace.push({ t: Date.now() - t0, ...await sample() }); }
const peak = Math.max(...trace.map(s => s.cnt));
const peakR = Math.max(...trace.map(s => s.maxR));
const aliveMs = trace.filter(s => s.cnt > 0).length ? trace.filter(s => s.cnt > 0).slice(-1)[0].t : 0;
ck('点击后涟漪确实渲染', peak > 0, 'peak=' + peak);
ck('快速抬起后仍继续扩散', peak > atRelease.cnt && peakR >= atRelease.maxR,
  `抬起时 ${atRelease.cnt}/${atRelease.maxR}px → 峰值 ${peak}/${peakR}px`);
ck('扩散至满幅（半径≈画布半对角）', peakR >= 40, 'peakR=' + peakR);
ck('存活覆盖 ENTER+EXIT（≥600ms）', aliveMs >= 600, 'alive=' + aliveMs + 'ms');

// ===== 开关：小球能到边、点击能打开（移动端 touchAction / click 语义） =====
const mainSw = p.locator('[role="switch"][aria-label="切换浅色或深色动态方案"]');
await mainSw.scrollIntoViewIfNeeded(); await p.waitForTimeout(250);
if (await mainSw.getAttribute('aria-checked') === 'true') { await mainSw.click(); await p.waitForTimeout(450); }
ck('开关 touchAction none', await mainSw.evaluate(e => getComputedStyle(e).touchAction) === 'none');
await mainSw.click(); await p.waitForTimeout(500);
ck('纯净点击可打开', await mainSw.getAttribute('aria-checked') === 'true');
ck('打开态小球落位 36px', await mainSw.evaluate(e => e.querySelector('span.z-30')?.style.left) === '36px');
const sbox = await mainSw.boundingBox();
const sx = sbox.x + sbox.width / 2, sy = sbox.y + sbox.height / 2;
await p.mouse.move(sx, sy); await p.mouse.down();
const dragLeft = [];
for (const dx of [10, 24, 40, 60]) { await p.mouse.move(sx + dx, sy, { steps: 3 }); dragLeft.push(await mainSw.evaluate(e => parseFloat(e.querySelector('span.z-30')?.style.left || '0'))); }
await p.mouse.up(); await p.waitForTimeout(600);
ck('拖拽越过右极点（橡皮筋过冲）', Math.max(...dragLeft) > 36, 'max=' + Math.max(...dragLeft));
ck('拖到边松手仍为打开态', await mainSw.getAttribute('aria-checked') === 'true');
await mainSw.click(); await p.waitForTimeout(500);
ck('二次点击可关闭（无重复切换）', await mainSw.getAttribute('aria-checked') === 'false');
// 全站 4 枚开关逐一可切换
let swPass = 0;
for (let i = 0; i < await p.locator('[role="switch"]').count(); i++) {
  const e = p.locator('[role="switch"]').nth(i);
  await e.scrollIntoViewIfNeeded(); await p.waitForTimeout(100);
  const before = await e.getAttribute('aria-checked');
  await e.click(); await p.waitForTimeout(400);
  if (before !== await e.getAttribute('aria-checked')) swPass++;
  await e.click(); await p.waitForTimeout(300);
}
ck('4 枚开关均可切换', swPass === 4, swPass + '/4');

let pass = 0;
for (const r of results) { console.log((r.ok ? '✓' : '✗') + ' ' + r.n + (r.detail ? '  ' + r.detail : '')); if (r.ok) pass++; }
console.log(`\n浏览器验收 ${pass}/${results.length} PASSED`);
await b.close();
if (pass !== results.length) process.exit(1);
