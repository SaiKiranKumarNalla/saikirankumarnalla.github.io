// The application modules of CASSOULET Engine, with the logos of the software. Used on the front page and on the Engine page.
import { SCREENS } from './liquid.js';

const APPS = [
  ['mi', 'MI', 'Molecular imaging', 'PET/CT and PET/MR on eight scanner models, from the hot lab to the reconstructed image.', ['Hot lab', 'PET/CT', 'PET/MR', 'Dynamic PET', 'Two tracers', 'Scan time', '3D reconstruction'], 'room'],
  ['ct', 'CT', 'Computed tomography', 'One slice or a full 3D scan, with tube voltage, current, kernels, contrast agent and dose.', ['CT exam', 'One CT slice', '3D scan', 'Iterative reconstruction', 'Dose'], 'ct'],
  ['mri', 'MRI', 'Magnetic resonance', 'From T1 to diffusion, and blood on the move with 4D flow.', ['MRI exam', 'MRI console', 'T1, T2 and FLAIR', 'Diffusion', '4D flow'], 'flow'],
];

export function appModules(host) {
  host.innerHTML = APPS.map(([id, name, full, text, rooms, shot]) => {
    const s = SCREENS.find((x) => x.id === shot);
    return `<article class="amod"><h4><img src="/media/veritomix/app/module-${id}.svg" alt="" width="64" height="64"><span><small>Cassoulet</small><b>${name}</b></span></h4>
      <p><strong>${full}.</strong> ${text}</p><ul>${rooms.map((r) => `<li>${r}</li>`).join('')}</ul>
      <button type="button" class="shot" data-lq="${s.id}" aria-label="Open large: Cassoulet ${name}"><img src="${s.src.replace('.webp', '-s.webp')}" alt="${s.alt}" width="800" height="450" loading="lazy" decoding="async"></button></article>`;
  }).join('');
}
