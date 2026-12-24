// Each section page opens on its own corner of the village: a picture rendered from the 3D home, one for
// night, day and their Christmas versions (public/media/village/<name>-<dark|light>[-xmas].webp).
const SCENES = ['about', 'projects', 'publications', 'builder', 'research', 'life', 'skills', 'contact', 'masters', 'auv', 'game'];
export function setScene(name) {
  const n = SCENES.includes(name) ? name : 'game', s = document.documentElement.style;
  [['dark', 'dark'], ['light', 'light'], ['dark-xmas', 'dark-x'], ['light-xmas', 'light-x']].forEach(([file, key]) => s.setProperty(`--scene-${key}`, `url("/media/village/${n}-${file}.webp")`));
}
