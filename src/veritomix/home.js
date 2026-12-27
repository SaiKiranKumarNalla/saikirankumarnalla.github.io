// The front page: one body with two views, the live agent screen, the modules and the phantoms.
import './site.js';
import vtx from '../../content/veritomix.json';
import agent from '../../content/veritomix-agent.json';
import { SCREENS } from './liquid.js';
import { spinner } from './spin.js';
import { mountConsole } from './console.js';
import nema from '../../content/veritomix-nema.json';
import { appModules } from './modules.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(max-width: 900px)');

// The line moves by itself once when the page opens: right, left, then back to the middle. Any touch or key stops it.
function glide(body) {
  const [a, z] = body.range, mid = body.split, reach = Math.min(z - mid, mid - a) * 0.72, LONG = 6500;
  let on = true, t0 = 0;
  const stop = () => { on = false; };
  ['pointerdown', 'keydown'].forEach((e) => host.addEventListener(e, stop, { once: true }));
  const step = (t) => {
    if (!on) return;
    t0 ||= t;
    const p = Math.min(1, (t - t0) / LONG);
    body.setSplit(mid + reach * Math.sin(p * Math.PI * 2) * Math.min(1, p * 5));
    if (p < 1) requestAnimationFrame(step);
  };
  setTimeout(() => requestAnimationFrame(step), 700);
}

// ── PET, CT and MRI of the same body.
const VIEWS = {
  pet: 'The same body as a simulated PET. The slice moves from back to front.',
  ct: 'The same body as a simulated CT at 120 kVp. The slice moves from back to front.',
  mri: 'The same body as a simulated T2 MRI at 1.5 tesla. The slice moves from back to front.',
};
const viewButtons = (body) => $('views').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  [...$('views').children].forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  $('view-text').textContent = VIEWS[b.dataset.v];
  await body.setView(b.dataset.v);
});

// ── The body. The 3D code loads after the text is on screen.
const host = $('body');
import('./body.js').then(async ({ createBody, lineHandle }) => {
  const body = await createBody(host, phone.matches ? { fit: 0.94 } : { fit: 0.83, wide: 0.235, drop: 26 });
  lineHandle(host, body, 'Compare the anatomy with the simulated scan');
  viewButtons(body);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) glide(body);
}).catch(() => host.classList.add('flat'));

// The saved examples: a button for each, and one line that says what plays below.
const exs = $('exs'), say = $('exs-say');
exs.innerHTML = agent.examples.map(([id, name]) => `<button type="button" data-x="${id}">${name}</button>`).join('');
const play = mountConsole($('console'), (flow) => {
  const x = agent.examples.find(([id]) => id.split(':')[0] === flow);
  [...exs.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.x === x?.[0])));
  say.textContent = x ? x[2] : flow ? 'Below is a saved answer from Positron.' : 'Pick an example, or type your own question.';
});
exs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) play(b.dataset.x); });

// ── Two cut-open bodies, each with three screens that follow the same slice. Each loads when it comes near the screen.
// id: the section; model(): makes the 3D and returns set(t); pics: its image sheets, one per <canvas data-k>; grid: how a sheet is laid out.
function reel(id, model, pics) {
  const cuts = $(id), q = (s) => cuts.querySelector(s);
  new IntersectionObserver(async (seenList, io) => { const e = seenList.at(-1);
    if (!e.isIntersecting) return;
    io.disconnect();
    const { paintSlice, sheet } = await import('./body.js'), at = q('input'), play = q('button'), screens = pics.map((p) => q(`[data-k="${p.split('/')[1]}"]`));
    const [{ set, grid }, ...im] = await Promise.all([model(q('.cuts-3'), screens), ...pics.map(sheet)]);
    let on = !matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false, raf = 0, last = 0, phase = 0;
    const show = (t) => { screens.forEach((c, i) => paintSlice(c, im[i], t, grid)); set(t); };
    const loop = (now) => { phase += Math.min(0.05, (now - last) / 1000) * 0.5; last = now; const t = 0.5 + 0.5 * Math.sin(phase); at.value = Math.round(t * 1000); show(t); raf = requestAnimationFrame(loop); };
    const go = () => { cancelAnimationFrame(raf); raf = 0; if (on && seen) { last = performance.now(); raf = requestAnimationFrame(loop); } play.textContent = on ? 'Pause' : 'Play'; play.setAttribute('aria-label', on ? 'Pause' : 'Play'); };
    play.addEventListener('click', () => { on = !on; phase = Math.asin(at.value / 500 - 1); go(); });
    at.addEventListener('input', () => { on = false; go(); show(at.value / 1000); });
    new IntersectionObserver((seenList) => { const x = seenList.at(-1); seen = x.isIntersecting; go(); }).observe(cuts);
    show(0.5); cuts.classList.add('ready');
  }, { rootMargin: '500px' }).observe(cuts);
}
reel('slices', async (host) => ({ set: await (await import('./body.js')).createCut(host) }), ['scan/ct', 'scan/pet', 'scan/mri']);
reel('brain', async (host, [, t1]) => { const m = await import('./brain.js'); return { set: await m.createBrain(host, t1), grid: m.AXIAL }; }, ['brain/real', 'brain/t1', 'brain/t2', 'brain/flair']);

