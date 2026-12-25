// One body, two views. Left of the line: the anatomy (the CT-derived phantom). Right of it: a simulated image of that same
// body: PET, CT or MRI. Used by the front page, and its second picture too: the phantom cut open beside the three images.
// The images are sheets in public/media/veritomix/scan/, all made by CASSOULET Engine. Each holds the same 16 coronal slices
// (4 x 4, from back to front, alpha = the body), so all three always show the same place:
//   pet.webp  F-18, 3 minutes per position on Scanner 1, OSEM with a 5 mm filter, inverted grey from 0 to 12 kBq/mL.
//   ct.webp   120 kVp, 200 mAs, filtered back projection, window -160 to 240 HU.
//   mri.webp  T2 spin echo at 1.5 T, with noise and chemical shift.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { phantomCategory } from '../page3d/veritomix-phantom.js';

const CENTRE = [-13, 197, -788]; // the body surface, in the CT's own millimetres
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The coronal slices: millimetres of one cell, its middle (x, z) and the depth (y) of the first and last slice.
const CORONAL = { size: [437.76, 528.96], mid: [-4, -788.4], y: [132, 237], n: 16, cols: 4, cell: [384, 464] };
const depth = (t) => CORONAL.y[0] + t * (CORONAL.y[1] - CORONAL.y[0]); // t: 0 at the back, 1 at the front

