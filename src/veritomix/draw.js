// Two live drawings shared by the pages: exact pipe flow, and photon pairs in the scanner ring (2D, 2.5D, 3D).
// They only run while visible; reduced motion shows one still frame.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const loop = (c, draw) => {
  let raf = 0;
  const x = c.getContext('2d'), go = (t) => { draw(x, c.width, c.height, t / 1000); if (!reduce) raf = requestAnimationFrame(go); };
  new IntersectionObserver((seenList) => { const e = seenList.at(-1); cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(go); }).observe(c);
};
const heat = (v) => `hsl(${216 - 26 * v} 95% ${32 + 48 * v}%)`;
// Exact pipe flow: speed = 1 - r² across the tube.
export function pipeFlow(c) {
  const P = Array.from({ length: 520 }, () => ({ r: Math.random() * 1.96 - 0.98, x: Math.random() }));
  loop(c, (x, w, h) => {
    x.fillStyle = 'rgba(6,13,26,.3)'; x.fillRect(0, 0, w, h);
    const m = h / 2, R = h * 0.36;
    x.lineWidth = 3;
    P.forEach((p) => {
      const v = 1 - p.r * p.r, a = p.x * w, y = m + p.r * R;
      p.x += reduce ? 0 : 0.0006 + v * 0.0062;
      x.strokeStyle = heat(v); x.beginPath(); x.moveTo(a, y); x.lineTo(a + 4 + v * 26, y); x.stroke();
      if (p.x > 1) p.x = -0.03;
    });
    x.strokeStyle = '#7fa6d8'; x.lineWidth = 6;
    [-1, 1].forEach((s) => { x.beginPath(); x.moveTo(0, m + s * (R + 6)); x.lineTo(w, m + s * (R + 6)); x.stroke(); });
    x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath();
    for (let r = -1; r <= 1.001; r += 0.05) x.lineTo(w * 0.62 + (1 - r * r) * w * 0.2, m + r * R);
    x.stroke();
  });
}
// Returns a function that changes the mode: 0 one slice, 1 a stack of slices, 2 the full scanner.
export function photonRing(c) {
  let mode = 2, lines = [];
  loop(c, (x, w, h, t) => {
    x.clearRect(0, 0, w, h);
    const yaw = -0.72 + Math.sin(t * 0.25) * 0.16, R = h * 0.33, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const pt = (a, z) => { const X = Math.cos(a) * R, Y = Math.sin(a) * R, u = X * cy + z * sy, d = -X * sy + z * cy, k = 1 / (1 + d / (h * 3)); return [w / 2 + u * k, h / 2 + Y * k + d * 0.1]; };
    const rings = mode ? 9 : 1, zs = Array.from({ length: rings }, (_, i) => (i - (rings - 1) / 2) * h * 0.075);
    zs.forEach((z) => { x.beginPath(); for (let i = 0; i <= 72; i++) x.lineTo(...pt((i / 72) * 6.2832, z)); x.strokeStyle = rings > 1 ? 'rgba(140,185,240,.42)' : 'rgba(170,205,250,.95)'; x.lineWidth = rings > 1 ? 4 : 12; x.stroke(); });
    if (lines.length < 34) {
      const a = Math.random() * 6.2832, b = a + Math.PI + (Math.random() - 0.5) * 1.1, z = zs[Math.floor(Math.random() * rings)];
      lines.push({ a, b, z, y: mode === 2 ? zs[Math.floor(Math.random() * rings)] : z, t });
    }
    lines = lines.filter((l) => t - l.t < 2.4);
    lines.forEach((l) => {
      const k = reduce ? 0.6 : (t - l.t) / 2.4, p = pt(l.a, l.z), q = pt(l.b, l.y);
      x.globalAlpha = Math.sin(Math.PI * k); x.strokeStyle = '#ffb35c'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke();
      x.fillStyle = '#8ff0ff'; [p, q].forEach((e) => { x.beginPath(); x.arc(...e, 8, 0, 7); x.fill(); });
    });
    x.globalAlpha = 1;
  });
  return (m) => { mode = m; lines = []; };
}
