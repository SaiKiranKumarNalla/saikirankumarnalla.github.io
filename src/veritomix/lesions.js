// Saved axial crops. Step through actual planes so the outline never blends across slices.
const root = document.getElementById('lesions');
const sites = [...root.querySelectorAll('[data-site]')];
const modes = [...root.querySelectorAll('[data-mode]')];
let locationKey = 'chest', mode = 'fusion';
const screens = [...root.querySelectorAll('canvas')];
const at = root.querySelector('[type=range]'), outline = root.querySelector('[type=checkbox]');
const play = root.querySelector('.cuts-c button'), status = root.querySelector('.lesion-status');
const count = Number(at.max);
let frames, timer, active, visible = false, direction = 1;
let running = !matchMedia('(prefers-reduced-motion: reduce)').matches;

function draw() {
  const index = Number(at.value) - 1;
  at.nextElementSibling.textContent = (index + 1) + ' / ' + count;
  if (!frames) return;
  screens.forEach((canvas, i) => {
    const { width: w, height: h } = canvas, ctx = canvas.getContext('2d');
    const paint = im => ctx.drawImage(im, index % 4 * w, Math.floor(index / 4) * h, w, h, 0, 0, w, h);
    paint(frames[i]);
    if (i === 2 && outline.checked) paint(frames[3]);
  });
}

function sync() {
  clearInterval(timer);
  play.textContent = running ? 'Pause' : 'Play';
  if (!running || !visible || document.hidden || !frames) return;
  timer = setInterval(() => {
    const i = Number(at.value);
    if (i === count || i === 1) direction = i === count ? -1 : 1;
    at.value = i + direction;
    draw();
  }, 290);
}

async function select() {
  const site = locationKey + '-' + mode;
  if (site === active) return;
  active = site;
  frames = null;
  sync();
  root.classList.remove('ready');
  sites.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.site === locationKey)));
  modes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  const paths = ['donor-' + mode, 'before-' + mode, mode, 'outline'].map(k => 'lesions/' + locationKey + '-' + k);
  status.textContent = 'Loading slices…';
  try {
    const { sheet } = await import('./body.js');
    const loaded = await Promise.all(paths.map(sheet));
    if (active !== site) return;
    // Fixed display limits baked into the cropped cohort sheets, shared across recipient timepoints.
    const [donor, recipient] = locationKey === 'chest' ? [13.5, 11] : [11.5, 7.8];
    root.querySelectorAll('.suv-window').forEach((label, i) => {
      label.textContent = mode === 'ct' ? '' : 'SUV 0–' + (i ? recipient : donor).toFixed(1);
    });
    root.querySelector('.window-note').hidden = mode === 'ct';
    frames = loaded;
    status.textContent = '';
    draw();
    root.classList.add('ready');
    sync();
  } catch {
    if (active !== site) return;
    active = null;
    status.textContent = 'Slices unavailable. Select the location again to retry.';
  }
}

sites.forEach(b => b.addEventListener('click', () => { locationKey = b.dataset.site; select(); }));
modes.forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; select(); }));
outline.addEventListener('change', draw);
play.addEventListener('click', () => { running = !running; sync(); });
at.addEventListener('input', () => { running = false; sync(); draw(); });
document.addEventListener('visibilitychange', sync);
new IntersectionObserver(list => {
  visible = list.at(-1).isIntersecting;
  if (visible && !active) select();
  sync();
}).observe(root);
