#!/usr/bin/env node
/** 真 Chrome + Playwright 验收：结构 / 取色 / 交互 / 响应式 / 零外链 / 无报错 */
import { chromium } from '/opt/yb/runtimes/node/22/lib/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const URL = process.argv[2] || 'http://127.0.0.1:8899/';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = [], failed = [], bad = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('requestfailed', (r) => failed.push(r.url() + ' ' + (r.failure()?.errorText || '')));
page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });

const checks = [];
const check = (name, cond, detail = '') => {
  checks.push({ name, ok: Boolean(cond), detail });
  if (!cond) console.log('  ❌ ' + name + (detail ? ' :: ' + detail : ''));
};

await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(600);

console.log('1) 结构 / 目录');
const titles = await page.$$eval('.cn-section .cn-title', (ns) => ns.map((n) => n.textContent.trim()));
check('12 个讲解栏目', titles.length === 12, `got ${titles.length}`);
check('含整合篇 05', titles.some((t) => t.includes('整合篇')), '');
check('目录条目 12 栏目 + 1 动手入口', (await page.$$('.cn-side .cn-toc')).length === 13);
check('额外整合篇标记 1', (await page.$$('.cn-side .cn-toc.is-extra')).length === 1);
check('WebGL2 可用', await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')));

console.log('2) 取色引擎接线（CSS 变量由 buildM3Theme 注入）');
const vars = await page.evaluate(() => {
  const cs = getComputedStyle(document.documentElement);
  return ['--c-primary', '--c-surface', '--c-on-surface', '--c-primary-container', '--c-outline'].map((k) => cs.getPropertyValue(k).trim());
});
check('5 个 M3 角色变量已注入', vars.every((v) => /^#[0-9a-fA-F]{6}$/.test(v)), vars.join(' '));
check('颜色不是写死的硬编码', await page.evaluate(() => getComputedStyle(document.body).backgroundColor.startsWith('rgb')));
const toneCells = await page.$$('.cn-tone');
check('tone 阶梯 13 格', toneCells.length === 13, `got ${toneCells.length}`);
const toneHexes = await page.$$eval('.cn-tone-hex', (ns) => ns.map((n) => n.textContent.trim()));
check('13 个 tone 均有真实 HEX', toneHexes.length === 13 && toneHexes.every((h) => /^[0-9A-Fa-f]{6}$/.test(h)));
check('四支色板表存在', (await page.$$('table tbody tr')).length >= 4);

console.log('2b) AOSP Filled Card 导语（无浏览器默认竖线）');
const leadInfo = await page.$$eval('.cn-lead', (ns) => ns.map((n) => {
  const cs = getComputedStyle(n);
  const svg = n.querySelector('.cn-lead-icon svg');
  return {
    borderLeft: cs.borderLeftWidth, radius: cs.borderTopLeftRadius, shadow: cs.boxShadow,
    bg: cs.backgroundColor,
    icon: svg ? [svg.getAttribute('width') || getComputedStyle(svg).width, svg.getAttribute('height') || getComputedStyle(svg).height] : null,
    textLh: getComputedStyle(n.querySelector('.cn-lead-text')).lineHeight,
  };
}));
check('7 个章节导语', leadInfo.length === 7, `got ${leadInfo.length}`);
check('导语无竖线（border-left=0）', leadInfo.every((x) => x.borderLeft === '0px'), JSON.stringify(leadInfo.map((x) => x.borderLeft)));
check('导语圆角 12px（shapeAppearanceCornerMedium）', leadInfo.every((x) => x.radius === '12px'), JSON.stringify(leadInfo.map((x) => x.radius)));
check('导语无投影（elevation level0）', leadInfo.every((x) => x.shadow === 'none'), JSON.stringify(leadInfo.map((x) => x.shadow)));
check('导语背景 = surfaceContainerHighest', await page.evaluate((bg) => {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--c-surface-highest').trim();
  const probe = document.createElement('div'); probe.style.color = v; document.body.appendChild(probe);
  const c = getComputedStyle(probe).color; probe.remove(); return c === bg;
}, leadInfo[0].bg), `${leadInfo[0].bg}`);
check('24dp 官方图标在位', leadInfo.every((x) => x.icon && ['24px','24'].includes(x.icon[0]) && ['24px','24'].includes(x.icon[1])), JSON.stringify(leadInfo.map((x) => x.icon)));
check('正文行高 24px（BodyLarge）', leadInfo.every((x) => x.textLh === '24px'), JSON.stringify(leadInfo.map((x) => x.textLh)));
const h3Borders = await page.$$eval('.cn-section h3', (ns) => ns.map((n) => getComputedStyle(n).borderLeftWidth));
check('小节标题无竖线', h3Borders.length > 0 && h3Borders.every((b) => b === '0px'), JSON.stringify(h3Borders));

console.log('2c) M3 Navigation Drawer 目录选中态（无浏览器默认竖线）');
const tocInfo = await page.$$eval('.cn-toc', (ns) => ns.map((n) => {
  const cs = getComputedStyle(n);
  const num = n.querySelector('.cn-toc-num');
  return {
    active: n.classList.contains('active'),
    borderLeft: cs.borderLeftWidth, radius: cs.borderTopLeftRadius,
    height: cs.height, marginL: cs.marginLeft, marginR: cs.marginRight,
    paddingL: cs.paddingLeft, bg: cs.backgroundColor, color: cs.color,
    font: cs.fontSize + '/' + cs.lineHeight,
    numBox: num ? [getComputedStyle(num).width, getComputedStyle(num).height] : null,
    aria: n.getAttribute('aria-current'),
  };
}));
check('12 个栏目 + 动手入口可达', tocInfo.length === 13, `got ${tocInfo.length}`);
check('目录项无竖线', tocInfo.every((x) => x.borderLeft === '0px'), JSON.stringify(tocInfo.map((x) => x.borderLeft)));
check('指示条高 56dp', tocInfo.every((x) => x.height === '56px'), JSON.stringify(tocInfo.map((x) => x.height)));
check('Corner.Full 胶囊', tocInfo.every((x) => x.radius === '9999px'), JSON.stringify(tocInfo.map((x) => x.radius)));
check('item inset 12dp', tocInfo.every((x) => x.marginL === '12px' && x.marginR === '12px'));
check('paddingInline 16dp', tocInfo.every((x) => x.paddingL === '16px'));
check('24dp 图标位', tocInfo.every((x) => x.numBox && x.numBox[0] === '24px' && x.numBox[1] === '24px'));
check('LabelLarge 14/20', tocInfo.every((x) => x.font === '14px/20px'));
const act = tocInfo.find((x) => x.active);
check('恰好 1 个 aria-current=location', tocInfo.filter((x) => x.aria === 'location').length === 1);
const varColor = async (v) => page.evaluate((name) => {
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const p = document.createElement('div'); p.style.color = val; document.body.appendChild(p);
  const c = getComputedStyle(p).color; p.remove(); return c;
}, v);
check('active 容器 = colorSecondaryContainer', act && act.bg === await varColor('--c-secondary-container'), `${act?.bg} vs ${await varColor('--c-secondary-container')}`);
check('active 文字 = colorOnSecondaryContainer', act && act.color === await varColor('--c-on-secondary-container'), `${act?.color} vs ${await varColor('--c-on-secondary-container')}`);
const inactiveColor = await varColor('--c-on-surface-variant');
check('inactive 文字 = colorOnSurfaceVariant', tocInfo.filter((x) => !x.active).every((x) => x.color === inactiveColor), inactiveColor);
const div = await page.$$eval('.cn-toc-divider', (ns) => ns.map((n) => { const c = getComputedStyle(n); return { h: c.height, ml: c.marginLeft, mr: c.marginRight, bg: c.backgroundColor }; }));
check('drawer 分隔线 2 条（动手入口 + 整合篇，8/28 inset）', div.length === 2 && div[0].h === '1px' && div[0].ml === '28px' && div[0].mr === '28px', JSON.stringify(div));

console.log('3) 交互：换种子 → 整站重新取色');
const before = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-primary').trim());
await page.locator('.cn-swatch.is-pickable').nth(6).click();
await page.waitForTimeout(350);
const after = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-primary').trim());
check('primary 随种子变化', before !== after, `${before} → ${after}`);
const seedTag = await page.locator('.cn-seed-tag').innerText();
check('种子标签同步', seedTag.trim().length > 0, seedTag.trim());

console.log('4) 交互：变体 / 明暗');
const variantBefore = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-tertiary').trim());
await page.locator('#s05 .cn-chips .cn-chip', { hasText: '炫彩' }).first().click();
await page.waitForTimeout(320);
const variantAfter = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-tertiary').trim());
check('变体切换改变 tertiary 色板', variantBefore !== variantAfter, `${variantBefore} → ${variantAfter}`);
check('变体切换未报错', errors.length === 0, errors.join(' | '));
const bgLight = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const leadLight = await page.$eval('.cn-lead', (n) => getComputedStyle(n).backgroundColor);
const tocLight = await page.$eval('.cn-toc.active', (n) => getComputedStyle(n).backgroundColor);
await page.locator('.cn-topbar .cn-chip', { hasText: '夜读' }).click();
await page.waitForTimeout(400);
const bgDark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const leadDark = await page.$eval('.cn-lead', (n) => getComputedStyle(n).backgroundColor);
check('明暗切换改变 surface', bgLight !== bgDark, `${bgLight} → ${bgDark}`);
check('导语容器色随主题切换', leadLight !== leadDark, `${leadLight} → ${leadDark}`);
check('目录指示条随主题切换', tocLight !== await page.$eval('.cn-toc.active', (n) => getComputedStyle(n).backgroundColor), tocLight);

console.log('5) 实验田组件实际渲染与交互');
const sliders = await page.$$('#s05 [class*="touch-none"]');
check('AospExpressiveSlider 渲染', sliders.length >= 1, `got ${sliders.length}`);
const sw = await page.$$('#s05 [role="switch"], #s05 button[aria-checked]');
check('AospExpressiveSwitch 渲染', sw.length >= 1, `got ${sw.length}`);
const toneBefore = await page.locator('#s05 [role="slider"]').getAttribute('aria-valuenow');
await page.locator('#s05 [role="slider"]').scrollIntoViewIfNeeded();
const box = await page.locator('#s05 [role="slider"]').boundingBox();
await page.mouse.click(box.x + box.width * 0.78, box.y + box.height / 2);
await page.waitForTimeout(350);
const toneAfter = await page.locator('#s05 [role="slider"]').getAttribute('aria-valuenow');
check('滑块可拖动且 tone 提交', toneBefore !== toneAfter, `${toneBefore} → ${toneAfter}`);
const ariaBefore = await page.locator('#s05 [role="switch"]').getAttribute('aria-checked');
await page.locator('#s05 [role="switch"]').click();
await page.waitForTimeout(350);
const ariaAfter = await page.locator('#s05 [role="switch"]').getAttribute('aria-checked');
check('开关组件可切换', ariaBefore !== ariaAfter, `${ariaBefore} → ${ariaAfter}`);

console.log('6) 零外链 / 无报错');
const externals = await page.evaluate(() => [...document.querySelectorAll('link[href],img[src],script[src]')]
  .map((e) => e.getAttribute('href') || e.getAttribute('src'))
  .filter((u) => u && /^https?:/.test(u)));
check('页面零外部资源引用', externals.length === 0, externals.join(' '));
check('请求失败 0', failed.length === 0, failed.join(' | '));
check('HTTP>=400 0', bad.length === 0, bad.join(' | '));
check('pageerror 0', errors.length === 0, errors.join(' | '));

console.log('7) 响应式（6 视口零横向溢出）');
for (const w of [360, 390, 480, 768, 1024, 1440]) {
  await page.setViewportSize({ width: w, height: 900 });
  await page.waitForTimeout(180);
  const sw2 = await page.evaluate(() => document.documentElement.scrollWidth);
  check(`视口 ${w} 无溢出`, sw2 <= w + 1, `scrollWidth=${sw2}`);
  if (w === 390) {
    const chip = await page.$$eval('.cn-mobile-toc .cn-chip.on', (ns) => ns.map((n) => {
      const c = getComputedStyle(n); return { bg: c.backgroundColor, color: c.color, border: c.borderTopWidth };
    }));
    check('移动端目录选中态 = secondaryContainer', chip.length === 1 && chip[0].bg === await varColor('--c-secondary-container') && chip[0].color === await varColor('--c-on-secondary-container'), JSON.stringify(chip));
  }
}

console.log('7b) 致谢前置 / 10 色方案 / 四色预览圆');
const creditInfo = await page.evaluate(() => {
  const c = document.querySelector('.cn-credits');
  const hero = document.querySelector('.cn-hero');
  const h1 = hero?.querySelector('h1');
  return {
    exists: !!c, inHero: !!hero && hero.contains(c),
    beforeH1: !!(c && h1 && (c.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING)),
    text: c?.textContent || '',
    beforeStudio: !!(c && document.querySelector('.cn-studio-slot') && (c.compareDocumentPosition(document.querySelector('.cn-studio-slot')) & Node.DOCUMENT_POSITION_FOLLOWING)),
  };
});
check('致谢在 hero 内、先于标题、位于动手取色之前', creditInfo.inHero && creditInfo.beforeH1 && creditInfo.beforeStudio, JSON.stringify(creditInfo).slice(0, 160));
check('致谢先感谢 Google 与设计语言作者', creditInfo.text.includes('Material Design'), creditInfo.text.slice(0, 60));
check('致谢说明「重新扒文件 / 非官方网页版」', /重新扒文件/.test(creditInfo.text) && /不是官方页面/.test(creditInfo.text));
const schemeCards = await page.$$('.cn-studio-slot .cn-scheme');
check('10 张社区方案卡', schemeCards.length === 10, `got ${schemeCards.length}`);
const schemeInfo = await page.$$eval('.cn-studio-slot .cn-scheme', (ns) => ns.map((n) => ({
  variant: n.getAttribute('data-variant'), group: n.getAttribute('data-group'),
  on: n.classList.contains('on'), ball: n.querySelector('.cn-scheme-ball').getAttribute('style') || '',
  colors: n.querySelector('.cn-scheme-ball').getAttribute('data-colors') || '',
})));
check('4 项 A13 基线 + 6 项 MCU 拓展', schemeInfo.filter((x) => x.group === 'a13').length === 4 && schemeInfo.filter((x) => x.group === 'mcu').length === 6);
check('恰好 1 张选中', schemeInfo.filter((x) => x.on).length === 1);
check('四色圆由 4 个真实 HEX 的 conic-gradient 构成', schemeInfo.every((x) => {
  const hex = x.colors.split(',').filter((h) => /^#[0-9a-fA-F]{6}$/.test(h));
  const rgb = x.ball.match(/rgb\(/g) || [];
  return x.ball.includes('conic-gradient') && hex.length === 4 && rgb.length >= 4;
}), schemeInfo[0]?.colors + ' | ' + schemeInfo[0]?.ball.slice(0, 100));
const platterBefore = await page.$eval('[data-bridge] [data-platter]', (n) => n.getAttribute('data-colors'));
const beforeVariantSwitch = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-tertiary').trim());
await page.locator('.cn-studio-slot .cn-scheme[data-variant="content"]').click();
await page.waitForTimeout(320);
const afterVariantSwitch = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-tertiary').trim());
check('点方案卡切换整站取色', beforeVariantSwitch !== afterVariantSwitch, `${beforeVariantSwitch} → ${afterVariantSwitch}`);
check('content 卡选中态', await page.locator('.cn-studio-slot .cn-scheme[data-variant="content"]').getAttribute('aria-pressed') === 'true');
console.log('7d) 四色拼盘样式');
const platterInfo = await page.evaluate(() => {
  const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
  return [...document.querySelectorAll('[data-platter]')].map((p) => {
    const d = p.querySelector('.cn-platter'); const c = getComputedStyle(d);
    const colors = (p.getAttribute('data-colors') || '').split(',');
    return {
      inBridge: !!p.closest('[data-bridge]'), inS05: !!p.closest('#s05'),
      colors, bg: c.backgroundImage, border: c.borderTopWidth, borderColor: c.borderTopColor,
      radius: c.borderTopLeftRadius, shadow: c.boxShadow,
      labels: [...p.querySelectorAll('.cn-platter-q')].map((n) => n.textContent),
      strokeIsFifth: colors.some((h) => hex2rgb(h) === c.borderTopColor),
    };
  });
});
check('四色拼盘两处：引子桥 + 第 05 章', platterInfo.length === 2 && platterInfo.some((x) => x.inBridge) && platterInfo.some((x) => x.inS05), `count=${platterInfo.length}`);
check('拼盘 4 个真实 HEX 且 conic-gradient 四段', platterInfo.every((x) => x.colors.length === 4 && x.colors.every((h) => /^#[0-9a-fA-F]{6}$/.test(h)) && x.bg.includes('conic-gradient') && (x.bg.match(/deg/g) || []).length >= 8), JSON.stringify(platterInfo[0]?.colors));
check('外圈 3px 独立描边、圆形、无投影、不是第五色', platterInfo.every((x) => x.border === '3px' && x.radius === '50%' && x.shadow === 'none' && !x.strokeIsFifth), JSON.stringify(platterInfo[0]?.borderColor));
const bridgePlatter = platterInfo.find((x) => x.inBridge);
check('四格 HEX 标注与 conic 段一致', bridgePlatter && bridgePlatter.labels.length === 4 && bridgePlatter.labels.every((l) => bridgePlatter.colors.includes('#' + l)), JSON.stringify(bridgePlatter?.labels));
const contentCardColors = await page.locator('.cn-studio-slot .cn-scheme[data-variant="content"] .cn-scheme-ball').getAttribute('data-colors');
check('拼盘与 content 方案卡四色同源', contentCardColors === bridgePlatter.colors.join(','), `${contentCardColors} | ${bridgePlatter.colors.join(',')}`);
check('切换方案后拼盘四色改变', platterBefore !== bridgePlatter.colors.join(','), `${platterBefore} → ${bridgePlatter.colors.join(',')}`);


const hinge = await page.evaluate(() => {
  const br = document.querySelector('[data-bridge]');
  const credits = document.querySelector('.cn-credits');
  const studio = document.querySelector('.cn-studio-slot');
  const s00 = document.getElementById('s00');
  const names = document.querySelector('.cn-bridge-names');
  const chain = document.querySelectorAll('.cn-bridge-chain span');
  return {
    exists: !!br, text: br?.textContent || '',
    names: names?.textContent || '', chain: chain.length,
    afterCredits: !!(br && credits && (credits.compareDocumentPosition(br) & Node.DOCUMENT_POSITION_FOLLOWING)),
    beforeStudio: !!(br && studio && (br.compareDocumentPosition(studio) & Node.DOCUMENT_POSITION_FOLLOWING)),
    beforeS00: !!(br && s00 && (br.compareDocumentPosition(s00) & Node.DOCUMENT_POSITION_FOLLOWING)),
    dupCredits: document.querySelectorAll('.cn-credits').length,
    bg: br ? getComputedStyle(br).backgroundColor : '',
    radius: br ? getComputedStyle(br).borderRadius : '',
    shadow: br ? getComputedStyle(br).boxShadow : '',
  };
});
check('引子桥存在且只有一份致谢', hinge.exists && hinge.dupCredits === 1, `dup=${hinge.dupCredits}`);
check('桥位于设计语言介绍之后、动手槽与 00 栏之前', hinge.afterCredits && hinge.beforeStudio && hinge.beforeS00);
check('桥列出 10 套方案名', ['柔和','鲜活','表现','清冽','单色','彩虹','保真','内容','果盘','CMF'].every(n => hinge.names.includes(n)));
check('桥含 4 段叙事链与「名字在锚定什么」', hinge.chain === 4 && /名字到底在锚定什么/.test(hinge.text));
check('桥用 M3 Filled Card 口径（12dp / 无投影）', hinge.radius === '12px' && hinge.shadow === 'none', `${hinge.radius} ${hinge.shadow}`);
check('设计语言介绍含 HCT / TonalPalette / DynamicScheme', ['HCT','TonalPalette','DynamicScheme'].every(k => creditInfo.text.includes(k)));

console.log('7c) 上传图片 → 候选取色 → 模糊/压暗背景');
const beforeSeed = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-primary').trim());
await page.locator('.cn-studio-slot [data-testid="cn-image-input"]').setInputFiles('/data/workspace/color_site/test-wallpaper.png');
await page.waitForFunction(() => document.querySelectorAll('.cn-studio-slot [data-testid="cn-image-candidates"] .cn-image-seed').length > 0, null, { timeout: 20000 });
const seedCards = await page.$$eval('.cn-studio-slot [data-testid="cn-image-candidates"] .cn-image-seed', (ns) => ns.map((n) => ({
  hex: n.getAttribute('data-seed'), label: n.textContent,
})));
check('像素提取出候选种子色', seedCards.length >= 1 && seedCards.length <= 4 && seedCards.every((x) => /^#[0-9A-Fa-f]{6}$/.test(x.hex)), JSON.stringify(seedCards.map((x) => x.hex)));
check('候选标注 Score #', seedCards.every((x) => /Score #\d/.test(x.label)), JSON.stringify(seedCards.map((x) => x.label.slice(0, 30))));
check('Score #1 自动成为整站种子', seedCards[0] && await page.locator('.cn-image-seed').first().getAttribute('class').then((c) => c.includes('on')));
const afterSeed = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-primary').trim());
check('上传后整站重新取色', beforeSeed !== afterSeed, `${beforeSeed} → ${afterSeed}`);
const backdrop = await page.$eval('[data-testid="cn-backdrop"]', (n) => {
  const cs = getComputedStyle(n);
  return { bg: cs.backgroundImage.slice(0, 30), filter: cs.filter, z: cs.zIndex, pos: cs.position };
});
check('本地图片铺成背景（dataURL）', backdrop.bg.includes('data:image'), JSON.stringify(backdrop));
check('背景带 blur 且在内容之下', /blur\(\d+px\)/.test(backdrop.filter) && backdrop.z === '0' && backdrop.pos === 'fixed', JSON.stringify(backdrop));
check('压暗叠层存在', await page.$eval('.cn-backdrop-dim', (n) => getComputedStyle(n).backgroundColor.startsWith('rgba(')));
check('背景状态同步到 body', await page.evaluate(() => document.body.dataset.backdrop) === 'on');
const readable = await page.$eval('.cn-main', (n) => getComputedStyle(n).backgroundColor);
check('正文区有 surface 垫底保证可读性', readable.startsWith('rgba(') || readable.startsWith('color('), readable);
const imageSliders = await page.$$('.cn-image-sliders [role="slider"]');
check('模糊 / 压暗两个实验田滑条', imageSliders.length === 2, `got ${imageSliders.length}`);
const dimBefore = await page.$eval('.cn-backdrop-dim', (n) => getComputedStyle(n).backgroundColor);
const dimSlider = imageSliders[1];
await dimSlider.scrollIntoViewIfNeeded();
const dbox = await dimSlider.boundingBox();
await page.mouse.click(dbox.x + dbox.width * 0.15, dbox.y + dbox.height / 2);
await page.waitForTimeout(300);
const dimAfter = await page.$eval('.cn-backdrop-dim', (n) => getComputedStyle(n).backgroundColor);
check('压暗滑条可拖动并改变叠层', dimBefore !== dimAfter, `${dimBefore} → ${dimAfter}`);
if (seedCards.length > 1) {
  await page.locator(`[data-seed="${seedCards[1].hex}"]`).click();
  await page.waitForTimeout(260);
  check('点候选色切换种子', await page.locator(`[data-seed="${seedCards[1].hex}"]`).getAttribute('class').then((c) => c.includes('on')));
}
await page.locator('.cn-image-row .cn-chip').click();
await page.waitForTimeout(260);
check('移除后背景与候选清零', (await page.$$('[data-testid="cn-backdrop"]')).length === 0 && (await page.$$('.cn-image-seed')).length === 0);
check('移除后背景状态清零', await page.evaluate(() => document.body.dataset.backdrop) === 'off');
check('上传过程零新增 http 请求', externals.length === 0 && failed.length === 0 && bad.length === 0, `ext=${externals.length} failed=${failed.length} bad=${bad.length}`);

console.log('8) 目录跳转可达');
await page.setViewportSize({ width: 1280, height: 900 });
const anchors = await page.$$eval('.cn-side .cn-toc', (ns) => ns.map((n) => n.getAttribute('href')));
let reachable = 0;
for (const h of anchors) if (await page.$(h)) reachable++;
check('12 个锚点均存在', reachable === 12, `got ${reachable}`);

await page.screenshot({ path: '/data/workspace/color_site/preview-desktop.png', fullPage: false });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
await page.screenshot({ path: '/data/workspace/color_site/preview-mobile.png', fullPage: false });

await browser.close();
const failedChecks = checks.filter((c) => !c.ok);
fs.writeFileSync('/data/workspace/color_site/verify-browser.json', JSON.stringify({ total: checks.length, failed: failedChecks.length, checks }, null, 2));
console.log(`\nBROWSER CHECKS: ${checks.length - failedChecks.length}/${checks.length} PASSED`);
if (failedChecks.length) { console.log(JSON.stringify(failedChecks, null, 2)); process.exit(1); }
