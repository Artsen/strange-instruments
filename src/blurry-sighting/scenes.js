// Night scenes for Blurry Sighting, drawn on a 1600 x 1000 canvas.
// Each scene has a background (behind the creature) and a foreground (in front of it),
// so a creature can stand behind a trunk, a car or a boulder.
//   spot:    where a 7 ft figure stands by default, and how tall it is there in pixels
//   horizon: y of the horizon; creatures shrink as they move toward it
//   haze:    fog colour (r,g,b) and how strongly it swallows distant creatures
//   light:   rim-light colour on the creature
//   water:   y of a waterline; a creature below it gets ripples instead of a shadow

export const SW = 1600, SH = 1000;

function lin(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; }
function rad(g, x, y, r, stops) { const gr = g.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; }
function rect(g, style, x, y, w, h) { g.fillStyle = style; g.fillRect(x, y, w, h); }
function poly(g, style, pts) { g.fillStyle = style; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); }
function oval(g, style, x, y, rx, ry, rot = 0) { g.fillStyle = style; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); }
function ridge(g, style, y, amp, r, n = 10) {
  g.fillStyle = style; g.beginPath(); g.moveTo(0, SH);
  let px = 0, py = y + (r() - 0.5) * amp; g.lineTo(0, py);
  for (let i = 1; i <= n; i++) { const x = i * SW / n, yy = y + (r() - 0.5) * amp; g.quadraticCurveTo(px, py, (px + x) / 2, (py + yy) / 2); px = x; py = yy; }
  g.lineTo(SW, py); g.lineTo(SW, SH); g.closePath(); g.fill();
}
function trunk(g, style, x, w, top, bot, lean = 0) { poly(g, style, [x + lean, top, x + w + lean, top, x + w * 1.15, bot, x - w * 0.15, bot]); }
function pine(g, style, x, base, h, w) {
  g.fillStyle = style; g.beginPath();
  const t = 7;
  for (let i = 0; i < t; i++) { const y0 = base - h * 0.1 - h * 0.8 * (i / t), ww = w * (1 - i / t); g.moveTo(x - ww / 2, y0); g.lineTo(x, y0 - h * 0.28); g.lineTo(x + ww / 2, y0); }
  g.fill(); g.fillRect(x - w * 0.04, base - h * 0.12, w * 0.08, h * 0.12);
}
function band(g, y0, y1, rgb, a) { g.fillStyle = lin(g, y0, y1, [[0, `rgba(${rgb},0)`], [0.5, `rgba(${rgb},${a})`], [1, `rgba(${rgb},0)`]]); g.fillRect(0, y0, SW, y1 - y0); }
function glow(g, x, y, r, rgb, a) { g.fillStyle = rad(g, x, y, r, [[0, `rgba(${rgb},${a})`], [1, `rgba(${rgb},0)`]]); g.fillRect(x - r, y - r, 2 * r, 2 * r); }
function moon(g, x, y, r) { glow(g, x, y, r * 7, '200,215,230', 0.16); oval(g, '#dfe6ea', x, y, r, r); }
function stars(g, n, r, maxY) { g.fillStyle = 'rgba(220,230,240,.65)'; for (let i = 0; i < n; i++) { const s = 1 + r() * 1.4; g.fillRect(r() * SW, r() * maxY, s, s); } }
function blades(g, style, y0, y1, n, h, r, x0 = 0, x1 = SW, w = 2.4) {
  g.strokeStyle = style; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), hh = h * (0.5 + r()), lean = (r() - 0.5) * hh * 0.6; g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - hh * 0.6, x + lean, y - hh); }
  g.stroke();
}
function line(g, style, w, ...p) { g.strokeStyle = style; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }

export const SCENES = [
  {
    id: 'pines', name: 'Pine forest', horizon: 560, spot: { x: 900, y: 780, h: 460 },
    haze: '120,140,128', hazeA: 0.55, light: '#c9dccb',
    bg(g, r) {
      rect(g, lin(g, 0, SH, [[0, '#2a3a30'], [0.55, '#121b16'], [1, '#07090a']]), 0, 0, SW, SH);
      for (const [col, n, w0, w1] of [['#3a4a40', 18, 12, 30], ['#26332b', 12, 26, 46], ['#141c17', 8, 46, 80]])
        for (let i = 0; i < n; i++) { const w = w0 + r() * (w1 - w0); trunk(g, col, r() * 1650 - 25, w, 0, SH); }
      ridge(g, '#0b0f0c', 775, 60, r, 6);
      band(g, 600, 900, '120,140,128', 0.16);
    },
    fg(g, r) { trunk(g, '#101612', 1040, 72, 0, SH, -10); blades(g, '#0a0d0b', 950, 1000, 160, 50, r); }
  },
  {
    id: 'birch', name: 'Snowy birch woods', horizon: 640, spot: { x: 1000, y: 790, h: 430 },
    haze: '170,180,190', hazeA: 0.5, light: '#dfe8f0',
    bg(g, r) {
      rect(g, lin(g, 0, SH, [[0, '#26303b'], [0.6, '#151b22'], [1, '#0b0e12']]), 0, 0, SW, SH);
      for (let i = 0; i < 40; i++) pine(g, '#2c3640', r() * SW, 650 + r() * 20, 120 + r() * 90, 50 + r() * 30);
      ridge(g, lin(g, 630, SH, [[0, '#5d6670'], [1, '#262c32']]), 655, 30, r, 8);
      for (let i = 0; i < 11; i++) {
        const x = r() * SW, w = 12 + r() * 16, bot = 660 + r() * 90;
        trunk(g, '#8c949a', x, w, 0, bot);
        for (let k = 0; k < 9; k++) rect(g, '#2a2e32', x + r() * w * 0.6, r() * bot, w * (0.3 + r() * 0.4), 3 + r() * 4);
      }
      band(g, 560, 760, '170,180,190', 0.18);
    },
    fg(g, r) {
      trunk(g, '#b9bfc3', 200, 62, 0, SH, 6);
      for (let k = 0; k < 16; k++) rect(g, '#1d2024', 204 + r() * 40, r() * SH, 18 + r() * 30, 4 + r() * 6);
      g.fillStyle = 'rgba(235,240,245,.55)';
      for (let i = 0; i < 260; i++) { const s = 1.5 + r() * 2.5; g.fillRect(r() * SW, r() * SH, s, s); }
    }
  },
  {
    id: 'swamp', name: 'Cypress swamp', horizon: 640, water: 720, spot: { x: 820, y: 770, h: 380 },
    haze: '110,130,110', hazeA: 0.6, light: '#c6d6c0',
    bg(g, r) {
      rect(g, lin(g, 0, 720, [[0, '#1f2b1f'], [1, '#141c14']]), 0, 0, SW, 720);
      ridge(g, '#1a241a', 600, 90, r, 14);
      const xs = [];
      for (let i = 0; i < 9; i++) {
        const x = r() * SW, w = 22 + r() * 30; xs.push([x, w]);
        poly(g, '#0f150f', [x, 0, x + w, 0, x + w * 1.1, 640, x + w * 1.9, 725, x - w * 0.9, 725, x - w * 0.1, 640]);
        g.strokeStyle = 'rgba(52,64,44,.8)'; g.lineWidth = 2; g.beginPath();
        for (let k = 0; k < 14; k++) { const mx = x - 40 + r() * (w + 80), my = r() * 200; g.moveTo(mx, my); g.lineTo(mx + (r() - 0.5) * 8, my + 40 + r() * 90); }
        g.stroke();
      }
      rect(g, lin(g, 720, SH, [[0, '#18221b'], [1, '#050706']]), 0, 720, SW, 280);
      for (const [x, w] of xs) rect(g, 'rgba(8,12,8,.45)', x - w * 0.4, 725, w * 1.6, 160 + r() * 80);
      g.strokeStyle = 'rgba(150,170,150,.08)'; g.lineWidth = 2;
      for (let i = 0; i < 40; i++) { const y = 730 + r() * 260, x = r() * SW; line(g, 'rgba(150,170,150,.08)', 2, x, y, x + 40 + r() * 120, y); }
      band(g, 640, 800, '110,130,110', 0.2);
    },
    fg(g, r) {
      blades(g, '#060806', 925, 1000, 130, 95, r);
      for (let i = 0; i < 5; i++) { const x = r() * SW; poly(g, '#080b08', [x - 14, 1000, x, 930 + r() * 30, x + 14, 1000]); }
    }
  },
  {
    id: 'corn', name: 'Cornfield edge', horizon: 560, spot: { x: 800, y: 780, h: 370 },
    haze: '120,130,150', hazeA: 0.45, light: '#cdd6e6',
    bg(g, r) {
      rect(g, lin(g, 0, 600, [[0, '#141b28'], [1, '#232c3b']]), 0, 0, SW, 600);
      stars(g, 120, r, 420); moon(g, 1260, 170, 26);
      ridge(g, '#0e1218', 565, 40, r, 12);
      for (let x = -10; x < SW + 10; x += 7 + r() * 5) {
        const base = 690 + r() * 30, h = 150 + r() * 90;
        line(g, '#151b15', 3, x, base, x + (r() - 0.5) * 8, base - h);
        line(g, '#121812', 2, x, base - h * 0.5, x + 22 * (r() - 0.5) * 2, base - h * 0.6);
      }
      ridge(g, lin(g, 690, SH, [[0, '#14130f'], [1, '#070706']]), 715, 25, r, 8);
    },
    fg(g, r) {
      for (const [x0, x1] of [[-20, 250], [1370, 1620]])
        for (let i = 0; i < 26; i++) {
          const x = x0 + r() * (x1 - x0), h = 600 + r() * 400;
          line(g, '#070906', 10, x, SH, x + (r() - 0.5) * 30, SH - h);
          for (let k = 0; k < 4; k++) { const y = SH - h * (0.3 + 0.17 * k), dir = r() < 0.5 ? -1 : 1; g.strokeStyle = '#080a07'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dir * 90, y - 60, x + dir * 170, y + 30); g.stroke(); }
        }
    }
  },
  {
    id: 'desert', name: 'Desert at dusk', horizon: 620, spot: { x: 1050, y: 830, h: 440 },
    haze: '150,110,100', hazeA: 0.4, light: '#f0c8a8',
    bg(g, r) {
      rect(g, lin(g, 0, 620, [[0, '#13111c'], [0.7, '#33243a'], [1, '#6b4338']]), 0, 0, SW, 620);
      stars(g, 60, r, 280);
      poly(g, '#1c1418', [0, 620, 0, 520, 180, 515, 230, 470, 520, 465, 560, 520, 760, 540, 900, 590, 1150, 600, 1210, 500, 1430, 495, 1470, 560, 1600, 575, 1600, 620]);
      rect(g, lin(g, 620, SH, [[0, '#2a1e1a'], [1, '#0d0908']]), 0, 620, SW, 380);
      const jt = (x, base, s) => {
        line(g, '#0c0908', 14 * s, x, base, x, base - 170 * s);
        line(g, '#0c0908', 9 * s, x, base - 120 * s, x - 60 * s, base - 200 * s, x - 70 * s, base - 240 * s);
        line(g, '#0c0908', 9 * s, x, base - 160 * s, x + 50 * s, base - 230 * s, x + 80 * s, base - 260 * s);
        for (const [ex, ey] of [[x, base - 175 * s], [x - 70 * s, base - 245 * s], [x + 80 * s, base - 265 * s]]) oval(g, '#0c0908', ex, ey, 22 * s, 16 * s);
      };
      for (let i = 0; i < 7; i++) jt(r() * SW, 640 + r() * 20, 0.35 + r() * 0.25);
      jt(330, 860, 1.6);
    },
    fg(g, r) {
      for (let i = 0; i < 9; i++) { const x = r() * SW, y = 960 + r() * 50; for (let k = 0; k < 8; k++) oval(g, '#080606', x + (r() - 0.5) * 90, y - r() * 40, 20 + r() * 26, 14 + r() * 18); }
    }
  },
  {
    id: 'lake', name: 'Lake at dusk', horizon: 560, water: 560, spot: { x: 720, y: 680, h: 300 },
    haze: '160,175,175', hazeA: 0.5, light: '#e0ecea',
    bg(g, r) {
      rect(g, lin(g, 0, 560, [[0, '#1e2830'], [0.8, '#4a5a5e'], [1, '#6c7a76']]), 0, 0, SW, 560);
      for (let i = 0; i < 80; i++) pine(g, '#121816', r() * SW, 566, 50 + r() * 70, 26 + r() * 16);
      rect(g, lin(g, 560, SH, [[0, '#4f5e5e'], [0.15, '#29353a'], [1, '#0b1013']]), 0, 560, SW, 440);
      for (let i = 0; i < 70; i++) { const y = 570 + Math.pow(r(), 1.6) * 420, x = r() * SW; line(g, `rgba(200,215,215,${0.05 + r() * 0.1})`, 1.5, x, y, x + 30 + r() * 140, y); }
      band(g, 500, 620, '160,175,175', 0.25);
    },
    fg(g, r) {
      blades(g, '#050707', 860, 1000, 160, 130, r, -20, 380, 3);
      for (const x of [1330, 1420, 1510]) rect(g, '#060707', x, 860 + (x - 1330) * 0.2, 16, 200);
      rect(g, '#080909', 1300, 850, 300, 18);
    }
  },
  {
    id: 'yard', name: 'Backyard fence', horizon: 600, spot: { x: 760, y: 800, h: 420 },
    haze: '110,110,120', hazeA: 0.35, light: '#f2d6a8',
    bg(g, r) {
      rect(g, lin(g, 0, 520, [[0, '#0f141c'], [1, '#1b222c']]), 0, 0, SW, 520);
      poly(g, '#0a0d12', [0, 520, 0, 420, 160, 330, 330, 420, 420, 420, 420, 380, 600, 290, 790, 380, 790, 520]);
      rect(g, '#c99a52', 520, 400, 26, 30); glow(g, 533, 415, 60, '220,160,80', 0.3);
      rect(g, '#1e1a16', 0, 470, SW, 175);
      for (let x = 0; x < SW; x += 34) rect(g, '#0d0b09', x, 470, 3, 175);
      for (let x = 0; x < SW; x += 240) rect(g, '#14110e', x, 455, 22, 195);
      rect(g, lin(g, 640, SH, [[0, '#131711'], [1, '#070806']]), 0, 640, SW, 360);
      poly(g, '#16130f', [1180, 700, 1180, 470, 1330, 400, 1480, 470, 1480, 700]);
      rect(g, '#e0a85a', 1300, 530, 50, 40); glow(g, 1325, 550, 120, '230,170,90', 0.35);
      glow(g, 80, 120, 900, '240,200,140', 0.28);
    },
    fg(g, r) {
      rect(g, '#090807', 300, 300, 14, 700);
      line(g, 'rgba(20,18,16,.9)', 2, 307, 310, 1700, 280);
      blades(g, '#060705', 960, 1000, 160, 40, r);
    }
  },
  {
    id: 'barn', name: 'Farm at night', horizon: 640, spot: { x: 1120, y: 800, h: 400 },
    haze: '110,120,135', hazeA: 0.45, light: '#cfd8e8',
    bg(g, r) {
      rect(g, lin(g, 0, 700, [[0, '#1c2430'], [1, '#0e1218']]), 0, 0, SW, 700);
      stars(g, 80, r, 380);
      poly(g, '#120f0e', [120, 700, 120, 470, 200, 360, 380, 300, 560, 360, 640, 470, 640, 700]);
      line(g, '#1c1815', 3, 300, 700, 300, 520, 460, 520, 460, 700); line(g, '#1c1815', 3, 300, 520, 460, 700); line(g, '#1c1815', 3, 460, 520, 300, 700);
      rect(g, '#141110', 690, 340, 120, 360); oval(g, '#141110', 750, 340, 60, 40);
      ridge(g, lin(g, 690, SH, [[0, '#121310'], [1, '#060705']]), 705, 30, r, 8);
      for (let x = 20; x < SW; x += 130) rect(g, '#0a0a08', x, 700 + r() * 10, 9, 70);
      line(g, '#0a0a08', 4, 0, 725, SW, 718); line(g, '#0a0a08', 4, 0, 750, SW, 745);
      band(g, 620, 760, '110,120,135', 0.18);
    },
    fg(g, r) { blades(g, '#070806', 880, 1000, 220, 115, r); }
  },
  {
    id: 'highway', name: 'Highway shoulder', horizon: 560, spot: { x: 1040, y: 670, h: 300 },
    haze: '90,95,105', hazeA: 0.35, light: '#f4e2b8',
    bg(g, r) {
      rect(g, lin(g, 0, 600, [[0, '#06080b'], [1, '#10141a']]), 0, 0, SW, 600);
      ridge(g, '#07090b', 525, 90, r, 18);
      ridge(g, '#0a0c0a', 585, 10, r, 4);
      poly(g, lin(g, 560, SH, [[0, '#141516'], [1, '#2c2b28']]), [790, 560, 850, 560, 1560, SH, 80, SH]);
      glow(g, 820, 1150, 760, '255,220,160', 0.32);
      for (let i = 0; i < 9; i++) { const t0 = Math.pow(i / 9, 1.7), t1 = Math.pow((i + 0.45) / 9, 1.7); line(g, 'rgba(200,170,70,.75)', 2 + 10 * t0, 820, 560 + 440 * t0, 820, 560 + 440 * t1); }
      line(g, 'rgba(220,220,210,.55)', 3, 790, 560, 80, SH); line(g, 'rgba(220,220,210,.55)', 3, 850, 560, 1560, SH);
      line(g, '#3a3d40', 6, 880, 585, 1600, 830);
      for (let i = 0; i < 8; i++) { const t = i / 7, x = 890 + 700 * t, y = 590 + 240 * t; rect(g, '#2a2c2e', x, y, 4 + 6 * t, 20 + 40 * t); }
    },
    fg(g, r) { rect(g, '#151616', 1440, 760, 18, 240); rect(g, '#ff9a3a', 1442, 780, 14, 18); glow(g, 1449, 789, 28, '255,150,60', 0.5); }
  },
  {
    id: 'ridge', name: 'Rocky ridge', horizon: 480, spot: { x: 700, y: 680, h: 300 },
    haze: '150,165,185', hazeA: 0.5, light: '#d6e0ee',
    bg(g, r) {
      rect(g, lin(g, 0, SH, [[0, '#2c3a4c'], [0.45, '#4a5868'], [1, '#141a22']]), 0, 0, SW, SH);
      ridge(g, '#2a3442', 430, 170, r, 7);
      ridge(g, '#1b222c', 560, 120, r, 9);
      poly(g, '#11151b', [0, SH, 0, 640, 500, 600, 1000, 640, 1600, 590, 1600, SH]);
      for (let i = 0; i < 26; i++) { const x = r() * SW, y = 640 + r() * 330, s = 10 + (y - 600) * 0.12 * r(); oval(g, '#0d1015', x, y, s * 1.4, s); oval(g, 'rgba(70,82,100,.35)', x - s * 0.2, y - s * 0.55, s * 0.9, s * 0.25); }
      band(g, 430, 620, '150,165,185', 0.2);
    },
    fg(g, r) { oval(g, '#07090c', 1440, 1000, 330, 190); oval(g, 'rgba(60,72,90,.35)', 1380, 850, 200, 26, -0.15); }
  },
  {
    id: 'cave', name: 'Cave mouth', horizon: 560, spot: { x: 800, y: 790, h: 380 },
    haze: '20,18,15', hazeA: 0.45, light: '#c8b89a',
    bg(g, r) {
      rect(g, '#16130f', 0, 0, SW, SH);
      for (let i = 0; i < 160; i++) oval(g, r() < 0.5 ? '#1d1914' : '#110e0b', r() * SW, r() * SH, 20 + r() * 80, 10 + r() * 40, r() * 3);
      oval(g, rad(g, 800, 560, 430, [[0, '#010101'], [0.7, '#060505'], [1, '#100d0a']]), 800, 560, 430, 390);
      poly(g, lin(g, 760, SH, [[0, '#1a1611'], [1, '#0c0a08']]), [250, SH, 420, 790, 800, 760, 1180, 790, 1350, SH]);
      for (let i = 0; i < 40; i++) oval(g, '#221d17', 300 + r() * 1000, 800 + r() * 190, 6 + r() * 16, 4 + r() * 8);
    },
    fg(g, r) {
      poly(g, '#0b0907', [0, 0, 520, 0, 430, 120, 360, 340, 300, 620, 230, 1000, 0, 1000]);
      poly(g, '#0b0907', [1600, 0, 1080, 0, 1180, 160, 1240, 400, 1330, 700, 1400, 1000, 1600, 1000]);
      for (let i = 0; i < 9; i++) { const x = 480 + r() * 640, l = 40 + r() * 90; poly(g, '#0b0907', [x - 14, 140, x, 140 + l, x + 14, 140]); }
      rect(g, '#0b0907', 0, 0, SW, 150);
    }
  },
  {
    id: 'street', name: 'Suburban street', horizon: 560, spot: { x: 980, y: 720, h: 380 },
    haze: '200,150,100', hazeA: 0.35, light: '#ffc88a',
    bg(g, r) {
      rect(g, lin(g, 0, 640, [[0, '#1a1714'], [1, '#3a2e24']]), 0, 0, SW, 640);
      for (const [x0, w, h] of [[60, 380, 220], [560, 420, 250], [1120, 400, 230]]) {
        poly(g, '#0d0c0b', [x0, 640, x0, 640 - h, x0 + w / 2, 640 - h - 120, x0 + w, 640 - h, x0 + w, 640]);
        for (let k = 0; k < 3; k++) rect(g, k === 1 && x0 === 560 ? '#d9a457' : '#151311', x0 + 50 + k * (w - 120) / 2, 640 - h + 60, 40, 46);
      }
      glow(g, 690 + 130, 640 - 250 + 83, 90, '220,160,80', 0.3);
      for (let i = 0; i < 6; i++) oval(g, '#0a0a09', r() * SW, 430 + r() * 80, 90 + r() * 60, 70 + r() * 40);
      rect(g, '#26231f', 0, 640, SW, 50);
      rect(g, lin(g, 690, SH, [[0, '#191816'], [1, '#0e0d0c']]), 0, 690, SW, 310);
      rect(g, '#33302b', 0, 686, SW, 6);
      rect(g, '#0a0a0a', 255, 120, 12, 580); rect(g, '#0a0a0a', 255, 120, 90, 8); oval(g, '#ffd9a0', 340, 132, 22, 8);
      glow(g, 330, 140, 720, '255,170,80', 0.3); oval(g, 'rgba(255,180,100,.18)', 340, 720, 380, 70);
    },
    fg(g, r) {
      poly(g, '#090908', [1150, 760, 1180, 690, 1260, 640, 1460, 640, 1530, 690, 1560, 700, 1560, 760]);
      oval(g, '#030303', 1240, 762, 38, 38); oval(g, '#030303', 1470, 762, 38, 38);
      rect(g, 'rgba(120,110,100,.18)', 1275, 652, 170, 34);
      for (let i = 0; i < 12; i++) oval(g, '#060706', r() * 420, 960 + r() * 50, 60 + r() * 50, 40 + r() * 30);
      rect(g, '#0b0b0b', 110, 830, 10, 170); rect(g, '#121212', 92, 800, 46, 34);
    }
  }
];