let glb;
const anatomy = () => (glb ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/media/veritomix/abdominal-phantom.glb'));
const sheets = {};
export const sheet = (id) => (sheets[id] ||= (async () => {
  const im = new Image();
  im.src = `/media/veritomix/${id}.webp`;
  await im.decode();
  return im;
})().catch((e) => { delete sheets[id]; throw e; }));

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

// host: a positioned element. It gets the canvas, the paper behind the scan and the line.
export async function createBody(host, { fit = 0.9, wide = 0.47, drop = 0, split = 0.5 } = {}) {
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

  const tex = (im) => { const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.premultiplyAlpha = false; t.needsUpdate = true; return t; };
  // The image: one coronal slice that travels through the body, from back to front and back again.
  const [w2, h2] = CORONAL.size.map((q) => q / 2), page = new THREE.BufferGeometry();
  page.setAttribute('position', new THREE.Float32BufferAttribute([w2, 0, h2, -w2, 0, h2, w2, 0, -h2, -w2, 0, -h2], 3));
  page.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  page.setIndex([0, 2, 1, 1, 2, 3]);
  const slices = () => {
    const m = new THREE.Mesh(page, new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      uniforms: { map: { value: null }, fade: { value: 0 }, line, at: { value: 0 } },
      vertexShader: 'out vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D map; uniform float line, fade, at; in vec2 q; out vec4 o;
        vec4 cell(float k){ return textureLod(map, (vec2(mod(k, 4.), floor(k / 4.)) + clamp(q, vec2(.002), vec2(.998))) / 4., 0.); }
        void main(){ if (gl_FragCoord.x < line) discard; float k = floor(at); vec4 c = mix(cell(k), cell(min(k + 1., 15.)), smoothstep(.25, .75, at - k)); o = vec4(c.rgb, c.a * fade); }`,
    }));
    m.visible = false; m.renderOrder = 4; frame.add(m);
    return m;
  };
  const layers = { pet: slices(), ct: slices(), mri: slices() };

  const mats = {};
  const skin = skinMaterial(line);

  const st = { x: 1, to: split, on: false, raf: 0, last: 0, t: 0, view: '', W: 0, H: 0, half: 0, k: 1 };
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
  const draw = (now) => {
    const dt = Math.min(0.05, (now - st.last) / 1000 || 0); st.last = now; st.t += dt;
    const e = reduce ? 1 : 1 - Math.exp(-dt * 7);
    st.x += (st.to - st.x) * e;
    const x = Math.round(st.x * st.W);
    cut.constant = (x - st.W / 2) / st.k; line.value = x * r.getPixelRatio();
    host.style.setProperty('--x', `${x}px`);
    turn.rotation.y = reduce ? 0.12 : Math.sin(st.t * 0.42) * 0.42;
    turn.updateMatrixWorld(true);
    const deep = reduce ? 0.5 : 0.5 - 0.5 * Math.cos(st.t * 0.5);
    for (const id in layers) {
      const m = layers[id], u = m.material.uniforms, on = st.view === id;
      u.fade.value += ((on ? 1 : 0) - u.fade.value) * e; m.visible = u.fade.value > 0.004;
      u.at.value = deep * (CORONAL.n - 1); m.position.set(CORONAL.mid[0] - CENTRE[0], depth(deep) - CENTRE[1], CORONAL.mid[1] - CENTRE[2]);
    }
    r.render(scene, cam);
  };
  const loop = (t) => { draw(t); st.raf = st.on && !reduce ? requestAnimationFrame(loop) : 0; };
  const kick = () => { if (!st.raf) { st.last = performance.now(); if (reduce) { draw(st.last); } else if (st.on) st.raf = requestAnimationFrame(loop); } };
  new ResizeObserver(() => { size2(); draw(performance.now()); }).observe(host);
  new IntersectionObserver((seenList) => { const e = seenList.at(-1); st.on = e.isIntersecting; if (!st.on) { cancelAnimationFrame(st.raf); st.raf = 0; } else kick(); }).observe(host);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(st.raf); st.raf = 0; } else kick(); });

  const api = {
    get split() { return st.to; },
    get range() { return [0.5 - st.half, 0.5 + st.half]; },
    setSplit(x) { st.to = clamp(x); kick(); host.dispatchEvent(new CustomEvent('split', { detail: st.to })); },
    // 'pet', 'ct' or 'mri'. The picture is fetched the first time it is asked for; the last one asked for wins.
    async setView(id) {
      st.want = id;
      const u = layers[id].material.uniforms, im = await sheet(`scan/${id}`);
      if (!u.map.value) u.map.value = tex(im);
      if (st.want === id) { st.view = id; kick(); }
    },
  };

  const [g] = await Promise.all([anatomy(), api.setView('pet')]);
  const body = dress(g, skin, mats, [cut]);
  frame.add(body);
  size2();
  st.x = reduce ? split : 0.5 + st.half; st.to = clamp(split);
  host.classList.add('ready');
  draw(performance.now()); kick();
  return api;
}

// The phantom cut open at one coronal depth: everything in front of the cut is lifted away, a frame marks the slice.
// Returns set(t), t from 0 (back) to 1 (front).
export async function createCut(host) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  r.localClippingEnabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
  r.domElement.setAttribute('aria-hidden', 'true');
  host.append(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
  scene.add(new THREE.HemisphereLight(0xdfeaff, 0x2a1c22, 1.7));
  [[0xffffff, 2.6, [-0.6, 0.8, 1]], [0x5aa2ff, 1.8, [1, 0.3, -0.4]]].forEach(([c, i, p]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l); });
  const turn = new THREE.Group(), frame = new THREE.Group();
  frame.matrixAutoUpdate = false;
  frame.matrix.makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
  turn.rotation.set(0.16, -0.62, 0); turn.add(frame); scene.add(turn);
  const cut = new THREE.Plane(), here = new THREE.Plane(), skin = skinMaterial({ value: 1e6 });
  skin.uniforms.a.value = 0.5;
  frame.add(dress(await anatomy(), skin, {}, [cut]));
  const [w, h] = CORONAL.size.map((q) => q / 2), page = new THREE.Group();
  const sheetGeo = new THREE.PlaneGeometry(w * 2, h * 2).rotateX(Math.PI / 2);
  page.add(new THREE.Mesh(sheetGeo, new THREE.MeshBasicMaterial({ color: 0x4ba6ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })), new THREE.LineSegments(new THREE.EdgesGeometry(sheetGeo), new THREE.LineBasicMaterial({ color: 0x7cc0ff })));
  page.children.forEach((c) => { c.renderOrder = 5; });
  frame.add(page);
  let at = 0.5;
  const draw = () => {
    const y = depth(at) - CENTRE[1];
    page.position.set(CORONAL.mid[0] - CENTRE[0], y, CORONAL.mid[1] - CENTRE[2]);
    turn.updateMatrixWorld(true);
    cut.copy(here.set(new THREE.Vector3(0, -1, 0), y)).applyMatrix4(frame.matrixWorld);
    r.render(scene, cam);
  };
  const size = () => {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(W, H, false);
    const k = Math.min(H / 640, W / 500), x = W / k / 2, y = H / k / 2;
    Object.assign(cam, { left: -x, right: x, top: y, bottom: -y }); cam.updateProjectionMatrix(); draw();
  };
  new ResizeObserver(size).observe(host); size();
  return (t) => { at = t; draw(); };
}

// One image of the sheet on a canvas, at depth t. Neighbouring slices fade into each other.
export function paintSlice(canvas, im, t, S = CORONAL) {
  const g = canvas.getContext('2d'), [w, h] = S.cell, m = S.cols, k = t * (S.n - 1), a = Math.floor(k), f = Math.min(1, Math.max(0, (k - a - 0.25) * 2));
  const put = (n, alpha) => { g.globalAlpha = alpha; g.drawImage(im, (n % m) * w, Math.floor(n / m) * h, w, h, 0, 0, w, h); };
  g.clearRect(0, 0, w, h); put(a, 1);
  if (f > 0 && a < S.n - 1) put(a + 1, f);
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
