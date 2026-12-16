// Usage: node shoot.mjs <outDir> d1=<url> d2=<url> …
// Captures each direction the way the deck shows it: six desktop screens (1920×1200) spread down the page,
// and two mobile screens (390×844 at 2×, saved 780×1688). Files: dN-desktop-1..6.jpg, dN-mobile-1..2.jpg.
// Scrolls in small steps and waits, so scroll-driven scenes and lazy media have played before each shot.
// Needs playwright installed beside this file (see SKILL.md, "Screenshots").
import { chromium } from 'playwright';

const [out, ...pairs] = process.argv.slice(2);
const SITES = pairs.map(p => p.split(/=(.+)/).slice(0, 2));
if (!out || !SITES.length || SITES.some(([id, url]) => !/^d\d+$/.test(id) || !url)) {
  console.error('Usage: node shoot.mjs <outDir> d1=<url> d2=<url> …'); process.exit(1);
}
const wait = ms => new Promise(r => setTimeout(r, ms));

async function walk(page, prefix, count) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await wait(6000);   // let intros, preloaders and hero video settle
  const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let i = 0; i < count; i++) {
    const y = Math.round((h * i) / Math.max(count - 1, 1) * 0.92);
    const from = await page.evaluate(() => scrollY);
    for (let s = 1; s <= 12; s++) {
      await page.evaluate(v => scrollTo(0, v), from + ((y - from) * s) / 12);
      await wait(120);
    }
    await wait(2500);
    await page.screenshot({ path: `${out}/${prefix}-${i + 1}.jpg`, type: 'jpeg', quality: 86 });
  }
  return h;
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
for (const [id, url] of SITES) {
  const d = await browser.newPage({ viewport: { width: 1920, height: 1200 } });
  await d.goto(url, { timeout: 90000 });
  console.log(id, url, 'page height', await walk(d, `${id}-desktop`, 6));
  await d.close();
  const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await m.goto(url, { timeout: 90000 });
  await walk(m, `${id}-mobile`, 2);
  await m.close();
}
await browser.close();
