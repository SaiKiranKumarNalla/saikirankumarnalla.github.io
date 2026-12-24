// One body, two views. Left of the line: the anatomy (the CT-derived phantom). Right of it: a simulated PET scan of
// that same body, drawn from the reconstructed volume itself as a maximum projection. Used by the front page.
//   Scans: public/media/veritomix/scan/<scanner>.webp, 192 slices of 160 x 132 on one sheet (16 x 12), grey = sqrt(kBq/mL / 16).
//   They come from one saved study (four scanner models, F-18, 2 minutes, OSEM), so nothing here is drawn by hand.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { phantomCategory } from '../page3d/veritomix-phantom.js';

const N = [160, 132, 192], FIRST = [14, 28, 0], V = 2.7421875, ORIGIN = [-257.765625, -257.765625, -263.2];
const CENTRE = [-13, 197, -788]; // the body surface, in the CT's own millimetres
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Voxel of the scan -> body coordinates (x right, y front, z head).
const place = (i, j, k) => [0.3 - (ORIGIN[0] + i * V), -0.3 - (ORIGIN[1] + j * V), -0.4 + ORIGIN[2] + k * V];
const LESIONS = { liver: place(49.1, 106.3, 149), lung: place(70, 130.2, 176.6), node: place(100.7, 81.7, 96) };

let glb;
const anatomy = () => (glb ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/media/veritomix/abdominal-phantom.glb'));
const volumes = {};
export const loadScan = (id) => (volumes[id] ||= (async () => {
  const im = new Image();
  im.src = `/media/veritomix/scan/${id}.webp`;
  await im.decode();
  return im;
})().catch((e) => { delete volumes[id]; throw e; }));

const PAINT = { liver: 0x9a4037, kidney: 0xb8503f, spleen: 0x86375a, lung: 0xdca79c, heart: 0xb93a35, bowel: 0xd89b80, bladder: 0xe0bd55, gland: 0xdfb56a, bone: 0xeee3cf, muscle: 0x9c4a44, artery: 0xe0403a, vein: 0x4a72d6 };

const skinMaterial = (line) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { line, a: { value: 0.62 } },
  vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float line, a; varying vec3 n; void main(){ if (gl_FragCoord.x > line) discard; float f = pow(1. - abs(normalize(n).z), 2.4); gl_FragColor = vec4(.5, .74, 1., f * a); }' });
// The anatomy with one painted material per kind of organ; `mats` collects them.
function dress(g, skin, mats, clippingPlanes = null) {
  const body = g.scene.clone(true);
  body.position.set(-CENTRE[0], -CENTRE[1], -CENTRE[2]);
  body.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    const c = phantomCategory(o.name || o.parent?.name || '');
    if (c === 'fat') { o.visible = false; return; }
    if (c === 'skin') { o.material = skin; o.renderOrder = 2; return; }
    const a = c === 'lung' ? 0.55 : c === 'muscle' ? 0.8 : 1;
    o.material = mats[c] ||= Object.assign(new THREE.MeshStandardMaterial({ color: PAINT[c] || PAINT.gland, roughness: 0.42, metalness: 0.02, transparent: a < 1 || !!clippingPlanes, opacity: a, side: THREE.DoubleSide, clippingPlanes }), { userData: { a } });
  });
  return body;
}
// The same anatomy on its own, standing, for the phantom library.
export async function anatomyModel() {
  const f = new THREE.Group();
  f.add(dress(await anatomy(), skinMaterial({ value: 1e6 }), {}));
  f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
  return f;
}

