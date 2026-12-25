import test from 'node:test';
import assert from 'node:assert/strict';
import { hash } from '../lib/random.js';
import { createEngine, UPGRADES, OMENS, TUNE, short } from '../src/it-knows-you/engine.js';

const E = createEngine(hash);
const fresh = (seed = 5) => E.newRun(E.newMeta(), seed);
const feed = (S, moves) => { for (const m of moves) { S.target = Infinity; S.blood = 99; S.max = 99; E.step(S, m); } return S; };

test('the guess is locked before you move, and does not depend on the move', () => {
  const a = feed(fresh(), [0, 0, 1, 0, 0]), b = JSON.parse(JSON.stringify(a));
  assert.equal(a.g, b.g);
  const ga = a.g, x = E.step(a, 0), y = E.step(b, 1);
  assert.equal(x.g, ga); assert.equal(y.g, ga);
  assert.notEqual(x.caught, y.caught);
});

test('the same seed and moves replay exactly, including through a save', () => {
  const m = [0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0];
  const a = feed(fresh(9), m); let b = fresh(9);
  for (const v of m) { b = JSON.parse(JSON.stringify(b)); feed(b, [v]); }
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});

test('it gets sure of someone who repeats, and betrayal then pays far more', () => {
  const S = fresh(); const start = E.price(S, 1).pay;
  feed(S, [0, 0, 0, 0, 0, 0]);
  assert.equal(S.g, 0); assert.ok(S.p > 0.85, `only ${S.p}`);
  assert.ok(E.price(S, 1).pay > start * 20);
});

test('it reads patterns well above chance and a random player at about chance', () => {
  const rate = (next, floor) => { let S = fresh(3); S.floor = floor; let hits = 0; for (let i = 0; i < 400; i++) { S.target = Infinity; S.blood = 99; S.max = 99; const ev = E.step(S, next(i)); if (i > 60) hits += ev.caught; } return hits / 339; };
  assert.ok(rate(i => i % 2, 3) > 0.95, 'alternating');
  assert.ok(rate(i => [0, 0, 0, 1][i % 4], 5) > 0.9, 'three then one');
  const r = rate(i => hash(i, 4, 99) < 0.5 ? 0 : 1, 9);
  assert.ok(r > 0.4 && r < 0.6, `random read at ${r}`);
});

test('amnesia makes it unsure again', () => {
  const S = feed(fresh(), [0, 0, 0, 0, 0, 0]); S.wipes = 1; assert.ok(S.p > 0.85);
  assert.ok(E.wipe(S)); assert.ok(S.p < 0.6); assert.ok(!E.wipe(S));
});

test('every upgrade can be taken, and each pay upgrade raises the pay it describes', () => {
  for (const u of UPGRADES) {
    const S = fresh(); S.phase = 'draft'; S.offer = [u.id];
    assert.ok(E.take(S, u.id), u.id); assert.equal(S.floor, 2); assert.equal(S.up[u.id], 1);
  }
  const set = { p: 0.9, streak: 3, leash: 3, slips: 4, blood: 3, max: 20, teeth: 2, growth: 0, compound: 1, omens: [], moves: [{ m: 0 }], up: {} };
  const at = (id, m, o = {}) => { const S = Object.assign(fresh(), set, o); const a = E.price(S, m).pay; S.up = { [id]: 1 }; return E.price(S, m).pay / a; };
  const near = (a, b) => assert.ok(Math.abs(a - b) < b * 0.06, `${a} is not ${b}`);
  near(at('elbows', 1), 1.5); near(at('lefty', 0), 1.6); near(at('lefty', 1), 1); near(at('righty', 1), 1.6);
  near(at('feet', 1), 1.9); near(at('bitter', 1), 2.05); near(at('zigzag', 1), 1.5); near(at('zigzag', 0), 1);
  near(at('stubborn', 0), 1.7); near(at('con', 1), 2); near(at('con', 1, { p: 0.8 }), 1); near(at('small', 1, { p: 0.55 }), 2);
  near(at('tongue', 1), 2.5); near(at('missing', 1), 1 + 0.08 * 17); near(at('teeth', 1), 1.3); near(at('fifth', 1), 3);
  near(at('glass', 1), 2.5); near(at('wish', 1), 4); near(at('wish', 1, { blood: 4 }), 1);
});

