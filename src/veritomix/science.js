// The Science page: simulated phantom scans against published ones and against SimSET (slider and contrast recovery curve),
// what is still under validation, the uses and the goals. Values: content/veritomix-nema.json, from the validation reports of the app.
import './site.js';
import vtx from '../../content/veritomix.json';
import data from '../../content/veritomix-nema.json';

const W = 1000, H = 800, HOT = [[0, 0, 0], [150, 12, 0], [255, 120, 0], [255, 224, 90], [255, 255, 255]];
const load = (src) => new Promise((ok) => {
  const i = new Image();
  i.onload = () => { const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(i, W * 0.04, H * 0.05, W * 0.92, H * 0.92); ok(g.getImageData(0, 0, W, H).data); };
  i.src = src;
});

// ── Contrast recovery against sphere size: our line with the spread of its scans, and the reference.
const CW = 640, CH = 400, L = 52, R = 14, T = 14, B = 54, X = (d) => L + ((d - 8) / 31) * (CW - L - R);
function curve(host, set, refName, [lo, hi]) {
  const y = (v) => CH - B - ((v - lo) / (hi - lo)) * (CH - B - T), line = (p) => p.map((q, i) => `${i ? 'L' : 'M'}${X(q[0]).toFixed(1)} ${y(q[1]).toFixed(1)}`).join('');
  const bars = (p) => p.filter((q) => q[2]).map((q) => `<path d="M${X(q[0])} ${y(q[1] - q[2])}V${y(q[1] + q[2])}"/>`).join('');
  const ticks = []; for (let v = lo; v <= hi; v += 20) ticks.push(v);
  host.innerHTML = `<svg viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Contrast recovery by sphere size. ${set.ours.map((o, i) => `${o[0]} mm: simulated ${o[1]} %, ${refName.toLowerCase()} ${set.ref[i][1]} %`).join('. ')}.">
    ${ticks.map((v) => `<path class="g" d="M${L} ${y(v)}H${CW - R}"/><text x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${v}</text>`).join('')}
    ${set.ours.map(([d]) => `<text x="${X(d)}" y="${CH - B + 24}" text-anchor="middle">${d}</text>`).join('')}<text x="${(L + CW - R) / 2}" y="${CH - 4}" text-anchor="middle">Sphere diameter, mm</text>
    <path class="hair" d=""/>
    <g class="r">${bars(set.ref)}<path d="${line(set.ref)}"/>${set.ref.map((q) => `<rect x="${X(q[0]) - 5}" y="${y(q[1]) - 5}" width="10" height="10" rx="2"/>`).join('')}</g>
    <g class="s">${bars(set.ours)}<path d="${line(set.ours)}"/>${set.ours.map((q) => `<circle cx="${X(q[0])}" cy="${y(q[1])}" r="5.5"/>`).join('')}</g></svg><output class="tip" hidden></output>`;
  const svg = host.querySelector('svg'), hair = host.querySelector('.hair'), tip = host.querySelector('.tip');
  const off = () => { hair.setAttribute('d', ''); tip.hidden = true; };
  svg.onpointermove = (e) => {
    const b = svg.getBoundingClientRect(), at = ((e.clientX - b.left) / b.width) * CW, i = set.ours.reduce((m, q, k) => (Math.abs(X(q[0]) - at) < Math.abs(X(set.ours[m][0]) - at) ? k : m), 0), d = set.ours[i][0];
    hair.setAttribute('d', `M${X(d)} ${T}V${CH - B}`);
    tip.hidden = false; tip.innerHTML = `<b>${d} mm</b><span><i class="s"></i>Simulated ${set.ours[i][1].toFixed(1)} %</span><span><i class="r"></i>${refName} ${set.ref[i][1].toFixed(1)} %</span>`;
    tip.style.left = `${(X(d) / CW) * 100}%`; tip.classList.toggle('left', X(d) > CW * 0.55);
  };
  svg.onpointerleave = off;
}

