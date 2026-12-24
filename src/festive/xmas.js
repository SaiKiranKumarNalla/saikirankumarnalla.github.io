// Christmas theme, shared by the home page and the section pages. It works on top of light and dark.
// On by itself from 1 December to 6 January; the snowflake button switches it, and that choice is kept.
// `?xmas=1` or `?xmas=0` shows either version at any time of the year.
import './xmas.css';

const KEY = 'sai-xmas';
const root = document.documentElement;
const d = new Date();
export const inSeason = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
const asked = new URLSearchParams(location.search).get('xmas');
const saved = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };

export const isXmas = () => 'xmas' in root.dataset;
function set(on) { if (on) root.dataset.xmas = ''; else delete root.dataset.xmas; }
set(asked !== null ? asked !== '0' : inSeason && saved() !== '0');

const FLAKE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8M9.6 4.2 12 6.6l2.4-2.4M9.6 19.8l2.4-2.4 2.4 2.4M3.6 10.4l3.3-.9-.9-3.3M20.4 13.6l-3.3.9.9 3.3M20.4 10.4l-3.3-.9.9-3.3M3.6 13.6l3.3.9-.9 3.3"/></svg>';

// Puts the snowflake button before `before`; `onChange` runs after each switch.
export function xmasButton(before, onChange) {
  if (!before || (!inSeason && asked === null)) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'w-icon x-btn';
  b.innerHTML = FLAKE;
  const sync = () => { b.setAttribute('aria-pressed', String(isXmas())); b.setAttribute('aria-label', 'Christmas theme'); b.title = isXmas() ? 'Turn the Christmas theme off' : 'Turn the Christmas theme on'; };
  b.addEventListener('click', () => {
    set(!isXmas());
    try { localStorage.setItem(KEY, isXmas() ? '1' : '0'); } catch (e) { /* storage blocked: lasts for this page */ }
    sync();
    onChange?.();
    dispatchEvent(new Event('xmaschange'));
  });
  sync();
  before.before(b);
}

// A string of lights under the menu. The bulbs are drawn once; CSS shows and twinkles them.
export function garland(header) {
  const N = 26, W = 1200, SPAN = W / 6;
  const sag = (x) => 3 + 11 * Math.sin(((x % SPAN) / SPAN) * Math.PI);
  let wire = `M0 ${sag(0)}`, bulbs = '';
  for (let x = 10; x <= W; x += 10) wire += `L${x} ${sag(x).toFixed(1)}`;
  for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N) * W; bulbs += `<circle class="b${i % 4}" cx="${x.toFixed(1)}" cy="${(sag(x) + 4).toFixed(1)}" r="3.4"/>`; }
  header.insertAdjacentHTML('beforeend', `<svg class="x-garland" viewBox="0 0 ${W} 24" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="${wire}"/>${bulbs}</svg>`);
}

// Light snow over a hero: one small canvas, drawn only while it is on screen.
export function snowOver(host) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'x-snow'; cv.setAttribute('aria-hidden', 'true');
  host.appendChild(cv);
  const g = cv.getContext('2d'), P = Array.from({ length: innerWidth < 860 ? 45 : 110 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, p: Math.random() * 6 }));
  let raf = 0, vis = false, last = 0;
  const tick = (ms) => {
    raf = 0;
    if (!vis || !isXmas()) return;
    const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.clearRect(0, 0, w, h); g.fillStyle = '#fff';
    P.forEach((f) => {
      f.y += f.z * 0.07 * dt; f.x += Math.sin(ms / 1500 + f.p) * 0.012 * dt;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      g.globalAlpha = 0.25 + f.z * 0.6; g.beginPath(); g.arc(f.x * w, f.y * h, 0.8 + f.z * 2.1, 0, 6.3); g.fill();
    });
    raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) wake(); }).observe(host);
  addEventListener('xmaschange', wake);
}
