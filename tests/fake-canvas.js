// A stand-in 2D canvas context for Node tests. It accepts every drawing call,
// counts them, and throws if any number passed in is not finite, so a drawing
// with a NaN or Infinity coordinate fails the test instead of silently drawing nothing.
export function fakeContext(w = 1600, h = 1000) {
  const calls = { count: 0 };
  const gradient = { addColorStop(o, c) { if (!Number.isFinite(o) || o < 0 || o > 1) throw new Error(`bad colour stop ${o}`); if (typeof c !== 'string') throw new Error('bad stop colour'); } };
  const state = { canvas: { width: w, height: h } };
  return new Proxy(state, {
    get(t, k) {
      if (k === 'calls') return calls;
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return (...a) => { check(k, a); return gradient; };
      if (k === 'getImageData') return (x, y, gw, gh) => ({ data: new Uint8ClampedArray(gw * gh * 4), width: gw, height: gh });
      if (k === 'measureText') return () => ({ width: 10 });
      return (...a) => { check(k, a); calls.count++; };
    },
    set(t, k, v) { t[k] = v; return true; }
  });
  function check(name, args) { for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${name} got ${a}`); }
}
