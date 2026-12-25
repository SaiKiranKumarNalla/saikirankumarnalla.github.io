// The top of the Science page: a real scan against its simulation, the checks with an exact answer, and the four-scanner comparison.
import './platform.css';
import './science.css';
import agent from '../../content/veritomix-agent.json';

const CHECKS = [
  ['Steady flow in a pipe', 'The exact flow formula', 'Flow profile off by 0.5 %'],
  ['Pulsing flow in a pipe', 'A separate, independent solver', 'Flow profile off by 0.05 %'],
  ['A tracer spreading in a channel', 'Taylor and Aris formula', 'Spreading rate off by 6.6 %'],
  ['Blood flow with O-15 water', 'The flow given to the tissue', 'K1 off by 2.0 %'],
  ['FDG uptake rate in a liver lesion', 'The true time curve', 'Ki off by 0.4 %'],
  ['Blood curve read from the image', 'The curve in the simulated aorta', 'Area off by 6.7 %'],
  ['4D flow MRI in the aorta of a patient', 'The flow put in, 5.0 L/min', '4.95 to 5.01 L/min'],
  ['MRI signals in the accurate mode', 'A separate Bloch solver', 'Within 5 %'],
  ['NEMA IEC phantom, 37 mm sphere', 'The activity filled in', '0.957 of it recovered'],
];
const WAIT = [['Scatter fraction, NEMA line source', 'Monte Carlo runs'], ['The older 12-frame study', 'Its original files']];

export const scienceTop = () => `
  <section class="sci-hero wrap"><div><h1>Real scans next to simulated ones</h1>
      <p class="lede">We printed a phantom, scanned it in two hospitals and simulated the same scans. Drag the line and compare.</p>
      <div class="sci-pick"><div class="ph-f" role="group" aria-label="Scanner" data-k="row"><button type="button" aria-pressed="true">Scanner 1</button><button type="button" aria-pressed="false">Scanner 2</button></div>
        <div class="ph-f" role="group" aria-label="Hospital" data-k="col"><button type="button" aria-pressed="true">Hospital 1</button><button type="button" aria-pressed="false">Hospital 2</button></div></div>
      <p>Over all 36 cubes and 20 measured volumes, the simulation read 2.2 to 2.9 % low. Of 576 comparisons, 377 were equivalent within ±10 %. The other 199 were not, and the study reports them too.</p></div>
    <div><div class="cmp" id="cmp"><canvas class="cmp-r" width="584" height="584" role="img" aria-label="Real scan"></canvas><canvas class="cmp-s" width="584" height="584" role="img" aria-label="Simulated scan"></canvas><i aria-hidden="true"></i><b class="l">Simulated</b><b class="r">Real scan</b>
        <input type="range" min="0" max="100" value="50" step="1" aria-label="Move the line between the simulated and the real scan"></div>
      <div class="cbar" id="cbar"><div class="cbar-h"><b id="cb-t">Colour bar</b><div class="ph-f" role="group" aria-label="Colours" id="cb-map"><button type="button" aria-pressed="true" data-m="grey">Grey</button><button type="button" aria-pressed="false" data-m="hot">Hot</button></div><button type="button" class="cbar-x" id="cb-x">Reset</button></div>
        <div class="cbar-b" role="group" aria-labelledby="cb-t"><canvas width="256" height="1" aria-hidden="true"></canvas>
          <input type="range" id="cb-lo" min="0" max="100" value="0" aria-label="Lowest activity shown"><input type="range" id="cb-hi" min="0" max="100" value="100" aria-label="Highest activity shown"></div>
        <p class="cbar-n"><output id="cb-l"></output><span>Activity, % of the picture's scale</span><output id="cb-h"></output></p></div>
      <p class="small">One slice through nine of the 36 porous cubes. Both pictures are lined up on the cubes and cut to the same circle. The simulated container was drawn about 3 % narrower than the real one.</p></div></section>

  <section class="sec" id="checks"><div class="wrap"><div class="sh"><h2>Checked against exact answers</h2><p>Some problems have a known solution. The engine has to get those right first. Fourteen checks in December 2026: twelve passed, two still wait for reference data.</p></div>
      <div class="tw" tabindex="0" role="region" aria-label="Checks and results"><table class="spec"><thead><tr><th scope="col">Check</th><th scope="col">Compared with</th><th scope="col">Result</th></tr></thead><tbody>
        ${CHECKS.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td><b>${c}</b></td></tr>`).join('')}
        ${WAIT.map(([a, b]) => `<tr class="wait"><th scope="row">${a}</th><td>${b}</td><td>Not done yet</td></tr>`).join('')}</tbody></table></div>
      <p class="small">The three passed checks not listed cover breathing motion and learned reconstruction, which have no exact formula.</p></div></section>

  <section class="sec" id="detect"><div class="wrap"><div class="sh"><h2>One body, four scanners</h2><p>How much brighter than its surroundings must a lesion be before a model reader finds it? Shorter bars are better.</p></div>
      <div class="ph-f" role="group" aria-label="Lesion size" id="det-size">${agent.c85.sizes.map((s) => `<button type="button" aria-pressed="${s === 10}" data-s="${s}">${s} mm</button>`).join('')}</div>
      <div class="det" id="det"></div>
      <p class="small">Contrast at which the reader is right 85 times in 100, from 200 scans with and 200 without the lesion. Simulated without time of flight, which would help Scanners 1 and 3. Uptake is assigned per organ. These are research models, not the vendors' systems.</p></div></section>`;

