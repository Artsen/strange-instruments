import test from 'node:test';
import assert from 'node:assert/strict';
import { hash, rng } from '../lib/random.js';
import { createEngine, PIPES, SCALES } from '../src/colossal-claude/engine.js';

const E = createEngine(hash);
const call = (...ds) => ds.map((d, i) => ({ d, s: i * 0.5, l: 0.45, p: 0.4 }));
const night = (seed = 7, meta = E.newMeta()) => E.newNight(meta, seed);
const plain = x => JSON.parse(JSON.stringify(x));
// Play a whole night with a strategy and count the calls until he is alongside.
function play(seed, next, max = 40, meta) {
  const S = night(seed, meta); let last = null;
  for (let i = 1; i <= max; i++) { E.hear(S, next(S, last, i)); if (S.side) return i; last = E.reply(S).notes; }
  return Infinity;
}
const twist = (notes, r) => { const c = notes.map(n => ({ ...n })), i = Math.floor(r() * c.length); c[i].d = E.fold(c[i].d + (r() < 0.5 ? 1 : -1)); if (c.length < 4) c.push({ d: E.fold(c[c.length - 1].d + 2), s: E.ends(c) + 0.1, l: 0.5, p: 0.4 }); return c; };

test('a call is identical to itself, and moving it up a pipe barely changes it', () => {
  const a = call(2, 4, 3, 6);
  assert.equal(E.alike(a, a), 1);
  assert.ok(E.alike(a, call(3, 5, 4, 7)) > 0.95);
  assert.ok(E.alike(a, call(6, 3, 4, 1)) < 0.6);
  assert.equal(E.alike(a, call(6, 3)), E.alike(call(6, 3), a));
});

test('he always answers the first call, however plain', () => {
  const S = night(), r = E.hear(S, call(4));
  assert.equal(r.why, 'first'); assert.ok(r.gain > 0);
  assert.ok(E.reply(S).notes.length > 0);
});

test('repeating yourself never brings him in', () => {
  for (let s = 1; s < 30; s++) assert.equal(play(s, () => call(2, 4, 3)), Infinity);
});

test('answering him with a small change brings him alongside in a few calls', () => {
  const counts = [];
  for (let s = 1; s <= 200; s++) { const r = rng(s); counts.push(play(s, (S, last) => last ? twist(last, r) : call(2, 4, 5))); }
  counts.sort((a, b) => a - b);
  assert.ok(counts[100] >= 5 && counts[100] <= 8, `median ${counts[100]}`);
  assert.ok(counts[190] <= 12, `slow end ${counts[190]}`);
});

test('noodling at random works too, but slower than listening', () => {
  const noodle = [], listen = [];
  for (let s = 1; s <= 200; s++) {
    const r = rng(s * 31), r2 = rng(s);
    noodle.push(play(s, () => call(...Array.from({ length: 2 + Math.floor(r() * 5) }, () => Math.floor(r() * PIPES)))));
    listen.push(play(s, (S, last) => last ? twist(last, r2) : call(2, 4, 5)));
  }
  const mid = a => a.sort((x, y) => x - y)[100];
  assert.ok(mid(noodle) > mid(listen), `${mid(noodle)} vs ${mid(listen)}`);
  assert.ok(mid(noodle) < 16, `noodling takes ${mid(noodle)}`);
});

test('leaning on the horn when he is close sends him off, and does nothing far out', () => {
  const S = night(); E.hear(S, call(1, 3)); S.c = 0.7;
  const loud = call(2, 5, 1).map(n => ({ ...n, p: 1 })), r = E.hear(S, loud);
  assert.equal(r.why, 'loud'); assert.ok(r.c < 0.5);
  const F = night(); E.hear(F, call(1, 3)); assert.notEqual(E.hear(F, loud).why, 'loud');
});

test('every answer stays on the pipes, in order, and short enough to wait for', () => {
  for (let s = 1; s <= 300; s++) {
    const r = rng(s), S = night(s, { ...E.newMeta(), nights: s % 5 });
    for (let i = 0; i < 9; i++) {
      let t = 0; const notes = Array.from({ length: 1 + Math.floor(r() * 13) }, () => { const n = { d: Math.floor(r() * PIPES), s: t + r() * 0.9, l: 0.05 + r() * 4, p: r() * 0.8 }; t = n.s + n.l; return n; });
      E.hear(S, notes); const a = E.reply(S); let end = 0;
      for (const n of a.notes) { assert.ok(Number.isInteger(n.d) && n.d >= 0 && n.d < PIPES); assert.ok(n.s >= end - 0.6 && n.l > 0.05 && Number.isFinite(n.s)); end = n.s + n.l; }
      assert.ok(end < 8, `answer lasts ${end}`);
    }
  }
});

test('a night replays exactly, including through a save', () => {
  const go = save => { let S = night(99, { ...E.newMeta(), nights: 3 }); const out = []; for (let i = 0; i < 8; i++) { E.hear(S, call(i % 9, (i * 3) % 9, (i * 5) % 9)); out.push(E.reply(S)); if (save) S = plain(S); } return plain(out); };
  assert.deepEqual(go(false), go(true));
});

test('he keeps a call, and opens a later night with it', () => {
  const S = night(); E.hear(S, call(1, 2, 5)); E.reply(S); E.hear(S, call(1, 2, 6, 4));
  const meta = E.finish(E.newMeta(), S);
  assert.equal(meta.nights, 1); assert.equal(meta.kept.length, 1);
  const o = E.open(night(3, plain(meta)));
  assert.equal(o.way, 'kept'); assert.equal(o.from, 1);
  assert.ok(E.alike(o.notes, meta.kept[0].notes) > 0.7);
});

test('every scale climbs, and harmony notes past the ends still sound', () => {
  const S = night();
  for (let k = 0; k < SCALES.length; k++) { S.scale = k; for (let d = -4; d < 14; d++) assert.ok(E.hz(S, d + 1) > E.hz(S, d)); }
  assert.equal(E.yards(1), 0); assert.ok(E.yards(0) > E.yards(0.5));
});
