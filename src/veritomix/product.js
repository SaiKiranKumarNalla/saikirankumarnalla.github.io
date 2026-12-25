// The engine page. The desk: software windows you can drag around, and a dock that opens more of them.
// On phones the dock opens the large popup instead, and one tabbed window stays on the desk.
import './site.js';
import { SCREENS as ALL, liquidWindow, openLiquid } from './liquid.js';
import { mountAgent, rails, aiList } from './agent.js';
import { photonRing } from './draw.js';
import examples from '../../content/veritomix-examples.json';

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

// Live drawings, the agent run, the AI list and the worked examples.
const setMode = photonRing(document.getElementById('dim'));
document.querySelectorAll('.dims [role="tab"]').forEach((t, i) => new MutationObserver(() => { if (t.getAttribute('aria-selected') === 'true') setMode(i); }).observe(t, { attributes: true, attributeFilter: ['aria-selected'] }));
mountAgent(document.getElementById('agentflow'));
document.getElementById('rails').innerHTML = rails();
document.getElementById('ailist').innerHTML = aiList();

const exs = document.getElementById('ex-list'), kinds = ['All', ...new Set(examples.map((e) => e.kind))], NAME = { MR: 'MRI' };
const filter = document.getElementById('ex-filter');
filter.innerHTML = kinds.map((k, i) => `<button type="button" aria-pressed="${!i}" data-k="${k}">${NAME[k] || k} <small>${i ? examples.filter((e) => e.kind === k).length : examples.length}</small></button>`).join('');
exs.innerHTML = examples.map((e) => `<li data-k="${e.kind}"><b>${e.title}</b><p>${e.text}</p><span>${NAME[e.kind] || e.kind}, ${e.topic.toLowerCase()}</span></li>`).join('');
filter.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  filter.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  exs.querySelectorAll('li').forEach((li) => { li.hidden = b.dataset.k !== 'All' && li.dataset.k !== b.dataset.k; });
});

// Before and after: the line follows the slider that lies on the picture.
document.querySelectorAll('.ba input').forEach((i) => { const set = () => i.parentElement.style.setProperty('--x', `${i.value}%`); i.addEventListener('input', set); set(); });
