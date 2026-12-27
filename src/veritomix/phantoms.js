import './site.js';
import './platform.css';
import vtx from '../../content/veritomix.json';
import { popup } from './liquid.js';
import { spinner } from './spin.js';

const L = vtx.library, $ = (s) => document.querySelector(s);
const credit = (p) => (p.credit ? `<small>${p.credit} <a href="https://doi.org/${p.doi}" target="_blank" rel="noopener">doi:${p.doi}</a>, ${p.licence || 'CC BY 4.0'}.</small>` : '') + (p.paper ? `<small>Described in our preprint, <a href="https://doi.org/${p.paper}" target="_blank" rel="noopener">medRxiv ${p.paper}</a>.</small>` : '');
const open = (p, from) => {
  const w = document.createElement('div');
  w.className = 'lq sheet';
  w.innerHTML = `<button type="button" class="lq-x" aria-label="Close">×</button><div class="sheet-in"><div></div><div><h2>${p.name}</h2><p>${p.standard}</p>
    <ul>${p.facts.map((f) => `<li>${f}</li>`).join('')}</ul><p><b>Good for:</b> ${p.use}.</p>${p.note ? `<small>${p.note}</small>` : ''}${p.owner ? `<small>${p.owner}</small>` : ''}${credit(p)}</div></div>`;
  w.querySelector('.sheet-in > div').append(spinner(p.id, { auto: true, label: `${p.name}, turning. Drag to rotate.` }));
  popup(w, p.name, from);
  w.querySelector('.lq-x').focus({ preventScroll: true });
};
$('#hero-spin').append(spinner('abdominal-ct', { auto: true, label: 'Abdomen built from CT, turning. Drag to rotate.' }));

const grid = $('#grid');
L.forEach((p) => {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.group = p.group;
  // Real anatomy and the newest print are large, the two long tubes are wide: 32 cells, so the rows of four are full.
  b.className = p.group === 'Real anatomy' || p.id === 'abs36-insert-4600' ? 'big' : /scatter|sensitivity/.test(p.id) ? 'wide' : '';
  const s = spinner(p.id, { drag: false });
  b.append(s);
  b.insertAdjacentHTML('beforeend', `<b>${p.name}</b><span>${p.standard}</span>`);
  ['pointerenter', 'focus'].forEach((t) => b.addEventListener(t, s.play));
  ['pointerleave', 'blur'].forEach((t) => b.addEventListener(t, s.pause));
  b.addEventListener('click', () => open(p, b));
  grid.append(b);
});
const groups = ['All', ...new Set(L.map((p) => p.group))], bar = $('#filter');
bar.innerHTML = groups.map((g, i) => `<button type="button" aria-pressed="${!i}">${g}</button>`).join('');
bar.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  [...bar.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const go = () => [...grid.children].forEach((x) => { x.hidden = b.textContent !== 'All' && x.dataset.group !== b.textContent; });
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go();
});
['case_k_001_left', 'case_k_003_right', 'case_w_003_right', 'case_k_006_left', 'case_k_012_left'].forEach((c) => $('#vessels').append(spinner(`vessel-${c}`, { auto: true, label: 'Carotid artery, turning. Drag to rotate.' })));
