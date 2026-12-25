// The heart and aorta phantom of CASSOULET Engine, and the 4D flow scan made of its aorta.
// Heart: Rodero et al., Zenodo 4590294, CC BY 4.0. Chest and aorta: ColonVessels 2026, segmented with TotalSegmentator; the arch is constructed.
//   heart/{ct,contrast,mri,dark}.webp  16 axial slices each (4 x 4, from the liver to the arch, alpha = the body), scanned by the app.
//   heart/flow.bin                gzip of: header length, header JSON, then the arrays it points to (offsets from the end of the header).
//     parts   surfaces: points int16 in 0.01 mm, faces uint16. scans[0] VENC 150: measured velocity (int8, 127 = VENC) of every blood
//             voxel over 25 frames, its place in the grid, the magnitude and the phase picture. scans[1] VENC 60: the phase picture only.
//   Axes of the flow data: from the rising to the falling aorta, to the head, and across. turn, from and to lead there from mm in the body.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { createCutView } from './brain.js';

export const CHEST = { size: [440, 352], mid: [0, 180], z: [-650, -492], n: 16, cols: 4, cell: [500, 400] };
const PAINT = { aorta: 0xd8322f, pulmonary_artery: 0x4a72d6, heart_left_ventricle: 0xa83a34, heart_right_ventricle: 0xc2665a, heart_atria: 0xd99183 };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

let data;
const load = () => (data ||= (async () => {
  const res = await fetch('/media/veritomix/heart/flow.bin');
  if (!res.ok) throw new Error(`flow ${res.status}`);
  const b = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  const at = (Type, off, count) => new Type(b, 4 + n + off, count);
  const parts = head.parts.map((p) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(at(Int16Array, p.p, p.v * 3), (x) => x / 100), 3));
    g.setIndex(new THREE.BufferAttribute(at(Uint16Array, p.i, p.f * 3), 1)); g.computeVertexNormals();
    return { g, name: p.name, color: PAINT[p.name] };
  });
  return { head, parts, at };
})().catch((e) => { data = null; throw e; }));

// The same surfaces in body coordinates.
const inBody = ({ head, parts }) => {
  const [a, b, c] = head.turn, m = new THREE.Matrix4().set(...a, 0, ...b, 0, ...c, 0, 0, 0, 0, 1).setPosition(0, 0, 0).invert();
  const back = new THREE.Matrix4().makeTranslation(...head.from).multiply(m).multiply(new THREE.Matrix4().makeTranslation(...head.to.map((x) => -x)));
  return parts.map((p) => ({ ...p, g: p.g.clone().applyMatrix4(back) }));
};

export async function heartModel() {
  const g = new THREE.Group();
  inBody(await load()).forEach((p) => g.add(new THREE.Mesh(p.g, new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.42 }))));
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
  return g;
}
export const createHeartCut = async (host, face) => createCutView(host, face, { grid: CHEST, parts: inBody(await load()), shift: [0, 575, -190], view: [470, 330] });

// ── Blood on the move. The particles follow the velocities that the scan measured, not the ones that were put in.
const RAMP = [[0, 0x1c3aa8], [0.3, 0x1fb6d9], [0.6, 0xf2d64b], [1, 0xff4a2e]].map(([k, c]) => [k, new THREE.Color(c)]);
const tint = (k, out, i) => {
  let j = 1; while (j < RAMP.length - 1 && k > RAMP[j][0]) j++;
  const [a, ca] = RAMP[j - 1], [b, cb] = RAMP[j], f = Math.min(1, Math.max(0, (k - a) / (b - a)));
  out[i] = ca.r + (cb.r - ca.r) * f; out[i + 1] = ca.g + (cb.g - ca.g) * f; out[i + 2] = ca.b + (cb.b - ca.b) * f;
};
export const FAST = 90; // cm/s at the red end of the scale
const BEAT = 3.4; // seconds on screen for one heartbeat

