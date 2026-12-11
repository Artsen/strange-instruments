// Framing math for camera-style instruments. Pure functions, no DOM.

// The source rectangle to crop from a sw x sh image so it fills an output of the
// given aspect (width / height), zoomed in `zoom` times, aimed at (fx, fy) in 0..1.
// The aim point is clamped so the crop never leaves the image.
export function cropToAspect(sw, sh, aspect, zoom = 1, fx = 0.5, fy = 0.5) {
  let w = sw, h = sw / aspect;
  if (h > sh) { h = sh; w = sh * aspect; }
  const z = Math.max(1, zoom);
  w /= z; h /= z;
  const cx = Math.min(Math.max(fx * sw, w / 2), sw - w / 2);
  const cy = Math.min(Math.max(fy * sh, h / 2), sh - h / 2);
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

// Scale (w, h) down so its longer side is at most maxSide. Never scales up.
export function fitWithin(w, h, maxSide) {
  const s = Math.min(1, maxSide / Math.max(w, h));
  return { w: Math.round(w * s), h: Math.round(h * s), scale: s };
}
