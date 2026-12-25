// It Knows You: rules and the predictor. No DOM, no Math.random. All run state is
// plain JSON, so a run can be saved, reloaded and replayed from its seed.
//
// Each turn the thing locks a guess before you move. If it is right it bites; if it
// is wrong you are paid by how sure it was.

// kind: c common, u uncommon, r rare. max: most copies you can hold (default endless).
export const UPGRADES = [
  { id: 'skin', name: 'Loose Skin', kind: 'c', text: '+4 most blood, and heal 4.' },
  { id: 'elbows', name: 'Sharp Elbows', kind: 'c', text: 'Every slip pays +50%.' },
  { id: 'lefty', name: 'Left-Handed Lie', kind: 'c', text: 'Slipping left pays x1.6.' },
  { id: 'righty', name: 'Right-Handed Lie', kind: 'c', text: 'Slipping right pays x1.6.' },
  { id: 'feet', name: 'Quick Feet', kind: 'c', text: 'Each slip in a row adds +30% to the next.' },
  { id: 'bitter', name: 'Bitter Blood', kind: 'c', text: 'Each bite in a row adds +35% to your next slip.' },
  { id: 'zigzag', name: 'Zigzag', kind: 'c', text: 'Slipping by switching sides pays x1.5.' },
  { id: 'stubborn', name: 'Stubborn', kind: 'c', text: 'Slipping by going the same way again pays x1.7.' },
  { id: 'con', name: 'Long Con', kind: 'c', text: 'Slips pay x2 when it was 85% sure or more.' },
  { id: 'small', name: 'Small Lies', kind: 'c', text: 'Slips pay x2 when it was under 60% sure.' },
  { id: 'meat', name: 'Fresh Meat', kind: 'c', text: 'Heal 2 more after every floor.' },
  { id: 'scab', name: 'Scab', kind: 'c', max: 2, text: 'Every 5th bite does nothing. Take it twice for every 4th.' },
  { id: 'tongue', name: 'Second Tongue', kind: 'u', text: 'After 3 or more bites in a row, your next slip pays x2.5.' },
  { id: 'amnesia', name: 'Amnesia', kind: 'u', max: 3, text: 'Once a floor, wipe its memory of you.' },
  { id: 'tell', name: 'The Tell', kind: 'u', max: 3, text: 'Every 5th guess, its eye leans toward what it guessed. More copies, more often.' },
  { id: 'flattery', name: 'Flattery', kind: 'u', max: 4, text: 'It gets cocky: it feels surer than it should, so slips pay more.' },
  { id: 'missing', name: 'Blood Price', kind: 'u', text: 'Slips pay +8% for each blood you are missing.' },
  { id: 'teeth', name: 'Tooth Collector', kind: 'u', text: 'Each tooth you knock out this run adds +15% to every slip.' },
  { id: 'gather', name: 'Gathering Dark', kind: 'u', text: 'Every slip adds +4% to all later slips this run.' },
  { id: 'leech', name: 'Leech', kind: 'u', max: 2, text: 'Heal 1 when you slip while it was 80% sure or more.' },
  { id: 'fifth', name: 'Fifth Step', kind: 'u', text: 'Every 5th slip pays x3.' },
  { id: 'door', name: 'Third Door', kind: 'r', max: 1, text: 'A new way out, straight through it. Harder to guess, for both of you.' },
  { id: 'double', name: 'Doppelganger', kind: 'r', text: '40% chance that a slip pays twice.' },
  { id: 'glass', name: 'Glass Bones', kind: 'r', text: 'Every slip pays x2.5. Your most blood is cut by a third.' },
  { id: 'wish', name: 'Death Wish', kind: 'r', text: 'Slips pay x4 at 3 blood or less.' },
  { id: 'wound', name: 'Old Wound', kind: 'r', max: 3, text: 'The first bite on each floor heals 1 instead.' },
  { id: 'compound', name: 'Compound Lie', kind: 'r', text: 'Every floor you clear from now on adds another x1.2.' },
  { id: 'heart', name: 'Second Heart', kind: 'r', text: 'The next time you would die, get up with 6 blood instead.' }
];

