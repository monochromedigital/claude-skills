// Field: topographic contours. Suits off-road, outdoor, travel, land and property clients.
// data-level on each slide is the zoom: 1 on the cover, rising to about 3 on the last slide.
// data-marker reads as an altitude ("0 m" … "The summit").
// Each chapter sets a scale. On the cover you stand on the ground and the contour lines are wide and few;
// as the deck climbs, the camera pulls up and the same terrain tightens into a fine topographic map.
// Kept monochrome so the three directions own the colour. Lines near the cursor brighten, like a torch on a map.

(function () {
  const canvas = document.getElementById('field');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const INK = [247, 247, 245];   // lines on dark slides
  const PAPER = [35, 33, 34];    // lines on paper slides
  const LEVELS = 22;             // contour intervals across the height range
  const CELL = 9;                // marching-squares cell, in CSS pixels
  const BASE = 900;              // CSS pixels per terrain unit at scale 1
  let W = 0, H = 0, dpr = 1;
  let scale = 1, target = 1;
  let color = INK, targetColor = INK, colorMix = 1;
  let mouse = { x: -9999, y: -9999, a: 0 };
  let raf = 0;
  let cache = null;              // the contour drawing, rebuilt only when the scale moves

  // ---------- Height: smooth value noise, a few octaves ----------
  const perm = new Uint8Array(512);
  (function seed() {
    const p = Array.from({ length: 256 }, (_, i) => i);
    let s = 7;   // fixed seed: the same landscape on every visit
    for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  })();
  const fade = t => t * t * (3 - 2 * t);
  const rnd = (x, y) => perm[(perm[x & 255] + y) & 511] / 255;
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = fade(xf), v = fade(yf);
    const a = rnd(xi, yi), b = rnd(xi + 1, yi), c = rnd(xi, yi + 1), d = rnd(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function height(x, y) {
    let h = 0, amp = 0.55, f = 1;
    for (let o = 0; o < 4; o++) { h += amp * noise(x * f + o * 17.3, y * f - o * 9.1); amp *= 0.48; f *= 2.1; }
    return h;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    for (const c of [canvas, layer]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    cache = null;
    schedule();
  }

  // Trace every contour at the current scale into one path per weight (index lines every fifth level).
  function trace() {
    const cols = Math.ceil(W / CELL) + 1, rows = Math.ceil(H / CELL) + 1;
    const unit = BASE / scale, cx = W / 2, cy = H / 2;
    const g = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      g[j * cols + i] = height((i * CELL - cx) / unit + 40, (j * CELL - cy) / unit + 40);
    }
    const thin = new Path2D(), bold = new Path2D();
    const k = CELL * dpr;
    for (let l = 1; l < LEVELS; l++) {
      const iso = 0.12 + (l / LEVELS) * 0.76;
      const path = l % 5 === 0 ? bold : thin;
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = g[j * cols + i], b = g[j * cols + i + 1], c = g[(j + 1) * cols + i + 1], d = g[(j + 1) * cols + i];
        const m = (a > iso) | ((b > iso) << 1) | ((c > iso) << 2) | ((d > iso) << 3);
        if (m === 0 || m === 15) continue;
        const x = i * k, y = j * k;
        const top = [x + k * (iso - a) / (b - a), y], right = [x + k, y + k * (iso - b) / (c - b)];
        const bottom = [x + k * (iso - d) / (c - d), y + k], left = [x, y + k * (iso - a) / (d - a)];
        const seg = (p, q) => { path.moveTo(p[0], p[1]); path.lineTo(q[0], q[1]); };
        switch (m) {
          case 1: case 14: seg(left, top); break;
          case 2: case 13: seg(top, right); break;
          case 3: case 12: seg(left, right); break;
          case 4: case 11: seg(right, bottom); break;
          case 6: case 9: seg(top, bottom); break;
          case 7: case 8: seg(left, bottom); break;
          case 5: seg(left, top); seg(right, bottom); break;
          case 10: seg(top, right); seg(left, bottom); break;
        }
      }
    }
    return { thin, bold, scale };
  }

  function mixed() {
    return color.map((c, i) => Math.round(c + (targetColor[i] - c) * colorMix));
  }

  function stroke(c, rgb, alpha) {
    c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
    c.lineWidth = 1 * dpr; c.stroke(cache.thin);
    c.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.min(1, alpha * 1.9)})`;
    c.lineWidth = 1.3 * dpr; c.stroke(cache.bold);
  }

  function draw() {
    raf = 0;
    const ease = reduced ? 1 : 0.07;
    scale += (target - scale) * ease;
    if (Math.abs(target - scale) < 0.002) scale = target;
    if (!cache || cache.scale !== scale) cache = trace();
    colorMix = Math.min(1, colorMix + (reduced ? 1 : 0.05));
    if (colorMix >= 1) color = targetColor;
    const rgb = mixed();
    // dark lines on paper read far stronger than light lines on ink, so paper gets a lighter touch
    const paperness = (targetColor === PAPER ? colorMix : 1 - colorMix);
    const baseAlpha = 0.06 - 0.024 * paperness;
    const glowAlpha = 0.34 - 0.18 * paperness;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    stroke(ctx, rgb, baseAlpha);

    // soft fade toward the left edge, where the copy sits
    const edge = ctx.createLinearGradient(0, 0, canvas.width, 0);
    edge.addColorStop(0, 'rgba(0,0,0,1)'); edge.addColorStop(0.45, 'rgba(0,0,0,0.35)'); edge.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = edge;
    ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalCompositeOperation = 'source-over';

    // cursor torch: a brighter copy of the contours, masked to a soft circle
    mouse.a += ((mouse.x > -999 ? 1 : 0) - mouse.a) * 0.12;
    if (mouse.a > 0.01) {
      const r = 260 * dpr, mx = mouse.x * dpr, my = mouse.y * dpr;
      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, layer.width, layer.height);
      stroke(lctx, rgb, glowAlpha);
      const g = lctx.createRadialGradient(mx, my, 0, mx, my, r);
      g.addColorStop(0, `rgba(0,0,0,${mouse.a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.globalCompositeOperation = 'destination-in'; lctx.fillStyle = g;
      lctx.fillRect(0, 0, layer.width, layer.height);
      lctx.globalCompositeOperation = 'destination-out'; lctx.fillStyle = edge;
      lctx.fillRect(0, 0, layer.width, layer.height);
      ctx.drawImage(layer, 0, 0);
    }

    if (scale !== target || colorMix < 1 || (mouse.a > 0.01 && mouse.a < 0.99)) schedule();
  }

  function schedule() { if (!raf) raf = requestAnimationFrame(draw); }

  addEventListener('resize', resize);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; schedule(); } });
  document.addEventListener('mouseout', e => { if (!e.relatedTarget) { mouse.x = mouse.y = -9999; schedule(); } });

  window.Field = {
    set(s, theme) {
      target = s;
      const next = theme === 'paper' ? PAPER : INK;
      if (next !== targetColor) { color = mixed(); targetColor = next; colorMix = 0; }
      schedule();
    }
  };
  resize();
})();
