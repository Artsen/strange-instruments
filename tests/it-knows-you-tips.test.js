import test from 'node:test';
import assert from 'node:assert/strict';
import { hash } from '../lib/random.js';
import { createEngine, OMENS, TUNE } from '../src/it-knows-you/engine.js';
import { OPENING, TEETH, nextTip } from '../src/it-knows-you/tips.js';

const E = createEngine(hash);
const play = (S, told, seen) => { const o = OMENS.find(x => x.id === S.omens[0]) || null; const t = nextTip(S, told, { pay: 1, curse: o, heal: TUNE.heal }); if (t) { assert.ok(!told[t.id], `${t.id} shown twice`); told[t.id] = 1; seen.push(t.id); } return t; };

test('a new player meets the ideas in order, one at a time, each once', () => {
  const S = E.newRun(E.newMeta(), 5), told = {}, seen = [];
  assert.equal(play(S, told, seen), null, 'nothing before the first step');
  E.step(S, 0); assert.equal(play(S, told, seen).id, 'sure');
  for (let i = 0; i < 6 && !told.break; i++) { E.step(S, 0); play(S, told, seen); }
  assert.deepEqual(seen, ['sure', 'break']);
  assert.ok(S.p >= 0.88);
  S.score = S.target; E.step(S, 1 - S.g); assert.equal(play(S, told, seen).id, 'draft');
});

test('the advice to go the same way works within a few steps', () => {
  for (let seed = 1; seed < 60; seed++) { const S = E.newRun(E.newMeta(), seed * 77); let n = 0; while (S.p < 0.88) { E.step(S, 0); n++; } assert.ok(n <= 4, `took ${n}`); assert.equal(S.g, 0, 'and it expects that same way'); }
});

test('one good slip on floor 1 clears it, as the cards imply', () => {
  const S = E.newRun(E.newMeta(), 5); while (S.p < 0.9) E.step(S, 0);
  assert.ok(E.price(S, 1).pay >= E.target(1));
});

test('the first curse never punishes going the same way', () => {
  for (let s = 0; s < 50; s++) { assert.deepEqual(E.omensFor(s, 1), []); assert.deepEqual(E.omensFor(s, 2), []); assert.deepEqual(E.omensFor(s, 3), ['cold']); }
});

test('later cards come up when they matter, and only then', () => {
  const all = { sure: 1, break: 1, draft: 1 }, at = o => nextTip(Object.assign(E.newRun(E.newMeta(), 5), { moves: [{ m: 0 }] }, o), { ...all }, { curse: o.omens && OMENS.find(x => x.id === o.omens[0]), heal: 9 });
  assert.equal(at({}), null);
  assert.equal(at({ blood: 7 }).id, 'low');
  assert.match(at({ blood: 7 }).text, /^Small slips/); assert.match(at({ blood: 7, score: 340 }).text, /^One slip clears/);
  assert.equal(at({ floor: 3, omens: ['cold'] }).id, 'curse');
  assert.equal(at({ floor: 4 }).id, 'onto');
  assert.equal(at({ phase: 'dead', blood: 0 }), null);
  const S = Object.assign(E.newRun(E.newMeta(), 5), { moves: [{ m: 0 }], omens: ['shut'], p: 0.95 });
  assert.notEqual((nextTip(S, {}, { curse: OMENS.find(o => o.id === 'shut') }) || {}).id, 'break', 'never gives away how sure it is when its eyes are shut');
});

test('cards are short enough to read at a glance', () => {
  for (const t of [...OPENING, TEETH]) assert.ok(t.text.split(' ').length <= 36, `${t.title}: ${t.text.split(' ').length} words`);
});
