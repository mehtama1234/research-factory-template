// Playwright smoke test for the house-kit pages written by scripts/build_site.py (default kit).
// Run from the repo root:  python3 scripts/build_site.py && node tests/guide_smoke.playwright.js
// Needs Node with the `playwright` package and a Chromium it can launch. Serves site/ itself; no network.
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const SITE = path.resolve(__dirname, '..', 'site');
const PAGES = ['/', '/factory/', '/evidence/'];
const SIZES = [[1440, 900], [390, 844]];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain' };
let failures = 0;
const check = (ok, msg) => { if (!ok) failures++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };

const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(SITE, path.normalize(p));
  if (!f.startsWith(SITE)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
});

// smallest on-screen font size of visible text (HTML and SVG), in CSS px
const MIN_FONT = () => {
  let min = 99, where = '';
  for (const el of document.querySelectorAll('body *')) {
    if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || el.closest('.sr,[aria-hidden=true]')) continue;
    let fs = parseFloat(cs.fontSize);
    if (el instanceof SVGElement && el.getScreenCTM()) fs = fs * el.getScreenCTM().a;
    if (fs < min) { min = fs; where = el.tagName + ' "' + el.textContent.trim().slice(0, 30) + '"'; }
  }
  return { min: Math.round(min * 10) / 10, where };
};

(async () => {
  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  try {
    for (const [w, h] of SIZES) {
      for (const u of PAGES) {
        const page = await browser.newPage({ viewport: { width: w, height: h } });
        const errs = [], ext = [];
        page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
        page.on('pageerror', (e) => errs.push(e.message));
        page.on('request', (r) => !r.url().startsWith(base) && !r.url().startsWith('data:') && ext.push(r.url()));
        await page.goto(base + u);
        await page.waitForSelector('[data-state=populated]', { timeout: 10000 });
        await page.waitForTimeout(2000); // fade-in animations
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        check(sw <= w, `${w} ${u} populated, no horizontal scroll (${sw})`);
        check(errs.length === 0, `${w} ${u} 0 console errors ${errs.join(' | ')}`);
        check(ext.length === 0, `${w} ${u} no external requests ${ext.join(' ')}`);
        const f = await page.evaluate(MIN_FONT);
        check(f.min >= 13, `${w} ${u} smallest visible text ${f.min}px >= 13 (${f.where})`);
        if (u === '/' && w === 1440) {
          const fold = await page.evaluate(() => { const r = document.querySelector('#fig svg').getBoundingClientRect(), t = document.querySelector('h1').getBoundingClientRect(); return { figBottom: r.bottom, side: r.left > t.right - 1 }; });
          check(fold.figBottom <= 900 && fold.side, `hero figure above the fold beside the text (bottom ${Math.round(fold.figBottom)})`);
          check(await page.locator('#tb svg').count() === 1 && /^FIG\. 1 — .*Rust:/.test(await page.textContent('#cap')), 'title block and "FIG. 1 — … Rust:" caption drawn');
          check(await page.locator('.guide-ghost').count() > 0 && await page.locator('.ghost-val').count() + await page.locator('.legend .tm:text("— · not wired")').count() > 0, 'unknown values drawn as ghosts');
        }
        await page.close();
      }
    }
    for (const w of [360, 1920]) {
      const page = await browser.newPage({ viewport: { width: w, height: 900 } });
      for (const u of PAGES) {
        await page.goto(base + u); await page.waitForSelector('[data-state=populated]');
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        check(sw <= w, `${w} ${u} no horizontal scroll (${sw})`);
      }
      await page.close();
    }
    // loading: hold the data file, see the skeleton
    const p1 = await browser.newPage();
    let release; const gate = new Promise((r) => (release = r));
    await p1.route('**/data/guide.json', async (r) => { await gate; r.continue(); });
    await p1.goto(base + '/factory/');
    await p1.waitForSelector('[data-state=loading]');
    check(await p1.getAttribute('#main', 'aria-busy') === 'true', 'loading state shown while data/guide.json is pending');
    release(); await p1.waitForSelector('[data-state=populated]');
    check(true, 'loading resolves to populated');
    await p1.close();
    // error + retry: first fetch fails, retry succeeds
    for (const u of PAGES) {
      const p2 = await browser.newPage();
      let n = 0;
      await p2.route('**/data/guide.json', (r) => (n++ === 0 ? r.fulfill({ status: 503, body: 'down' }) : r.continue()));
      await p2.goto(base + u);
      await p2.waitForSelector('[data-state=error]');
      check(true, `${u} error state shown on 503`);
      await p2.click('#retry');
      await p2.waitForSelector('[data-state=populated]');
      check(true, `${u} retry recovers to populated`);
      await p2.close();
    }
    // empty: a data file with no stages
    for (const u of PAGES) {
      const p3 = await browser.newPage();
      const errs = []; p3.on('pageerror', (e) => errs.push(e.message));
      await p3.route('**/data/guide.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
      await p3.goto(base + u);
      await p3.waitForSelector('[data-state=empty]');
      check(errs.length === 0, `${u} empty state shown for an empty data file`);
      await p3.close();
    }
  } catch (e) { failures++; console.log('FAIL ' + e.message); }
  await browser.close(); server.close();
  console.log(failures ? `${failures} failed` : 'all house-kit smoke checks passed');
  process.exit(failures ? 1 : 0);
})();
