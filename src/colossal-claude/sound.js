// Colossal Claude: the horn, his voice, and the water. Everything is made live, no
// files. Both voices take the same three calls (on, set, off) with a time, so a
// played note, a scheduled answer and a replay all go through the same code.
export function createSound() {
  let ac = null, out = null, room = null, noise = null, tape = null, pad = null, padGain = null, padFilt = null, sea = null, on = true, bellAt = 0;
  const now = () => ac ? ac.currentTime : performance.now() / 1000;
  const osc = (type, f) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; return o; };
  const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  const filt = (type, f, q = 0.7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const loop = (rate = 1) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; return s; };

  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); ac.resume();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
    out = gain(on ? 0.9 : 0); const trim = gain(0.78); comp.connect(trim); trim.connect(out); out.connect(ac.destination);
    tape = ac.createMediaStreamDestination ? ac.createMediaStreamDestination() : null; if (tape) trim.connect(tape);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Open water at night: one long, dark tail that loses its top end as it fades.
    const len = Math.floor(ac.sampleRate * 4.2), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += (Math.random() * 2 - 1 - lp) * (0.55 * Math.pow(1 - t, 2) + 0.04); a[i] = lp * Math.pow(1 - t, 2.6) * Math.min(1, i / 900); } }
    const conv = ac.createConvolver(); conv.buffer = ir; room = gain(1); room.connect(conv); const wet = gain(1.5); conv.connect(wet); wet.connect(comp);
    out.dry = comp;
    // The sea never stops.
    sea = gain(0); const low = loop(0.5), lf = filt('lowpass', 320), swell = osc('sine', 0.11), sw = gain(0.035); low.connect(lf); lf.connect(sea);
    const hiss = loop(1), hf = filt('bandpass', 2400, 0.4), hg = gain(0.05), sl = osc('sine', 0.073), sg = gain(0.03); hiss.connect(hf); hf.connect(hg); hg.connect(sea); sl.connect(sg); sg.connect(hg.gain);
    swell.connect(sw); sw.connect(sea.gain); sea.connect(comp); [low, hiss, swell, sl].forEach(o => o.start()); sea.gain.setTargetAtTime(0.13, now(), 2);
    // A chord under everything that only opens up when he is near.
    padGain = gain(0); padFilt = filt('lowpass', 260, 0.5); pad = [0, 1, 2, 3].map(i => { const o = osc(i % 2 ? 'triangle' : 'sawtooth', 73), g = gain(i % 2 ? 0.5 : 0.16); o.detune.value = [-5, 4, 6, -3][i]; o.connect(g); g.connect(padFilt); o.start(); return o; });
    padFilt.connect(padGain); padGain.connect(room); const pd = gain(0.5); padGain.connect(pd); pd.connect(comp);
  }
  // Tonight's chord, and how much of it to let in.
  function key(f) { if (ac) pad.forEach((o, i) => o.frequency.setTargetAtTime([f, f * 1.5, f * 2, f * 3][i], now(), 0.4)); }
  function near(c) { if (!ac) return; padGain.gain.setTargetAtTime(0.012 + 0.16 * c * c, now(), 1.6); padFilt.frequency.setTargetAtTime(220 + 620 * c * c, now(), 2); }

  const drive = (() => { const n = 512, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * 2.2); } return c; })();
  // Stop a parameter where it is, so an interrupted note does not click.
  function hold(p, t) { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); } }

  // The foghorn: a wide low reed that sags flat as the air runs out.
  function horn() {
    let v = null;
    const cut = p => 420 + 2300 * p * p + 400 * p, vol = p => 0.2 + 0.2 * p;
    return {
      on(t, f, p) {
        if (!ac) return; if (v) this.off(t);
        const a = osc('sawtooth', f), b = osc('sawtooth', f), s = osc('square', f / 2), sg = gain(0.3), mix = gain(0.5), sh = ac.createWaveShaper(), lp = filt('lowpass', cut(p), 1.1), body = filt('peaking', 310, 1.2), g = gain(0), send = gain(0.35);
        body.gain.value = 5; sh.curve = drive; b.detune.value = 9; a.connect(mix); b.connect(mix); s.connect(sg); sg.connect(mix); mix.connect(sh); sh.connect(lp); lp.connect(body); body.connect(g); g.connect(out.dry); g.connect(send); send.connect(room);
        const all = [a, b, s], at = (o, k, w, q) => o.frequency.setTargetAtTime(k, w, q);
        for (const o of all) { const k = o === s ? f / 2 : f; o.frequency.setValueAtTime(k * 0.93, t); at(o, k, t, 0.05); o.start(t); }
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol(p), t + 0.07);
        v = { all, s, lp, g, f };
      },
      set(t, f, p) { if (!v) return; if (f !== v.f) { v.f = f; for (const o of v.all) o.frequency.setTargetAtTime(o === v.s ? f / 2 : f, t, 0.035); } v.lp.frequency.setTargetAtTime(cut(p), t, 0.06); v.g.gain.setTargetAtTime(vol(p), t, 0.06); },
      off(t) { if (!v) return; const w = v; v = null; hold(w.g.gain, t); w.g.gain.setTargetAtTime(0, t + 0.03, 0.07); for (const o of w.all) { hold(o.frequency, t); o.frequency.setTargetAtTime((o === w.s ? w.f / 2 : w.f) * 0.84, t, 0.09); o.stop(t + 0.7); } }
    };
  }

  // Him: a reed pushed through three moving throat shapes, sung an octave above the
  // horn so phone speakers can carry it, with a chest note underneath.
  const MOUTH = [[310, 760, 2250], [440, 900, 2450], [690, 1180, 2700]];
  const vowel = (o, i) => { const x = Math.min(1.999, Math.max(0, o * 2)), k = Math.floor(x); return MOUTH[k][i] + (MOUTH[k + 1][i] - MOUTH[k][i]) * (x - k); };
  function him() {
    let v = null;
    return {
      // c is how near he is; x is where he is, -1 to 1; open is how wide the mouth is.
      on(t, f, open, c, x) {
        if (!ac) return; if (v) this.off(t); f *= 2;
        const a = osc('sawtooth', f), b = osc('sawtooth', f), s = osc('triangle', f / 2), sub = gain(0.35 + 0.5 * c), src = gain(0.5), vib = osc('sine', 4.6), vg = gain(0), rough = osc('sine', 23), rg = gain(0.05 + 0.16 * c), am = gain(1);
        b.detune.value = 11; a.connect(src); b.connect(src); s.connect(sub); vib.connect(vg); vg.connect(a.detune); vg.connect(b.detune); vg.connect(s.detune); rough.connect(rg); rg.connect(am.gain); src.connect(am);
        const g = gain(0), air = filt('lowpass', 620 + 5200 * Math.pow(c, 1.4), 0.5), dry = gain(0.08 + 0.75 * c * c), send = gain(0.75 - 0.3 * c), pan = ac.createStereoPanner ? ac.createStereoPanner() : gain(1);
        if (pan.pan) pan.pan.value = Math.max(-0.7, Math.min(0.7, x));
        const forms = [0, 1, 2].map(i => { const q = filt('bandpass', vowel(open, i), [5, 8, 9][i]), k = gain([2.3, 1.5, 0.7][i]); am.connect(q); q.connect(k); k.connect(g); return q; });
        const body = gain(0.1); am.connect(body); body.connect(g); sub.connect(g);
        const br = loop(1), bf = filt('bandpass', f * 3, 2), bg = gain(0.12); br.connect(bf); bf.connect(bg); bg.connect(g);
        g.connect(air); air.connect(pan); pan.connect(dry); dry.connect(out.dry); pan.connect(send); send.connect(room);
        // He slides up into a note, never straight onto it.
        const all = [a, b, s]; for (const o of all) { const k = o === s ? f / 2 : f; o.frequency.setValueAtTime(k * 0.8, t); o.frequency.setTargetAtTime(k, t, 0.09); }
        vg.gain.setValueAtTime(0, t); vg.gain.setTargetAtTime(26, t + 0.35, 0.3);
        g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(0.38 + 0.2 * c, t, 0.1);
        for (const o of [...all, vib, rough, br]) o.start(t);
        v = { all, s, g, forms, bf, f, ends: [...all, vib, rough, br] };
      },
      set(t, f, open) { if (!v) return; f *= 2; v.f = f; for (const o of v.all) o.frequency.setTargetAtTime(o === v.s ? f / 2 : f, t, 0.08); v.forms.forEach((q, i) => q.frequency.setTargetAtTime(vowel(open, i), t, 0.12)); v.bf.frequency.setTargetAtTime(f * 3, t, 0.1); },
      off(t, now0) { if (!v) return; const w = v; v = null; if (now0) { hold(w.g.gain, t); for (const o of w.all) hold(o.frequency, t); } w.g.gain.setTargetAtTime(0, t, now0 ? 0.05 : 0.22); for (const o of w.all) o.frequency.setTargetAtTime((o === w.s ? w.f / 2 : w.f) * (now0 ? 1 : 0.88), t, 0.35); for (const o of w.ends) o.stop(t + 1.8); }
    };
  }

  function splash(big) {
    if (!ac) return; const t = now(), s = loop(0.7), f = filt('lowpass', 2600, 0.6), g = gain(0); s.connect(f); f.connect(g); g.connect(out.dry); g.connect(room);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(big ? 0.5 : 0.16, t + 0.04); g.gain.setTargetAtTime(0, t + 0.08, big ? 0.35 : 0.16); f.frequency.setTargetAtTime(240, t, 0.4); s.start(t, Math.random() * 2); s.stop(t + 2.6);
  }
  // A bell buoy, now and then, in tune with the night.
  function buoy(f) {
    if (!ac || now() < bellAt) return; const first = !bellAt; bellAt = now() + 11 + Math.random() * 16; if (first) return;
    const t = now() + 0.1, x = Math.random() < 0.5 ? -0.6 : 0.6;
    for (const [k, r] of (Math.random() < 0.4 ? [0, 0.9] : [0]).entries()) [1, 2.76, 5.4].forEach((m, i) => { const o = osc('sine', f * 4 * m), g = gain(0), p = ac.createStereoPanner ? ac.createStereoPanner() : gain(1); if (p.pan) p.pan.value = x; g.gain.setValueAtTime(0, t + r); g.gain.linearRampToValueAtTime([0.035, 0.016, 0.006][i] / (k + 1), t + r + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + r + [3.2, 1.6, 0.7][i]); o.connect(g); g.connect(p); p.connect(room); o.start(t + r); o.stop(t + r + 3.4); });
  }
  return {
    start, now, key, near, horn, him, splash, buoy, get live() { return !!ac; }, get stream() { return tape && tape.stream; },
    get on() { return on; }, set(v) { on = v; if (out) out.gain.setTargetAtTime(v ? 0.9 : 0, now(), 0.03); },
    hush() { if (ac && ac.state === 'running') ac.suspend(); }, wake() { if (ac && ac.state !== 'running') ac.resume(); }
  };
}
