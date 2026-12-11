// Seeded randomness, so the same seed always gives the same picture.

// mulberry32: a small, fast seeded generator returning floats in [0, 1).
export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stateless hash of a pixel position and seed, in [0, 1). Same inputs, same value,
// in any order, which keeps grain from reshuffling when other settings change.
export function hash(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Roughly Gaussian grain value centred on 0 (about -1.5 to 1.5), from three hashes.
export function grain(x, y, seed) {
  return hash(x, y, seed) + hash(x, y, seed + 1) + hash(x, y, seed + 2) - 1.5;
}
