// Colossal Claude: how he listens and what he sends back. No DOM, no audio, no
// Math.random. A night is plain JSON and replays exactly from its seed and calls.
//
// A call is a list of notes: { d: pipe 0..8, s: start in seconds, l: length, p: push 0..1 }.
// It Knows You pays you for being impossible to predict. This is the friendly version
// of that idea: he is drawn to a call that is partly familiar and partly new.

export const PIPES = 9;

// Five-note scales, so no two pipes ever clash badly. One per night.
export const SCALES = [
  { id: 'minor', name: 'low and plain', steps: [0, 3, 5, 7, 10] },
  { id: 'open', name: 'open water', steps: [0, 2, 5, 7, 10] },
  { id: 'hollow', name: 'hollow', steps: [0, 2, 3, 7, 8] },
  { id: 'warm', name: 'nearly warm', steps: [0, 2, 4, 7, 9] },
  { id: 'cold', name: 'cold', steps: [0, 1, 5, 7, 8] }
];

// How he is feeling tonight: which way of answering he leans toward.
export const MOODS = [
  { id: 'copycat', copy: 5, flip: 1, back: 1, graft: 2 },
  { id: 'contrary', copy: 1, flip: 5, back: 3, graft: 1 },
  { id: 'nostalgic', copy: 2, flip: 1, back: 1, graft: 5 }
];

export const LINES = { far: 0.14, stir: 0.3, shape: 0.5, head: 0.74, side: 1 };

