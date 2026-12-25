// A phantom that turns, drawn live in 3D. One hidden renderer serves every phantom on the page and copies its picture
// into each one's canvas, so a dozen phantoms cost one graphics context. Until the model arrives the still picture stays.
//   Models: public/media/veritomix/library/<id>.bin = header length, header JSON {s: mm per step, parts}, then
//   int16 positions and uint16 triangles. A part is [kind, colour, ...] with kind g (glass) or s (solid).
//   The abdomen, the brain and the heart have none either: body.js, brain.js and heart.js hold their models.
//   The printed cubes have no file: cubes.js draws them from their design.
import * as THREE from 'three';
import { cubes } from './cubes.js';

const W = 720, H = 656, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl, scene, cam;
function setup() {
  if (gl) return;
  gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  gl.setSize(W, H, false); gl.setClearColor(0, 0);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xdcecff, 0x22334a, 1.5));
  [[0xffffff, 2.6, [3, 5, 4]], [0x57b8ff, 2.2, [-4, 1, -3]]].forEach(([c, i, p]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l); });
  cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 100);
}
const glass = (c, k, b) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(`#${c}`) }, k: { value: k }, b: { value: b } },
  vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform vec3 c; uniform float k, b; varying vec3 n, v; void main(){ float f = pow(1. - abs(dot(normalize(n), normalize(v))), 2.2); gl_FragColor = vec4(mix(c, vec3(.93, .98, 1.), f * .55), b + f * k); }' });

const models = {};
const load = (id) => (models[id] ||= (id === 'abdominal-ct' ? import('./body.js').then((m) => m.anatomyModel()) : id === 'human-brain' ? import('./brain.js').then((m) => m.brainModel()) : id === 'heart-chest' ? import('./heart.js').then((m) => m.heartModel()) : id.startsWith('abs36') ? Promise.resolve().then(() => { const g = cubes(id, glass); g.rotation.x = -Math.PI / 2; return g; }) : fetch(`/media/veritomix/library/${id}.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then((buf) => {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), g = new THREE.Group();
  let v = 4 + n, f = v + h.parts.reduce((s, p) => s + p.at(-2) * 6, 0);
  f += (4 - (f % 4)) % 4;
  h.parts.forEach((p, i) => {
    const nv = p.at(-2), nf = p.at(-1), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(buf, v, nv * 3), (x) => x * h.s), 3));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, f, nf * 3), 1));
    geo.computeVertexNormals();
    v += nv * 6; f += nf * 6;
    const m = new THREE.Mesh(geo, p[0] === 'g' ? glass(p[1], p[2], p[3]) : new THREE.MeshStandardMaterial({ color: `#${p[1]}`, emissive: `#${p[1]}`, emissiveIntensity: p[2], roughness: 0.34, metalness: 0.05 }));
    m.renderOrder = p[0] === 'g' ? 100 - i : 0;
    g.add(m);
  });
  if (/^nema-nu2/.test(id)) g.rotation.y = Math.PI / 2; else g.rotation.x = -Math.PI / 2;
  return g;
})).then((g) => {
  // Fit: the radius around the turning axis and the height decide the size, so it never grows or shrinks while turning.
  const w = new THREE.Group(), b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const outer = new THREE.Group(); outer.add(g); g.position.sub(c); w.add(outer);
  const tilt = id === 'abdominal-ct' ? 0.06 : 0.34, r = Math.hypot(s.x, s.z) / 2 * (id === 'abdominal-ct' ? 0.86 : 0.97), hh = s.y / 2 * Math.cos(tilt) + r * Math.sin(tilt);
  outer.scale.setScalar(1 / Math.max(hh, (r * H) / W));
  w.userData = { tilt, start: id === 'abdominal-ct' ? 0 : id.startsWith('abs36') ? -0.62 : id === 'human-brain' ? 0.95 : id === 'heart-chest' ? -0.3 : 0.5 };
  return w;
}).catch((e) => { delete models[id]; throw e; }));

const live = new Set();
let raf = 0, last = 0;
const frame = (t) => {
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  live.forEach((s) => { s.v += (s.goal - s.v) * Math.min(1, dt * 5); s.a += s.v * dt; s.draw(); if (!s.goal && Math.abs(s.v) < 0.01 && !s.held) live.delete(s); });
  raf = live.size ? requestAnimationFrame(frame) : 0;
};
const wake = (s) => { live.add(s); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

export function spinner(id, { auto = false, drag = true, label = '' } = {}) {
  const c = document.createElement('canvas');
  c.className = 'spin'; c.width = W; c.height = H;
  if (label) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); } else c.setAttribute('aria-hidden', 'true');
  const x = c.getContext('2d'), still = new Image(), SPEED = 0.5;
  let model = null, seen = false;
  const s = { a: 0, v: 0, goal: 0, held: false, draw() {
    if (!model) return;
    setup();
    scene.add(model);
    model.rotation.y = model.userData.start + s.a;
    cam.position.set(0, 5.1 * Math.sin(model.userData.tilt), 5.1 * Math.cos(model.userData.tilt)); cam.lookAt(0, 0, 0);
    gl.render(scene, cam);
    scene.remove(model);
    x.clearRect(0, 0, W, H); x.drawImage(gl.domElement, 0, 0);
  } };
  still.onload = () => { if (!model) x.drawImage(still, 0, 0, W, H); };
  c.play = () => { if (reduce) return; s.goal = SPEED; if (model) wake(s); };
  c.pause = () => { s.goal = 0; };
  new IntersectionObserver((seenList) => { const e = seenList.at(-1);
    if (e.isIntersecting && !seen) {
      seen = true;
      still.src = `/media/veritomix/library/${id}.webp`;
      load(id).then((m) => { model = m; s.draw(); if (s.goal) wake(s); }).catch(() => {});
    }
    if (!e.isIntersecting) { live.delete(s); s.v = 0; if (auto) s.goal = 0; } else if (auto && !s.held) c.play();
  }, { rootMargin: '120px' }).observe(c);
  if (drag) {
    let px = 0;
    c.addEventListener('pointerdown', (e) => { px = e.clientX; s.held = true; s.goal = s.v = 0; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (s.held) { s.a += (e.clientX - px) / 130; px = e.clientX; wake(s); } });
    ['pointerup', 'pointercancel'].forEach((t) => c.addEventListener(t, () => { s.held = false; if (auto) c.play(); }));
  }
  return c;
}