// ── One comparison: buttons, the slider over the whole phantom, the colour bar and the curve.
const SETS = {
  nema: { ref: 'Published', axis: [40, 100], right: (s) => (s.fig ? 'Published scan' : 'Activity put in'), scale: 'Activity, from 0 to 6 times the background',
    note: (s) => `Published values: ${s.paper}, <a href="https://doi.org/${s.doi}" target="_blank" rel="noopener">doi ${s.doi}</a>. ${s.fig ? `The published scan is their ${s.fig}, cropped and with its greys matched to ours, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.` : 'Their picture may not be copied, so the right side shows what was filled in.'}`,
    chart: 'Mean of three simulated 3D scans, with their spread. OSEM reconstruction, with the settings of each paper.' },
  simset: { ref: 'SimSET', axis: [60, 120], right: () => 'SimSET', scale: 'Activity',
    note: () => 'SimSET, Simulation System for Emission Tomography, <a href="https://depts.washington.edu/simset/" target="_blank" rel="noopener">University of Washington</a>. It is not part of our software.',
    chart: 'With the statistical error of each value.' },
};
document.querySelectorAll('.sci-g').forEach((host) => {
  const kind = host.dataset.set, K = SETS[kind], sets = data[kind], look = { map: 'grey' };
  host.innerHTML = `<div class="ph-f" role="group" aria-label="Scanner">${sets.map((s, i) => `<button type="button" aria-pressed="${!i}">${s.name}</button>`).join('')}</div>
    <div class="sci-l"><div class="cmp"><canvas class="cmp-r" width="${W}" height="${H}" role="img"></canvas><canvas class="cmp-s" width="${W}" height="${H}" role="img" aria-label="Simulated scan"></canvas><i aria-hidden="true"></i><b class="l">Simulated</b><b class="r"></b>
        <input type="range" min="0" max="100" value="50" step="1" aria-label="Move the line between the simulated picture and the other one"></div>
      <div class="cbar"><div class="cbar-h"><b id="cb-${kind}">Colour bar</b><div class="ph-f" role="group" aria-label="Colours"><button type="button" aria-pressed="true" data-m="grey">Grey</button><button type="button" aria-pressed="false" data-m="hot">Hot</button></div><button type="button" class="cbar-x">Reset</button></div>
        <div class="cbar-b" role="group" aria-labelledby="cb-${kind}"><canvas width="256" height="1" aria-hidden="true"></canvas><input type="range" min="0" max="100" value="0" aria-label="Lowest activity shown"><input type="range" min="0" max="100" value="100" aria-label="Highest activity shown"></div>
        <p class="cbar-n"><output></output><span>${K.scale}</span><output></output></p></div></div>
    <figure class="crc"><figcaption><h3>Contrast recovery curve</h3><p class="key"><span><i class="s"></i>Simulated</span><span><i class="r"></i>${K.ref}</span></p><p class="ax">Contrast recovery, %</p></figcaption><div class="crc-c"></div><p class="small">${K.chart}</p></figure>
    <p class="small sci-n"></p>`;
  const q = (s) => host.querySelector(s), cmp = q('.cmp'), [lo, hi] = host.querySelectorAll('.cbar-b input'), [ol, oh] = host.querySelectorAll('.cbar-n output'), bar = q('.cbar-b canvas').getContext('2d'), seen = {};
  let pics = null, want = 0;
  // Both pictures go through one colour table, so the bar changes them together. In the files, darker means more activity.
  const table = () => Array.from({ length: 256 }, (_, i) => {
    const v = Math.min(1, Math.max(0, (i / 2.55 - lo.value) / Math.max(1, hi.value - lo.value)));
    if (look.map === 'grey') return Array(3).fill(Math.round(255 * (1 - v)));
    const k = Math.min(3.999, v * 4), a = Math.floor(k);
    return HOT[a].map((c, n) => Math.round(c + (HOT[a + 1][n] - c) * (k - a)));
  });
  const put = () => {
    const t = table(), row = bar.createImageData(256, 1);
    t.forEach((c, i) => row.data.set([...c, 255], i * 4)); bar.putImageData(row, 0, 0);
    ol.textContent = `${lo.value} %`; oh.textContent = `${hi.value} %`;
    pics?.forEach((d, n) => {
      const g = q(n ? '.cmp-r' : '.cmp-s').getContext('2d'), out = g.createImageData(W, H);
      for (let i = 0; i < d.length; i += 4) { const c = t[255 - d[i]]; out.data[i] = c[0]; out.data[i + 1] = c[1]; out.data[i + 2] = c[2]; out.data[i + 3] = 255; }
      g.putImageData(out, 0, 0);
    });
    cmp.style.background = `rgb(${t[0]})`;
  };
  const pick = async (n) => {
    const s = sets[n], mine = ++want;
    [...q('.ph-f').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    q('.cmp .r').textContent = K.right(s); q('.cmp-r').setAttribute('aria-label', `${K.right(s)} of the same object`); q('.sci-n').innerHTML = K.note(s);
    curve(q('.crc-c'), s, K.ref, K.axis);
    seen[n] ||= Promise.all([load(`/media/veritomix/nema/${s.pic}.webp`), load(`/media/veritomix/nema/${s.pic}-ref.webp`)]);
    const p = await seen[n];
    if (mine === want) { pics = p; put(); }
  };
  q('.ph-f').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick([...b.parentNode.children].indexOf(b)); });
  cmp.querySelector('input').addEventListener('input', (e) => cmp.style.setProperty('--x', `${e.target.value}%`));
  lo.addEventListener('input', () => { lo.value = Math.min(lo.value, hi.value - 5); put(); });
  hi.addEventListener('input', () => { hi.value = Math.max(hi.value, +lo.value + 5); put(); });
  const colours = (m) => { look.map = m; q('.cbar-h .ph-f').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m))); put(); };
  q('.cbar-h .ph-f').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) colours(b.dataset.m); });
  q('.cbar-x').addEventListener('click', () => { lo.value = 0; hi.value = 100; colours('grey'); });
  put(); pick(0);
});

const VAL = [['Scanners 3 to 8', 'PET/CT, whole-body PET and PET/MR'], ['Image noise and resolution', 'PET, Scanners 1 and 2'], ['CT', 'One slice and 3D scans'], ['MRI', 'T1 to diffusion'], ['4D flow MRI', 'Blood velocity in the heart and aorta'], ['Dynamic PET', 'Tracer kinetics over time']];
document.getElementById('val').innerHTML = VAL.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p><b>Under validation</b></li>`).join('');

const APPS = [
  ['Synthetic datasets', 'Many scans with the masks and the uptake they were made from, and no patient data.'],
  ['AI against classic methods', 'Give both the same scans and see where each one fails.'],
  ['Protocol optimisation', 'Change the dose, the scan time or the settings, and find the shortest scan that still answers the question.'],
  ['Dose simulations', 'Lower the dose step by step and watch what the image loses.'],
  ['Reconstruction benchmarks', 'Run several algorithms on the same raw data and compare each one with what went in.'],
  ['Lesion detection', 'Find the smallest lesion that can still be seen, by size, contrast and dose.'],
  ['3D printed test objects', 'Try the design on the computer first, then print it and scan it for real.'],
  ['Teaching', 'Change one setting, see what it does, and break nothing.'],
];
document.getElementById('apps').innerHTML = APPS.map(([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`).join('');
document.getElementById('goals-l').innerHTML = vtx.goals.map((g) => `<div><h3>${g.name}</h3><p>${g.text}</p></div>`).join('');
