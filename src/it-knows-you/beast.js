// Draws the thing: a woodcut animal made of tapered gouge marks around one big eye.
// Flat colours only. The body is cut once per floor; only eyes, jaw and hands move.
// `rng` is lib/random's seeded generator, `C` the palette (colour strings).

export function createBeast(back, front, C, rng) {
  const g = back.getContext('2d'), f = front.getContext('2d');
  let W = 0, H = 0, D = 1, box = { x: 0, y: 0, w: 0, h: 0 }, look = { seed: 1, floor: 1, teethOut: 0 };
  let body = null, handArt = null, eyes = [], cx = 0, cy = 0, er = 50;
  const st = { p: 0.5, open: 0.12, dil: 0.4, lid: 1, gx: 0, gy: 0, tx: 0, ty: 0, blink: 0, nextBlink: 2, nextLook: 1, hurt: 0, cut: 0, cutP: 0, snap: 0, dead: 0, lean: null, hidden: false };
  const slams = [], bits = [], claws = [];
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

  // One gouge mark: starts at a point, swells, ends at a point.
  function cut(c, x, y, a, len, w, bend = 0) {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, nx = -Math.sin(a), ny = Math.cos(a);
    const mx = (x + x2) / 2 + nx * bend, my = (y + y2) / 2 + ny * bend;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx + nx * w, my + ny * w, x2, y2); c.quadraticCurveTo(mx - nx * w, my - ny * w, x, y); c.fill();
  }

  function antler(c, r, x, y, a, len, w, depth) {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, nx = -Math.sin(a), ny = Math.cos(a);
    c.fillStyle = C.s500; c.beginPath(); c.moveTo(x + nx * w, y + ny * w); c.lineTo(x2 + nx * w * 0.55, y2 + ny * w * 0.55); c.lineTo(x2 - nx * w * 0.55, y2 - ny * w * 0.55); c.lineTo(x - nx * w, y - ny * w); c.fill();
    c.fillStyle = C.s300;
    for (let i = 0; i < len / 7; i++) { const t = i * 7 / len; cut(c, mix(x, x2, t) - nx * w * 0.8, mix(y, y2, t) - ny * w * 0.8, a + 0.35, 9, 0.9); }
    if (depth < 1 || len < 8) { c.fillStyle = C.s300; cut(c, x2 - Math.cos(a) * 3, y2 - Math.sin(a) * 3, a, len * 0.8, w * 0.7); return; }
    antler(c, r, x2, y2, a - 0.28 - r() * 0.3, len * (0.68 + r() * 0.14), w * 0.62, depth - 1);
    antler(c, r, x2, y2, a + 0.3 + r() * 0.35, len * (0.55 + r() * 0.2), w * 0.58, depth - 1);
  }

  function carve() {
    body = document.createElement('canvas'); body.width = Math.ceil(W * D); body.height = Math.ceil(H * D);
    const c = body.getContext('2d'); c.scale(D, D);
    const r = rng(look.seed * 31 + 7), kind = look.seed % 4, n = look.floor, grow = Math.min(1, n / 14);
    // Faint cut marks in the dark behind it, thinning toward the edges.
    c.fillStyle = C.s850;
    for (let i = 0; i < 260; i++) { const a = r() * TAU, d = er * (2.6 + r() * 5); cut(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, a, 18 + r() * 46, 1.1); }
    // What grows from its head.
    if (kind === 0 || kind === 3) for (const s of [-1, 1]) {
      const a = -Math.PI / 2 + s * (0.42 + r() * 0.12), R = er * 1.75;
      antler(c, rng(look.seed + 3), cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9, a + s * 0.12, er * (0.62 + 0.3 * grow), er * 0.13, n > 8 ? 4 : n > 3 ? 3 : 2);
    }
    if (kind === 1) for (let i = 0; i < 13 + Math.min(14, n); i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.1, L = er * (0.9 + r() * (0.8 + grow)); c.fillStyle = i % 3 ? C.s500 : C.s300;
      cut(c, cx + Math.cos(a) * er * 1.6, cy + Math.sin(a) * er * 1.6, a + (r() - 0.5) * 0.2, L, er * 0.075, (r() - 0.5) * er * 0.4);
    }
    if (kind === 2 || kind === 3) for (const s of [-1, 1]) {
      const a = -Math.PI / 2 + s * 0.86, bx = cx + Math.cos(a) * er * 1.7, by = cy + Math.sin(a) * er * 1.7;
      c.fillStyle = C.s700; cut(c, bx, by, a - s * 0.18, er * (1.5 + grow * 0.5), er * 0.42, s * er * 0.1); c.fillStyle = C.d950; cut(c, bx, by, a - s * 0.18, er * (1.2 + grow * 0.4), er * 0.2, s * er * 0.1);
      c.fillStyle = C.s400; for (let i = 0; i < 9; i++) cut(c, bx + (r() - 0.5) * er * 0.5, by + (r() - 0.5) * er * 0.3, a - s * 0.18 + (r() - 0.5) * 0.3, er * (0.6 + r() * 0.8), 1.4);
    }
    // Shoulders and hide, cut in rings from the outside in so nearer tufts overlap farther ones.
    const reach = a => { const dn = Math.max(0, Math.sin(a)); return er * (2.05 + 3.4 * dn * dn + 1.9 * Math.pow(Math.abs(Math.cos(a)), 3) * (dn > 0 ? 1 : 0.25)); };
    const tones = [C.s850, C.s800, C.s700, C.s600, C.s500, C.s400, C.s300];
    const maxR = Math.hypot(W, H);
    for (let d = Math.min(maxR, er * 5.6); d > er * 1.02; d -= er * 0.105) {
      const m = Math.max(24, Math.floor(d * TAU / (er * 0.15)));
      for (let i = 0; i < m; i++) {
        const a = (i + r()) / m * TAU, R = reach(a) * (0.94 + r() * 0.1); if (d > R) continue;
        const x = cx + Math.cos(a) * d * 1.06, y = cy + Math.sin(a) * d;
        if (x < -40 || x > W + 40 || y > H + 40 || y < -40) continue;
        const flow = a + Math.sin(a * 3 + d / er * 1.4 + look.seed) * 0.34 + (r() - 0.5) * 0.3, len = er * (0.24 + r() * 0.24);
        c.fillStyle = C.s925; cut(c, x, y, flow, len * 1.25, er * 0.085);
        // Light falls from the upper left; the hide darkens as it leaves the eye.
        const lit = Math.cos(a + 2.35) * 0.5 + 0.5, near = 1 - (d - er) / (R - er + 1), v = lit * 3.6 + near * 2.4 + r() * 1.6 - 0.9;
        c.fillStyle = tones[clamp(Math.floor(v), 0, 6)];
        cut(c, x, y, flow, len, 1.15); if (r() < 0.7) cut(c, x - Math.sin(flow) * 2.6, y + Math.cos(flow) * 2.6, flow + 0.12, len * 0.7, 0.8);
      }
    }
    // More eyes the deeper you go.
    eyes = []; const count = Math.min(26, Math.floor((n - 1) * 1.5));
    for (let i = 0, tries = 0; eyes.length < count && tries < 900; tries++) {
      const a = r() * TAU, R = reach(a), d = er * 1.5 + r() * (R * 0.86 - er * 1.5), x = cx + Math.cos(a) * d * 1.06, y = cy + Math.sin(a) * d, s = er * (0.1 + r() * 0.13);
      if (x < 14 || x > W - 14 || y > box.y + box.h - 8 || y < box.y + 6) continue;
      if (Math.abs(x - cx) < er * 1.75 && y > cy + er * 0.9 && y < cy + er * 2.9) continue;
      if (eyes.some(e => Math.hypot(e.x - x, e.y - y) < (e.s + s) * 1.9)) continue;
      eyes.push({ x, y, s, a: (r() - 0.5) * 0.9, b: r() * 6 }); i++;
    }
    handArt = null;
  }

  // One long hand, palm at the top, claws pointing down.
  function hand() {
    if (handArt) return handArt;
    const S = 260, a = document.createElement('canvas'); a.width = a.height = S * D; const c = a.getContext('2d'); c.scale(D, D); const r = rng(look.seed + 99);
    const limb = (pts, w) => { for (let i = 0; i < pts.length - 1; i++) { const [x, y] = pts[i], [u, v] = pts[i + 1], an = Math.atan2(v - y, u - x), nx = -Math.sin(an), ny = Math.cos(an), w1 = w * (1 - i * 0.2), w2 = w * (0.86 - i * 0.2);
      c.fillStyle = C.s700; c.beginPath(); c.moveTo(x + nx * w1, y + ny * w1); c.lineTo(u + nx * w2, v + ny * w2); c.lineTo(u - nx * w2, v - ny * w2); c.lineTo(x - nx * w1, y - ny * w1); c.fill(); c.beginPath(); c.arc(u, v, w2 * 1.12, 0, TAU); c.fill();
      const L = Math.hypot(u - x, v - y); for (let k = 0; k < L / 4; k++) { const t = k * 4 / L; c.fillStyle = k % 3 ? C.s400 : C.s300; cut(c, mix(x, u, t) + nx * w1 * 0.9, mix(y, v, t) + ny * w1 * 0.9, an - 1.2, w1 * (0.7 + r() * 0.6), 0.9); } }
      const [x, y] = pts[pts.length - 2], [u, v] = pts[pts.length - 1], an = Math.atan2(v - y, u - x); c.fillStyle = C.s100; cut(c, u - Math.cos(an) * 4, v - Math.sin(an) * 4, an + 0.12, 38, 7, 5); };
    c.fillStyle = C.s700; c.beginPath(); c.moveTo(92, 0); c.lineTo(168, 0); c.lineTo(192, 74); c.lineTo(170, 112); c.lineTo(92, 114); c.lineTo(66, 78); c.fill();
    c.fillStyle = C.s400; for (let i = 0; i < 70; i++) cut(c, 74 + r() * 112, r() * 96, 1.4 + (r() - 0.5) * 0.4, 12 + r() * 16, 1);
    limb([[74, 78], [38, 116], [26, 158]], 11); limb([[96, 104], [82, 158], [78, 206]], 11.5); limb([[126, 108], [126, 170], [126, 218]], 12); limb([[154, 106], [170, 160], [176, 208]], 11.5); limb([[182, 80], [218, 116], [230, 156]], 10.5);
    return handArt = a;
  }

  function almond(c, x, y, w, h, up = 1, dn = 1) { c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - h * 2 * up, x + w, y); c.quadraticCurveTo(x, y + h * 2 * dn, x - w, y); c.closePath(); }

  function pupil(c, x, y, r, dil, kind) {
    c.beginPath(); const w = r * mix(0.13, 0.78, dil);
    if (kind === 0) { c.moveTo(x, y - r * 0.92); c.quadraticCurveTo(x + w * 1.5, y, x, y + r * 0.92); c.quadraticCurveTo(x - w * 1.5, y, x, y - r * 0.92); }
    else if (kind === 1) { const h = r * mix(0.16, 0.5, dil); const q = Math.min(h, r * 0.3), L = x - r * 0.8, R = x + r * 0.8; c.moveTo(L + q, y - h); c.lineTo(R - q, y - h); c.quadraticCurveTo(R + q * 0.3, y, R - q, y + h); c.lineTo(L + q, y + h); c.quadraticCurveTo(L - q * 0.3, y, L + q, y - h); }
    else if (kind === 2) c.arc(x, y, w, 0, TAU);
    else for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, R = i % 2 ? w * 0.55 : r * mix(0.45, 0.95, dil); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); }
    c.fill();
  }

  function bigEye(c, inv) {
    const w = er * 1.18, open = clamp(st.lid - st.blink, 0, 1.15), h = er * 0.8 * open;
    c.fillStyle = C.d950; almond(c, cx, cy, w * 1.17, er * 0.92, 1, 0.95); c.fill();
    c.save(); almond(c, cx, cy, w, h, 1, 0.92); c.clip();
    c.fillStyle = inv ? C.s100 : C.s100; c.fillRect(cx - w, cy - er * 2, w * 2, er * 4);
    // Shadow under the upper lid.
    c.fillStyle = C.s300; c.beginPath(); c.moveTo(cx - w, cy - er * 2); c.lineTo(cx + w, cy - er * 2); c.lineTo(cx + w, cy); c.quadraticCurveTo(cx, cy - h * 1.62, cx - w, cy); c.fill();
    const vr = rng(look.seed + 5); c.strokeStyle = C.r600; c.lineWidth = 1.1;
    for (let i = 0; i < 6 + Math.round(st.p * 16); i++) { const s = i % 2 ? 1 : -1; let x = cx + s * w, y = cy + (vr() - 0.5) * er * 0.5; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x -= s * er * (0.05 + vr() * 0.09); y += (vr() - 0.5) * er * 0.14; c.lineTo(x, y); } c.stroke(); }
    const ix = cx + st.gx * er * 0.5, iy = cy + st.gy * er * 0.3, ir = er * 0.66;
    c.fillStyle = C.r950; c.beginPath(); c.arc(ix, iy, ir * 1.07, 0, TAU); c.fill(); c.fillStyle = C.r400; c.beginPath(); c.arc(ix, iy, ir, 0, TAU); c.fill();
    const lr = rng(look.seed + 8); for (let i = 0; i < 76; i++) { const a = i / 76 * TAU; c.fillStyle = i % 3 ? C.r800 : C.r950; cut(c, ix + Math.cos(a) * ir, iy + Math.sin(a) * ir, a + Math.PI, ir * (0.3 + lr() * 0.42), 1.5); }
    c.fillStyle = C.r100; for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * TAU; cut(c, ix + Math.cos(a) * ir * 0.4, iy + Math.sin(a) * ir * 0.4, a, ir * (0.12 + lr() * 0.22), 0.9); }
    c.fillStyle = C.d950; pupil(c, ix, iy, ir, st.dil, look.seed % 4);
    c.fillStyle = C.white; c.beginPath(); c.ellipse(ix - ir * 0.34, iy - ir * 0.42, ir * 0.17, ir * 0.1, -0.6, 0, TAU); c.fill();
    c.restore();
    c.strokeStyle = C.d950; c.lineWidth = 3; almond(c, cx, cy, w, h, 1, 0.92); c.stroke();
    // Lashes, cut as light gouges off the lid.
    c.fillStyle = inv ? C.d950 : C.s300; for (let i = 0; i < 23; i++) { const t = (i + 0.5) / 23, x = cx - w + t * w * 2, y = cy - 4 * h * t * (1 - t) * 1.0 - 2, a = -Math.PI / 2 + (t - 0.5) * 1.7; cut(c, x, y, a, er * (0.2 + 0.16 * Math.sin(t * Math.PI)), 1.9, (t - 0.5) * 7); }
  }

  function littleEye(c, e, t) {
    const b = Math.max(0, 1 - Math.abs(((t * 0.35 + e.b) % 6) - 0.1) * 12), h = e.s * 0.62 * (1 - b) * clamp(0.55 + st.p * 0.6, 0, 1.1);
    c.save(); c.translate(e.x, e.y); c.rotate(e.a); c.fillStyle = C.d950; almond(c, 0, 0, e.s * 1.3, e.s * 0.8); c.fill();
    if (h > 0.6) { almond(c, 0, 0, e.s, h); c.save(); c.clip(); c.fillStyle = C.s300; c.fillRect(-e.s, -e.s * 2, e.s * 2, e.s * 4); const x = st.gx * e.s * 0.42, y = st.gy * e.s * 0.2; c.fillStyle = C.r400; c.beginPath(); c.arc(x, y, e.s * 0.56, 0, TAU); c.fill(); c.fillStyle = C.d950; pupil(c, x, y, e.s * 0.56, st.dil, look.seed % 4); c.restore(); }
    c.restore();
  }

  // The two rows sit half a tooth apart and no tooth is longer than the gap between the
  // lips, so they mesh like a zip when it closes and never pass through each other.
  function mouth(c) {
    const w = er * (1.5 + Math.min(0.5, look.floor * 0.035)), y = cy + er * 1.68, o = clamp(st.open, 0, 1), n = 9 + Math.min(8, Math.floor(look.floor * 0.7));
    const bow = t => 4 * t * (1 - t), shut = t => er * (0.1 + 0.25 * bow(t)), gap = t => shut(t) + er * 0.95 * o * bow(t);
    const X = t => cx - w + t * w * 2, up = t => y - gap(t) * 0.46, dn = t => y + gap(t) * 0.54;
    const lips = (k, out) => { c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo(X(i / 24) + (i / 24 - 0.5) * out * 2, up(i / 24) - k); for (let i = 24; i >= 0; i--) c.lineTo(X(i / 24) + (i / 24 - 0.5) * out * 2, dn(i / 24) + k); c.closePath(); };
    c.fillStyle = C.d950; lips(er * 0.09, er * 0.14); c.fill(); c.fillStyle = C.r950; lips(0, 0); c.fill();
    const all = n * 2 - 1, out = new Set(), or = rng(look.seed + 40); for (let i = 0; i < Math.min(look.teethOut, all - 6); i++) { let k; do k = Math.floor(or() * all); while (out.has(k)); out.add(k); }
    const tr = rng(look.seed + 21), half = w / n;
    for (const row of [0, 1]) for (let i = 0; i < n - row; i++) {
      const t = (i + 0.5 + row * 0.5) / n, x = X(t), lip = row ? dn(t) : up(t), dir = row ? -1 : 1, L = shut(t) * (0.8 + tr() * 0.18), tw = half * 0.94;
      if (out.has(row * n + i)) continue;
      const at = u => row ? dn(clamp(t + u / (w * 2), 0, 1)) : up(clamp(t + u / (w * 2), 0, 1));
      c.fillStyle = C.s100; c.beginPath(); c.moveTo(x - tw, at(-tw) - dir); c.lineTo(x + tw, at(tw) - dir); c.lineTo(x, lip + dir * L); c.fill();
      c.fillStyle = C.s400; c.beginPath(); c.moveTo(x + tw * 0.36, at(tw * 0.36) - dir); c.lineTo(x + tw, at(tw) - dir); c.lineTo(x, lip + dir * L); c.fill();
    }
    c.fillStyle = C.s400; for (let i = 0; i < 34; i++) { const t = (i + 0.5) / 34, x = X(t) + (t - 0.5) * er * 0.2; cut(c, x, up(t) - er * 0.05, -Math.PI / 2 + (t - 0.5) * 1.5, er * 0.17, 1.2); cut(c, x, dn(t) + er * 0.05, Math.PI / 2 - (t - 0.5) * 1.5, er * 0.14, 1); }
  }

  // The frame of impact when a sure guess is betrayed: ink and paper swap places.
  function impact(c) {
    c.fillStyle = C.s100; c.fillRect(0, 0, W, H); const r = rng(Math.floor(st.cut * 1000) + 3); c.fillStyle = C.d950; const n = 90;
    for (let i = 0; i < n; i++) { const a = (i + r()) / n * TAU, d = er * (1.7 + r() * 1.1); cut(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, a, Math.max(W, H), 3 + r() * 13); }
    const lid = st.lid; st.lid = 1.15; bigEye(c, true); st.lid = lid; mouth(c);
  }

  function frame(t, dt, calm) {
    if (!W) return;
    const k = 1 - Math.pow(0.0008, dt), quick = 1 - Math.pow(0.00001, dt);
    const show = st.hidden ? 0.5 : st.p;
    if (st.dead) { st.open += (1 - st.open) * k; st.dil += (0.95 - st.dil) * k; st.lid += (1.12 - st.lid) * k; }
    else {
      const sure = clamp((show - 0.5) / 0.47, 0, 1);
      st.open += ((st.snap > 0 ? 0 : st.hurt > 0 ? 1 : 0.1 + sure * 0.62) - st.open) * (st.snap > 0 || st.hurt > 0 ? quick : k);
      st.dil += ((st.hurt > 0 ? 0.02 : 0.16 + sure * 0.72) - st.dil) * (st.hurt > 0 ? quick : k);
      st.lid += ((st.hidden ? 0.06 : st.hurt > 0 ? 1.15 : 0.62 + sure * 0.44) - st.lid) * k;
    }
    st.hurt -= dt; st.snap -= dt; st.cut -= dt; st.nextBlink -= dt; st.nextLook -= dt;
    st.blink = st.nextBlink < 0.09 && st.nextBlink > -0.09 && !st.dead ? 1 - Math.abs(st.nextBlink) / 0.09 : 0; if (st.nextBlink < -0.09) st.nextBlink = 1.8 + Math.random() * 4;
    if (st.lean !== null && !st.gazeHold) { st.tx = st.lean === 0 ? -0.72 : st.lean === 1 ? 0.72 : 0; st.ty = st.lean === 2 ? 0.8 : 0.05; }
    else if (st.gazeHold > 0) st.gazeHold -= dt;
    else if (st.nextLook < 0) { st.nextLook = 0.5 + Math.random() * 1.6; st.tx = (Math.random() - 0.5) * 0.16; st.ty = (Math.random() - 0.5) * 0.2; }
    st.gx += (st.tx - st.gx) * quick; st.gy += (st.ty - st.gy) * quick;
    if (calm) st.cut = 0;

    g.setTransform(D, 0, 0, D, 0, 0);
    if (st.cut > 0) impact(g);
    else {
      g.fillStyle = C.s950; g.fillRect(0, 0, W, H);
      const s = calm ? 1 : 1 + Math.sin(t * 1.3) * 0.006 + clamp((show - 0.5) * 0.05, 0, 0.03);
      g.save(); g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy); if (body) g.drawImage(body, 0, 0, W, H); for (const e of eyes) littleEye(g, e, t); mouth(g); bigEye(g); g.restore();
    }

    f.setTransform(D, 0, 0, D, 0, 0); f.clearRect(0, 0, W, H);
    for (let i = slams.length - 1; i >= 0; i--) {
      const s = slams[i]; s.t += dt; if (s.t > 0.44) { slams.splice(i, 1); continue; }
      const q = s.t < 0.06 ? s.t / 0.06 : s.t < 0.2 ? 1 : 1 - Math.pow((s.t - 0.2) / 0.24, 2), R = s.rect;
      if (s.side === 2) { jaws(R, q); continue; }
      // The hand reaches in from the outer edge of the screen, the arm trailing off it.
      const z = Math.max(R.w * 1.02, 180), away = (1 - q) * Math.max(H, 700) * 0.7;
      f.save(); f.translate(R.x + R.w / 2, R.y + R.h * 0.62); if (s.side) f.scale(-1, 1); f.rotate(-0.72); f.translate(0, -away);
      const A = Math.max(W, H), top = -z * 0.72, wr = z * 0.15; f.fillStyle = C.d950; f.beginPath(); f.moveTo(-wr * 1.25, top + 8); f.lineTo(-wr * 2.9, top - A); f.lineTo(wr * 2.9, top - A); f.lineTo(wr * 1.25, top + 8); f.fill();
      const ar = rng(look.seed + 5); for (let k = 0; k < 420; k++) { const t = 1 - k / 420, d = t * t * Math.min(A, z * 3.4), w2 = wr * (1 + d / A * 1.9), u = ar() * 2 - 1, an = Math.PI / 2 + u * 0.42 + (ar() - 0.5) * 0.3; f.fillStyle = u < -0.35 ? C.s400 : u < 0.3 ? C.s600 : C.s700; cut(f, u * w2, top - d, an, z * (0.12 + ar() * 0.1), 1.5); }
      f.drawImage(hand(), -z / 2, top, z, z); f.restore();
    }
    for (let i = claws.length - 1; i >= 0; i--) { const c = claws[i]; c.t += dt; if (c.t > 0.5) { claws.splice(i, 1); continue; } const L = Math.min(1, c.t / 0.07), w = c.t > 0.2 ? 1 - (c.t - 0.2) / 0.3 : 1; f.fillStyle = C.r400; for (let k = -1; k <= 1; k++) cut(f, c.x + k * c.w * 0.2 - c.w * 0.08, c.y + 6 + Math.abs(k) * 8, 1.42, (c.h - 18) * L, 7 * w, 5); }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.t += dt; b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; if (b.y > H + 40 || b.t > 2) { bits.splice(i, 1); continue; }
      f.save(); f.translate(b.x, b.y); f.rotate(b.a);
      if (b.tooth) { f.fillStyle = C.s100; f.beginPath(); f.moveTo(-b.s * 0.5, -b.s); f.lineTo(b.s * 0.5, -b.s); f.lineTo(0, b.s); f.fill(); f.fillStyle = C.r600; f.fillRect(-b.s * 0.5, -b.s - 4, b.s, 5); }
      else { f.fillStyle = b.c; cut(f, 0, -b.s, Math.PI / 2, b.s * 2, b.s * 0.55); }
      f.restore();
    }
  }

  // Its mouth, closing on the middle door.
  function jaws(R, q) {
    const n = 5, x = R.x - 10, w = R.w + 20, mid = R.y + R.h / 2, r = rng(look.seed + 6), T2 = R.h * 0.42;
    for (const d of [1, -1]) {
      const base = mix(mid - d * R.h * 2.1, mid - d * T2 * 0.5, q), far = base - d * R.h * 0.34;
      f.fillStyle = C.d950; f.beginPath(); f.moveTo(x - 8, base + d * 6); f.quadraticCurveTo(x + w / 2, far - d * R.h * 0.4, x + w + 8, base + d * 6); f.fill();
      f.fillStyle = C.r950; f.beginPath(); f.moveTo(x, base + d * 5); f.quadraticCurveTo(x + w / 2, far - d * R.h * 0.26, x + w, base + d * 5); f.fill();
      f.fillStyle = C.r600; for (let i = 0; i < 26; i++) { const t = (i + r()) / 26, h = 4 * t * (1 - t) * R.h * 0.3; cut(f, x + t * w, base - d * h * 0.9, d * Math.PI / 2 + (t - 0.5) * 0.8 * d, h * 0.8 + 3, 1.3); }
      f.fillStyle = C.s400; for (let i = 0; i < 40; i++) { const t = (i + r()) / 40, h = 4 * t * (1 - t) * R.h * 0.34 + 3; cut(f, x - 6 + t * (w + 12), base - d * h, -d * Math.PI / 2 + (t - 0.5) * 1.3 * d, 11 + r() * 10, 1.3); }
      // Lower teeth sit between the upper ones, so the bite meshes.
      for (let i = 0; i < (d > 0 ? n : n - 1); i++) { const tw = w / n, k = x + tw * (i + (d > 0 ? 0 : 0.5)), L = T2 * 0.96;
        f.fillStyle = C.s100; f.beginPath(); f.moveTo(k + 1, base); f.lineTo(k + tw - 1, base); f.lineTo(k + tw * 0.5, base + d * L); f.fill();
        f.fillStyle = C.s400; f.beginPath(); f.moveTo(k + tw * 0.68, base); f.lineTo(k + tw - 1, base); f.lineTo(k + tw * 0.5, base + d * L); f.fill(); }
    }
  }

  function spray(x, y, n, col, s = 7) { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - 0.5) * 620, vy: -Math.random() * 620 - 80, a: Math.random() * 6, va: (Math.random() - 0.5) * 16, s: s * (0.5 + Math.random()), c: col, t: 0 }); }

  return {
    st,
    place(w, h, d, stage, most = 135) {
      W = w; H = h; D = d; box = stage; for (const c of [back, front]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
      er = Math.max(34, Math.min(box.w * 0.185, box.h * 0.2, most)); cx = box.x + box.w / 2; cy = box.y + box.h * 0.37; carve();
    },
    become(l) { const again = l.seed !== look.seed || l.floor !== look.floor; look = { ...look, ...l }; if (again && W) carve(); },
    // Its guess, revealed. rect is the door it struck.
    strike(side, rect, caught, calm) {
      st.lean = null; st.gazeHold = 0.42; st.tx = side === 0 ? -0.8 : side === 1 ? 0.8 : 0; st.ty = side === 2 ? 0.9 : 0.55;
      if (!calm) slams.push({ side, rect, t: 0 }); if (caught) { claws.push({ x: rect.x + rect.w / 2, y: rect.y, w: rect.w, h: rect.h, t: calm ? 0.1 : -0.05 }); if (!calm) spray(rect.x + rect.w / 2, rect.y + rect.h / 2, 12, C.r400); st.snap = 0.2; }
    },
    betray(p, calm) { st.hurt = 0.25 + (p - 0.5) * 0.7; if (p >= 0.85 && !calm) st.cut = 0.07 + (p - 0.85) * 0.5; },
    tooth(calm) { look.teethOut++; if (!calm) bits.push({ tooth: 1, x: cx + (Math.random() - 0.5) * er, y: cy + er * 1.6, vx: (Math.random() - 0.5) * 420, vy: -520, a: 0, va: 14, s: 13, t: 0 }); },
    spray, frame, center: () => ({ x: cx, y: cy, r: er }), art: () => back
  };
}