export const OMENS = [
  { id: 'breath', name: 'It holds its breath', text: 'Move within 3 seconds or it bites.' },
  { id: 'shut', name: 'Eyes shut', text: 'You cannot see how sure it is.' },
  { id: 'thirst', name: 'Thirst', text: 'Every bite takes 2 blood.' },
  { id: 'long', name: 'Long memory', text: 'It thinks like it does three floors down.' },
  { id: 'cold', name: 'Cold stairs', text: 'Slips pay nothing when it was under 65% sure.' },
  { id: 'narrow', name: 'Narrow stairs', text: 'A 4th step the same way costs 1 blood.' }
];

// Bought with teeth between runs. cost grows by `grow` each level, without a ceiling
// unless `max` is set.
export const ALTAR = [
  { id: 'grudge', name: 'Old Grudge', text: '+10% pay on every slip, for good.', cost: 4, grow: 1.35 },
  { id: 'thick', name: 'Thicker Blood', text: '+1 most blood, for good.', cost: 5, grow: 1.45 },
  { id: 'haggle', name: 'Haggler', text: '+1 redraw each run.', cost: 8, grow: 2, max: 4 },
  { id: 'gift', name: 'Parting Gift', text: 'Start each run with a random common upgrade.', cost: 15, grow: 2.2, max: 4 },
  { id: 'palm', name: 'Wider Palm', text: 'Choose from four upgrades, not three.', cost: 30, grow: 1, max: 1 }
];

// What it learns to notice, by floor.
export const LESSONS = {
  1: 'It watches your last move.',
  2: 'Now it notices when you repeat and when you switch.',
  3: 'Now it counts how long you stay on one side.',
  4: 'It is noticing that you betray it when it looks sure.',
  5: 'Its memory is getting longer.',
  6: 'Now it watches what you do after a bite.',
  7: 'Now it remembers how you got away.',
  8: 'It can see which side pays you more.'
};

// The numbers that set the difficulty. Tuned by running thousands of scripted players.
export const TUNE = { base: 9, pow: 1.7, blood: 24, heal: 9, rest: 10, first: 340, grow: 1.33, steep: 1.018 };

