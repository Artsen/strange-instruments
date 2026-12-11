// JPEG generation loss: save and reopen a canvas as JPEG several times, with a
// @needs image-input
// slight shrink on alternate passes, the way a picture degrades as it gets
// re-shared. Browser only. Uses decodeBlob from image-input.js.

const canvasToBlob = (c, type, q) => new Promise(res => c.toBlob(res, type, q));

// passes: how many re-saves. quality: base JPEG quality (0..1).
// random: a seeded rng() so the same seed degrades the same way.
// isStale: return true to stop early (a newer render started). Returns false if stopped.
export async function generationLoss(canvas, { passes, quality, random, isStale = () => false }) {
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  for (let i = 0; i < passes; i++) {
    const q = Math.max(0.25, quality - 0.04 * (i % 3) - random() * 0.05);
    const shrink = i % 2 ? 1 - 0.02 - random() * 0.03 : 1;
    const blob = await canvasToBlob(canvas, 'image/jpeg', q);
    if (isStale()) return false;
    const bmp = await decodeBlob(blob);
    if (isStale()) return false;
    g.clearRect(0, 0, W, H);
    if (shrink < 1) {
      const t = document.createElement('canvas');
      t.width = Math.round(W * shrink);
      t.height = Math.round(H * shrink);
      t.getContext('2d').drawImage(bmp, 0, 0, t.width, t.height);
      g.drawImage(t, 0, 0, W, H);
    } else {
      g.drawImage(bmp, 0, 0);
    }
  }
  return true;
}