test('blood upgrades do what they say', () => {
  const caught = (up, o = {}) => { const S = Object.assign(fresh(), { up, target: Infinity }, o); const ev = E.step(S, S.g); return [S, ev]; };
  const full = TUNE.blood;
  assert.equal(caught({})[0].blood, full - 1);
  assert.equal(caught({ scab: 1 }, { bites: 4 })[0].blood, full);
  assert.equal(caught({ wound: 1 }, { blood: 10 })[0].blood, 11);
  assert.equal(caught({}, { omens: ['thirst'] })[0].blood, full - 2);
  const [H, ev] = caught({ heart: 1 }, { blood: 1 }); assert.ok(ev.heart); assert.equal(H.blood, 6); assert.equal(H.up.heart, 0);
  assert.equal(caught({}, { blood: 1 })[0].phase, 'dead');
  const S = Object.assign(fresh(), { up: { leech: 1 }, blood: 10, p: 0.85, target: Infinity }); E.step(S, 1 - S.g); assert.equal(S.blood, 11);
});

test('the third door gives both of you three ways', () => {
  const S = fresh(); S.phase = 'draft'; S.offer = ['door']; E.take(S, 'door');
  assert.equal(S.K, 3); S.target = Infinity; S.blood = S.max = 500;
  const g = new Set(); for (let i = 0; i < 80; i++) { E.step(S, i % 3); g.add(S.g); }
  assert.deepEqual([...g].sort(), [0, 1, 2]);
});

test('bot players always reach an end, on every kind of floor, with sane numbers', () => {
  const seen = new Set();
  for (let i = 0; i < 120; i++) {
    const S = E.newRun(E.newMeta(), i * 31 + 7); let k = 0;
    while (S.phase !== 'dead' && k++ < 20000) {
      if (S.phase === 'draft') { assert.ok(S.offer.length >= 3); E.take(S, S.offer[k % S.offer.length]); S.omens.forEach(o => seen.add(o)); }
      else {
        assert.ok(S.p >= 1 / S.K - 1e-9 && S.p <= 0.97 + 1e-9);
        assert.ok(S.blood > 0 && S.blood <= S.max);
        E.step(S, S.p > 0.8 && hash(k, i, 2) < 0.6 ? (S.g + 1) % S.K : hash(k, i, 3) < 0.7 ? S.g : (S.g + 1) % S.K);
        assert.ok(Number.isFinite(S.score));
      }
    }
    assert.equal(S.phase, 'dead');
  }
  assert.equal(seen.size, OMENS.length);
});

test('it carries a run over to the next one, and can be made to forget', () => {
  const S = feed(fresh(), Array(20).fill(0)); let M = E.endRun(E.newMeta(), S);
  assert.equal(M.runs, 1); assert.ok(E.newRun(M, 1).p > 0.6); assert.equal(E.newRun(M, 1).g, 0);
  M = E.forget(M); assert.ok(E.newRun(M, 1).p < 0.51); assert.equal(M.runs, 1);
});

test('habits are counted from real moves and compared with chance', () => {
  const S = feed(fresh(), Array.from({ length: 30 }, (_, i) => i % 2));
  const h = E.tellHabits(E.habits(S.moves));
  const b = h.find(x => x.k === 'bitten'); assert.ok(b.yes); assert.equal(b.c, b.n);
  assert.ok(!h.some(x => x.k === 'left'));
});

test('the altar charges teeth and gets dearer', () => {
  const M = { ...E.newMeta(), teeth: 20 }, a = E.altarCost(M, 'grudge'), B = E.buy(M, 'grudge');
  assert.equal(B.teeth, 20 - a); assert.ok(E.altarCost(B, 'grudge') > a); assert.equal(M.teeth, 20);
  assert.equal(E.buy({ ...M, teeth: 0 }, 'grudge'), null);
});

test('numbers stay readable however large', () => {
  assert.equal(short(1234), '1,234'); assert.equal(short(12345), '12.3K'); assert.equal(short(4.56e8), '456M');
  assert.equal(short(1e6), '1.00M'); assert.match(short(1e60), /e60$/);
});
