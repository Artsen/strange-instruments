import test from 'node:test';
import assert from 'node:assert/strict';
import { rng, hash, grain } from '../lib/random.js';
import { cropToAspect, fitWithin } from '../lib/frame.js';
import { safeFilename } from '../lib/save.js';

test('rng is repeatable for a seed and stays in [0,1)', () => {
  const a = rng(7), b = rng(7), c = rng(8);
  const xs = Array.from({ length: 1000 }, a);
  assert.deepEqual(xs.slice(0, 5), Array.from({ length: 5 }, b));
  assert.notEqual(xs[0], c());
  assert.ok(xs.every(x => x >= 0 && x < 1));
  const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
  assert.ok(Math.abs(mean - 0.5) < 0.05, `mean ${mean}`);
});

test('hash is stateless, in [0,1), and changes with position and seed', () => {
  assert.equal(hash(3, 4, 9), hash(3, 4, 9));
  assert.notEqual(hash(3, 4, 9), hash(4, 3, 9));
  assert.notEqual(hash(3, 4, 9), hash(3, 4, 10));
  for (let i = 0; i < 2000; i++) { const v = hash(i, i * 7, 99); assert.ok(v >= 0 && v < 1); }
});

test('grain is centred on zero and bounded', () => {
  let sum = 0;
  for (let i = 0; i < 5000; i++) { const g = grain(i % 97, i, 5); assert.ok(g >= -1.5 && g <= 1.5); sum += g; }
  assert.ok(Math.abs(sum / 5000) < 0.03);
});

test('cropToAspect matches the output aspect and stays inside the image', () => {
  for (const [sw, sh] of [[4000, 3000], [1080, 1920], [1600, 1000]]) {
    for (const aspect of [16 / 9, 4 / 3, 3 / 2]) {
      for (const zoom of [1, 2.5, 6]) {
        for (const [fx, fy] of [[0, 0], [0.5, 0.5], [1, 1], [0.9, 0.1]]) {
          const r = cropToAspect(sw, sh, aspect, zoom, fx, fy);
          assert.ok(Math.abs(r.w / r.h - aspect) < 1e-9);
          assert.ok(r.x >= -1e-9 && r.y >= -1e-9 && r.x + r.w <= sw + 1e-9 && r.y + r.h <= sh + 1e-9);
        }
      }
    }
  }
});

test('cropToAspect at zoom 1 uses the full width or height', () => {
  const r = cropToAspect(4000, 3000, 16 / 9);
  assert.equal(r.w, 4000);
  assert.equal(r.x, 0);
  const t = cropToAspect(1080, 1920, 4 / 3);
  assert.equal(t.w, 1080);
});

test('cropToAspect treats zoom below 1 as 1', () => {
  assert.deepEqual(cropToAspect(100, 100, 1, 0.5), cropToAspect(100, 100, 1, 1));
});

test('fitWithin shrinks the long side and never enlarges', () => {
  assert.deepEqual(fitWithin(4800, 2400, 2400), { w: 2400, h: 1200, scale: 0.5 });
  assert.deepEqual(fitWithin(800, 600, 2400), { w: 800, h: 600, scale: 1 });
});

test('safeFilename keeps names safe and never empty', () => {
  assert.equal(safeFilename('sighting trail 2026/12/11.png'), 'sighting-trail-2026-12-11.png');
  assert.equal(safeFilename('***'), 'export');
});
