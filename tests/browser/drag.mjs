// Real-browser check that dragging the creature in Blurry Sighting follows the pointer.
//
// Not part of `node --test`: it needs Playwright and Chromium, which this repo does not
// install. To run it on your own computer:
//   npm install --no-save playwright && npx playwright install chromium
//   node build.mjs && node tests/browser/drag.mjs
// Screenshots go to tests/browser/out/. Exit code 0 means every check passed.
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { console.error('Playwright is not installed. Run: npm install --no-save playwright && npx playwright install chromium'); process.exit(2); }

const here = path.dirname(fileURLToPath(import.meta.url));
const page_url = pathToFileURL(path.join(here, '../../site/instruments/blurry-sighting/index.html')).href;
const out = path.join(here, 'out'); mkdirSync(out, { recursive: true });
const TOL = 4; // pixels
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failed++; };

// Where the creature's feet are on screen, from the page's own state and crop.
async function feet(page) {
  return page.evaluate(() => {
    const b = globalThis.blurrySighting, s = b.state, c = b.crop, r = document.getElementById('stage').getBoundingClientRect();
    return { x: r.left + (s.x - c.x) / c.w * r.width, y: r.top + (s.y - c.y) / c.h * r.height };
  });
}
async function ready(page) {
  await page.goto(page_url);
  await page.waitForFunction(() => document.getElementById('out').src.startsWith('blob:') && globalThis.blurrySighting?.crop, null, { timeout: 30000 });
  await page.evaluate(() => { window.__dragstarts = 0; document.addEventListener('dragstart', () => window.__dragstarts++, true); });
}
async function developed(page) {
  await page.waitForFunction(() => !document.getElementById('stage').classList.contains('dragging'), null, { timeout: 30000 });
}

const browser = await chromium.launch();
try {
  // Mouse
  {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })).newPage();
    await ready(page);
    const a = await feet(page), d = { x: 110, y: 35 };
    await page.screenshot({ path: path.join(out, 'mouse-before.png') });
    await page.mouse.move(a.x, a.y - 40); await page.mouse.down();
    await page.mouse.move(a.x + d.x / 2, a.y - 40 + d.y / 2, { steps: 8 });
    const mid = await feet(page);
    check(Math.abs(mid.x - (a.x + d.x / 2)) <= TOL && Math.abs(mid.y - (a.y + d.y / 2)) <= TOL, `mouse: creature follows mid-drag (moved ${Math.round(mid.x - a.x)},${Math.round(mid.y - a.y)} of ${d.x / 2},${d.y / 2})`);
    check(await page.evaluate(() => document.getElementById('stage').classList.contains('dragging')), 'mouse: live preview is showing during the drag');
    await page.screenshot({ path: path.join(out, 'mouse-during.png') });
    await page.mouse.move(a.x + d.x, a.y - 40 + d.y, { steps: 8 }); await page.mouse.up();
    await developed(page);
    const b = await feet(page);
    check(Math.abs(b.x - (a.x + d.x)) <= TOL && Math.abs(b.y - (a.y + d.y)) <= TOL, `mouse: creature ends where the pointer went (moved ${Math.round(b.x - a.x)},${Math.round(b.y - a.y)} of ${d.x},${d.y})`);
    check(await page.evaluate(() => window.__dragstarts) === 0, 'mouse: no native image drag started');
    await page.screenshot({ path: path.join(out, 'mouse-after.png') });
  }
  // Touch
  {
    const ctx = await browser.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const page = await ctx.newPage(); await ready(page);
    const cdp = await ctx.newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const a = await feet(page), d = { x: 60, y: 25 };
    await page.screenshot({ path: path.join(out, 'touch-before.png') });
    await touch('touchStart', a.x, a.y - 20);
    for (let i = 1; i <= 10; i++) await touch('touchMove', a.x + d.x * i / 10, a.y - 20 + d.y * i / 10);
    const mid = await feet(page);
    check(Math.abs(mid.x - (a.x + d.x)) <= TOL && Math.abs(mid.y - (a.y + d.y)) <= TOL, `touch: creature follows the finger (moved ${Math.round(mid.x - a.x)},${Math.round(mid.y - a.y)} of ${d.x},${d.y})`);
    await page.screenshot({ path: path.join(out, 'touch-during.png') });
    await touch('touchEnd'); await developed(page);
    const b = await feet(page);
    check(Math.abs(b.x - (a.x + d.x)) <= TOL && Math.abs(b.y - (a.y + d.y)) <= TOL, 'touch: creature stays where the finger let go');
    await page.screenshot({ path: path.join(out, 'touch-after.png') });
  }
} finally { await browser.close(); }
console.log(failed ? `${failed} check(s) failed` : 'all checks passed'); process.exit(failed ? 1 : 0);
