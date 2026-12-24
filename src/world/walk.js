// The walk: the home page scrolls through the village. Each stop is a full-height section with one glass
// pane, and `at()` says where the camera should be for the current scroll position.
import home from '../../content/home.json';
import repos from '../../content/repos.json';
import pubs from '../../content/publications.json';
import projects from '../../content/projects.json';
import thesis from '../../content/thesis.json';
import { BUILDINGS } from './buildings.js';
import { liquidWindow } from '../veritomix/liquid.js';
import './walk.css';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const by = (list, id) => list.find((x) => x.id === id);
const ext = 'target="_blank" rel="noopener"';

const row = ({ href, name, text, value, label, out }) => `<li><a href="${esc(href)}"${out ? ` ${ext}` : ''}>
  <span class="wk-t"><b>${esc(name)}</b><span>${esc(text)}</span></span>
  ${value ? `<span class="wk-v"><b>${esc(value)}</b><span>${esc(label)}</span></span>` : '<span class="wk-go" aria-hidden="true">→</span>'}</a></li>`;

const STATUS = { published: 'Published', preprint: 'Preprint' };
const BODY = {
  veritomix: () => `<div class="wk-window" id="wkWindow"></div>`,
  projects: (s) => `<ul class="wk-rows">${s.ids.map((id) => by(repos, id)).map((r) => row({ href: `/sections/projects.html#${r.id}`, name: r.name, text: r.headline, value: r.cardStat.value, label: r.cardStat.label })).join('')}</ul>`,
  publications: (s) => `<ul class="wk-rows">${s.ids.map((id) => by(pubs, id)).map((p) => row({ href: p.doi ? `https://doi.org/${p.doi}` : p.pdf, out: true, name: p.title, text: `${STATUS[p.status]} · ${p.year} · ${p.venue}` })).join('')}</ul>`,
  builder: (s) => `<ul class="wk-rows">${s.ids.map((id) => by(projects, id)).map((p) => row({ href: s.href, name: p.name, text: p.eli5 })).join('')}</ul>`,
  research: (s) => `<ol class="wk-steps">${thesis.chapters.filter((c) => c.n > 0).map((c) => `<li><a href="${s.href}#studies"><b>${c.n}</b><span>${esc(c.title)}</span></a></li>`).join('')}</ol>`,
};

function stopHTML(s) {
  const v = s.id === 'veritomix' ? home.veritomix : s;
  const href = s.href || '/veritomix/', out = !s.href;
  return `<section class="wk-stop wk-${s.side}" id="stop-${s.id}" data-place="${esc(s.place)}">
    <div class="wk-pane${s.id === 'veritomix' ? ' wk-wide' : ''}">
      <p class="wk-place"><span lang="ja">${s.jp}</span>${esc(s.place)}</p>
      <h2>${esc(v.title)}</h2>
      ${v.lede ? `<p class="wk-lede">${esc(v.lede)}</p>` : ''}
      ${BODY[s.id](s)}
      <a class="wk-cta" href="${href}"${out ? ` ${ext}` : ''}>${esc(v.cta)} <span aria-hidden="true">${out ? '↗' : '→'}</span></a>
    </div></section>`;
}

const endHTML = () => `<section class="wk-stop wk-end" id="stop-end" data-place="The whole village">
  <div class="wk-pane">
    <h2>${esc(home.end.title)}</h2>
    <p class="wk-lede">${esc(home.end.lede)}</p>
    <div class="wk-btns"><button type="button" class="w-btn-primary" data-explore>Explore the village</button>
      <a class="w-btn-secondary" href="/sections/contact.html">Write to me</a><a class="w-btn-secondary" href="/sections/life.html">Off the clock</a></div>
    <p class="w-open"><i aria-hidden="true"></i>${esc(home.end.open)}</p>
  </div></section>`;

