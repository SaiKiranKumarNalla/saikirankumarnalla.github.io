// The live screen: Positron, the chat of CASSOULET Engine, with the user's own AI behind it (Claude Code and others). We do not make the AI,
// so the screen always names the AI that did the saved run. You type or pick a question, the reply streams in and the stage reacts.
// It replays saved runs (content/veritomix-agent.json); nothing is sent anywhere.
import './console.css';
import data from '../../content/veritomix-agent.json';
import sites from '../../content/veritomix-sites.json';
import { insertViews } from './insert.js';
import examples from '../../content/veritomix-examples.json';
import { pipeFlow, photonRing } from './draw.js';
import { spinner } from './spin.js';
import { SCREENS } from './liquid.js';
import { logo } from './logos.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const QUESTION = { ...Object.fromEntries(data.chips), vessels: 'Do you have real blood vessels?', allowed: 'What is my AI not allowed to do?', ai: 'Which AI can I connect?', gpu: 'Can heavy runs use a cloud GPU?' };
const SITES = sites.sites;
// A question is a flow, or a flow with a clinical location: "insert:duo".
const question = (id) => { const [f, k] = id.split(':'); return k ? `Insert a synthetic lesion at this clinical location: ${SITES[k].name}` : QUESTION[f]; };
const flowVars = (flow, k) => (k ? { ...SITES[k], site: k } : sites[flow] || {});
const WORDS = (s) => new Set((s.toLowerCase().match(/[a-z0-9]{4,}/g) || []).filter((w) => !['with', 'that', 'this', 'what', 'which', 'does', 'have', 'from', 'show', 'scan', 'make', 'where', 'want', 'could', 'would', 'about', 'your'].includes(w)));

// Which saved run answers this text?
function understand(text) {
  const t = text.toLowerCase();
  const exact = Object.entries(QUESTION).find(([, q]) => q.toLowerCase() === t);
  if (exact) return exact[0];
  const place = Object.keys(SITES).find((k) => new RegExp(SITES[k].words, 'i').test(t));
  const hit = data.match.find(([, re]) => new RegExp(re, 'i').test(t));
  if (hit && hit[0] !== 'insert') return hit[0];
  if (hit || (place && t.split(/\s+/).length < 7)) return place ? `insert:${place}` : 'where';
  const mine = WORDS(t), best = examples.map((e) => ({ e, n: [...WORDS(`${e.title} ${e.text} ${e.topic}`)].filter((w) => [...mine].some((m) => m.slice(0, 5) === w.slice(0, 5))).length })).sort((a, b) => b.n - a.n)[0];
  return best.n ? { flow: 'example', vars: { example: best.e } } : 'unknown';
}