// host: a positioned element. It gets the canvas, the paper behind the scan, the line and the lesion markers.
export async function createBody(host, { scanner = 'quadra', fit = 0.9, wide = 0.47, drop = 0, split = 0.5, lesions = {} } = {}) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.localClippingEnabled = true;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.12;
  r.domElement.className = 'bd-c';
  r.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
  scene.add(new THREE.HemisphereLight(0xdfeaff, 0x2a1c22, 1.5));
  [[0xffffff, 2.6, [-0.6, 0.8, 1]], [0x5aa2ff, 2.2, [1, 0.3, -0.4]], [0xffb68a, 0.9, [-1, -0.6, 0.2]]].forEach(([c, i, p]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l); });

  // Standing, seen from the front: head up, the patient's right on our left.
  const turn = new THREE.Group(), frame = new THREE.Group();
  frame.matrixAutoUpdate = false;
  frame.matrix.makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
  turn.add(frame); scene.add(turn);
  const cut = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), line = { value: 0 };

  const size = N.map((n) => n * V), mid = place(...N.map((n, a) => FIRST[a] + (n - 1) / 2));
  // The slices stay on their flat sheet, so the browser never has to unpack 4 million values on the main thread.
  const tex = (im) => { const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const pet = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, depthTest: false,
    uniforms: { map: { value: null }, old: { value: null }, mixv: { value: 1 }, line, dir: { value: new THREE.Vector3() }, size: { value: new THREE.Vector3(...size) }, top: { value: 8.5 } },
    vertexShader: 'out vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map, old; uniform vec3 dir, size; uniform float line, top, mixv; in vec3 p; out vec4 o;
      vec2 cell(vec2 q, float k){ return (vec2(mod(k, 16.), floor(k / 16.)) * vec2(160., 132.) + clamp(q * vec2(160., 132.), vec2(.5), vec2(159.5, 131.5))) / vec2(2560., 1584.); }
      float at(sampler2D t, vec3 u){ float z = clamp(u.z * 192. - .5, 0., 190.999), k = floor(z); return mix(textureLod(t, cell(u.xy, k), 0.).r, textureLod(t, cell(u.xy, k + 1.), 0.).r, z - k); }
      void main(){ if (gl_FragCoord.x < line) discard;
        vec3 d = mix(vec3(1e-4), dir, step(1e-4, abs(dir))); // a level view has no z part: never divide by zero
        vec3 far = (sign(d) * size * .5 - p) / d; float len = min(far.x, min(far.y, far.z)); if (len <= 0.) discard;
        float a = 0., b = 0.; const int n = 100;
        for (int i = 0; i < n; i++) { vec3 q = p + d * len * (float(i) + .5) / float(n); vec3 u = vec3(.5 - q.x / size.x, .5 - q.y / size.y, .5 + q.z / size.z); a = max(a, at(map, u)); if (mixv < 1.) b = max(b, at(old, u)); }
        float m = mixv < 1. ? mix(b, a, mixv) : a; float t = clamp(m * m * 16. / top, 0., 1.);
        o = vec4(vec3(.035, .07, .14), pow(t, .82)); }`,
  }));
  pet.position.set(...mid); pet.visible = false; pet.renderOrder = 3; frame.add(pet);

  const mats = {};
  const skin = skinMaterial(line);

  const st = { x: 1, to: split, on: false, raf: 0, last: 0, t: 0, focus: '', mix: 1, W: 0, H: 0, half: 0, k: 1 };
  const marks = Object.entries(lesions).map(([id, text]) => {
    const el = document.createElement('div');
    el.className = 'bd-m'; el.innerHTML = `<i></i><span>${text}</span>`; el.hidden = true;
    host.append(el);
    return { id, el, v: new THREE.Vector3(...LESIONS[id]) };
  });

  const size2 = () => {
    st.W = host.clientWidth; st.H = host.clientHeight;
    if (!st.W || !st.H) return;
    r.setPixelRatio(Math.min(devicePixelRatio, st.W < 700 ? 1.5 : 1.75));
    r.setSize(st.W, st.H, false);
    st.k = Math.min((st.H * fit) / 526, (st.W * wide) / 230); // pixels per millimetre
    const w = st.W / st.k / 2, h = st.H / st.k / 2;
    const d = drop / st.k;
    Object.assign(cam, { left: -w, right: w, top: h + d, bottom: d - h }); cam.updateProjectionMatrix();
    st.half = Math.min(0.5, (205 * st.k) / st.W);
  };
  const clamp = (v) => Math.max(0.5 - st.half, Math.min(0.5 + st.half, v));
  const q = new THREE.Quaternion(), v = new THREE.Vector3();
  const draw = (now) => {
    const dt = Math.min(0.05, (now - st.last) / 1000 || 0); st.last = now; st.t += dt;
    const e = reduce ? 1 : 1 - Math.exp(-dt * 7);
    st.x += (st.to - st.x) * e;
    const x = Math.round(st.x * st.W);
    cut.constant = (x - st.W / 2) / st.k; line.value = x * r.getPixelRatio();
    host.style.setProperty('--x', `${x}px`);
    turn.rotation.y = reduce ? 0.12 : Math.sin(st.t * 0.42) * 0.42;
    turn.updateMatrixWorld(true);
    frame.matrixWorld.decompose(v, q, new THREE.Vector3()); pet.material.uniforms.dir.value.set(0, 0, -1).applyQuaternion(q.invert());
    for (const c in mats) { const m = mats[c], to = !st.focus || st.focus === c ? m.userData.a : 0.13; m.opacity += (to - m.opacity) * e; m.depthWrite = m.opacity > 0.6; }
    if (st.mix < 1) { st.mix = Math.min(1, st.mix + dt * 2.2); pet.material.uniforms.mixv.value = reduce ? 1 : st.mix; }
    marks.forEach((m) => { if (m.el.hidden) return; v.copy(m.v).applyMatrix4(frame.matrixWorld).project(cam); const px = (v.x + 1) / 2 * st.W; m.el.style.transform = `translate(${px}px,${(1 - v.y) / 2 * st.H}px)`; m.el.classList.toggle('scan', px > x); });
    r.render(scene, cam);
  };
  const loop = (t) => { draw(t); st.raf = st.on && !reduce ? requestAnimationFrame(loop) : 0; };
  const kick = () => { if (!st.raf) { st.last = performance.now(); if (reduce) { draw(st.last); } else if (st.on) st.raf = requestAnimationFrame(loop); } };
  new ResizeObserver(() => { size2(); draw(performance.now()); }).observe(host);
  new IntersectionObserver(([e]) => { st.on = e.isIntersecting; if (!st.on) { cancelAnimationFrame(st.raf); st.raf = 0; } else kick(); }).observe(host);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(st.raf); st.raf = 0; } else kick(); });

  const api = {
    get split() { return st.to; },
    get range() { return [0.5 - st.half, 0.5 + st.half]; },
    setSplit(x) { st.to = clamp(x); kick(); host.dispatchEvent(new CustomEvent('split', { detail: st.to })); },
    focus(c = '') { st.focus = c; kick(); },
    show(ids = []) { marks.forEach((m) => { m.el.hidden = !ids.includes(m.id); }); kick(); },
    async setScanner(id) {
      api.scanner = id;
      const data = await loadScan(id);
      if (api.scanner !== id) return;
      const u = pet.material.uniforms;
      if (u.old.value && u.old.value !== u.map.value) u.old.value.dispose();
      u.old.value = u.map.value; u.map.value = tex(data);
      if (!u.old.value) u.old.value = u.map.value;
      else { st.mix = 0; u.mixv.value = reduce ? 1 : 0; }
      pet.visible = true; kick();
    },
  };

  const [g] = await Promise.all([anatomy(), api.setScanner(scanner)]);
  const body = dress(g, skin, mats, [cut]);
  frame.add(body);
  size2();
  st.x = reduce ? split : 0.5 + st.half; st.to = clamp(split);
  host.classList.add('ready');
  draw(performance.now()); kick();
  return api;
}

// The line between the two views: drag it, tap anywhere on the picture, or use the arrow keys.
export function lineHandle(host, body, label) {
  const h = document.createElement('div');
  h.className = 'bd-line';
  h.innerHTML = `<button type="button" role="slider" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-orientation="horizontal"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg></button>`;
  host.append(h);
  const b = h.firstElementChild;
  const say = () => { const [a, z] = body.range, p = Math.round(((body.split - a) / (z - a)) * 100); b.setAttribute('aria-valuenow', p); b.setAttribute('aria-valuetext', `${p} % anatomy, ${100 - p} % scan`); };
  host.addEventListener('split', say); say();
  let on = false;
  const at = (e) => { const r = host.getBoundingClientRect(); body.setSplit((e.clientX - r.left) / r.width); };
  host.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a,input,[data-nodrag]') || (e.target.closest('button') && !e.target.closest('.bd-line'))) return; on = true; host.setPointerCapture(e.pointerId); host.classList.add('drag'); at(e); });
  host.addEventListener('pointermove', (e) => { if (on) at(e); });
  ['pointerup', 'pointercancel'].forEach((t) => host.addEventListener(t, () => { on = false; host.classList.remove('drag'); }));
  b.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.03, ArrowRight: 0.03, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); body.setSplit(body.split + d); } });
}
