import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, SW, SH } from '../src/blurry-sighting/scenes.js';
import { CREATURES } from '../src/blurry-sighting/creatures.js';
import { rng } from '../lib/random.js';
import { fakeContext } from './fake-canvas.js';

test('there are at least 12 scenes and 12 creatures, with unique ids and names', () => {
  for (const list of [SCENES, CREATURES]) {
    assert.ok(list.length >= 12, `only ${list.length}`);
    assert.equal(new Set(list.map(x => x.id)).size, list.length);
    assert.equal(new Set(list.map(x => x.name)).size, list.length);
  }
});

test('every scene has a sensible spot, horizon, haze and light', () => {
  for (const s of SCENES) {
    assert.ok(s.spot.x > 0 && s.spot.x < SW && s.spot.y > s.horizon && s.spot.y <= SH, s.id);
    assert.ok(s.spot.h > 100 && s.spot.h < SH, s.id);
    assert.match(s.haze, /^\d+,\d+,\d+$/, s.id);
    assert.ok(s.hazeA >= 0 && s.hazeA <= 1, s.id);
    assert.match(s.light, /^#[0-9a-f]{6}$/i, s.id);
    if (s.water != null) assert.ok(s.water >= s.horizon && s.water < SH, s.id);
  }
});

test('every scene draws its background and foreground without bad numbers', () => {
  for (const s of SCENES) {
    const bg = fakeContext(), fg = fakeContext();
    s.bg(bg, rng(1)); s.fg(fg, rng(2));
    assert.ok(bg.calls.count > 5, `${s.id} background drew almost nothing`);
    assert.ok(fg.calls.count > 0, `${s.id} foreground drew nothing`);
  }
});

test('every creature draws without bad numbers and has sane eyes and colours', () => {
  for (const c of CREATURES) {
    const g = fakeContext();
    c.draw(g);
    assert.ok(g.calls.count > 3, `${c.id} drew almost nothing`);
    assert.ok(c.size > 0.2 && c.size < 1.5, c.id);
    assert.match(c.color, /^#[0-9a-f]{6}$/i, c.id);
    assert.match(c.eye, /^#[0-9a-f]{6}$/i, c.id);
    for (const e of c.eyes) { assert.ok(e.length >= 3 && e.every(Number.isFinite), c.id); assert.ok(e[1] < 0 && e[1] > -1.2, `${c.id} eye height`); }
  }
});

test('creature drawings only use the colour the caller sets', () => {
  for (const c of CREATURES) {
    const g = fakeContext();
    g.fillStyle = 'caller'; g.strokeStyle = 'caller';
    c.draw(g);
    assert.equal(g.fillStyle, 'caller', c.id); assert.equal(g.strokeStyle, 'caller', c.id);
  }
});
