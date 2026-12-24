// Shared shell of the VeriTomiX site: header, footer, theme, enlargeable screenshots, tabs, lazy loops.
import './site.css';
import profile from '../../content/profile.json';

export const DEMO = `mailto:${profile.email}?subject=${encodeURIComponent('VeriTomiX demo')}`;
const REPO = 'https://github.com/SaiKiranKumarNalla/cassoulet-sim';
const NAV = [['/veritomix/', 'Overview'], ['/veritomix/product.html', 'Product'], ['/veritomix/science.html', 'Science'], ['/veritomix/developers.html', 'Developers']];
const here = location.pathname.replace(/index\.html$/, '');
const logo = (w) => `<img class="only-d" src="/media/veritomix/veritomix-logo-ondark.webp" alt="VeriTomiX" width="960" height="326"><img class="only-l" src="/media/veritomix/veritomix-logo-onlight.webp" alt="VeriTomiX" width="960" height="326">`;
const root = document.documentElement;

const head = document.getElementById('head');
head.className = 'head';
head.innerHTML = `<div class="wrap head-in">
  <a class="brand" href="/veritomix/">${logo()}</a>
  <nav class="nav" id="nav-menu" aria-label="VeriTomiX">${NAV.map(([h, n]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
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

const foot = document.getElementById('foot');
foot.className = 'foot';
foot.innerHTML = `<div class="wrap"><div class="foot-in">
  <div>${logo()}<p>A research simulator for medical imaging,<br>powered by the CASSOULET engine.</p></div>
  <div><h2>Site</h2><ul>${NAV.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul></div>
  <div><h2>Resources</h2><ul><li><a href="${REPO}" target="_blank" rel="noopener">CASSOULET on GitHub</a></li><li><a href="/veritomix/science.html#cases">Case studies</a></li><li><a href="/veritomix/#film">Launch film</a></li></ul></div>
  <div><h2>Contact</h2><ul><li><a href="${DEMO}">Request a demo</a></li><li><a href="/veritomix/#team">Team</a></li><li><a href="/">Sai Nalla's portfolio</a></li></ul></div></div>
  <p class="foot-b">VeriTomiX is an independent research entity, not a registered company. The software is for research use only. It is not a medical device and must not be used for diagnosis. Scanner models are built from published specifications, not vendor system models. Scanner names belong to their owners.</p></div>`;
document.querySelectorAll('[data-demo]').forEach((a) => { a.href = DEMO; });

// Screenshots open large.
const lb = document.createElement('dialog');
lb.className = 'lb';
lb.setAttribute('aria-label', 'Screenshot');
lb.innerHTML = '<img alt=""><p></p><button type="button" aria-label="Close">×</button>';
document.body.appendChild(lb);
lb.addEventListener('click', () => lb.close());
document.addEventListener('click', (e) => {
  const b = e.target.closest('.shot button');
  if (!b) return;
  const im = b.querySelector('img');
  lb.querySelector('img').src = im.getAttribute('src');
  lb.querySelector('img').alt = im.alt;
  lb.querySelector('p').textContent = b.parentElement.querySelector('figcaption')?.textContent || im.alt;
  lb.showModal();
});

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

// Short silent loops play only while visible, and never with reduced motion.
const loops = document.querySelectorAll('video[data-loop]');
if (loops.length && !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach(({ target, isIntersecting }) => { if (isIntersecting) target.play().catch(() => {}); else target.pause(); }), { threshold: 0.3 });
  loops.forEach((v) => io.observe(v));
}
