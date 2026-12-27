// The two kinds of modules in CASSOULET Engine. Application modules (the scanners) have a logo, a colour and a dark card in both
// themes; core modules (the shared tools) are plain line icons on a neutral panel. Keep them apart: no pictures or colours for the core here.
import { SCREENS } from './liquid.js';

const APPS = [
  ['mi', 'MI', 'Molecular imaging', 'PET/CT and PET/MR on eight scanner models, from the hot lab to the reconstructed image.', ['Hot lab', 'PET/CT', 'PET/MR', 'Dynamic PET', 'Two tracers', 'Scan time', '3D reconstruction'], 'room'],
  ['ct', 'CT', 'Computed tomography', 'One slice or a full 3D scan, with tube voltage, current, kernels, contrast agent and dose.', ['CT exam', 'One CT slice', '3D scan', 'Iterative reconstruction', 'Dose'], 'ct'],
  ['mri', 'MRI', 'Magnetic resonance', 'From T1 to diffusion, and blood on the move with 4D flow.', ['MRI exam', 'MRI console', 'T1, T2 and FLAIR', 'Diffusion', '4D flow'], 'flow'],
];

export function appModules(host) {
  host.innerHTML = APPS.map(([id, name, full, text, rooms, shot]) => {
    const s = SCREENS.find((x) => x.id === shot);
    return `<article class="amod a-${id}"><h4><img src="/media/veritomix/app/module-${id}.svg" alt="" width="64" height="64"><span><small>Cassoulet</small><b>${name}</b></span></h4>
      <p><strong>${full}.</strong> ${text}</p><ul>${rooms.map((r) => `<li>${r}</li>`).join('')}</ul>
      <button type="button" class="shot" data-lq="${s.id}" aria-label="Open large: Cassoulet ${name}"><img src="${s.src.replace('.webp', '-s.webp')}" alt="${s.alt}" width="800" height="450" loading="lazy" decoding="async"></button></article>`;
  }).join('');
}

// The small map at the top of the Engine page: the three applications, joined to the core.
export function moduleMap(apps, core) {
  apps.innerHTML = APPS.map(([id, name, full]) => `<a class="amod a-${id}" href="#${id}"><h3><img src="/media/veritomix/app/module-${id}.svg" alt="" width="64" height="64"><span><small>Cassoulet</small><b>${name}</b></span></h3><p>${full}</p></a>`).join('');
  coreModules(core);
}

const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const CORE = [
  ['modeller', 'Modeller', 'Draw the body or object', I('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>')],
  ['designer', 'Designer', 'Place the disease', I('<circle cx="12" cy="12" r="8"/><circle cx="13.5" cy="10.5" r="2.6"/><path d="M12 1.8v3M12 19.200v3M1.800 12h3M19.200 12h3"/>')],
  ['physics', 'Physics', 'Move blood and tracer', I('<path d="M3 7c3-3 6 3 9 0s6 3 9 0M3 12c3-3 6 3 9 0s6 3 9 0M3 17c3-3 6 3 9 0s6 3 9 0"/>')],
  ['simulator', 'Simulator', 'Run the scan, keep the raw data', I('<circle cx="12" cy="12" r="9"/><path d="M10 8.500l5.500 3.500-5.500 3.500z"/>')],
  ['analyser', 'Analyser', 'Measure the image', I('<path d="M4 4v16h16M7.500 15l3.500-4.500 3 2.500 5-7"/>')],
  ['quality', 'Quality', 'Find the limit of a scanner model', I('<path d="M12 3l7.500 2.800v5.700c0 4.600-3.200 7.800-7.500 9.500-4.300-1.700-7.500-4.900-7.500-9.500V5.800zM8.700 12l2.400 2.400 4.300-4.700"/>')],
  ['studies', 'Studies', 'Keep every step on one map', I('<circle cx="5" cy="12" r="2.300"/><circle cx="18.500" cy="5.500" r="2.300"/><circle cx="18.500" cy="18.500" r="2.300"/><path d="M7.200 11l9-4.500M7.200 13l9 4.500"/>')],
];
export function coreModules(host) {
  host.innerHTML = CORE.map(([id, name, text, icon]) => `<a href="/veritomix/product.html#${id}">${icon}<span><b>${name}</b>${text}</span></a>`).join('');
}
