// Every sound is made here, live. No files.
export function createSound() {
  let ac = null, out = null, noise = null, low = null, lowGain = null, filt = null, on = true, beatAt = 0, p = 0.5, alive = false;
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = on ? 0.75 : 0; out.connect(comp); comp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // The room tone: two saws, slightly out of tune, that open up as it gets sure.
    lowGain = ac.createGain(); lowGain.gain.value = 0; filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 90; filt.Q.value = 6; low = [41.2, 41.7, 61.9].map(f => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(filt); o.start(); return o; });
    filt.connect(lowGain); lowGain.connect(out);
  }
  const T = () => ac.currentTime;
  function tone(type, f0, f1, len, vol, at = 0) { const o = ac.createOscillator(), a = ac.createGain(), t = T() + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + len); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + 0.02); }
  function hiss(f, q, len, vol, at = 0, type = 'bandpass', f1 = f) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(), t = T() + at; s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(a); a.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02); }
  const SC = [0, 3, 5, 7, 10], note = n => 196 * Math.pow(2, (SC[n % 5] + 12 * Math.floor(n / 5)) / 12);
  const go = fn => (...a) => { if (ac && on) try { fn(...a); } catch { /* a sound is never worth a crash */ } };
  return {
    start,
    set(v) { on = v; if (out) out.gain.setTargetAtTime(v ? 0.75 : 0, T(), 0.02); }, get on() { return on; },
    mood(np, live) { p = np; alive = live; if (!ac) return; lowGain.gain.setTargetAtTime(live ? 0.05 + (p - 0.5) * 0.16 : 0.03, T(), 0.25); filt.frequency.setTargetAtTime(90 + Math.pow(Math.max(0, p - 0.5) * 2, 2) * 560, T(), 0.2); },
    tick: go(() => { const t = T(); if (!alive || t < beatAt) return; beatAt = t + 60 / (52 + Math.max(0, p - 0.5) * 190); const v = 0.22 + (p - 0.5) * 0.5; tone('sine', 72, 38, 0.16, v); tone('sine', 62, 34, 0.18, v * 0.7, 0.17); }),
    hush() { if (ac && ac.state === 'running') ac.suspend(); }, wake() { if (ac && ac.state === 'suspended') ac.resume(); },
    slam: go(() => { tone('sine', 120, 34, 0.22, 0.5); hiss(500, 0.7, 0.09, 0.28); }),
    bite: go(() => { hiss(1700, 1.2, 0.07, 0.5); hiss(760, 2, 0.16, 0.45, 0.03); tone('sawtooth', 110, 42, 0.26, 0.3); }),
    slip: go((streak, sure) => { const n = Math.min(14, streak); for (let i = 0; i < 2 + Math.round(sure * 3); i++) tone('triangle', note(n + i), note(n + i) * 1.003, 0.24, 0.2, i * 0.045); hiss(2600, 0.8, 0.14, 0.12, 0, 'bandpass', 700); }),
    betray: go(sure => { const v = Math.min(1, (sure - 0.7) * 3.4); tone('sine', 190, 24, 0.95, 0.85 * v); hiss(5200, 0.5, 0.5, 0.5 * v, 0, 'lowpass', 180); for (const [i, n] of [0, 7, 12, 19, 24].entries()) tone('square', 98 * Math.pow(2, n / 12), 98 * Math.pow(2, n / 12), 0.6, 0.05 * v, 0.05 + i * 0.03); tone('sawtooth', 330, 60, 0.75, 0.16 * v, 0.09); }),
    tooth: go(() => { tone('triangle', 2300, 1700, 0.06, 0.35, 0.12); tone('triangle', 3100, 2500, 0.05, 0.25, 0.24); tone('triangle', 2700, 2300, 0.04, 0.15, 0.32); }),
    clear: go(over => { [0, 7, 12, 15, 19].slice(0, 3 + Math.min(2, over)).forEach((n, i) => tone('triangle', 147 * Math.pow(2, n / 12), 147 * Math.pow(2, n / 12), 0.8, 0.2, 0.18 + i * 0.07)); tone('sine', 73, 73, 1, 0.35, 0.18); }),
    pick: go(() => { hiss(900, 3, 0.06, 0.4); tone('square', 147, 73, 0.12, 0.13); }),
    wipe: go(() => { hiss(300, 0.6, 0.7, 0.35, 0, 'bandpass', 5000); tone('sine', 880, 110, 0.7, 0.16); }),
    heart: go(() => { [0, 0.24, 0.42].forEach((d, i) => tone('sine', 90, 40, 0.24, 0.5 + i * 0.15, d)); }),
    die: go(() => { tone('sawtooth', 170, 22, 2.2, 0.5); tone('sawtooth', 163, 20, 2.3, 0.4, 0.04); hiss(900, 0.6, 1.8, 0.45, 0, 'lowpass', 60); })
  };
}
