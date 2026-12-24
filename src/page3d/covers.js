// Living covers: small canvas drawings that show what a project is about, in the site's own colours.
// Counts that stand for data (100 patients, 23 architectures) are exact; everything else is a schematic.
// Use: <canvas data-cover="<project id>"> then mountCovers(root). Only covers on screen are drawn.
const TAU = Math.PI * 2;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = {
  dark: { ink: '242,236,228', red: '224,82,72', hot: '255,150,110', cool: '120,190,255', bg: '16,10,14' },
  light: { ink: '40,26,24', red: '178,34,34', hot: '206,92,34', cool: '28,96,176', bg: '250,244,236' },
};
const c = (k, a = 1) => `rgba(${k},${a})`;
const hash = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const label = (g, P, s, x, y, size, align = 'left', a = 0.75) => { g.font = `500 ${size}px "DM Sans",sans-serif`; g.textAlign = align; g.fillStyle = c(P.ink, a); g.fillText(s, x, y); };
const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

const DRAW = {
  // The outline breathes by a few millilitres; the interval below it slides across the biopsy threshold.
  psadecide(g, w, h, t, P) {
    const cx = w * 0.5, cy = h * 0.36, R = Math.min(w * 0.3, h * 0.27);
    const shape = (k, amp, ph) => { g.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU, r = R * k * (1 + amp * (Math.sin(a * 3 + ph) * 0.5 + Math.sin(a * 5 - ph * 1.3) * 0.35) - 0.06 * Math.cos(a * 2)); g.lineTo(cx + Math.cos(a) * r * 1.16, cy + Math.sin(a) * r * 0.92); } g.closePath(); };
    const grad = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, 0, cx, cy, R * 1.3); grad.addColorStop(0, c(P.hot, 0.6)); grad.addColorStop(1, c(P.red, 0.24));
    shape(1, 0.015, 1); g.fillStyle = grad; g.fill(); shape(0.55, 0.04, 2); g.fillStyle = c(P.hot, 0.26); g.fill();
    ['ink', 'cool', 'hot'].forEach((k, i) => { shape(1 + 0.025 * Math.sin(t * 0.8 + i * 2), 0.03, t * 0.5 + i * 2); g.strokeStyle = c(P[k], 0.85); g.lineWidth = 2; g.setLineDash(i ? [] : [7, 7]); g.stroke(); }); g.setLineDash([]);
    const y = h * 0.8, x0 = w * 0.12, x1 = w * 0.88, th = w * 0.5, m = w * (0.5 + 0.24 * Math.sin(t * 0.45)), hw = w * 0.075, un = Math.abs(m - th) < hw;
    g.strokeStyle = c(P.ink, 0.35); g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    g.strokeStyle = c(P.red, 1); g.beginPath(); g.moveTo(th, y - 16); g.lineTo(th, y + 16); g.stroke();
    g.lineCap = 'round'; g.lineWidth = 12; g.strokeStyle = c(un ? P.hot : P.ink, un ? 1 : 0.75); g.beginPath(); g.moveTo(m - hw, y); g.lineTo(m + hw, y); g.stroke(); g.lineCap = 'butt';
    g.fillStyle = c(P.bg); g.beginPath(); g.arc(m, y, 4, 0, TAU); g.fill();
    const f = Math.max(13, w * 0.021);
    label(g, P, un ? 'Uncertain' : m < th ? 'No biopsy' : 'Biopsy', m, y - 20, f * 1.2, 'center', 1);
    label(g, P, 'PSA density 0.15', th, Math.min(h - 6, y + 40), f, 'center');
  },
  // 100 patients: left half is the expert's answer, right half the model's. In 34 the halves differ.
  theratrace(g, w, h, t, P) {
    const cols = w > h * 1.2 ? 14 : 10, rows = Math.ceil(100 / cols), s = Math.min((w * 0.86) / cols, (h * 0.78) / rows), ox = (w - s * cols) / 2 + s / 2, oy = (h * 0.95 - s * rows) / 2 + s / 2;
    const order = [...Array(100).keys()].sort((a, b) => hash(a) - hash(b)), diff = new Set(order.slice(0, 34));
    const reveal = reduce ? 1 : smooth(((t * 0.16) % 1.6) * 1.6);
    for (let i = 0; i < 100; i++) {
      const x = ox + (i % cols) * s, y = oy + Math.floor(i / cols) * s, yes = hash(i + 300) > 0.4, r = s * 0.33;
      const on = smooth((reveal * 1.5 - hash(i + 50) * 0.5) * 3 - 1), flip = diff.has(i) ? on : 0;
      g.fillStyle = c(yes ? P.ink : P.cool, 0.28 + 0.12 * flip); g.beginPath(); g.arc(x, y, r, Math.PI / 2, Math.PI * 1.5); g.fill();
      g.fillStyle = flip > 0.5 ? c(P.red, 1) : c(yes ? P.ink : P.cool, 0.28); g.beginPath(); g.arc(x + (flip ? s * 0.05 * flip : 0), y, r * (1 + 0.12 * flip), -Math.PI / 2, Math.PI / 2); g.fill();
    }
    label(g, P, 'One circle per patient. Red: the AI outline changed a criterion.', w / 2, oy + s * rows + 6, Math.max(12, w * 0.02), 'center');
  },
  // Water around a hull that slowly changes family.
  'auv-hull-surrogate'(g, w, h, t, P) {
    const cx = w * 0.5, cy = h * 0.5, L = w * 0.31, fat = 0.2 + 0.09 * Math.sin(t * 0.35), prof = (u) => (u < -1 || u > 1 ? 0 : fat * Math.pow(1 - u * u, 0.42 + 0.3 * (u > 0 ? u : 0)) * L);
    for (let i = 0; i < 22; i++) {
      const y0 = (i / 21 - 0.5) * h * 0.92, sgn = y0 < 0 ? -1 : 1; g.beginPath();
      for (let k = 0; k <= 70; k++) { const x = (k / 70) * w, u = (x - cx) / L, push = prof(Math.max(-0.98, Math.min(0.98, u))) * Math.exp(-Math.max(0, Math.abs(u) - 0.9) * 5), yy = sgn * Math.sqrt(y0 * y0 + push * push * 1.12); g.lineTo(x, cy + yy); }
      const near = Math.exp(-Math.abs(y0) / (h * 0.16)); g.strokeStyle = near > 0.4 ? c(P.hot, 0.25 + near * 0.6) : c(P.cool, 0.3); g.lineWidth = 1.4 + near; g.setLineDash([w * 0.07, w * 0.035]); g.lineDashOffset = -t * w * (0.09 + 0.06 * near); g.stroke();
    }
    g.setLineDash([]);
    const body = g.createLinearGradient(0, cy - fat * L, 0, cy + fat * L); body.addColorStop(0, c(P.hot)); body.addColorStop(0.55, c(P.red)); body.addColorStop(1, c(P.red, 0.75));
    [[0.62, 1], [0.62, -1]].forEach(([u, s]) => { g.fillStyle = c(P.red, 0.95); g.beginPath(); g.moveTo(cx + L * u, cy); g.lineTo(cx + L * 0.88, cy + s * L * 0.3); g.lineTo(cx + L * 1.02, cy + s * L * 0.3); g.lineTo(cx + L * 0.93, cy); g.fill(); });
    g.fillStyle = body; g.beginPath(); for (let k = -60; k <= 60; k++) g.lineTo(cx + (k / 60) * L, cy - prof(k / 60)); for (let k = 60; k >= -60; k--) g.lineTo(cx + (k / 60) * L, cy + prof(k / 60)); g.fill();
    g.strokeStyle = c(P.ink, 0.28); g.lineWidth = 1; for (let k = -8; k <= 8; k++) { const u = k / 9, r = prof(u); g.beginPath(); g.ellipse(cx + u * L, cy, r * 0.22, r, 0, -Math.PI / 2, Math.PI / 2); g.stroke(); }
  },
  // Red blood cells through a channel that splits in three.
  'hemoflow-bench'(g, w, h, t, P) {
    const cy = h * 0.5, arm = (n, u) => { const x = u * w, k = smooth((u - 0.42) / 0.45); return [x, cy + n * k * h * 0.3]; };
    const path = (n) => { g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo(...arm(n, i / 60)); };
    g.lineCap = 'butt'; g.lineJoin = 'round';
    [[h * 0.235, c(P.ink, 0.5)], [h * 0.222, c(P.bg)]].forEach(([lw, col]) => { [-1, 0, 1].forEach((n) => { path(n); g.lineWidth = lw * (n ? 0.86 : 1); g.strokeStyle = col; g.stroke(); }); });
    [-1, 0, 1].forEach((n) => { [0.19, 0.12, 0.05].forEach((k) => { path(n); g.lineWidth = h * k; g.strokeStyle = c(P.hot, 0.1); g.stroke(); }); });
    for (let i = 0; i < 74; i++) {
      const n = (i % 3) - 1, off = (hash(i) - 0.5) * 1.5, sp = 0.05 + 0.06 * (1 - off * off), u = (hash(i + 90) + t * sp) % 1.06 - 0.03, [x, y] = arm(n, u), [x2, y2] = arm(n, u + 0.01), a = Math.atan2(y2 - y, x2 - x), r = h * 0.024;
      g.save(); g.translate(x, y + off * h * 0.082); g.rotate(a + t * off * 1.6 + i); g.fillStyle = c(P.red); g.beginPath(); g.ellipse(0, 0, r, r * 0.62, 0, 0, TAU); g.fill(); g.fillStyle = c(P.bg, 0.35); g.beginPath(); g.ellipse(0, 0, r * 0.5, r * 0.24, 0, 0, TAU); g.fill(); g.restore();
    }
  },
  // Three agents work step by step and arrive at the same scan.
  'agent-harness'(g, w, h, t, P) {
    const N = 11, s = Math.min(w * 0.23, h * 0.5), names = ['Mistral', 'Claude', 'DeepSeek'], cell = s / N, prog = reduce ? 1 : ((t * 0.17) % 1.35);
    names.forEach((nm, k) => {
      const x0 = w * (0.2 + k * 0.3) - s / 2, y0 = h * 0.45 - s / 2, p = Math.min(1, prog * (1.1 + 0.18 * k));
      g.strokeStyle = c(prog > 1 ? P.hot : P.ink, prog > 1 ? 0.9 : 0.3); g.lineWidth = 1.5; g.beginPath(); g.roundRect(x0 - 8, y0 - 8, s + 16, s + 16, 12); g.stroke();
      for (let i = 0; i < N * N; i++) { const x = i % N, y = (i / N) | 0; if (hash(i * 3 + k * 500) > p && p < 1) continue; const dx = x - 5, dy = y - 5, d = Math.hypot(dx, dy); if (d > 5.3) continue; const hot = [[-2, -1], [2, 1], [0, 3], [1, -3]].some(([a, b]) => Math.hypot(dx - a, dy - b) < 1.1); g.fillStyle = hot ? c(P.hot) : c(P.red, 0.4 - d * 0.03); g.fillRect(x0 + x * cell + 0.7, y0 + y * cell + 0.7, cell - 1.4, cell - 1.4); }
      label(g, P, nm, x0 + s / 2, y0 + s + 34, Math.max(12, w * 0.022), 'center', 0.9);
    });
    label(g, P, prog > 1 ? 'Same scan, three times' : 'Working in the sandbox', w / 2, h * 0.93, Math.max(12, w * 0.022), 'center');
  },
  // 23 rungs, one per architecture, climbed one at a time.
  'seg2d-lab'(g, w, h, t, P) {
    const n = 23, at = (t * 1.6) % (n + 4);
    for (let i = 0; i < n; i++) { const x = w * (0.09 + (0.82 * i) / (n - 1)), top = h * (0.84 - 0.62 * Math.pow(i / (n - 1), 0.85)), on = reduce || i <= at, bw = (w * 0.82) / n * 0.62; g.fillStyle = on ? c(i > 10 ? P.hot : P.red, 0.92) : c(P.ink, 0.13); g.beginPath(); g.roundRect(x - bw / 2, top, bw, h * 0.86 - top, bw / 2); g.fill(); }
    label(g, P, 'FCN, 2015', w * 0.07, h * 0.95, Math.max(12, w * 0.022)); label(g, P, 'DINOv3, 2025', w * 0.93, h * 0.95, Math.max(12, w * 0.022), 'right');
  },
  // Tracer leaves a vessel and spreads through tissue, seen as voxels.
  mupet(g, w, h, t, P) {
    const nx = 30, ny = Math.round((nx * h) / w), s = w / nx, front = reduce ? 0.7 : 0.25 + 0.55 * (0.5 - 0.5 * Math.cos(t * 0.4));
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const vx = nx * 0.28 + Math.sin(y * 0.55) * 2.2, d = Math.abs(x - vx) / nx, k = Math.exp(-(d * d) / (0.045 * front * front + 0.0015)) * (0.85 + 0.15 * hash(x * 31 + y * 7 + Math.floor(t * 3))); g.fillStyle = k > 0.55 ? c(P.hot, k) : c(P.red, 0.1 + k * 0.9); g.fillRect(x * s + 1, y * s + 1, s - 2, s - 2); }
  },
};
export const hasCover = (id) => id in DRAW;

export function mountCovers(root) {
  const items = [...root.querySelectorAll('canvas[data-cover]')].filter((el) => hasCover(el.dataset.cover) && !el.dataset.on);
  if (!items.length) return;
  const seen = new Set();
  const paint = (el, t) => {
    const r = Math.min(devicePixelRatio || 1, 1.75), w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }
    const g = el.getContext('2d');
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    DRAW[el.dataset.cover](g, w, h, t, INK[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark']);
  };
  let raf = 0;
  const loop = (ms) => { seen.forEach((el) => (el.isConnected ? paint(el, ms / 1000) : seen.delete(el))); raf = seen.size && !reduce ? requestAnimationFrame(loop) : 0; };
  const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }); wake(); }, { rootMargin: '80px' });
  items.forEach((el) => { el.dataset.on = '1'; io.observe(el); });
  if (reduce) { new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); addEventListener('resize', wake); }
}
