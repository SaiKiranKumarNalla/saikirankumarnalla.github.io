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
  ['NEMA IEC phantom, 37 mm sphere', 'The activity filled in', '0.957 of it recovered'],
];
const WAIT = [['Scatter fraction, NEMA line source', 'Monte Carlo runs'], ['The older 12-frame study', 'Its original files']];

export const scienceTop = () => `
  <section class="sci-hero wrap"><div><h1>Real scans next to simulated ones</h1>
      <p class="lede">We printed a phantom, scanned it in two hospitals and simulated the same scans. Drag the line and compare.</p>
      <div class="sci-pick"><div class="ph-f" role="group" aria-label="Scanner" data-k="row"><button type="button" aria-pressed="true">Discovery MI</button><button type="button" aria-pressed="false">Omni Legend</button></div>
        <div class="ph-f" role="group" aria-label="Hospital" data-k="col"><button type="button" aria-pressed="true">Hospital 1</button><button type="button" aria-pressed="false">Hospital 2</button></div></div>
      <p>Over all 36 cubes and 20 measured volumes, the simulation read 2.2 to 2.9 % low. Of 576 comparisons, 377 were equivalent within ±10 %. The other 199 were not, and the study reports them too.</p></div>
    <div><div class="cmp" id="cmp"><div class="cmp-r"></div><div class="cmp-s"></div><i aria-hidden="true"></i><b class="l">Simulated</b><b class="r">Real scan</b>
        <input type="range" min="0" max="100" value="50" step="1" aria-label="Move the line between the simulated and the real scan"></div>
      <p class="small">One slice through nine of the 36 porous cubes. Darker means more activity.</p></div></section>

  <section class="sec" id="checks"><div class="wrap"><div class="sh"><h2>Checked against exact answers</h2><p>Some problems have a known solution. The engine has to get those right first. Twelve checks in December 2026: ten passed, two still wait for reference data.</p></div>
      <div class="tw" tabindex="0" role="region" aria-label="Checks and results"><table class="spec"><thead><tr><th scope="col">Check</th><th scope="col">Compared with</th><th scope="col">Result</th></tr></thead><tbody>
        ${CHECKS.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td><b>${c}</b></td></tr>`).join('')}
        ${WAIT.map(([a, b]) => `<tr class="wait"><th scope="row">${a}</th><td>${b}</td><td>Not done yet</td></tr>`).join('')}</tbody></table></div>
      <p class="small">The three passed checks not listed cover breathing motion and learned reconstruction, which have no exact formula.</p></div></section>

  <section class="sec" id="detect"><div class="wrap"><div class="sh"><h2>One body, four scanners</h2><p>How much brighter than its surroundings must a lesion be before a model reader finds it? Shorter bars are better.</p></div>
      <div class="ph-f" role="group" aria-label="Lesion size" id="det-size">${agent.c85.sizes.map((s) => `<button type="button" aria-pressed="${s === 10}" data-s="${s}">${s} mm</button>`).join('')}</div>
      <div class="det" id="det"></div>
      <p class="small">Contrast at which the reader is right 85 times in 100, from 200 scans with and 200 without the lesion. Simulated without time of flight, which would help the DMI-like and Vision-like models. Uptake is assigned per organ. These are research models, not the vendors' systems.</p></div></section>`;

export function mountScience() {
  const cmp = document.getElementById('cmp'), at = { row: 0, col: 0 };
  const put = () => {
    cmp.querySelector('.cmp-s').style.backgroundPosition = `0% ${at.row * 100}%`;
    cmp.querySelector('.cmp-r').style.backgroundPosition = `${(at.col + 1) * 50}% ${at.row * 100}%`;
  };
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
