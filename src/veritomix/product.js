// The engine page. The desk: software windows you can drag around, and a dock that opens more of them.
// On phones the dock opens the large popup instead, and one tabbed window stays on the desk.
import './site.js';
import { SCREENS as ALL, liquidWindow, openLiquid } from './liquid.js';
import { mountAgent, rails, aiList } from './agent.js';
import { photonRing } from './draw.js';
import { CORE, moduleMap } from './modules.js';

const SCREENS = ALL.filter((s) => !['bench', 'evals', 'theratrace'].includes(s.id));

const desk = document.getElementById('desk'), dock = document.getElementById('dock');
const small = matchMedia('(max-width: 1060px)'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wins = new Map();
let top = 10;

// The dock keeps the two kinds of modules apart: line icons for the core, pictures with a logo and a coloured edge for the applications.
const PLAIN = { home: '<path d="M4 11l8-7 8 7v9h-5.500v-5.500h-5V20H4z"/>', agent: '<path d="M4 5h16v11H10l-4 4v-4H4zM8 9.500h8M8 12.500h5"/>', map: '<path d="M4 6h4v4H4zM16 4h4v4h-4zM16 15h4v4h-4zM8 8h4v9h4M12 8V6h4"/>' };
const icon = (id) => (PLAIN[id] ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PLAIN[id]}</svg>` : CORE.find(([c]) => c === ({ study: 'studies', room: 'simulator' }[id] || id))?.[3]);
const DOCK = [['Core modules', 'core', ['modeller', 'designer', 'physics', 'room', 'analyser', 'study']], ['Application modules', 'app', ['xray', 'petmr', 'hotlab', 'ct', 'flow']], ['Home and your AI', 'core', ['home', 'agent', 'map']]];
dock.innerHTML = DOCK.map(([label, kind, ids]) => `<div class="dk dk-${kind}" role="group" aria-label="${label}"><div>${ids.map((id) => { const s = ALL.find((x) => x.id === id);
  return `<button type="button" data-id="${id}" aria-label="${s.name}"${kind === 'app' ? ` class="a-${s.app}"` : ''}><i>${kind === 'app' ? `<img src="${s.src.replace('.webp', '-s.webp')}" alt="" width="58" height="58"><img class="ml" src="/media/veritomix/app/module-${s.app}.svg" alt="" width="24" height="24">` : icon(id)}</i><span>${s.name}</span></button>`; }).join('')}</div><small>${label}</small></div>`).join('');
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
if (small.matches) desk.insertBefore(liquidWindow(DOCK.flatMap(([, , ids]) => ids)), dock);
else { put('room', 2, 5, 42); put('ct', 56, 4, 42); put('map', 22, 14, 54); }

// Live drawings, the agent run and the AI list.
const setMode = photonRing(document.getElementById('dim'));
document.querySelectorAll('.dims [role="tab"]').forEach((t, i) => new MutationObserver(() => { if (t.getAttribute('aria-selected') === 'true') setMode(i); }).observe(t, { attributes: true, attributeFilter: ['aria-selected'] }));
mountAgent(document.getElementById('agentflow'));
document.getElementById('rails').innerHTML = rails();
document.getElementById('ailist').innerHTML = aiList();

moduleMap(document.querySelector('[data-amap]'), document.querySelector('[data-cores]'));
// Core modules: a line icon for each, and a link such as #physics opens its row.
CORE.forEach(([id, , , icon]) => { document.querySelector(`[data-ci="${id}"]`).innerHTML = icon; });
const openRow = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } };
addEventListener('hashchange', openRow); openRow();
