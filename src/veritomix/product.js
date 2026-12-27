// The engine page. The desk: software windows you can drag around, and a dock that opens more of them.
// On phones the dock opens the large popup instead, and one tabbed window stays on the desk.
import './site.js';
import { SCREENS as ALL, liquidWindow, openLiquid } from './liquid.js';
import { mountAgent, rails, aiList } from './agent.js';
import { photonRing } from './draw.js';
import { CORE } from './modules.js';

const SCREENS = ALL.filter((s) => !['bench', 'evals', 'theratrace'].includes(s.id));

const desk = document.getElementById('desk'), dock = document.getElementById('dock');
const small = matchMedia('(max-width: 1060px)'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wins = new Map();
let top = 10;

dock.innerHTML = SCREENS.map((s) => `<button type="button" data-id="${s.id}" aria-label="${s.name}"><img src="${s.src.replace('.webp', '-s.webp')}" alt="" width="58" height="58"><span>${s.name}</span></button>`).join('');
const raise = (w) => { w.style.zIndex = ++top; wins.forEach((x) => x.classList.toggle('front', x === w)); };

function put(id, x, y, width) {
  const w = liquidWindow([id]);
  w.classList.add('win');
  Object.assign(w.style, { left: `${x}%`, top: `${y}%`, width: `${width}%` });
  desk.insertBefore(w, dock);
  wins.set(id, w);
  let g = null;
  w.addEventListener('pointerdown', (e) => {
    raise(w);
    if (!e.target.closest('.lq-bar') || e.button) return;
    g = { x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop };
    w.setPointerCapture(e.pointerId);
  });
  w.addEventListener('pointermove', (e) => {
    if (!g) return;
    w.style.left = `${Math.max(-w.offsetWidth * 0.5, Math.min(desk.clientWidth - w.offsetWidth * 0.5, g.l + e.clientX - g.x))}px`;
    w.style.top = `${Math.max(0, Math.min(desk.clientHeight - 90, g.t + e.clientY - g.y))}px`;
  });
  ['pointerup', 'pointercancel'].forEach((t) => w.addEventListener(t, () => { g = null; }));
  raise(w);
  if (!reduce) w.animate([{ transform: 'translateY(60px) scale(.5)', opacity: 0, borderRadius: '90px' }, { transform: 'translateY(-6px) scale(1.02)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' });
  return w;
}
dock.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { id } = b.dataset;
  if (small.matches) openLiquid(id, b);
  else if (wins.has(id)) raise(wins.get(id));
  else { const n = wins.size; put(id, 14 + ((n * 9) % 38), 4 + ((n * 5) % 22), 46); }
});
if (small.matches) desk.insertBefore(liquidWindow(SCREENS.map((s) => s.id)), dock);
else { put('modeller', 2, 5, 42); put('analyser', 56, 4, 42); put('map', 22, 14, 54); }

// Live drawings, the agent run and the AI list.
const setMode = photonRing(document.getElementById('dim'));
document.querySelectorAll('.dims [role="tab"]').forEach((t, i) => new MutationObserver(() => { if (t.getAttribute('aria-selected') === 'true') setMode(i); }).observe(t, { attributes: true, attributeFilter: ['aria-selected'] }));
mountAgent(document.getElementById('agentflow'));
document.getElementById('rails').innerHTML = rails();
document.getElementById('ailist').innerHTML = aiList();

// Core modules: a line icon for each, and a link such as #physics opens its row.
CORE.forEach(([id, , , icon]) => { document.querySelector(`[data-ci="${id}"]`).innerHTML = icon; });
const openRow = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } };
addEventListener('hashchange', openRow); openRow();