// onFlow(flow) is told which saved run starts.
export function mountConsole(host, onFlow = () => {}) {
  host.className = 'cn';
  host.innerHTML = `<div class="cn-r"><div class="cn-bar"><i></i><i></i><i></i><span class="cn-crumb"></span></div><div class="cn-v"></div><ol class="cn-track" aria-hidden="true"></ol><p class="cn-cap"></p></div>
    <div class="cn-l">
      <div class="cn-top"><img src="/media/veritomix/ai/positron.webp" alt="" width="38" height="38"><div><b>Positron</b><span>Your assistant in CASSOULET Engine</span></div><button type="button" class="cn-skip" hidden>Show all</button></div>
      <div class="cn-ai"><button type="button" data-go="ai" class="cn-pick"></button><span class="cn-lgs" aria-hidden="true">${['Codex', 'Gemini CLI', 'OpenCode', 'Mistral Vibe', 'Antigravity', 'Ollama'].map((n) => logo(n)).join('')}</span><button type="button" class="cn-new">New</button></div>
      <div class="cn-log" role="log" aria-label="A saved conversation in Positron between a user and their own AI" tabindex="0"></div>
      <form class="cn-f"><label class="cn-sr" for="cn-q">Ask for a study</label><input id="cn-q" type="text" maxlength="160" autocomplete="off" placeholder="Ask Positron, or say what to build"><button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
      <p class="cn-own">The AI behind Positron is your own: we do not make it. This page replays real saved runs, shortened.</p>
      <p class="cn-own cn-cr">Abdomen images: segmentation by TotalSegmentator, CT from ColonVessels 2026, Hrubovcak et al., CC BY 4.0. Brain: Lüsebrink et al., OpenNeuro, CC0. <a href="/veritomix/thanks.html">Credits</a></p>
    </div>`;
  const pick = host.querySelector('.cn-pick'), crumb = host.querySelector('.cn-crumb'), track = host.querySelector('.cn-track');
  const who = (n) => { pick.innerHTML = `${logo(n)}<b>${n}</b>`; pick.setAttribute('aria-label', `${n} did this run. See which AI you can connect`); };
  who('Claude Code');
  const log = host.querySelector('.cn-log'), form = host.querySelector('form'), input = host.querySelector('input'), view = host.querySelector('.cn-v'), cap = host.querySelector('.cn-cap'), skip = host.querySelector('.cn-skip');
  const views = {};
  let run = 0, fast = reduce, vars = {};

  const wait = (ms) => (fast ? Promise.resolve() : new Promise((ok) => { const t = setTimeout(done, ms); function done() { clearTimeout(t); wake.delete(done); ok(); } wake.add(done); }));
  const wake = new Set();
  const hurry = () => { fast = true; [...wake].forEach((f) => f()); };
  const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  let stick = true;
  log.addEventListener('scroll', () => { stick = log.scrollHeight - log.scrollTop - log.clientHeight < 60; });
  const down = () => { if (stick) log.scrollTop = log.scrollHeight; };
  const add = (cls, html = '', tag = 'div') => { const d = document.createElement(tag); d.className = cls; d.innerHTML = html; log.append(d); down(); return d; };

  const inserts = insertViews({ wait, vars: () => vars, live: (n) => run === n, isFast: () => fast });

  // ── The stage: one view at a time, made when it is first needed.
  const make = {
    flow(el) { el.innerHTML = '<canvas width="1200" height="1000" role="img" aria-label="Flow in a pipe: fast in the middle, still at the wall"></canvas>'; pipeFlow(el.firstChild); },
    spin() {},
    shot() {},
    images() {},
    ...inserts.make,
    ring(el) { el.innerHTML = '<canvas width="1200" height="1000" role="img" aria-label="Photon pairs leaving the phantom and hitting the scanner ring"></canvas>'; photonRing(el.firstChild)(0); },
    rods(el) {
      const at = (i) => [Math.sin(i * Math.PI / 4) * 65, -Math.cos(i * Math.PI / 4) * 65], r = data.rods;
      const ink = (v) => { const k = Math.min(1, v / 8) ** 0.62, c = (x) => Math.round(255 * Math.max(0, Math.min(1, x))); return `rgb(${c(k * 2.2)},${c(k * 2.2 - 0.85)},${c(k * 4 - 3)})`; };
      el.innerHTML = `<svg viewBox="-112 -112 224 224" role="img" aria-label="The phantom from above: eight rods around a lung rod and a bone rod"><circle r="103" fill="#8aa2c4"/><circle r="100" fill="${ink(1)}"/>${r.map(([t, m], i) => { const [x, y] = at(i); return `<g class="rod" style="--i:${i}"><circle cx="${x}" cy="${y}" r="13.5" fill="#8aa2c4"/><circle cx="${x}" cy="${y}" r="12.5" fill="${ink(t)}"/><text x="${x}" y="${y + 3}" fill="${t > 2.5 ? '#0a1626' : '#fff'}"><tspan class="t">${t}:1</tspan><tspan class="m" x="${x}">${m.toFixed(2)}</tspan></text></g>`; }).join('')}
        <circle r="12.5" fill="#0b1524" stroke="#8aa2c4"/><text y="3" fill="#fff">lung</text><circle cy="32.5" r="12.5" fill="#0b1524" stroke="#8aa2c4"/><text y="35.5" fill="#fff">bone</text></svg>`;
    },
  };
  const CAP = {
    flow: () => 'Drawn from the exact pipe-flow solution.',
    images: (o) => o.cap,
    place: (o) => o.cap,
    sino: (o) => o.cap,
    map: (o) => o.cap,
    shot: (o) => o.cap,
    ring: () => 'Photon pairs hit the scanner ring. One slice, 300 seconds.',
    rods: (o) => (o.build ? 'The phantom, built body by body.' : o.measured ? 'Measured contrast of each rod, on the design.' : 'The design from above, with the true contrast of each rod.'),
    spin: (o) => (o.cap ? o.cap : o.id.startsWith('vessel') ? 'A real carotid artery. Drag to turn it.' : 'The printed phantom from the library. Drag to turn it.'),
  };
  const HOME = { place: 'Patients &amp; Phantoms / <b>Designer</b>', sino: 'Simulator / <b>Raw data</b>', map: 'Studies / <b>Study map</b>', flow: 'Simulator / <b>Physics</b>', ring: 'Simulator / <b>PET scan</b>', rods: 'Patients &amp; Phantoms / <b>Modeller</b>', images: 'Reading / <b>Analyser</b>', spin: 'Patients &amp; Phantoms / <b>Library</b>', shot: '' };
  // Pictures come early, so a step never opens on an empty window.
  const ahead = (flow) => JSON.parse(fill(JSON.stringify(data.flows[flow]))).forEach(([k, , o]) => { if (k === 'view') (o?.pics || (o?.src ? [[o.src]] : [])).forEach(([f]) => { new Image().src = `/media/veritomix/run/${f}.webp`; }); });
  let steps_ = [];
  const progress = (list, at) => { steps_ = list; track.hidden = !list.length; track.innerHTML = list.map((t, i) => `<li class="${i < at ? 'done' : i === at ? 'at' : ''}">${t}</li>`).join(''); };
  function show(name, o = {}) {
    let el = views[name];
    if (!el) { el = views[name] = document.createElement('div'); el.className = `cn-i cn-${name}`; view.append(el); make[name](el); }
    Object.values(views).forEach((v) => v.classList.toggle('on', v === el));
    inserts.show[name]?.(el);
    crumb.innerHTML = o.at ? o.at.replace(/([^/]+)$/, '<b>$1</b>') : HOME[name];
    if ('step' in o) progress(steps_, o.step);
    if (name === 'shot') el.innerHTML = `<img src="/media/veritomix/run/${o.src}.webp" alt="${esc(o.alt)}">`;
    if (name === 'images') { el.className = `cn-i cn-images n${o.pics.length} on`; el.innerHTML = o.pics.map(([f, t]) => `<figure><img src="/media/veritomix/run/${f}.webp" alt="${t}"><figcaption>${t}</figcaption></figure>`).join(''); }
    if (name === 'spin') el.replaceChildren(spinner(o.id, { auto: true, label: o.id }));
    if (name === 'rods') { el.classList.toggle('measured', !!o.measured); el.classList.toggle('build', !!o.build); }
    cap.textContent = CAP[name](o);
  }

  // ── One function per kind of step.
  const type = async (el, text, id) => {
    const words = text.split(' ');
    for (let i = 0; i < words.length && run === id; i++) { el.textContent += (i ? ' ' : '') + words[i]; if (!fast) { down(); await wait(26); } }
    down();
  };
  const dl = (rows) => `<dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(fill(v))}</dd></div>`).join('')}</dl>`;
  const ask = (ids, short) => add('cn-ask', ids.map((i) => `<button type="button" data-go="${i}">${esc(i.startsWith('insert:') && short ? SITES[i.slice(7)].name : question(i))}</button>`).join(''));
  const steps = {
    async say([text], id) { await type(add('cn-say', '', 'p'), fill(text), id); await wait(260); },
    async note([text]) { add('cn-note', esc(text), 'p'); await wait(420); },
    async view([name, o]) { show(name, JSON.parse(fill(JSON.stringify(o)))); await wait(500); },
    async tool([mod, text]) { const el = add('cn-tool', `<i></i><b>${mod}</b><span>${esc(fill(text))}</span>`); await wait(760); el.classList.add('ok'); await wait(160); },
    async scan([k, step], n) {
      const name = `Scanner ${k}`, end = sites.counts[k - 1];
      show('shot', { src: `room-${k}`, at: `Simulator / ${name}`, step, cap: 'The scan room in the software, with the body on the table.', alt: `Scan room: ${name} with the body on the table` });
      const el = add('cn-tool cn-scan', `<i></i><b>${name}</b><span>counting photon pairs</span><em>0 million</em><u></u>`);
      for (let q = 1; q <= 24 && run === n; q++) { el.querySelector('em').textContent = `${Math.round(end * q / 24)} million`; el.style.setProperty('--p', q / 24); if (!fast) await wait(62); }
      el.classList.add('ok'); await wait(260);
    },
    async facts([rows]) { add('cn-card', dl(rows)); await wait(600); },
    async design([title, rows]) { add('cn-card cn-design', `<h4>${title}</h4>${dl(rows)}`); await wait(900); },
    async approve([next], id) {
      const el = add('cn-ok', '<button type="button">Approve and run</button><span>Nothing runs until you do.</span>');
      await new Promise((ok) => { el.querySelector('button').addEventListener('click', ok, { once: true }); el.dataset.id = id; });
      if (run !== id) return;
      el.innerHTML = '<span>Approved by you</span>';
      await play(next, id);
    },
    async table([head, rows]) { add('cn-card', `<table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([h, ...c]) => `<tr><th scope="row">${h}</th>${c.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`); await wait(800); },
    async bars([title]) {
      const { scanners, sites } = data.c85, max = 7.07;
      add('cn-card cn-bars', `<h4>${esc(title)}</h4><table><thead><tr><th scope="col"></th>${Object.keys(sites).map((s) => `<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${scanners.map((n, i) => `<tr><th scope="row">${n}</th>${Object.values(sites).map((s) => `<td><b>${s[1][i].toFixed(1)}</b> to 1<i style="--w:${(s[1][i] / max) * 100}%"></i></td>`).join('')}</tr>`).join('')}</tbody></table>`);
      await wait(1100);
    },
    async contrast([title]) {
      const X = (v) => 34 + v * 30, Y = (v) => 214 - v * 21.5;
      add('cn-card cn-plot', `<h4>${esc(title)}</h4><svg viewBox="0 0 300 244" role="img" aria-label="Measured against true contrast: ${data.rods.map(([t, m]) => `${t} read as ${m}`).join(', ')}">
        ${[0, 2, 4, 6, 8].map((v) => `<line x1="34" x2="284" y1="${Y(v)}" y2="${Y(v)}"/><text x="26" y="${Y(v) + 4}" text-anchor="end">${v}</text><text x="${X(v)}" y="232" text-anchor="middle">${v}</text>`).join('')}
        <line class="id" x1="${X(0)}" y1="${Y(0)}" x2="${X(8.3)}" y2="${Y(8.3)}"/><text x="${X(5.6)}" y="${Y(4.3)}">exact</text>
        ${data.rods.map(([t, m]) => `<circle cx="${X(t)}" cy="${Y(m)}" r="5"><title>True ${t}, measured ${m}</title></circle>`).join('')}</svg>`);
      await wait(1000);
    },
    async gui([text, screen]) {
      const s = SCREENS.find((x) => x.id === screen);
      add('cn-gui', `<div><h4>Now check it with your own eyes</h4><p>${esc(text)} Look around, change a setting and run it again.</p></div>${s ? `<button type="button" data-lq="${s.id}" aria-label="Open the study window: ${esc(s.title)}"><img src="${s.src.replace('.webp', '-s.webp')}" alt="" width="800" height="450"><span>Open the study</span></button>` : ''}`);
      await wait(900);
    },
    async logos([names]) { add('cn-card cn-logos', names.map((n) => `<span>${logo(n)}${n}</span>`).join('')); await wait(700); },
    async link([href, text]) { add('cn-link', `<a href="${href}">${esc(text)}</a>`, 'p'); },
    async example() { const e = vars.example; add('cn-card', `<h4>${esc(e.title)}</h4><p>${esc(e.text)}</p>`); await wait(500); },
    async ask([ids]) { ask(ids); },
    // The clinical locations with a saved run. The one just shown is left out.
    async sites([title]) { if (title) add('cn-say', esc(title), 'p'); ask(Object.keys(SITES).filter((k) => k !== vars.site).map((k) => `insert:${k}`), true); },
    async place([o], id) { show('place', JSON.parse(fill(JSON.stringify(o)))); await inserts.run.place(views.place, id); },
    async sino([o], id) { show('sino', JSON.parse(fill(JSON.stringify(o)))); await inserts.run.sino(views.sino, id); },
    async measured([title]) {
      add('cn-card', `<h4>${esc(title)}</h4><table><thead><tr><th scope="col"></th><th scope="col">Measured</th><th scope="col">Of the truth</th><th scope="col">Contrast to noise</th></tr></thead><tbody>${vars.scans.map((q, i) => `<tr><th scope="row">Scanner ${i + 1}</th><td>${q.mean.toFixed(1)}</td><td>${Math.round((q.mean / vars.hot) * 100)} %</td><td>${q.cnr.toFixed(0)}</td></tr>`).join('')}</tbody></table>`);
      await wait(1100);
    },
  };
  async function play(flow, id) {
    for (const [kind, ...args] of data.flows[flow]) { if (run !== id) return; await steps[kind](args, id); }
  }
  async function go(what, text) {
    const [flow, site] = (what.flow || what).split(':'), v = what.vars || flowVars(flow, site);
    onFlow(flow);
    const id = ++run;
    [...wake].forEach((f) => f());
    vars = v; fast = reduce; stick = true;
    log.querySelectorAll('.cn-ask,.cn-ok button').forEach((e) => e.closest('.cn-ask,.cn-ok').remove());
    add('cn-you', esc(text), 'p');
    log.setAttribute('aria-busy', 'true'); skip.hidden = reduce;
    await wait(500);
    if (run !== id) return;
    who(data.by[flow] || 'Claude Code'); progress(data.track[flow] || [], 0); ahead(flow);
    add('cn-by', data.by[flow] ? `${logo(data.by[flow])}<b>${data.by[flow]}</b> through Positron` : 'About CASSOULET', 'p');
    await play(flow, id);
    if (run === id) { log.setAttribute('aria-busy', 'false'); skip.hidden = true; }
  }
  skip.addEventListener('click', () => { hurry(); skip.hidden = true; log.focus({ preventScroll: true }); });
  host.querySelector('.cn-new').addEventListener('click', () => { run++; [...wake].forEach((f) => f()); log.replaceChildren(); skip.hidden = true; add('cn-say', 'What do you want to build or test?', 'p'); ask(data.chips.map((c) => c[0])); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = input.value.trim();
    if (!t) return;
    input.value = '';
    go(understand(t), t);
  });
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { go(b.dataset.go, question(b.dataset.go)); log.focus({ preventScroll: true }); } });
  // The first run starts by itself when the screen is in view.
  const io = new IntersectionObserver((seenList) => { const e = seenList.at(-1); if (e.isIntersecting) { io.disconnect(); if (!run) go(data.start, question(data.start)); } }, { threshold: 0.35 });
  io.observe(host);
  // An example button starts a new conversation.
  return (id) => { run++; [...wake].forEach((f) => f()); log.replaceChildren(); return go(id, question(id)); };
}