reel('heart', async (host, [, con]) => { const m = await import('./heart.js'); return { set: await m.createHeartCut(host, con), grid: m.CHEST }; }, ['heart/ct', 'heart/contrast', 'heart/mri', 'heart/dark']);

// ── 4D flow: the moving blood, the phase image, the curve and the table all follow the same moment of the heartbeat.
const flowSec = $('flow');
new IntersectionObserver(async (list, io) => {
  if (!list.at(-1).isIntersecting) return;
  io.disconnect();
  const f = await (await import('./heart.js')).createFlow($('fl-3')), W = 620, H = 440, L = 60, B = 42, T = 14, TOP = 450, COL = ['#3987e5', '#d95926', '#199e70'];
  const SAY = ['Fast enough for this blood. The measured flow is close to the flow that was set, at all three places.', 'Blood faster than 60 cm/s wraps around: white turns black. The measured flow in the arch and below it is far too low.'];
  const x = (i, n) => L + ((i + 0.5) / n) * (W - L - 12), y = (q) => H - B - ((q + 150) / (TOP + 150)) * (H - B - T);
  let which = 0, drag = false;
  const table = () => {
    const s = f.scans[which], n = s.frames, line = (v) => v.map((q, i) => `${i ? 'L' : 'M'}${x(i, n).toFixed(1)} ${y(Math.max(-150, q)).toFixed(1)}`).join('');
    $('fl-say').textContent = SAY[which];
    $('fl-t').tBodies[0].innerHTML = s.planes.map((p, i) => `<tr><th scope="row"><i style="--c:${COL[i]}"></i>${p.name}</th><td class="${Math.abs(p.net - 5) > 0.5 ? 'bad' : ''}">${p.net.toFixed(2)} L/min</td><td>5.00 L/min</td></tr>`).join('');
    $('fl-c').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Measured flow at three places and the flow that was set, over one heartbeat">${[0, 200, 400].map((q) => `<path class="g" d="M${L} ${y(q)}H${W - 12}"/><text x="${L - 9}" y="${y(q) + 8}" text-anchor="end">${q}</text>`).join('')}
      ${[0, 500, 1000].map((m) => `<text x="${L + (m / 1000) * (W - L - 12)}" y="${H - 8}" text-anchor="${m ? (m > 500 ? 'end' : 'middle') : 'start'}">${m}${m > 500 ? ' ms' : ''}</text>`).join('')}
      <line class="now" y1="${T}" y2="${H - B}"/>${s.planes.map((p, i) => `<path d="${line(p.flow)}" stroke="${COL[i]}"/>`).join('')}${s.true.map((q, i) => `<circle cx="${x(i, n)}" cy="${y(q)}" r="4"/>`).join('')}
      <g class="key"><circle cx="${W - 164}" cy="${T + 14}" r="5"/><text x="${W - 146}" y="${T + 22}">Set flow</text><path d="M${W - 174} ${T + 46}h20" stroke="#cfe3ff"/><text x="${W - 146}" y="${T + 54}">Measured</text></g></svg>`;
  };
  const tick = (t) => { f.paintPhase($('fl-p'), which); const at = L + t * (W - L - 12), n = $('fl-c').querySelector('.now'); n.setAttribute('x1', at); n.setAttribute('x2', at); if (!drag) $('fl-i').value = Math.round(t * 1000); };
  const label = () => { $('fl-b').textContent = f.on ? 'Pause' : 'Play'; $('fl-b').setAttribute('aria-label', f.on ? 'Pause' : 'Play'); };
  table(); f.onTick(tick); label();
  $('fl-v').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; which = [...$('fl-v').children].indexOf(b); [...$('fl-v').children].forEach((q) => q.setAttribute('aria-pressed', String(q === b))); table(); tick(f.t); });
  $('fl-b').addEventListener('click', () => { f.play(!f.on); label(); });
  $('fl-i').addEventListener('input', (e) => { drag = true; f.play(false); label(); f.set(e.target.value / 1000 % 1); drag = false; });
  flowSec.classList.add('ready');
}, { rootMargin: '500px' }).observe(flowSec);

// ── Modules: the list on the left changes the window on the right.
const MODS = [
  ['modeller', 'Modeller', 'Draw a body or an object, or open one from the library', 'modeller'],
  ['designer', 'Designer', 'Build disease with the size and uptake you choose', 'designer'],
  ['physics', 'Physics', 'Solve blood flow, tracer transport and decay', 'physics'],
  ['simulator', 'Simulator', 'Scan it, and keep the raw data', 'room'],
  ['analyser', 'Analyser', 'Uptake, kinetics, radiomics and voxel maps', 'analyser'],
  ['quality', 'Quality', 'NEMA and EARL tests, detectability, motion and metal', 'ct'],
  ['studies', 'Studies', 'Every setting, image and result on one map', 'study'],
];
appModules(document.querySelector('[data-amods]'));
const mods = $('mods');
mods.innerHTML = `<div class="mods-l" role="tablist" aria-label="Modules" aria-orientation="vertical">${MODS.map(([id, n, t], i) => `<button type="button" role="tab" id="m-${id}" aria-controls="m-view" aria-selected="${!i}" tabindex="${i ? -1 : 0}"><b>${n}</b><span>${t}</span></button>`).join('')}</div>
  <div class="mods-v" id="m-view" role="tabpanel" aria-labelledby="m-modeller"></div>`;
const tabs = [...mods.querySelectorAll('[role="tab"]')], view = $('m-view');
const pick = (i, focus) => {
  const [id, name, , shot] = MODS[i], s = SCREENS.find((x) => x.id === shot);
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
  if (focus) tabs[i].focus();
  view.setAttribute('aria-labelledby', `m-${id}`);
  view.innerHTML = `<button type="button" class="shot" data-lq="${s.id}" aria-label="Open large: ${name}"><img src="${s.src}" srcset="${s.src.replace('.webp', '-s.webp')} 800w, ${s.src} 1600w" sizes="(max-width:1000px) 92vw, 800px" alt="${s.alt}" width="1600" height="900" loading="lazy"></button><p>${s.text}</p>`;
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pick(i));
  t.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + MODS.length) % MODS.length, true); } });
});
pick(0);

$('strip').append(...['abdominal-ct', 'heart-chest', 'vessel-case_w_003_right', 'nema-iec-body', 'abs36-insert-4600'].map((id) => {
  const it = vtx.library.find((x) => x.id === id), a = document.createElement('a');
  a.href = '/veritomix/phantoms.html';
  a.append(spinner(id, { auto: true, drag: false }), Object.assign(document.createElement('b'), { textContent: it?.name || 'Carotid artery' }));
  return a;
}));
// Two published scans next to ours. Only the pictures that are free to use.
$('pairs').innerHTML = nema.nema.filter((s) => s.fig).map((s) => `<figure><div>${[['', 'Simulated'], ['-ref', 'Published']].map(([x, n]) => `<span><img src="/media/veritomix/nema/${s.pic}${x}.webp" alt="${n} PET scan of the NEMA body phantom, ${s.name}" width="1000" height="800" loading="lazy" decoding="async"><b>${n}</b></span>`).join('')}</div>
  <figcaption><h3>${s.name}</h3><p class="small">Published scan: ${s.paper}, ${s.fig}, <a href="https://doi.org/${s.doi}" target="_blank" rel="noopener">doi ${s.doi}</a>, cropped, greys matched, CC BY 4.0.</p></figcaption></figure>`).join('');
$('people').innerHTML = `${vtx.team.map((t) => `<li><b>${t.name}</b>${t.role}</li>`).join('')}<li>${vtx.closing}</li>`;
