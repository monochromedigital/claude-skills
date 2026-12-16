// Field: an LED pixel grid. Suits screens, technology, lighting and display clients.
// data-level on each slide is the pixel pitch in CSS px: about 260 on the cover, falling to about 7 at the end.
// data-marker reads as a viewing distance ("10 cm" … "The skyline").
// Each chapter sets a pixel pitch. Up close (cover) you see three sub-pixel bars per pixel; as the deck
// steps back, the grid tightens into a fine dot screen. Kept monochrome so the four directions own the colour.
// The cursor lights the pixels beneath it, the way a hand lights a screen up close.

(function () {
  const canvas = document.getElementById('field');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const INK = [247, 247, 245];   // dots on dark slides
  const PAPER = [35, 33, 34];    // dots on paper slides
  let W = 0, H = 0, dpr = 1;
  let pitch = 260, target = 260;
  let color = INK, targetColor = INK, colorMix = 1;
  let mouse = { x: -9999, y: -9999, a: 0 };
  let raf = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    for (const c of [canvas, layer]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    schedule();
  }

  // One tile of the grid, at the current pitch, in device pixels.
  function tile(p, rgb, alpha) {
    const s = Math.max(4, Math.round(p * dpr));
    const t = document.createElement('canvas');
    t.width = t.height = s;
    const g = t.getContext('2d');
    g.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
    if (p >= 30) {
      // red / green / blue emitters, drawn as three bars
      const bw = s * 0.17, bh = s * 0.62, gap = s * 0.06, x0 = (s - (bw * 3 + gap * 2)) / 2, y0 = (s - bh) / 2;
      for (let i = 0; i < 3; i++) g.fillRect(x0 + i * (bw + gap), y0, bw, bh);
    } else {
      const d = Math.max(1, s * 0.42);
      g.fillRect((s - d) / 2, (s - d) / 2, d, d);
    }
    return t;
  }

  function mixed() {
    return color.map((c, i) => Math.round(c + (targetColor[i] - c) * colorMix));
  }

  function draw() {
    raf = 0;
    const ease = reduced ? 1 : 0.085;
    pitch += (target - pitch) * ease;
    if (Math.abs(target - pitch) < 0.05) pitch = target;
    colorMix = Math.min(1, colorMix + (reduced ? 1 : 0.05));
    if (colorMix >= 1) color = targetColor;
    const rgb = mixed();
    // dark dots on paper read far stronger than light dots on ink, so paper gets a much lighter touch
    const paperness = (targetColor === PAPER ? colorMix : 1 - colorMix);
    const baseAlpha = 0.06 - 0.025 * paperness;
    const glowAlpha = 0.24 - 0.15 * paperness;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // grid centred on the screen so the zoom reads as a camera pulling back
    const s = Math.max(4, Math.round(pitch * dpr));
    const ox = Math.round(canvas.width / 2) % s, oy = Math.round(canvas.height / 2) % s;
    const base = ctx.createPattern(tile(pitch, rgb, baseAlpha), 'repeat');
    ctx.save(); ctx.translate(ox - s / 2, oy - s / 2); ctx.fillStyle = base;
    ctx.fillRect(-s, -s, canvas.width + s * 2, canvas.height + s * 2); ctx.restore();

    // soft fade toward the left edge, where the copy sits
    const fade = ctx.createLinearGradient(0, 0, canvas.width, 0);
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.45, 'rgba(0,0,0,0.35)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = fade;
    ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalCompositeOperation = 'source-over';

    // cursor glow: a brighter copy of the grid, masked to a soft circle
    mouse.a += ((mouse.x > -999 ? 1 : 0) - mouse.a) * 0.12;
    if (mouse.a > 0.01) {
      const r = 240 * dpr, mx = mouse.x * dpr, my = mouse.y * dpr;
      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.clearRect(0, 0, layer.width, layer.height);
      lctx.globalCompositeOperation = 'source-over';
      lctx.save(); lctx.translate(ox - s / 2, oy - s / 2);
      lctx.fillStyle = lctx.createPattern(tile(pitch, rgb, glowAlpha), 'repeat');
      lctx.fillRect(-s, -s, layer.width + s * 2, layer.height + s * 2); lctx.restore();
      const g = lctx.createRadialGradient(mx, my, 0, mx, my, r);
      g.addColorStop(0, `rgba(0,0,0,${mouse.a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.globalCompositeOperation = 'destination-in'; lctx.fillStyle = g;
      lctx.fillRect(0, 0, layer.width, layer.height);
      // keep the glow faint over the copy, the same way the base grid fades
      lctx.globalCompositeOperation = 'destination-out'; lctx.fillStyle = fade;
      lctx.fillRect(0, 0, layer.width, layer.height);
      ctx.drawImage(layer, 0, 0);
    }

    if (pitch !== target || colorMix < 1 || (mouse.a > 0.01 && mouse.a < 0.99)) schedule();
  }

  function schedule() { if (!raf) raf = requestAnimationFrame(draw); }

  addEventListener('resize', resize);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; schedule(); } });
  document.addEventListener('mouseout', e => { if (!e.relatedTarget) { mouse.x = mouse.y = -9999; schedule(); } });

  window.Field = {
    set(p, theme) {
      target = p;
      const next = theme === 'paper' ? PAPER : INK;
      if (next !== targetColor) { color = mixed(); targetColor = next; colorMix = 0; }
      schedule();
    }
  };
  resize();
})();
