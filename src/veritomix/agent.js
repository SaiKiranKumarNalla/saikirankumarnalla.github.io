// The user's own AI agent, many modules: replays a real run by Claude Code from the study history (content/veritomix.json, agentRun).
// It plays by itself while visible; choosing a step stops it.
import './platform.css';
import { logo } from './logos.js';
import vtx from '../../content/veritomix.json';

const A = vtx.agentRun;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mountAgent(host) {
  host.classList.add('ag');
  host.innerHTML = `<div class="ag-steps" role="tablist" aria-label="Steps of an agent run">${A.steps.map((s, i) => `<button type="button" role="tab" id="ag${i}" aria-controls="agP">${s.name}<i></i></button>`).join('')}</div>
    <div class="ag-body lq" role="tabpanel" id="agP">
      <svg class="ag-wires" aria-hidden="true"></svg>
      <div class="ag-ask"><small>The question</small><b>${A.question}</b></div>
      <div class="ag-lead" data-n="lead"><b>Your AI agent</b><small>Claude Code in this run</small></div>
      <ul class="ag-mods">${A.modules.map(([id, n, t]) => `<li data-n="${id}"><b>${n}</b><small>${t}</small></li>`).join('')}
        <li class="ag-k">Core modules</li>
        <li data-n="mi" class="ag-app a-mi"><img src="/media/veritomix/app/module-mi.svg" alt="" width="40" height="40"><span><b>Cassoulet MI</b><small>Application module, called by the Simulator</small></span></li></ul>
      <div class="ag-say"><p aria-live="polite"></p><ul class="ag-log"></ul></div>
    </div>`;
  const tabs = [...host.querySelectorAll('.ag-steps button')], body = host.querySelector('.ag-body'), svg = host.querySelector('.ag-wires');
  const lead = host.querySelector('.ag-lead'), mods = [...host.querySelectorAll('.ag-mods [data-n]')];
  let cur = 0, timer = 0, auto = !reduce;

  const wires = () => {
    const r = body.getBoundingClientRect(), a = lead.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    const x1 = a.left - r.left + a.width / 2, y1 = a.bottom - r.top;
    const sim = mods.find((m) => m.dataset.n === 'simulator').getBoundingClientRect(), sx = sim.left - r.left + sim.width / 2;
    svg.innerHTML = mods.map((m) => {
      const b = m.getBoundingClientRect();
      if (m.dataset.n === 'mi') { const d = `M${sx} ${b.top - r.top}V${sim.bottom - r.top}`; return `<path d="${d}"/><path class="run" pathLength="100" d="${d}"/>`; }
      const x2 = b.left - r.left + b.width / 2, y2 = b.top - r.top, k = (y2 - y1) * 0.6;
      const d = `M${x1} ${y1}C${x1} ${y1 + k} ${x2} ${y2 - k} ${x2} ${y2}`;
      return `<path d="${d}"/><path class="run" pathLength="100" d="${d}"/>`;
    }).join('');
    light();
  };
  const light = () => {
    const on = A.steps[cur].on.flatMap((id) => (id === 'simulator' ? [id, 'mi'] : id)); // the simulator runs Cassoulet MI here
    mods.forEach((m, i) => {
      m.classList.toggle('on', on.includes(m.dataset.n));
      svg.querySelectorAll('.run')[i]?.classList.toggle('on', on.includes(m.dataset.n));
    });
    lead.classList.toggle('think', cur === 2);
    host.querySelector('.ag-ask').classList.toggle('on', cur === 0);
  };
  const show = (i, focus) => {
    cur = (i + A.steps.length) % A.steps.length;
    const s = A.steps[cur];
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === cur)); t.tabIndex = k === cur ? 0 : -1; t.classList.toggle('done', k < cur); });
    if (focus) tabs[cur].focus();
    host.querySelector('.ag-say p').textContent = s.text;
    host.querySelector('.ag-log').innerHTML = s.log.map(([t, v], k) => `<li style="--d:${0.15 + k * 0.28}s"><span>${t}</span><em>${v === 'ok' ? 'Done' : v === 'waiting' ? 'Waits for you' : v}</em></li>`).join('');
    host.querySelector('#agP').setAttribute('aria-labelledby', `ag${cur}`);
    light();
  };
  const stop = () => { auto = false; clearInterval(timer); host.classList.remove('auto'); };
  tabs.forEach((t, i) => t.addEventListener('click', () => { stop(); show(i); }));
  host.querySelector('.ag-steps').addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); stop(); show(cur + d, true); }
  });
  show(0);
  new ResizeObserver(wires).observe(body);
  new IntersectionObserver((seenList) => { const e = seenList.at(-1);
    clearInterval(timer);
    host.classList.toggle('auto', auto && e.isIntersecting);
    if (auto && e.isIntersecting) timer = setInterval(() => show(cur + 1), 4200);
  }, { threshold: 0.35 }).observe(host);
}
export const rails = () => `<ul class="ag-rails">${A.rails.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('')}</ul>`;
export const aiList = () => `<div class="ai">${A.ai.map((g) => `<div><h3>${g.name}</h3><p>${g.text}</p><ul>${g.items.map((i) => `<li>${logo(i)}${i}</li>`).join('')}</ul></div>`).join('')}</div>`;