// Camera for each stop, all in one family so any two blend: `a` is the direction looked at from the plaza,
// `back` the distance behind the door circle, `h` the height, `lr`/`lh` the radius and height looked at,
// `side` slides the subject left (+) or right (-), and `moon` is [angle offset, height, scale].
const angleOf = (panel) => { const i = BUILDINGS.findIndex((b) => b.panel === panel); return (i / BUILDINGS.length) * Math.PI * 2 + Math.PI / 2; };
export const GATE_ANGLE = angleOf('about') + Math.PI / BUILDINGS.length;
const DOOR = 17;
const wide = [
  { a: angleOf('about'), back: 27.5, h: 1.6, lr: 25, lh: 6.9, side: -6.6, moon: [0.05, 62, 3.5] },
  { a: GATE_ANGLE, back: 15, h: 3.4, lr: 21, lh: 4.2, side: 6.6, moon: [-0.3, 60, 1.7] },
  ...['projects', 'publications', 'builder', 'research'].map((p, i) => ({ a: angleOf(p), back: 17, h: 4.6, lr: 24, lh: 4.6, side: i % 2 ? 6.8 : -6.8, moon: [i % 2 ? -0.2 : 0.2, 66, 1.9] })),
  { a: angleOf('research') + 1.5, back: 70, h: 30, lr: 0, lh: 7, side: 0, moon: [0.35, 74, 2.2] },
];
const tall = wide.map((s, i) => (i === 0 ? { ...s, back: 30, side: 0, lh: 1.5, h: 2.4, moon: [0.02, 62, 2.6] }
  : i === wide.length - 1 ? { ...s, back: 82, h: 40, lh: -2 }
    : { ...s, back: 24, side: 0, lh: -2.5, h: 5.5, moon: [0.12, 64, 1.5] }));

const ease = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const mix = (a, b, f) => a + (b - a) * f;

export function mountWalk({ narrow, reduceMotion }) {
  const root = document.getElementById('wWalk');
  root.insertAdjacentHTML('beforeend', home.stops.map(stopHTML).join('') + endHTML());
  document.getElementById('wkWindow').appendChild(liquidWindow(home.veritomix.screens, { label: 'VeriTomiX screens' }));

  // "Latest" on the first screen: the newest line of each active project.
  document.getElementById('wNews').innerHTML = repos.filter((r) => r.main && r.latest).slice(0, 3)
    .map((r) => `<li><a href="/sections/projects.html#${esc(r.id)}"><b>${esc(r.name)}</b><span>${esc(r.latest)}</span></a></li>`).join('');

  const stops = [...root.querySelectorAll('.wk-stop')];
  const rail = document.getElementById('wRail');
  rail.innerHTML = stops.map((s) => `<a href="#${s.id}"><span>${esc(s.dataset.place)}</span><i aria-hidden="true"></i></a>`).join('');
  const goTo = (i) => stops[i]?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  rail.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); goTo([...rail.children].indexOf(a)); } });
  document.getElementById('wStart').addEventListener('click', () => goTo(1));

  // Scroll position in stops: 2.0 means stop 2 is centred, 2.5 is halfway to the next one.
  let mids = [];
  const measure = () => { mids = stops.map((s) => s.offsetTop + s.offsetHeight / 2); };
  measure();
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(root);
  const progress = () => {
    const y = scrollY + innerHeight / 2;
    if (y <= mids[0]) return 0;
    for (let i = 1; i < mids.length; i++) if (y < mids[i]) return i - 1 + (y - mids[i - 1]) / (mids[i] - mids[i - 1]);
    return mids.length - 1;
  };

  let active = -1;
  const out = { moon: [0, 0, 1] };
  return {
    goTo,
    // Returns the blended camera and the active stop; `changed` is true on the frame the stop changes.
    at() {
      const set = narrow() ? tall : wide;
      const p = progress(), i = Math.min(Math.floor(p), set.length - 2);
      const f = reduceMotion ? Math.round(p - i) : ease((p - i - 0.2) / 0.6);
      const A = set[i], B = set[i + 1];
      for (const k of ['a', 'back', 'h', 'lr', 'lh', 'side']) out[k] = mix(A[k], B[k], f);
      out.h += Math.sin(f * Math.PI) * 2.2; // rise a little between stops
      for (let n = 0; n < 3; n++) out.moon[n] = mix(A.moon[n], B.moon[n], f);
      const now = Math.round(p);
      out.changed = now !== active;
      if (out.changed) {
        active = now;
        stops.forEach((s, n) => s.classList.toggle('on', n === now));
        [...rail.children].forEach((r, n) => { r.classList.toggle('on', n === now); if (n === now) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); });
      }
      out.stop = now;
      out.radius = DOOR - out.back;
      return out;
    },
    panelAt: (i) => [null, 'gate', 'projects', 'publications', 'builder', 'research', null][i],
  };
}
