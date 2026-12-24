// Terminal examples come from content/veritomix.json, so the commands live in one place.
import './liquid.css';
import vtx from '../../content/veritomix.json';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = vtx.openSource.terminal;
document.getElementById('term').innerHTML = `<div class="lq-bar"><span class="lq-dots" aria-hidden="true"><i></i><i></i><i></i></span><div class="lq-tabs" role="tablist" aria-label="Examples">${T.map((t, i) => `<button type="button" role="tab" id="tt${i}" aria-controls="tp${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${esc(t.name)}</button>`).join('')}</div></div>
  ${T.map((t, i) => `<pre role="tabpanel" id="tp${i}" aria-labelledby="tt${i}" tabindex="0"${i ? ' hidden' : ''}>${t.lines.map(([p, l]) => (p ? `<b>${esc(p)}</b> <i>${esc(l)}</i>` : esc(l))).join('\n')}</pre>`).join('')}`;
import('./site.js'); // wires the tabs, so it loads after the markup
