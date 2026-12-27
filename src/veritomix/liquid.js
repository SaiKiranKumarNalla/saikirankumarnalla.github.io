// Liquid windows: the software screens live in a floating glass window with tabs, and open as a large
// glass popup that grows out of whatever was clicked. Screens and their texts are in content/veritomix.json.
import './liquid.css';
import vtx from '../../content/veritomix.json';

export const SCREENS = vtx.screens;
const byId = (id) => SCREENS.find((s) => s.id === id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPRING = CSS.supports?.('animation-timing-function', 'linear(0, 1)')
  ? 'linear(0, .009, .035 2.1%, .141, .281 6.7%, .723 12.9%, .938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, .991, .977 51%, .974 53.8%, .975 57.1%, .997 69.8%, 1.003 76.9%, 1.004 83.8%, 1)'
  : 'cubic-bezier(.2,1.3,.4,1)';
let uid = 0;

// The window itself: title bar, tabs, picture, caption. `big` is the popup version.
export function liquidWindow(ids, { big = false, start = 0, label = 'Software screens' } = {}) {
  const list = ids.map(byId).filter(Boolean), n = ++uid;
  const el = document.createElement('div');
  el.className = `lq${big ? ' lq-big' : ''}`;
  el.innerHTML = `<div class="lq-bar"><span class="lq-dots" aria-hidden="true"><i></i><i></i><i></i></span>
      <div class="lq-tabs" role="tablist" aria-label="${esc(label)}">${list.map((s, i) => `<button type="button" role="tab" id="lq${n}t${i}" aria-controls="lq${n}p">${s.app ? `<img class="ml" src="/media/veritomix/app/module-${s.app}.svg" alt="" width="20" height="20">` : ''}${esc(s.name)}</button>`).join('')}</div>
      ${big ? '<button type="button" class="lq-x" aria-label="Close">×</button>' : ''}</div>
    <div class="lq-view" role="tabpanel" id="lq${n}p">${big ? '<img alt="" width="1600" height="900" decoding="async">' : '<button type="button" class="lq-zoom"><img alt="" width="1600" height="900" decoding="async" loading="lazy"><span aria-hidden="true">Open</span></button>'}</div>
    <div class="lq-foot"><b></b><p></p></div>`;
  const tabs = [...el.querySelectorAll('[role="tab"]')], img = el.querySelector('.lq-view img');
  let cur = -1;
  const show = (i, focus) => {
    const back = i < cur;
    cur = (i + list.length) % list.length;
    const s = list[cur];
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === cur)); t.tabIndex = k === cur ? 0 : -1; });
    if (focus) tabs[cur].focus();
    const bar = tabs[cur].parentElement;
    if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: tabs[cur].offsetLeft - bar.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
    img.srcset = `${s.src.replace('.webp', '-s.webp')} 800w, ${s.src} 1600w`;
    img.sizes = big ? '94vw' : '(max-width:1060px) 92vw, 900px';
    img.src = s.src; img.alt = s.alt;
    el.querySelector('.lq-view').setAttribute('aria-labelledby', tabs[cur].id);
    el.querySelector('.lq-zoom')?.setAttribute('aria-label', `Open large: ${s.title}`);
    el.querySelector('.lq-foot b').textContent = s.title;
    el.querySelector('.lq-foot p').innerHTML = esc(s.text) + (s.credit ? ` <small>${esc(s.credit)} <a href="https://doi.org/${s.doi}" target="_blank" rel="noopener">doi:${s.doi}</a>, CC BY 4.0.</small>` : '');
    el.style.setProperty('--glow', `url("${s.src.replace('.webp', '-s.webp')}")`);
    if (!reduce && el.isConnected) img.animate([{ opacity: 0, transform: `translateX(${back ? -26 : 26}px) scale(1.03)`, filter: 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
  el.querySelector('.lq-tabs').addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); show(cur + d + (cur + d < 0 ? list.length : 0), true); }
  });
  // The highlight on the glass follows the pointer.
  el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`); });
  show(Math.max(0, start));
  el.querySelector('.lq-zoom')?.addEventListener('click', (e) => openLiquid(list[cur].id, e.currentTarget, ids));
  el.current = () => list[cur].id;
  return el;
}

// The popup: grows out of the clicked element like a drop, and falls back into it when closed.
export function openLiquid(id, from, ids = SCREENS.map((s) => s.id)) {
  const w = liquidWindow(ids, { big: true, start: ids.indexOf(id) });
  popup(w, 'Software screen', from);
  const on = w.querySelector('[aria-selected="true"]');
  on.focus({ preventScroll: true });
  on.parentElement.scrollLeft = on.offsetLeft - on.parentElement.offsetLeft - 16;
}

// Any glass element can be shown this way; a .lq-x button inside it closes the popup.
export function popup(w, label, from) {
  const d = document.createElement('dialog');
  d.className = 'lq-pop';
  d.setAttribute('aria-label', label);
  d.appendChild(w);
  document.body.appendChild(d);
  d.showModal();
  document.documentElement.classList.add('lq-lock');
  const morph = () => {
    const a = from?.getBoundingClientRect(), b = w.getBoundingClientRect();
    if (!a?.width) return { transform: 'scale(.7)', borderRadius: '90px', opacity: 0 };
    return { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${Math.max(0.06, a.width / b.width)},${Math.max(0.05, a.height / b.height)})`, borderRadius: '120px', opacity: 0.25 };
  };
  if (!reduce) w.animate([morph(), { opacity: 1, offset: 0.25 }, { transform: 'none', borderRadius: '26px', opacity: 1 }], { duration: 950, easing: SPRING });
  let closing = false;
  const close = async () => {
    if (closing) return;
    closing = true;
    d.classList.add('out');
    if (!reduce) await w.animate([{ transform: 'none', borderRadius: '26px', opacity: 1 }, { ...morph(), opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.5,0,.8,.3)', fill: 'forwards' }).finished.catch(() => {});
    d.close(); d.remove();
    document.documentElement.classList.remove('lq-lock');
    from?.focus?.({ preventScroll: true });
  };
  d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.lq-x')) close(); });
}

// Any element with data-lq="<screen id>" opens the popup; any [data-lq-window="a b c"] becomes a window.
document.addEventListener('click', (e) => { const b = e.target.closest('[data-lq]'); if (b) openLiquid(b.dataset.lq, b); });
export function mountWindows(root = document) {
  root.querySelectorAll('[data-lq-window]').forEach((h) => { if (!h.firstElementChild) h.appendChild(liquidWindow(h.dataset.lqWindow.split(' '))); });
}