export async function createFlow(host) {
  const d = await load(), { head, parts, at } = d, scan = head.scans[0], [nx, ny, nz] = scan.matrix, fov = scan.fov, count = scan.count;
  const place = at(Uint8Array, scan.voxels, count * 3), speed = at(Int8Array, scan.v, scan.frames * 3 * count), cell = new Int32Array(nx * ny * nz).fill(-1);
  for (let i = 0; i < count; i++) cell[(place[i * 3] * ny + place[i * 3 + 1]) * nz + place[i * 3 + 2]] = i;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.domElement.setAttribute('aria-hidden', 'true'); host.append(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -800, 800), turn = new THREE.Group();
  scene.add(turn);
  const glass = (color, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, k: { value: k } },
    vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 n; void main(){ float f = pow(1. - abs(normalize(n).z), 2.); gl_FragColor = vec4(c, .035 + f * k); }' });
  parts.forEach((p) => { const m = new THREE.Mesh(p.g, p.name === 'aorta' ? glass(0xbfe0ff, 0.6) : glass(p.color, 0.34)); m.renderOrder = p.name === 'aorta' ? 3 : 1; turn.add(m); });
  head.planes.forEach((p) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(p.r + 4, 0.9, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffd34d }));
    ring.position.set(...p.at); ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...p.n)); ring.renderOrder = 4; turn.add(ring);
  });
  // Particles: each keeps its last places and is drawn as a short streak, coloured by the measured speed.
  const N = 1500, K = 8, trail = new Float32Array(N * K * 3), hue = new Float32Array(N * K * 3), life = new Float32Array(N), v = [0, 0, 0];
  const pos = new Float32Array(N * (K - 1) * 6), col = new Float32Array(N * (K - 1) * 6), geo = new LineSegmentsGeometry();
  geo.setPositions(pos); geo.setColors(col);
  const lines = new LineSegments2(geo, new LineMaterial({ vertexColors: true, linewidth: 2.6, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, opacity: 0.92 }));
  lines.frustumCulled = false; lines.renderOrder = 2; turn.add(lines);
  const born = (i) => {
    const q = Math.floor(Math.random() * count) * 3, p = [0, 1, 2].map((a) => ((place[q + a] + Math.random()) / scan.matrix[a] - 0.5) * fov[a]);
    for (let k = 0; k < K; k++) trail.set(p, (i * K + k) * 3);
    life[i] = 0.5 + Math.random() * 1.6;
  };
  for (let i = 0; i < N; i++) born(i);
  const read = (x, y, z, t) => { // measured velocity in cm/s, between two frames; false outside the blood
    const i = Math.floor((x / fov[0] + 0.5) * nx), j = Math.floor((y / fov[1] + 0.5) * ny), k = Math.floor((z / fov[2] + 0.5) * nz), c = i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : cell[(i * ny + j) * nz + k];
    if (c < 0) return false;
    const f = t * scan.frames - 0.5, a = Math.floor(f), g = f - a, A = ((a + scan.frames) % scan.frames) * 3 * count, B = ((a + 1) % scan.frames) * 3 * count;
    for (let q = 0; q < 3; q++) v[q] = ((speed[A + q * count + c] * (1 - g) + speed[B + q * count + c] * g) * scan.venc) / 127;
    return true;
  };
  let t = 0.2, raf = 0, last = 0, on = !reduce, seen = false, tell = () => {}, yaw = 0, held = false, clock = 0;
  const move = (dt) => {
    const real = (dt / BEAT) * ((scan.frames * scan.frame_ms) / 1000);
    for (let i = 0; i < N; i++) {
      const o = i * K * 3;
      life[i] -= dt / BEAT;
      if (life[i] <= 0 || !read(trail[o], trail[o + 1], trail[o + 2], t)) { born(i); continue; }
      trail.copyWithin(o + 3, o, o + (K - 1) * 3); hue.copyWithin(o + 3, o, o + (K - 1) * 3);
      for (let q = 0; q < 3; q++) trail[o + q] += v[q] * 10 * real;
      tint(Math.hypot(...v) / FAST, hue, o);
    }
    for (let i = 0, p = 0, c = 0; i < N; i++) for (let k = K - 2; k >= 0; k--) for (const e of [k, k + 1]) { // the head comes last, on top
      const o = (i * K + e) * 3;
      pos[p++] = trail[o]; pos[p++] = trail[o + 1]; pos[p++] = trail[o + 2];
      const fade = 1 - 0.85 * (e / (K - 1)); // towards the dark ground
      col[c++] = hue[o] * fade; col[c++] = hue[o + 1] * fade; col[c++] = hue[o + 2] * fade;
    }
    geo.attributes.instanceStart.data.needsUpdate = geo.attributes.instanceColorStart.data.needsUpdate = true;
  };
  const draw = () => { turn.rotation.set(0.12, yaw + (held ? 0 : 0.32 * Math.sin(clock * 0.35)), 0); r.render(scene, cam); };
  const step = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt; t = (t + dt / BEAT) % 1; move(dt); draw(); tell(t); raf = requestAnimationFrame(step); };
  const go = () => { cancelAnimationFrame(raf); raf = 0; if (on && seen) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const size = () => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(W, H, false);
    const k = Math.min(H / 262, W / 200); Object.assign(cam, { left: -W / k / 2, right: W / k / 2, top: H / k / 2 - 30, bottom: -H / k / 2 - 30 }); cam.updateProjectionMatrix(); draw();
  };
  for (let i = 0; i < 12; i++) move(0.03);
  new ResizeObserver(size).observe(host); size();
  new IntersectionObserver((list) => { seen = list.at(-1).isIntersecting; go(); }).observe(host);
  let from = null;
  host.addEventListener('pointerdown', (e) => { from = [e.clientX, yaw]; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', (e) => { if (from) { yaw = from[1] + (e.clientX - from[0]) * 0.01; if (!raf) draw(); } });
  ['pointerup', 'pointercancel'].forEach((k) => host.addEventListener(k, () => { from = null; }));

  // The phase picture of one moment: white is up, black is down.
  const small = document.createElement('canvas'); small.width = nx; small.height = ny;
  const sx = small.getContext('2d'), im = sx.createImageData(nx, ny);
  const paintPhase = (canvas, which) => {
    const s = head.scans[which], a = at(Int8Array, s.phase, s.frames * nx * ny), f = Math.min(s.frames - 1, Math.floor(t * s.frames)) * nx * ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const o = ((ny - 1 - j) * nx + i) * 4, g = a[f + i * ny + j] + 128; im.data[o] = im.data[o + 1] = im.data[o + 2] = g; im.data[o + 3] = 255; }
    sx.putImageData(im, 0, 0);
    const c = canvas.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, canvas.width, canvas.height);
  };
  return { scans: head.scans, paintPhase, get t() { return t; }, onTick(f) { tell = f; f(t); }, play(x) { on = x; go(); }, get on() { return on; }, set(x) { t = x; move(0.02); draw(); tell(t); } };
}
