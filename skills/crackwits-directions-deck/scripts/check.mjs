// Usage: node check.mjs <deck-url> <outDir>
// Steps through every slide at 1600×1000 and saves NN-<slide id>.jpg, plus a full-page phone capture (m-full.jpg).
// Prints any page errors and leftover {{PLACEHOLDERS}}; both should be empty before the deck is shared.
import { chromium } from 'playwright';

const [url, out] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message));
p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(url.replace(/#.*$/, '') + '#cover');
await p.waitForTimeout(4500);
const ids = await p.evaluate(() => [...document.querySelectorAll('.slide')].map(s => s.id));
for (const [i, id] of ids.entries()) {
  if (i) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1900); }
  await p.mouse.move(1150, 450);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/${String(i).padStart(2, '0')}-${id}.jpg`, type: 'jpeg', quality: 70 });
}
const left = await p.evaluate(() => [...new Set(document.documentElement.outerHTML.match(/{{[A-Z0-9_]+}}/g) || [])]);
const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
await m.goto(url); await m.waitForTimeout(4000);
await m.screenshot({ path: `${out}/m-full.jpg`, fullPage: true, type: 'jpeg', quality: 50 });
console.log('slides:', ids.length);
console.log('errors:', errs);
console.log('placeholders left:', left);
await b.close();