export function createEngine(hash, tune = {}) {
  const N = { ...TUNE, ...tune };
  const CAP = 0.97, DECAY = 0.86, LOSS = 0.9, ETA = 1.2;
  const byId = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
  const roll = (S, salt) => hash(S.n++, salt, S.seed);
  const has = (S, id) => S.up[id] || 0;
  const omen = (S, id) => S.omens.includes(id);
  const last = S => S.moves[S.moves.length - 1];

  // ---- the predictor ----
  // Many small experts each count what you did in one kind of situation. Their
  // votes are weighted by how well each has been reading you lately.
  const level = S => S.floor + (omen(S, 'long') ? 3 : 0);
  const memory = S => Math.min(9, Math.ceil(level(S) / 2));

  function runLength(S) {
    const h = S.moves; let n = 0;
    for (let i = h.length - 1; i >= S.from && h[i].m === h[h.length - 1].m; i--) n++;
    return n;
  }

  // [expert, key, relative]. Relative experts predict "same, or how far you moved"
  // rather than a fixed side.
  function contexts(S) {
    const h = S.moves, n = h.length - S.from, f = level(S), K = S.K;
    const out = [['A0', 'A0', 0]];
    const at = i => h[h.length - i];
    for (let k = 1, s = ''; k <= memory(S) && k <= n; k++) { s += at(k).m; out.push(['A' + k, 'A' + s, 0]); }
    if (!n) return out;
    if (f >= 2) for (let k = 1, s = ''; k <= Math.min(4, Math.ceil(f / 3)) && k < n; k++) {
      s += (at(k).m - at(k + 1).m + K) % K; out.push(['W' + k, 'W' + s, 1]);
    }
    if (f >= 3) out.push(['R', 'R' + Math.min(9, runLength(S)), 1]);
    if (f >= 6) { out.push(['C1', 'C' + at(1).c, 1]); out.push(['J', 'J' + Math.min(6, S.leash), 1]); }
    if (f >= 7 && n > 1) out.push(['C2', 'D' + at(1).c + at(2).c + (at(1).m === at(2).m ? 's' : 'x'), 1]);
    if (f >= 8) { const r = richest(S); if (r >= 0) out.push(['G', 'G' + r, 0]); }
    return out;
  }

  const total = c => c.reduce((a, b) => a + b, 0);

  function think(S) {
    const K = S.K, a = Math.max(0.12, 0.36 - 0.02 * level(S)), prev = last(S);
    const ctx = contexts(S), mix = new Array(K).fill(0), votes = [];
    let W = 0;
    for (const [name, key, rel] of ctx) {
      const c = S.T[key] || [], n = total(c), d = new Array(K);
      for (let m = 0; m < K; m++) {
        const slot = rel ? (m - prev.m + K) % K : m;
        d[m] = ((c[slot] || 0) + a) / (n + K * a);
      }
      const w = Math.exp(-ETA * (S.L[name] ?? 7)) * (n / (n + 0.6) + 1e-4);
      votes.push([name, d]);
      for (let m = 0; m < K; m++) mix[m] += w * d[m];
      W += w;
    }
    for (let m = 0; m < K; m++) mix[m] /= W;
    S.votes = votes; S.base = mix.slice();
    const top = argmax(S, mix);
    S.top = top; S.topP = mix[top];
    // Second thoughts: how often do you go along with it when it is this sure?
    S.meta = null;
    if (level(S) >= 4) {
      const z = zone(mix[top], K), c = S.T['Z' + z] || [0, 0], n = c[0] + c[1];
      if (n > 1.4) {
        const go = (c[0] + a) / (n + 2 * a), dz = mix.map((_, m) => m === top ? go : (1 - go) / (K - 1));
        const wz = Math.exp(-ETA * (S.L['Z' + z] ?? 3)) * n / (n + 1), wb = Math.exp(-ETA * (S.L['B' + z] ?? 3));
        for (let m = 0; m < K; m++) mix[m] = (wz * dz[m] + wb * mix[m]) / (wz + wb);
        S.meta = dz;
      }
    }
    const g = argmax(S, mix);
    S.g = g;
    let p = mix[g];
    for (let i = 0; i < has(S, 'flattery'); i++) p += (1 - p) * 0.3;
    S.p = Math.min(CAP, p);
    S.lean = has(S, 'tell') > 0 && (S.moves.length + 1) % (6 - has(S, 'tell')) === 0;
    return S;
  }

  // Ten steps of sureness, from a blind guess to certain.
  const zone = (p, K) => Math.min(9, Math.floor((p - 1 / K) / (1 - 1 / K) * 10 + 1e-9));

  function argmax(S, d) {
    let best = 0, tie = 1;
    for (let i = 1; i < d.length; i++) {
      if (d[i] > d[best] + 1e-9) { best = i; tie = 1; }
      else if (Math.abs(d[i] - d[best]) <= 1e-9 && roll(S, 11) < 1 / ++tie) best = i;
    }
    return best;
  }

  function learn(S, m) {
    const K = S.K, prev = last(S);
    for (const [name, d] of S.votes) { S.L[name] = LOSS * (S.L[name] ?? 7) - Math.log(Math.max(1e-3, d[m])); }
    // How well first and second thoughts did, kept apart for each level of sureness.
    const z = zone(S.topP, K), slip = d => -Math.log(Math.max(1e-3, d[m]));
    S.L['B' + z] = 0.7 * (S.L['B' + z] ?? 3) + slip(S.base);
    if (S.meta) S.L['Z' + z] = 0.7 * (S.L['Z' + z] ?? 3) + slip(S.meta);
    const bump = (key, slot, size) => {
      const c = S.T[key] || (S.T[key] = new Array(size).fill(0));
      while (c.length < size) c.push(0);
      for (let i = 0; i < c.length; i++) c[i] *= DECAY;
      c[slot] += 1;
    };
    for (const [, key, rel] of contexts(S)) bump(key, rel ? (m - prev.m + K) % K : m, K);
    bump('Z' + zone(S.topP, K), m === S.top ? 0 : 1, 2);
  }

  // ---- pay ----
  // What slipping to side m would pay right now, and why.
  function price(S, m) {
    const K = S.K, p = S.p, prev = last(S), parts = [];
    let pay = N.base * Math.pow((K - 1) * p / (1 - p), N.pow);
    const plus = 0.5 * has(S, 'elbows') + 0.1 * S.grudge + 0.3 * has(S, 'feet') * S.streak
      + 0.35 * has(S, 'bitter') * S.leash + 0.08 * has(S, 'missing') * (S.max - S.blood)
      + 0.15 * has(S, 'teeth') * S.teeth + S.growth;
    pay *= 1 + plus;
    const x = (id, ok, f) => { const n = has(S, id); if (n && ok) { const v = Math.pow(f, n); pay *= v; parts.push([byId[id].name, v]); } };
    x('lefty', m === 0, 1.6);
    x('righty', m === 1, 1.6);
    x('zigzag', prev && m !== prev.m, 1.5);
    x('stubborn', prev && m === prev.m, 1.7);
    x('con', p >= 0.85, 2);
    x('small', p < 0.6, 2);
    x('tongue', S.leash >= 3, 2.5);
    x('fifth', (S.slips + 1) % 5 === 0, 3);
    x('glass', true, 2.5);
    x('wish', S.blood <= 3, 4);
    if (S.compound > 1) { pay *= S.compound; parts.push(['Compound Lie', S.compound]); }
    if (omen(S, 'cold') && p < 0.65) pay = 0;
    return { pay: Math.round(pay), plus, parts };
  }

  function richest(S) {
    // Uses only side bonuses, so it does not depend on the guess being made now.
    const v = [];
    const prev = last(S);
    for (let m = 0; m < S.K; m++) {
      let w = 1;
      if (m === 0) w *= Math.pow(1.6, has(S, 'lefty'));
      if (m === 1) w *= Math.pow(1.6, has(S, 'righty'));
      if (prev) w *= m === prev.m ? Math.pow(1.7, has(S, 'stubborn')) : Math.pow(1.5, has(S, 'zigzag'));
      v.push(w);
    }
    let b = 0, ties = 0;
    for (let m = 1; m < v.length; m++) { if (v[m] > v[b] + 1e-9) { b = m; ties = 0; } else if (Math.abs(v[m] - v[b]) < 1e-9) ties++; }
    return ties ? -1 : b;
  }

  // ---- floors ----
  const target = f => Math.round(N.first * Math.pow(N.grow, f - 1) * Math.pow(N.steep, (f - 1) * (f - 1)) / 5) * 5;

  function omensFor(seed, f) {
    const n = f >= 18 ? 2 : f >= 12 || f % 3 === 0 ? 1 : 0, pool = OMENS.map(o => o.id), out = [];
    // The first omen is always a gentle one.
    if (f === 3) return [['narrow', 'cold'][Math.floor(hash(f, 77, seed) * 2)]];
    for (let i = 0; i < n; i++) out.push(pool.splice(Math.floor(hash(f, 77 + i, seed) * pool.length), 1)[0]);
    return out;
  }

  function newMeta() {
    return { v: 1, runs: 0, best: 0, big: 0, teeth: 0, altar: {}, T: {}, hab: {}, seen: 0, guesses: 0, hits: 0, chance: 0 };
  }

  function newRun(meta, seed) {
    const lv = id => meta.altar[id] || 0;
    const S = {
      v: 1, seed: seed | 0, n: 1, K: 2, floor: 1, score: 0, target: target(1), blood: N.blood + lv('thick'), max: N.blood + lv('thick'),
      moves: [], from: 0, up: {}, order: [], streak: 0, leash: 0, slips: 0, bites: 0, floorBites: 0, growth: 0, compound: 1,
      teeth: 0, earned: 0, grudge: lv('grudge'), redraws: 1 + lv('haggle'), palm: 3 + lv('palm'), wipes: 0, omens: [],
      T: {}, L: {}, phase: 'play', offer: [], big: 0, bigP: 0, chance: 0, hits: 0, knew: 0
    };
    // It starts out half-remembering who you were last time.
    for (const k in meta.T) { const n = total(meta.T[k]), f = Math.min(1, 1.6 / n); S.T[k] = meta.T[k].map(v => v * f); S.knew = 1; }
    const commons = UPGRADES.filter(u => u.kind === 'c');
    for (let i = 0; i < lv('gift'); i++) take(S, commons[Math.floor(roll(S, 5) * commons.length)].id, true);
    return think(S);
  }

  // m: 0 left, 1 right, 2 through, -1 too slow. Returns what happened, for the page to show.
  function step(S, m) {
    if (S.phase !== 'play') return null;
    const slow = m < 0, caught = slow || m === S.g;
    const ev = { m, g: S.g, p: S.p, caught, slow, pay: 0, times: 1, parts: [], bite: 0, heal: 0, tooth: 0, step: 0, clear: false, dead: false, heart: false, streak: 0, leash: S.leash };
    if (caught) {
      S.bites++; S.floorBites++;
      let bite = omen(S, 'thirst') ? 2 : 1;
      const scab = has(S, 'scab');
      if (scab && S.bites % (6 - scab) === 0) { bite = 0; ev.parts.push(['Scab', 0]); }
      if (S.floorBites <= has(S, 'wound')) { bite = 0; ev.heal += heal(S, 1); ev.parts.push(['Old Wound', 0]); }
      ev.bite = bite; S.blood -= bite;
    } else {
      const q = price(S, m), d = has(S, 'double') * 0.4;
      ev.parts = q.parts; ev.times = 1 + Math.floor(d) + (roll(S, 21) < d % 1 ? 1 : 0);
      ev.pay = q.pay * ev.times;
      S.score += ev.pay; S.slips++;
      S.growth += 0.04 * has(S, 'gather');
      if (S.p >= 0.9) { S.teeth++; S.earned++; ev.tooth = 1; }
      if (S.p >= 0.8 && has(S, 'leech')) ev.heal += heal(S, has(S, 'leech'));
      if (ev.pay > S.big) { S.big = ev.pay; S.bigP = S.p; }
    }
    if (!slow) {
      S.chance += 1 / S.K; if (caught) S.hits++;
      learn(S, m);
      S.moves.push({ m, g: S.g, c: caught ? 1 : 0, p: Math.round(S.p * 100), k: S.K });
      if (omen(S, 'narrow') && runLength(S) >= 4 && S.score < S.target) { S.blood--; ev.step = 1; }
    }
    if (caught) { S.leash++; S.streak = 0; } else { S.leash = 0; S.streak++; }
    ev.streak = S.streak;
    if (S.score >= S.target) {
      ev.clear = true;
      const over = Math.min(5, Math.floor(Math.log2(Math.max(1, S.score / S.target))));
      ev.over = over; ev.floor = S.floor;
      if (S.blood < 0) S.blood = 0;
      ev.healed = heal(S, N.heal + 2 * has(S, 'meat') + over);
      ev.earned = 1 + Math.floor(S.floor / 5) + (over >= 2 ? 1 : 0);
      S.earned += ev.earned;
      if (has(S, 'compound')) S.compound *= Math.pow(1.2, has(S, 'compound'));
      S.phase = 'draft'; deal(S);
    } else if (S.blood <= 0) {
      if (has(S, 'heart')) { S.up.heart--; S.blood = Math.min(S.max, 6); ev.heart = true; think(S); }
      else { S.blood = 0; S.phase = 'dead'; ev.dead = true; }
    } else if (!slow) think(S);
    return ev;
  }

  function heal(S, n) { const b = S.blood; S.blood = Math.min(S.max, S.blood + n); return S.blood - b; }

  function deal(S) {
    const f = S.floor, w = { c: 60, u: 30 + f, r: 7 + f }, pool = UPGRADES.filter(u => !(u.max && has(S, u.id) >= u.max));
    S.offer = [];
    while (S.offer.length < S.palm && pool.length) {
      // Pick a rarity, then an upgrade in it, so a long common list does not crowd out rares.
      const kinds = ['c', 'u', 'r'].filter(k => pool.some(u => u.kind === k));
      let t = roll(S, 31) * kinds.reduce((a, k) => a + w[k], 0), kind = kinds[kinds.length - 1];
      for (const k of kinds) { t -= w[k]; if (t < 0) { kind = k; break; } }
      const opts = pool.filter(u => u.kind === kind), u = opts[Math.floor(roll(S, 32) * opts.length)];
      S.offer.push(u.id); pool.splice(pool.indexOf(u), 1);
    }
  }

  function redraw(S) { if (S.phase !== 'draft' || S.redraws < 1) return false; S.redraws--; deal(S); return true; }

  function take(S, id, quiet) {
    if (!quiet && (S.phase !== 'draft' || !S.offer.includes(id))) return false;
    S.up[id] = has(S, id) + 1;
    if (!S.order.includes(id)) S.order.push(id);
    if (id === 'skin') { S.max += 4; heal(S, 4); }
    if (id === 'glass') { S.max = Math.max(3, Math.ceil(S.max * 2 / 3)); S.blood = Math.min(S.blood, S.max); }
    if (id === 'door') S.K = 3;
    if (!quiet) descend(S);
    return true;
  }

  // Take no upgrade and heal instead.
  function rest(S) { if (S.phase !== 'draft') return 0; const h = heal(S, N.rest); descend(S); return h; }

  function descend(S) {
    S.floor++; S.score = 0; S.target = target(S.floor); S.omens = omensFor(S.seed, S.floor);
    S.floorBites = 0; S.wipes = has(S, 'amnesia'); S.offer = []; S.phase = 'play';
    think(S);
  }

  function wipe(S) {
    if (S.phase !== 'play' || S.wipes < 1) return false;
    S.wipes--; S.T = {}; S.L = {}; S.from = S.moves.length; think(S); return true;
  }

  // ---- what it learned about you ----
  // Plain counts from the moves you really made: [times yes, times in all, times a
  // coin (or a three-sided die, once there are three doors) would have said yes].
  function habits(moves) {
    const t = {};
    const add = (k, yes, chance) => { const c = t[k] || (t[k] = [0, 0, 0]); c[0] += yes ? 1 : 0; c[1]++; c[2] += chance; };
    moves.forEach((v, i) => {
      const a = moves[i - 1], b = moves[i - 2], sw = (v.k - 1) / v.k;
      add('left', v.m === 0, 1 / v.k);
      if (a) add(a.c ? 'bitten' : 'slipped', v.m !== a.m, sw);
      if (a && b && a.m === b.m) add('twice', v.m !== a.m, sw);
      if (v.p >= 80) add('sure', !v.c, sw);
    });
    return t;
  }
  // The habits that stand out from chance, strongest first. yes says which way it leans.
  function tellHabits(t, min = 6) {
    return Object.entries(t).filter(([, [, n]]) => n >= min).map(([k, [y, n, e]]) => {
      const yes = y >= e, c = yes ? y : n - y, ex = yes ? e / n : 1 - e / n;
      return { k, yes, c, n, rate: c / n, chance: ex, z: (c / n - ex) / Math.sqrt(ex * (1 - ex) / n) };
    }).filter(h => h.rate - h.chance >= 0.12 && h.rate >= 0.5).sort((a, b) => b.z - a.z);
  }

  // Fold a finished run into what lasts.
  function endRun(meta, S) {
    const M = JSON.parse(JSON.stringify(meta));
    M.runs++; M.best = Math.max(M.best, S.floor); M.big = Math.max(M.big, S.big); M.teeth += S.earned;
    M.guesses += S.moves.length; M.hits += S.hits; M.chance += S.chance;
    for (const k in M.T) { M.T[k] = M.T[k].map(v => v * 0.75); }
    for (const k in S.T) { const c = M.T[k] || (M.T[k] = []); S.T[k].forEach((v, i) => { c[i] = (c[i] || 0) + v * 0.5; }); }
    // Keep only what it has seen enough of, so the save stays small.
    M.T = Object.fromEntries(Object.entries(M.T).map(([k, c]) => [k, c.map(v => +(v || 0).toFixed(2))]).filter(([, c]) => total(c) > 0.4)
      .sort((a, b) => total(b[1]) - total(a[1])).slice(0, 260));
    const t = habits(S.moves);
    for (const k in t) { const c = M.hab[k] || (M.hab[k] = [0, 0, 0]); t[k].forEach((v, i) => { c[i] += v; }); }
    return M;
  }

  const altarCost = (meta, id) => { const a = ALTAR.find(x => x.id === id), n = meta.altar[id] || 0; return a.max && n >= a.max ? null : Math.ceil(a.cost * Math.pow(a.grow, n)); };
  function buy(meta, id) {
    const c = altarCost(meta, id); if (c === null || meta.teeth < c) return null;
    const M = JSON.parse(JSON.stringify(meta)); M.teeth -= c; M.altar[id] = (M.altar[id] || 0) + 1; return M;
  }
  // It forgets you; what you bought and your records stay.
  function forget(meta) { const M = JSON.parse(JSON.stringify(meta)); M.T = {}; M.hab = {}; return M; }

  return { newMeta, newRun, think, step, price, take, rest, redraw, wipe, endRun, buy, altarCost, forget, habits, tellHabits, omensFor, target, memory, level, byId };
}

// 1234 -> 1,234; 1.23M; and so on until the numbers get stupid.
export function short(n) {
  if (n < 10000) return Math.round(n).toLocaleString('en-US');
  const U = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  const e = Math.floor(Math.log10(n) / 3);
  if (e >= U.length) return n.toExponential(2).replace('e+', 'e');
  let v = n / Math.pow(1000, e);
  return (v >= 100 ? Math.round(v) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + U[e];
}
