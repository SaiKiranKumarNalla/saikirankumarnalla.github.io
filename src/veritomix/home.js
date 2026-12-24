// Hero comparison: known truth against the simulated scan. Every picture and number is real output of the
// CASSOULET 2D model (NEMA IEC body phantom, spheres 4:1, OSEM), one run per scanner and scan time.
import './site.js';

const REC = {
  dmi: { 15: [43, 74, 47, 77, 88, 91], 60: [52, 74, 83, 76, 89, 93], 180: [47, 64, 84, 83, 92, 95], 600: [62, 63, 86, 90, 91, 94] },
  omni: { 15: [44, 88, 83, 86, 100, 101], 60: [44, 64, 82, 92, 94, 97], 180: [60, 72, 82, 94, 92, 95], 600: [61, 69, 82, 91, 92, 94] },
  vision: { 15: [92, 83, 88, 106, 82, 86], 60: [52, 37, 73, 87, 89, 94], 180: [55, 73, 79, 93, 93, 97], 600: [54, 69, 79, 88, 94, 97] },
};
const SIZES = [10, 13, 17, 22, 28, 37];
const NOTE = {
  15: 'Too few counts: the numbers come from noise, and the small spheres cannot be told from it.',
  60: 'The large spheres settle. The small ones are still a guess.',
  180: 'A routine scan time. Small spheres still read low, because the scanner blurs them.',
  600: 'More time removes noise, not blur: the 10 mm sphere stays far below the truth.',
};
const rig = document.getElementById('rig');
const cmp = rig.querySelector('.cmp'), img = document.getElementById('scanImg'), bars = document.getElementById('bars'), say = document.getElementById('say');
const st = { scanner: 'dmi', time: 180 };
bars.innerHTML = SIZES.map((s) => `<span><i></i><em>${s}</em></span>`).join('');
const src = () => `/media/veritomix/product/demo-${st.scanner}-${st.time}.webp`;
function draw() {
  const r = REC[st.scanner][st.time];
  img.src = src();
  [...bars.children].forEach((b, i) => { b.style.setProperty('--v', r[i]); b.title = `${SIZES[i]} mm sphere: ${r[i]} % of the truth`; });
  bars.setAttribute('aria-label', `Measured activity as a percentage of the truth: ${SIZES.map((s, i) => `${s} mm, ${r[i]} %`).join('; ')}`);
  say.innerHTML = `<b>The 10 mm sphere reads ${r[0]} % of its true activity.</b> ${NOTE[st.time]}`;
}
rig.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]');
  if (!b) return;
  st[b.dataset.k] = b.dataset.v;
  b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  draw();
});
const range = cmp.querySelector('input');
range.addEventListener('input', () => cmp.style.setProperty('--x', `${range.value}%`));
draw();
