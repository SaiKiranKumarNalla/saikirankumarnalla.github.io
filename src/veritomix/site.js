// Shared shell of the VeriTomiX site: header, footer, theme and tabs. Software screens are in liquid.js.
import './site.css';
import profile from '../../content/profile.json';
import site from '../../content/veritomix-site.json';

export const DEMO = `mailto:${site.email || profile.email}?subject=${encodeURIComponent('VeriTomiX demo')}`;
const BETA = DEMO.replace(/subject=.*/, `subject=${encodeURIComponent('CASSOULET Engine beta: early access')}`);
// Buttons marked data-demo or data-beta open an email.
export const mail = () => {
  document.querySelectorAll('[data-demo]').forEach((a) => { a.href = DEMO; });
  document.querySelectorAll('[data-beta]').forEach((a) => { a.href = BETA; });
};
const PORTFOLIO = 'https://saikirankumarnalla.github.io/';
const REPO = `${site.github}/cassoulet-sim`;
const NAV = [['/veritomix/', 'Overview'], ['/veritomix/product.html', 'Engine'], ['/veritomix/phantoms.html', 'Library'], ['/veritomix/ai-bench.html', 'AI Bench'], ['/veritomix/science.html', 'Science'], ['/veritomix/developers.html', 'Developers']];
const here = location.pathname.replace(/index\.html$/, '');
const logo = (w) => `<img class="only-d" src="/media/veritomix/veritomix-logo-ondark.webp" alt="VeriTomiX" width="960" height="326"><img class="only-l" src="/media/veritomix/veritomix-logo-onlight.webp" alt="VeriTomiX" width="960" height="326">`;
const root = document.documentElement;
// The two projects each have their own emblem and colour (site.css, .pe and .pb).
const EMBLEM = { Engine: 'engine', 'AI Bench': 'bench' };
const emblem = (n) => (EMBLEM[n] ? `<i class="pd-i"><img src="/media/veritomix/app/emblem-${EMBLEM[n]}.webp" alt="" width="320" height="320"></i>` : '');
if (here.endsWith('product.html')) root.classList.add('pe');
if (here.endsWith('ai-bench.html')) root.classList.add('pb');

const head = document.getElementById('head');
head.className = 'head';
head.innerHTML = `<div class="wrap head-in">
  <a class="brand" href="/veritomix/">${logo()}</a>
  <nav class="nav" id="nav-menu" aria-label="VeriTomiX">${NAV.map(([h, n]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${emblem(n)}${n}</a>`).join('')}</nav>
  <div class="head-r">
    <button class="ic" type="button" id="themeSwitch" aria-label="Toggle light and dark"></button>
    <a class="btn" href="${DEMO}">Request a demo</a>
    <button class="ic burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav-menu">☰</button>
  </div></div>`;
const burger = head.querySelector('.burger');
burger.addEventListener('click', () => burger.setAttribute('aria-expanded', String(head.classList.toggle('open'))));

const themeBtn = document.getElementById('themeSwitch');
const sync = () => { themeBtn.textContent = root.dataset.theme === 'light' ? '☀' : '☾'; };
themeBtn.addEventListener('click', () => {
  // The science page runs the 3D engine, which recolours the scene through its own (hidden) button.
  const engine = document.getElementById('themeBtn');
  if (engine) engine.click();
  else {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('sai-theme', root.dataset.theme); } catch (e) { /* storage blocked */ }
  }
  sync();
});
sync();

// The credit that goes with every picture of the abdomen phantom: <p data-src="abdomen"></p>.
export const ABDOMEN = 'Abdomen: segmentation performed with <a href="https://github.com/wasserth/TotalSegmentator" target="_blank" rel="noopener">TotalSegmentator</a> (Apache 2.0). CT from <a href="https://doi.org/10.5281/zenodo.17407158" target="_blank" rel="noopener">ColonVessels 2026</a>, Hrubovcak et al., Zenodo, CC BY 4.0, changed by us. The scans are simulated.';
document.querySelectorAll('[data-src="abdomen"]').forEach((p) => { p.innerHTML = ABDOMEN; });

const foot = document.getElementById('foot');
foot.className = 'foot';
foot.innerHTML = `<div class="wrap"><div class="foot-in">
  <div>${logo()}<p class="foot-p"><a href="/veritomix/product.html">${emblem('Engine')}CASSOULET Engine</a><a href="/veritomix/ai-bench.html">${emblem('AI Bench')}VeriTomiX AI Bench</a></p></div>
  <div><h2>Site</h2><ul>${NAV.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul></div>
  <div><h2>Resources</h2><ul><li><a href="${REPO}" target="_blank" rel="noopener">CASSOULET on GitHub</a></li><li><a href="/veritomix/science.html">Compared with published scans</a></li><li><a href="/veritomix/ai-bench.html#theratrace">TheraTrace preprint</a></li><li><a href="/veritomix/#software">Software screens</a></li><li><a href="/veritomix/thanks.html">Thank you and licences</a></li></ul></div>
  <div><h2>Contact</h2><ul><li><a href="${DEMO}">Request a demo</a></li><li><a href="/veritomix/#team">Team</a></li><li><a href="${PORTFOLIO}">Sai Nalla's portfolio</a></li></ul></div></div>
  <p class="foot-b"><b>For research only, not for clinical use.</b> VeriTomiX is an independent research entity, not a registered company. The software is not a medical device and must not be used for diagnosis or treatment. Scanner models are built from published specifications, not vendor system models. Scanner and product names belong to their owners. <a href="/veritomix/thanks.html">Credits and licences</a></p>
  <p class="foot-c">This website was built with the help of Claude, an AI model made by Anthropic. VeriTomiX is not linked to Anthropic.</p></div>`;
// One setting moves every GitHub link (content/veritomix-site.json).
document.querySelectorAll('a[href^="https://github.com/SaiKiranKumarNalla/"]').forEach((a) => { a.href = a.href.replace('https://github.com/SaiKiranKumarNalla', site.github); });
mail();

// Tabs: [role=tablist] buttons with aria-controls; arrow keys move between them.
document.querySelectorAll('[role="tablist"]').forEach((list) => {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  if (!tabs.length || !tabs[0].getAttribute('aria-controls')) return;
  const pick = (t, focus) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) t.focus();
  };
  list.addEventListener('click', (e) => { const t = e.target.closest('[role="tab"]'); if (t) pick(t); });
  list.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); pick(tabs[(tabs.indexOf(document.activeElement) + d + tabs.length) % tabs.length], true); }
  });
});
