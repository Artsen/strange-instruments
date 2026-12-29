// Colossal Claude: the picture. A grid of characters shows black water and lit fog.
// The ripples are a real wave simulation (the one from Touch Grass, moved out to sea),
// one sheet of it for the horn and one for him, so you can see where he is before
// you can see him.
export function createSea(canvas, C, hash) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const GLYPHS = [' ', '.', "'", ':', '-', '~', '=', '+', '*', 'x', '%', '#', '@'], LV = 26, HUES = 4;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = x => x * x * (3 - 2 * x);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const ramp = (stops, t) => { const x = clamp(t, 0, 1) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(x)), a = rgb(stops[k]), b = rgb(stops[k + 1]); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * (x - k)))})`; };
  // Background and ink for each hue: fog and water, the horn, him, his hide.
  const BG = [[C.s950, C.s925, C.s850, C.s800, C.s700, C.s600], [C.s950, C.s925, C.a950, C.a700, C.a400], [C.s950, C.s925, C.t700, C.t700, C.t400], [C.s950, C.s950, C.s925, C.s850, C.s700]];
  const FG = [[C.s850, C.s700, C.s600, C.s500, C.s400, C.s300, C.s100], [C.a700, C.a400, C.a400, C.a100, C.a100], [C.t700, C.t400, C.t400, C.white, C.white], [C.s850, C.s600, C.s400, C.s100]];

  let W = 0, H = 0, D = 1, cols = 0, rows = 0, cw = 6, ch = 9, atlas = null, shown = null, hy = 0, body = null, bctx = null, t = 0;
  const NX = 76, NZ = 84, CELL = 0.1, X0 = -3.8, Z0 = 0.8, N = NX * NZ;
  const mine = { h: new Float32Array(N), v: new Float32Array(N) }, his = { h: new Float32Array(N), v: new Float32Array(N) }, keep = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = i % NX, z = Math.floor(i / NX), e = Math.min(x, NX - 1 - x, z, NZ - 1 - z); keep[i] = e < 9 ? 0.82 + 0.02 * e : 1; }
  let toX = null, toZ = null, fogAt = null;

  function place(w, h, dpr) {
    W = w; H = h; D = dpr; const want = Math.max(6, Math.sqrt(w * h / 7600 / 1.5)); cw = w / Math.round(w / want); ch = cw * 1.5; cols = Math.round(w / cw); rows = Math.ceil(h / ch);
    canvas.width = Math.round(w * D); canvas.height = Math.round(h * D); shown = new Int16Array(cols * rows).fill(-1); hy = Math.round(rows * 0.4);
    const pw = Math.ceil(cw * D) + 1, ph = Math.ceil(ch * D) + 1; atlas = document.createElement('canvas'); atlas.width = pw * LV; atlas.height = ph * HUES; atlas.pw = pw; atlas.ph = ph;
    const a = atlas.getContext('2d'); a.textAlign = 'center'; a.textBaseline = 'middle'; a.font = `700 ${ch * D * 0.92}px ui-monospace,Menlo,Consolas,"DejaVu Sans Mono",monospace`;
    for (let u = 0; u < HUES; u++) for (let k = 0; k < LV; k++) { const q = k / (LV - 1); a.save(); a.beginPath(); a.rect(k * pw, u * ph, pw, ph); a.clip(); a.fillStyle = ramp(BG[u], q); a.fillRect(k * pw, u * ph, pw, ph); a.fillStyle = ramp(FG[u], q); a.fillText(GLYPHS[Math.min(GLYPHS.length - 1, Math.floor(q * GLYPHS.length))], (k + 0.5) * pw, (u + 0.52) * ph); a.restore(); }
    body = document.createElement('canvas'); body.width = cols; body.height = rows; bctx = body.getContext('2d', { willReadFrequently: true });
    const n = cols * rows; toX = new Float32Array(n); toZ = new Float32Array(n); fogAt = new Float32Array(rows);
    for (let r = 0; r < rows; r++) { const s = (r - hy + 0.5) / (rows - hy), z = s > 0 ? 1.12 / (s + 0.04) : 99; fogAt[r] = s > 0 ? 1 - Math.exp(-Math.max(0, z - 1) * 0.2) : 1; for (let c = 0; c < cols; c++) { toZ[r * cols + c] = z; toX[r * cols + c] = ((c + 0.5) / cols - 0.5) * z * lens(); } }
  }
  const lens = () => clamp(W / H * 1.05, 0.8, 1.9);
  // World to grid: which row the waterline sits on, which column, and how big a unit is.
  const spot = (x, z) => ({ y: hy + (1.12 / z - 0.04) * (rows - hy), x: (x / (z * lens()) + 0.5) * cols, u: rows * 0.75 / z });

  function poke(f, x, z, amp, size = 0.13) {
    const gx = (x - X0) / CELL, gz = (z - Z0) / CELL, r = Math.ceil(size / CELL * 2);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = Math.round(gx) + i, b = Math.round(gz) + j; if (a < 1 || b < 1 || a >= NX - 1 || b >= NZ - 1) continue; const d = ((a - gx) ** 2 + (b - gz) ** 2) * CELL * CELL / (size * size); f.h[b * NX + a] += amp * Math.exp(-d * 1.6); }
  }
  function wave(f, dt) {
    const { h, v } = f, k = (1.9 / CELL) ** 2 * dt, still = Math.exp(-0.42 * dt);
    for (let z = 1; z < NZ - 1; z++) for (let i = z * NX + 1, e = i + NX - 2; i < e; i++) v[i] = (v[i] + (h[i - 1] + h[i + 1] + h[i - NX] + h[i + NX] - 4 * h[i]) * k) * still;
    for (let i = 0; i < N; i++) { h[i] = (h[i] + v[i] * dt) * keep[i]; v[i] *= keep[i]; }
  }
  const at = (f, x, z) => { const gx = clamp((x - X0) / CELL, 0, NX - 1.01), gz = clamp((z - Z0) / CELL, 0, NZ - 1.01), i = Math.floor(gx), j = Math.floor(gz), a = gx - i, b = gz - j, k = j * NX + i, h = f.h; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + NX] * (1 - a) + h[k + NX + 1] * a) * b; };
  // Smooth drifting noise for fog and swell.
  const nz = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; };

  // ---- him ----
  // Drawn small into a picture one pixel per character. Red is how lit his hide is,
  // green is anything that glows, alpha is where he blocks the fog.
  // m: { x, z, rise, hump, open, lift, look, sway }
  function draw(m) {
    bctx.clearRect(0, 0, cols, rows); if (m.rise < 0.01 && m.hump < 0.01) return;
    const p = spot(m.x, m.z), u = p.u, f = (m.look < 0 ? -1 : 1) * Math.max(0.2, Math.abs(m.look)), c = bctx, ax = 1.5; // a character is taller than it is wide
    c.save(); c.beginPath(); c.rect(0, 0, cols, Math.max(0, p.y + 0.6)); c.clip(); c.translate(p.x, p.y); c.scale(ax, 1); c.lineCap = 'round'; c.lineJoin = 'round';
    const hide = (l, a = 1) => `rgba(${Math.round(255 * l)},0,0,${a})`;
    // Humps trail away behind him.
    for (let i = 3; i >= 1; i--) { const up = m.hump * (0.34 - i * 0.07) * (0.75 + 0.25 * Math.sin(t * 0.9 - i * 1.1)); c.fillStyle = hide(0.16); c.beginPath(); c.ellipse(-f * u * (0.12 + i * 0.36), u * 0.05, u * 0.23, Math.max(0.01, u * up), 0, 0, 7); c.fill(); c.strokeStyle = hide(0.5); c.lineWidth = Math.max(0.5, u * 0.02); c.beginPath(); c.ellipse(-f * u * (0.12 + i * 0.36), u * 0.05, u * 0.21, Math.max(0.01, u * up * 0.94), 0, Math.PI * 1.15, Math.PI * 1.6); c.stroke(); }
    if (m.rise > 0.01) {
      const lift = 0.1 * m.lift, down = (1 - m.rise) * 1.35 * u, sw = m.sway * 0.09, T = 26;
      c.translate(0, down);
      // The neck: a heavy S with the head carried forward.
      const P = q => { const y = q * (0.98 + lift), b = Math.sin(q * Math.PI * 1.15 + 0.2) * 0.13; return [f * u * (-0.05 - b + q * q * 0.2) + u * sw * q * q, -u * y]; };
      const R = q => u * (0.155 - 0.085 * Math.pow(q, 0.7) + 0.02 * Math.max(0, q - 0.85));
      for (let k = 0; k <= T; k++) { const q = k / T, [x, y] = P(q); c.fillStyle = hide(0.14 + 0.05 * q); c.beginPath(); c.arc(x, y, R(q), 0, 7); c.fill(); }
      // Wet light down the front, and a ragged mane down the back.
      for (let k = 1; k <= T; k++) { const [x, y] = P(k / T), [x0, y0] = P((k - 1) / T), r = R(k / T); c.strokeStyle = hide(0.5 + 0.2 * Math.sin(k * 1.9 + t * 0.6)); c.lineWidth = Math.max(0.45, u * 0.02); c.beginPath(); c.moveTo(x0 + f * r * 0.62, y0); c.lineTo(x + f * r * 0.62, y); c.stroke(); if (k > 6) { c.strokeStyle = hide(0.1); c.lineWidth = Math.max(0.6, u * 0.03); c.beginPath(); c.moveTo(x - f * r * 0.7, y); c.lineTo(x - f * (r + u * (0.045 + 0.02 * Math.sin(k * 2.7))), y + u * 0.06); c.stroke(); } }
      // The head: long like a horse's. It tips back to sing.
      const [hx, h0] = P(1); c.translate(hx, h0 - u * 0.02); c.scale(f, 1); c.rotate(0.2 - m.open * 0.62 - lift * 1.5);
      const jaw = m.open * 0.62;
      c.save(); c.translate(u * 0.02, u * 0.05); c.rotate(jaw); c.fillStyle = hide(0.13); c.beginPath(); c.moveTo(-u * 0.05, -u * 0.05); c.lineTo(u * 0.31, -u * 0.012); c.quadraticCurveTo(u * 0.36, u * 0.03, u * 0.28, u * 0.045); c.lineTo(u * 0.02, u * 0.06); c.closePath(); c.fill(); c.restore();
      if (m.open > 0.12) { c.fillStyle = `rgba(0,${Math.round(150 * m.open)},0,1)`; c.beginPath(); c.moveTo(u * 0.05, u * 0.035); c.lineTo(u * 0.3, u * 0.02); c.lineTo(u * 0.05 + Math.cos(jaw) * u * 0.24, u * 0.03 + Math.sin(jaw) * u * 0.24); c.closePath(); c.fill(); }
      c.fillStyle = hide(0.2); c.beginPath(); c.moveTo(-u * 0.12, u * 0.06); c.quadraticCurveTo(-u * 0.13, -u * 0.12, u * 0.02, -u * 0.125); c.quadraticCurveTo(u * 0.17, -u * 0.1, u * 0.33, -u * 0.05); c.quadraticCurveTo(u * 0.41, -u * 0.02, u * 0.37, u * 0.035); c.quadraticCurveTo(u * 0.2, u * 0.06, u * 0.02, u * 0.08); c.closePath(); c.fill();
      c.strokeStyle = hide(0.66); c.lineWidth = Math.max(0.5, u * 0.022); c.beginPath(); c.moveTo(-u * 0.03, -u * 0.112); c.quadraticCurveTo(u * 0.16, -u * 0.09, u * 0.33, -u * 0.04); c.stroke();
      for (const e of [-0.075, -0.02]) { c.fillStyle = hide(0.22); c.beginPath(); c.moveTo(u * (e - 0.025), -u * 0.09); c.lineTo(u * (e - 0.035), -u * (0.2 + 0.02 * m.lift)); c.lineTo(u * (e + 0.035), -u * 0.1); c.closePath(); c.fill(); }
      const er = Math.max(0.5, u * 0.027), blink = (t % 6.3) < 0.14 ? 0.15 : 1; c.fillStyle = 'rgba(0,255,0,1)'; c.beginPath(); c.ellipse(u * 0.075, -u * 0.045, er, er * blink, 0, 0, 7); c.fill();
      if (u > 26) { c.fillStyle = hide(0); c.beginPath(); c.arc(u * 0.33, -u * 0.012, u * 0.011, 0, 7); c.fill(); }
    }
    c.restore();
  }

  // ---- a frame ----
  let owed = 0;
  // s: { lamp 0..1, drift, him: {...}, vis 0..1, horn: {on, f, p}, sing: {on, f} }
  function frame(dt, s) {
    t += dt; owed = Math.min(0.06, owed + dt);
    while (owed >= 1 / 60) {
      owed -= 1 / 60; const w = t - owed;
      if (s.horn.on) poke(mine, 0, 1.15, Math.sin(w * Math.PI * 2 * (2.1 + s.horn.f * 1.5)) * (0.1 + 0.1 * s.horn.p));
      if (s.sing.on) poke(his, s.him.x, s.him.z, Math.sin(w * Math.PI * 2 * (2.1 + s.sing.f * 1.5)) * (0.13 + 0.02 * s.him.z), 0.13 + 0.012 * s.him.z);
      wave(mine, 1 / 60); wave(his, 1 / 60);
    }
    draw(s.him); const px = bctx.getImageData(0, 0, cols, rows).data, L = s.lamp, dr = s.drift, vis = s.vis, pw = atlas.pw, ph = atlas.ph;
    for (let r = 0, k = 0; r < rows; r++) {
      const up = r < hy, z = toZ[r * cols], fog = fogAt[r], edge = 1 - Math.abs(r - hy) / rows;
      const y0 = Math.round(r * ch * D), y1 = Math.round((r + 1) * ch * D);
      for (let c = 0; c < cols; c++, k++) {
        // Fog: thick at the waterline, brightest straight out in front of the lamp.
        const side = Math.abs(c / cols - 0.5) * 2, n = nz(c * cw / 74 + dr * 0.32, r * ch / 46 - dr * 0.07, 3) * 0.65 + nz(c * cw / 27 - dr * 0.2, r * ch / 19, 5) * 0.35;
        const mist = (0.14 + 0.62 * n) * (0.35 + 0.65 * edge * edge) * (0.3 + 0.7 * L) * (1.18 - 0.5 * side * side) * (up ? 1.25 : 1);
        let l = mist, hue = 0;
        if (!up) {
          const x = toX[k], a = at(mine, x, z), b = at(his, x, z), a1 = at(mine, x, z + 0.12), b1 = at(his, x, z + 0.12);
          const roll = Math.sin(z * 5.2 + x * 0.9 - t * 0.9) * 0.5 + nz(x * 2.4 + t * 0.12, z * 6 - t * 0.35, 9) - 0.5;
          const am = (a - a1) * 5 + a * 1.6, bm = (b - b1) * 5 + b * 1.6, base = 0.1 + 0.1 * roll + (0.05 + 0.1 * L) * (1 - side * 0.6);
          l = base * (1 - fog) + mist * fog; const A = Math.abs(am) * (1 - fog * 0.55), B = Math.abs(bm) * (1 - fog * 0.4);
          if (A > 0.07 || B > 0.07) { const m = A > B ? am : bm, q = 1 - Math.exp(-Math.max(A, B) * 1.25); if (m > 0) { hue = A > B ? 1 : 2; l = Math.max(l * 0.6, 0.1 + q * 0.86); } else l *= 1 - 0.85 * q; }
        }
        const o = k * 4, cov = px[o + 3] / 255;
        if (cov > 0.2) {
          const glow = px[o + 1] / 255, lit = px[o] / 255 / Math.max(cov, 0.4);
          if (glow > 0.3) { hue = 2; l = clamp(0.35 + glow * 0.65, 0, 1) * (0.55 + 0.45 * vis); }
          else { const skin = (lit * 1.15 + (lit < 0.3 ? (hash(c, r, 7) - 0.45) * 0.2 * vis * vis : 0)) * (0.35 + 0.75 * L), q = cov * vis; l = l * (1 - q) + skin * q; hue = q > 0.45 ? 3 : 0; }
        }
        // A little per-character grain, fixed in place so nothing crawls.
        const v = clamp(Math.round((l + (hash(c, r, 1) - 0.5) * 0.05) * (LV - 1)), 0, LV - 1) + hue * LV;
        if (v === shown[k]) continue; shown[k] = v;
        const x0 = Math.round(c * cw * D), x1 = Math.round((c + 1) * cw * D);
        ctx.drawImage(atlas, (v % LV) * pw, hue * ph, pw, ph, x0, y0, x1 - x0, y1 - y0);
      }
    }
  }
  function calm() { for (const f of [mine, his]) { f.h.fill(0); f.v.fill(0); } }
  return { place, frame, poke: (x, z, a, s) => poke(his, x, z, a, s), calm, spot, get size() { return { cols, rows, hy, cw, ch }; } };
}
