// Serves the deck on the Crackwits staging server, and keeps the ratings.
// One anonymous vote per browser, saved as DATA_DIR/votes/<voter>.json. Sending again replaces that browser's
// earlier vote, so a change of mind updates the record instead of counting twice.
// DATA_DIR must sit on a persistent volume, or votes are lost when the container is rebuilt.

import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { timingSafeEqual } from 'node:crypto';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const VOTES = join(process.env.DATA_DIR || join(ROOT, 'data'), 'votes');
// the direction ids (d1, d2, …) come from deck.json, the one per-client config file
const DIRECTIONS = JSON.parse(readFileSync(join(ROOT, 'deck.json'), 'utf8')).directions.map(d => d.id);
const PRIVATE = /^\/(api|data|node_modules|\.|server\.js|package|README)/;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

function json(res, body, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readBody(req, limit = 16 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw new Error('Too large');
    chunks.push(c);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function vote(req, res) {
  let body;
  try { body = JSON.parse(await readBody(req)); } catch { return json(res, { error: 'Invalid JSON' }, 400); }

  const voter = String(body?.voter || '');
  if (!/^[a-z0-9-]{8,64}$/i.test(voter)) return json(res, { error: 'Invalid voter id' }, 400);

  const ratings = {};
  for (const d of DIRECTIONS) {
    const r = Number(body?.ratings?.[d] ?? 0);
    if (!Number.isInteger(r) || r < 0 || r > 5) return json(res, { error: `Invalid rating for ${d}` }, 400);
    ratings[d] = r; // 0 = not rated
  }
  const favourite = DIRECTIONS.includes(body?.favourite) ? body.favourite : null;
  const comment = String(body?.comment || '').trim().slice(0, 1000);

  if (!favourite && !Object.values(ratings).some(Boolean)) return json(res, { error: 'Rate a direction or pick a favourite first' }, 400);

  const record = { ratings, favourite, comment, updatedAt: new Date().toISOString() };
  await mkdir(VOTES, { recursive: true });
  // write then rename, so a half-written file is never read back
  const file = join(VOTES, `${voter}.json`), tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(record));
  await rename(tmp, file);
  json(res, { ok: true });
}

function keyMatches(given) {
  const expected = process.env.RESULTS_KEY || '';
  if (!expected || !given) return false;
  const a = Buffer.from(given), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function results(req, res) {
  if (!keyMatches(req.headers['x-results-key'])) return json(res, { error: 'Unauthorised' }, 401);
  const names = await readdir(VOTES).catch(() => []);
  const votes = (await Promise.all(names.filter(n => n.endsWith('.json')).map(async n => {
    try { return JSON.parse(await readFile(join(VOTES, n), 'utf8')); } catch { return null; }
  }))).filter(Boolean).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  json(res, { votes });
}

async function serve(req, res) {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  if (PRIVATE.test(path)) path = '/404';
  const file = join(ROOT, normalize(path));
  try {
    if (!file.startsWith(ROOT) || !(await stat(file)).isFile()) throw 0;
    const type = TYPES[extname(file)] || 'application/octet-stream';
    const cache = type.startsWith('text/html') ? 'no-cache' : 'public, max-age=3600';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': cache });
    res.end(req.method === 'HEAD' ? undefined : await readFile(file));
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
}

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (path === '/api/vote' && req.method === 'POST') return await vote(req, res);
    if (path === '/api/results' && req.method === 'GET') return await results(req, res);
    if (path.startsWith('/api/')) return json(res, { error: 'Not found' }, 404);
    await serve(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) json(res, { error: 'Server error' }, 500);
  }
}).listen(PORT, () => console.log(`Deck on :${PORT}`));