export function mountScience() {
  const cmp = document.getElementById('cmp'), at = { row: 0, col: 0 };
  // Both pictures go through the same colour table, so moving the bar changes them together. In the file, darker means more activity.
  const S = 584, HOT = [[0, 0, 0], [150, 12, 0], [255, 120, 0], [255, 224, 90], [255, 255, 255]], lo = document.getElementById('cb-lo'), hi = document.getElementById('cb-hi');
  const bar = document.querySelector('#cbar canvas').getContext('2d'), look = { map: 'grey' };
  let src = null;
  const table = () => Array.from({ length: 256 }, (_, i) => {
    const v = Math.min(1, Math.max(0, (i / 2.55 - lo.value) / Math.max(1, hi.value - lo.value)));
    if (look.map === 'grey') return Array(3).fill(Math.round(255 * (1 - v)));
    const k = Math.min(3.999, v * 4), a = Math.floor(k);
    return HOT[a].map((c, n) => Math.round(c + (HOT[a + 1][n] - c) * (k - a)));
  });
  const paint = (canvas, col, t) => {
    const g = canvas.getContext('2d'), out = g.createImageData(S, S), d = src.getImageData(col * S, at.row * S, S, S).data;
    for (let i = 0; i < d.length; i += 4) { const c = t[255 - d[i]]; out.data[i] = c[0]; out.data[i + 1] = c[1]; out.data[i + 2] = c[2]; out.data[i + 3] = 255; }
    g.putImageData(out, 0, 0);
  };
  const put = () => {
    const t = table(), row = bar.createImageData(256, 1);
    t.forEach((c, i) => row.data.set([...c, 255], i * 4));
    bar.putImageData(row, 0, 0);
    document.getElementById('cb-l').textContent = `${lo.value} %`; document.getElementById('cb-h').textContent = `${hi.value} %`;
    if (src) { paint(cmp.querySelector('.cmp-s'), 0, t); paint(cmp.querySelector('.cmp-r'), at.col + 1, t); }
  };
  const pic = new Image();
  pic.onload = () => { src = Object.assign(document.createElement('canvas'), { width: 3 * S, height: 2 * S }).getContext('2d', { willReadFrequently: true }); src.drawImage(pic, 0, 0); put(); };
  pic.src = '/media/veritomix/compare-cubes.webp';
  lo.addEventListener('input', () => { lo.value = Math.min(lo.value, hi.value - 5); put(); });
  hi.addEventListener('input', () => { hi.value = Math.max(hi.value, +lo.value + 5); put(); });
  const colours = (m) => { look.map = m; [...document.getElementById('cb-map').children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m))); put(); };
  document.getElementById('cb-map').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) colours(b.dataset.m); });
  document.getElementById('cb-x').addEventListener('click', () => { lo.value = 0; hi.value = 100; colours('grey'); });
  document.querySelectorAll('.sci-pick .ph-f').forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    [...g.children].forEach((x, i) => { x.setAttribute('aria-pressed', String(x === b)); if (x === b) at[g.dataset.k] = i; });
    put();
  }));
  cmp.querySelector('input').addEventListener('input', (e) => cmp.style.setProperty('--x', `${e.target.value}%`));
  put();

  const { scanners, sizes, sites } = agent.c85, det = document.getElementById('det'), max = 13.34;
  det.innerHTML = Object.keys(sites).map((s) => `<div><h3>${s}</h3><dl>${scanners.map((n) => `<div><dt>${n}</dt><dd><i></i><b></b></dd></div>`).join('')}</dl></div>`).join('');
  const draw = (size) => {
    const k = sizes.indexOf(size);
    Object.values(sites).forEach((v, i) => det.children[i].querySelectorAll('dd').forEach((d, j) => { d.style.setProperty('--w', v[k][j] / max); d.querySelector('b').textContent = `${v[k][j].toFixed(1)} to 1`; }));
  };
  document.getElementById('det-size').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    [...b.parentNode.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    draw(Number(b.dataset.s));
  });
  draw(10);
}
