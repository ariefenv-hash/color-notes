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
p.on('pageerror', e => errs.push(String(e)));
p.on('requestfailed', r => fails.push(r.url().slice(0, 100)));
p.on('response', r => { if (r.status() >= 400) http.push(r.status() + ' ' + r.url().slice(0, 100)); });
p.on('request', r => { const u = r.url(); if (!u.startsWith(URL_ARG)) ext.push(u.slice(0, 100)); });

await p.goto(URL_ARG, { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(1400);
const text = await p.evaluate(() => document.body.innerText);
ck('页面渲染', (await p.locator('h1').count()) > 0, await p.title());
ck('零 pageerror', errs.length === 0, errs.slice(0, 3));
ck('零请求失败', fails.length === 0, fails.slice(0, 3));
ck('零 HTTP>=400', http.length === 0, http.slice(0, 3));
ck('零外部请求', ext.length === 0, ext.slice(0, 3));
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

let pass = 0;
for (const r of results) { console.log((r.ok ? '✓' : '✗') + ' ' + r.n + (r.detail ? '  ' + r.detail : '')); if (r.ok) pass++; }
console.log(`\n浏览器验收 ${pass}/${results.length} PASSED`);
await b.close();
if (pass !== results.length) process.exit(1);
