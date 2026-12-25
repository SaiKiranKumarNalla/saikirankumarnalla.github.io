// The real brain, cut open at the slice that the three MRI screens show. Data: Luesebrink et al., OpenNeuro ds003563, CC0.
//   brain/cortex.bin          both hemispheres (FreeSurfer surfaces), cerebellum and brain stem; gzip of 16-bit points, shade and faces.
//   brain/real.webp           the volunteer's real T1 at 7 T, the same 20 slices.
//   brain/{t1,t2,flair}.webp  20 axial slices each (5 x 4, from the eyes' upper edge to the top, alpha = the head), simulated by
//                             CASSOULET Engine at 3 T from tissue maps of that brain. The face is never part of them.
import * as THREE from 'three';

export const AXIAL = { size: [176, 216], mid: [0, -1.5], z: [0, 72], n: 20, cols: 5, cell: [352, 432] };
let parts;
const load = () => (parts ||= (async () => {
  const res = await fetch('/media/veritomix/brain/cortex.bin');
  if (!res.ok) throw new Error(`cortex ${res.status}`);
  const b = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), d = new DataView(b), out = [];
  for (let k = 0, at = 4; k < d.getUint32(0, true); k++) {
    const nv = d.getUint32(at, true), nf = d.getUint32(at + 4, true), p = new Int16Array(b.slice(at + 8, at + 8 + nv * 6)), s = new Uint8Array(b, at + 8 + nv * 6, nv), f = at + 8 + nv * 7 + (nv % 2);
    const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) {
      const dark = s[i] / 255, c = k === 2 ? [0.66, 0.45, 0.4] : [0.9 - 0.5 * dark, 0.68 - 0.47 * dark, 0.62 - 0.42 * dark];
      for (let a = 0; a < 3; a++) { pos[i * 3 + a] = p[a * nv + i] / 300; col[i * 3 + a] = c[a]; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(f, f + nf * 6)), 1)); g.computeVertexNormals();
    out.push(g); at = f + nf * 6;
  }
  return out;
})().catch((e) => { parts = null; throw e; }));

// The whole brain, uncut, in the pose of the other phantoms: head up, seen from the front.
export async function brainModel() {
  const g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: 0xffcdbf, vertexColors: true, roughness: 0.5 });
  (await load()).forEach((p) => g.add(new THREE.Mesh(p, skin)));
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
  return g;
}

// host: a positioned element. face: the canvas whose picture lies on the cut. Returns set(t), t from 0 (low) to 1 (top).
export const createBrain = async (host, face) => createCutView(host, face, { grid: AXIAL, parts: (await load()).map((g) => ({ g })), shift: [0, -18, 5], view: [215, 205] });

// Any anatomy cut open at one axial slice. parts: geometries in mm (x to the patient's right, y to the front, z to the head) with an
// optional colour; grid: the slices, like AXIAL; shift: moves the model to the middle; view: mm that must fit, width and height.
export function createCutView(host, face, { grid, parts, shift, view }) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  r.localClippingEnabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  r.domElement.setAttribute('aria-hidden', 'true');
  host.append(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -800, 800);
  scene.add(new THREE.HemisphereLight(0xe6eeff, 0x2a1c22, 1.5));
  [[0xffffff, 2.7, [-0.7, 0.9, 1]], [0x5aa2ff, 1.6, [1, 0.2, -0.3]]].forEach(([c, i, p]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l); });
  const turn = new THREE.Group(), frame = new THREE.Group();
  frame.matrixAutoUpdate = false;
  frame.matrix.makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)).setPosition(...shift);
  turn.rotation.set(0.5, -0.6, 0, 'XYZ'); turn.add(frame); scene.add(turn);
  const below = new THREE.Plane(), above = new THREE.Plane();
  const solid = (color) => new THREE.MeshStandardMaterial({ color: color ?? 0xffffff, vertexColors: color == null, roughness: 0.5, side: THREE.DoubleSide, clippingPlanes: [below] });
  const ghost = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, clippingPlanes: [above],
    vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec3 n; void main(){ n = normalize(normalMatrix * normal); vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <clipping_planes_pars_fragment>\nvarying vec3 n; void main(){\n#include <clipping_planes_fragment>\nfloat f = pow(1. - abs(normalize(n).z), 2.2); gl_FragColor = vec4(.5, .74, 1., f * .3); }' });
  parts.forEach(({ g, color }) => { const a = new THREE.Mesh(g, solid(color)), b = new THREE.Mesh(g, ghost); b.renderOrder = 3; frame.add(a, b); });
  const tex = new THREE.CanvasTexture(face); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  // u runs from the patient's right to left, v from back to front, as on the screens.
  const [w, h] = grid.size.map((q) => q / 2), [mx, my] = grid.mid, sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.BufferAttribute(new Float32Array([mx + w, my - h, 0, mx - w, my - h, 0, mx - w, my + h, 0, mx + w, my + h, 0]), 3));
  sheet.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); sheet.setIndex([0, 1, 2, 0, 2, 3]);
  const page = new THREE.Mesh(sheet, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false }));
  page.renderOrder = 1; frame.add(page);
  let at = 0.5;
  const draw = () => {
    const z = grid.z[0] + at * (grid.z[1] - grid.z[0]);
    page.position.z = z + 0.15; tex.needsUpdate = true; turn.updateMatrixWorld(true);
    below.set(new THREE.Vector3(0, 0, -1), z).applyMatrix4(frame.matrixWorld); above.set(new THREE.Vector3(0, 0, 1), -z).applyMatrix4(frame.matrixWorld);
    r.render(scene, cam);
  };
  const size = () => {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(W, H, false);
    const k = Math.min(H / view[1], W / view[0]), x = W / k / 2, y = H / k / 2;
    Object.assign(cam, { left: -x, right: x, top: y, bottom: -y }); cam.updateProjectionMatrix(); draw();
  };
  new ResizeObserver(size).observe(host); size();
  // Drag to turn it; an up-and-down swipe still scrolls the page.
  let from = null;
  host.addEventListener('pointerdown', (e) => { from = [e.clientX, turn.rotation.y]; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', (e) => { if (from) { turn.rotation.y = from[1] + (e.clientX - from[0]) * 0.01; draw(); } });
  ['pointerup', 'pointercancel'].forEach((k) => host.addEventListener(k, () => { from = null; }));
  return (t) => { at = t; draw(); };
}