export function createEngine(hash) {
  const roll = (S, salt) => hash(S.n++, salt, S.seed);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  // Reflect a pitch that has run off either end back onto the pipes.
  function fold(d) {
    const top = PIPES - 1; d = Math.round(d);
    while (d < 0 || d > top) d = d < 0 ? -d : 2 * top - d;
    return d;
  }
  // Pipe number to frequency. Works past both ends, for harmony.
  function hz(S, d) {
    const st = SCALES[S.scale].steps, o = Math.floor(d / 5), k = d - o * 5;
    return 440 * Math.pow(2, (S.root + 12 * o + st[k] - 69) / 12);
  }

  // ---- comparing calls ----
  // What a call is, apart from how high it starts: each step up or down, and
  // whether each note is long or short next to the others.
  function shape(notes) {
    const ls = notes.map(n => n.l).sort((a, b) => a - b), mid = ls[Math.floor((ls.length - 1) / 2)] || 1;
    return notes.map((n, i) => ({ step: i ? n.d - notes[i - 1].d : 0, long: n.l > mid * 1.6 ? 1 : 0, d: n.d }));
  }
  function gap(a, b, first) {
    if (first) return Math.min(0.3, Math.abs(a.d - b.d) * 0.06) + (a.long !== b.long ? 0.2 : 0);
    const turn = Math.sign(a.step) !== Math.sign(b.step) ? 0.4 : 0;
    return Math.min(1, turn + Math.abs(a.step - b.step) * 0.22 + (a.long !== b.long ? 0.25 : 0));
  }
  // 1 is the same call, 0 is nothing alike.
  function alike(p, q) {
    if (!p.length || !q.length) return 0;
    const a = shape(p), b = shape(q), D = [];
    for (let i = 0; i <= a.length; i++) {
      D[i] = [i];
      for (let j = 1; j <= b.length; j++) D[i][j] = !i ? j : Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + gap(a[i - 1], b[j - 1], i === 1 && j === 1));
    }
    return clamp(1 - D[a.length][b.length] / Math.max(a.length, b.length), 0, 1);
  }

  // ---- a night ----
  const newMeta = () => ({ v: 1, nights: 0, visits: 0, kept: [] });
  function newNight(meta, seed) {
    const S = { seed: seed | 0, n: 0, night: meta.nights + 1, c: 0, best: 0, side: false, sang: 0, calls: [], last: null, way: '', bored: 0, spooked: 0, cut: 0, top: null, old: meta.kept.slice(-24) };
    S.scale = S.night === 1 ? 0 : Math.floor(roll(S, 1) * SCALES.length);
    S.root = 36 + Math.floor(roll(S, 2) * 5);
    S.mood = S.night === 1 ? 0 : Math.floor(roll(S, 3) * MOODS.length);
    return S;
  }
  const ends = notes => { const n = notes[notes.length - 1]; return n ? n.s + n.l : 0; };

  // He hears a finished call. Moves him, and says why.
  function hear(S, notes) {
    const heard = S.calls.map(c => alike(notes, c.notes)), most = heard.length ? Math.max(...heard) : 0;
    const back = S.last ? alike(notes, S.last) : 0, n = notes.length;
    let why, gain;
    if (!S.calls.length) { why = 'first'; gain = 0.14; }
    else if (most > 0.9 && back < 0.9) { S.bored++; why = 'same'; gain = -0.03 * S.bored; }
    else if (n === 1) { why = 'one'; gain = 0.03; }
    else if (n > 11) { why = 'ramble'; gain = 0.02; }
    else if (back > 0.97) { why = 'exact'; gain = 0.1; }
    else if (back > 0.42) { why = 'answer'; gain = 0.19; }
    else if (most > 0.42) { why = 'built'; gain = 0.14; }
    else { why = 'new'; gain = 0.08; }
    if (why !== 'same') S.bored = 0;
    // Leaning hard on the horn right next to him is a bad idea.
    const push = Math.max(...notes.map(x => x.p));
    if (!S.side && S.c > LINES.shape && push > 0.9) { why = 'loud'; gain = -0.24; S.spooked++; }
    const was = S.c;
    S.c = clamp(S.c + gain, S.calls.length ? 0.08 : 0, 1);
    if (S.side) S.c = 1; else if (S.c > 0.985) { S.c = 1; S.side = true; }
    S.best = Math.max(S.best, S.c);
    const call = { notes, why, c: S.c };
    S.calls.push(call);
    // The call he liked most is the one he keeps.
    const worth = gain + Math.min(6, n) * 0.012;
    if (n > 1 && (!S.top || worth >= S.top.worth)) S.top = { notes, worth };
    return { why, gain, was, c: S.c, arrived: S.side && was < 1 };
  }

  // ---- his answers ----
  const WAYS = {
    tail: p => p.slice(-Math.min(p.length, 2)),
    copy: (p, S) => p.map((n, i) => i < p.length - 1 || p.length === 1 ? n : { ...n, d: fold(n.d + (roll(S, 11) < 0.5 ? 1 : -1) * (1 + Math.floor(roll(S, 12) * 2))) }),
    flip: p => p.map(n => ({ ...n, d: fold(2 * p[0].d - n.d) })),
    back: p => { const e = ends(p); return [...p].reverse().map(n => ({ ...n, s: e - n.s - n.l })); },
    graft: (p, S, old) => { const a = p.slice(0, Math.ceil(p.length / 2)), b = old.slice(Math.floor(old.length / 2)), at = ends(a) + 0.12, z = b[0].s; return [...a, ...b.map(n => ({ ...n, s: at + n.s - z }))]; }
  };
  // Slow a call down to his size and keep it a length someone will wait for.
  function settle(S, notes) {
    let out = notes.slice(0, 8), z = out[0].s, k = 1.15 + 0.35 * (1 - S.c), t = 0, prev = 0;
    out = out.map(n => {
      const rest = Math.min(0.5, Math.max(0, n.s - z - prev)); prev = n.s - z + n.l;
      const l = clamp(n.l * k, 0.34, 1.9), s = t + rest * k; t = s + l;
      return { d: fold(n.d), s, l, p: 0.4 };
    });
    const f = Math.min(1, 7 / t);
    return out.map((n, i) => ({ ...n, s: n.s * f, l: n.l * f * (i === out.length - 1 ? 1.25 : 1) }));
  }
  function reply(S) {
    const p = S.calls[S.calls.length - 1].notes, M = MOODS[S.mood];
    let way = 'tail', from = 0, old = null;
    if (S.c > LINES.stir - 0.03 && p.length > 1) {
      const past = S.calls.slice(0, -1).map((c, i) => ({ notes: c.notes, i: i + 1 })).filter(c => c.notes.length > 1 && alike(c.notes, p) < 0.8);
      const bag = ['copy', 'flip', 'back', 'graft'].filter(w => w !== S.way && (w !== 'graft' || past.length) && (w === 'copy' || S.c > 0.4));
      const list = bag.length ? bag : ['copy'], sum = list.reduce((a, w) => a + M[w], 0);
      let r = roll(S, 21) * sum; way = list[list.length - 1];
      for (const w of list) { r -= M[w]; if (r < 0) { way = w; break; } }
      if (way === 'graft') { const o = past[Math.floor(roll(S, 22) * past.length)]; old = o.notes; from = o.i; }
    } else if (p.length === 1) way = 'tail';
    const notes = settle(S, WAYS[way](p, S, old));
    S.last = notes; S.way = way;
    return { notes, way, from, whole: p.length <= 2 };
  }

  // He starts it himself: with a call you taught him on another night if he has one.
  function open(S) {
    if (S.old.length) {
      const k = S.old[Math.floor(roll(S, 31) * S.old.length)], notes = settle(S, k.notes);
      S.last = notes; S.way = 'kept'; return { notes, way: 'kept', from: k.night };
    }
    const n = 2 + Math.floor(roll(S, 32) * 2), notes = []; let d = 3 + Math.floor(roll(S, 33) * 4), s = 0;
    for (let i = 0; i < n; i++) { const l = 0.6 + roll(S, 34) * 0.7; notes.push({ d: fold(d), s, l, p: 0.4 }); s += l + 0.08; d += Math.floor(roll(S, 35) * 5) - 2 || 1; }
    S.last = settle(S, notes); S.way = 'own'; return { notes: S.last, way: 'own', from: 0 };
  }

  // Singing with you: how many pipes away from yours he sits for this breath.
  const HARMONY = [2, 3, -2, 5, 2, 4];
  const beside = S => HARMONY[Math.floor(roll(S, 41) * HARMONY.length)];
  // Where he lands when you let go: the nearest first or fourth note of the scale.
  const home = d => { let best = 0; for (let k = -5; k < 15; k++) if ((((k % 5) + 5) % 5 === 0 || ((k % 5) + 5) % 5 === 3) && Math.abs(k - d) < Math.abs(best - d)) best = k; return best; };

  function finish(meta, S) {
    const m = { ...meta, nights: meta.nights + 1, visits: meta.visits + (S.side ? 1 : 0), kept: [...meta.kept] };
    if (S.top) m.kept.push({ night: S.night, notes: S.top.notes.slice(0, 8).map(n => ({ d: n.d, s: +n.s.toFixed(2), l: +n.l.toFixed(2), p: +n.p.toFixed(2) })) });
    m.kept = m.kept.slice(-24);
    return m;
  }
  const yards = c => c >= 1 ? 0 : Math.max(20, Math.round((640 * Math.pow(1 - c, 1.25)) / 10) * 10);

  return { fold, hz, alike, newMeta, newNight, hear, reply, open, beside, home, finish, yards, ends };
}
