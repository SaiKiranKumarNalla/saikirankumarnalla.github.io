// Christmas in the village: snow lies on every roof, tree and rock, a tall decorated fir stands beside the
// dojo, and strings of lights hang between the buildings and around the plaza.
import * as THREE from 'three';

const snow = { value: 0 };
// Whitens the faces that look up, whatever the shape, so new props get snow for free.
function patch(sh) {
  sh.uniforms.uSnow = snow;
  sh.fragmentShader = 'uniform float uSnow;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float up = inverseTransformDirection(normal, viewMatrix).y; float s = smoothstep(.3, .72, up) * uSnow;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, 1.), s); totalEmissiveRadiance *= 1. - s; }`);
}
const snowable = (root, skip) => root.traverse((o) => {
  if (skip.some((s) => { for (let p = o; p; p = p.parent) if (p === s) return true; return false; })) return;
  (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m?.isMeshStandardMaterial && !m.userData.noSnow && !Object.hasOwn(m, 'onBeforeCompile')) { m.onBeforeCompile = patch; m.customProgramCacheKey = () => 'snow'; m.needsUpdate = true; } });
});

const WARM = 0xffcf85, SETS = [0xffb347, 0xff4a36, 0x46c47c, 0xffd9a0];

export function makeChristmas({ scene, buildings, poles, treeAt, skip = [], lowPower, reduceMotion }) {
  const g = new THREE.Group();
  const ring = new THREE.Group(); g.add(ring); // the lights around the plaza
  let wires = [], spots = [[], [], [], []]; // four sets of bulbs that twinkle out of step
  const hang = (a, b, sag, gap, only) => {
    const n = Math.max(8, Math.round(a.distanceTo(b) / 0.5)), at = (u) => a.clone().lerp(b, u).add(new THREE.Vector3(0, -sag * 4 * u * (1 - u), 0));
    for (let i = 0; i < n; i++) wires.push(at(i / n), at((i + 1) / n));
    const k = Math.round(a.distanceTo(b) / (lowPower ? gap * 1.6 : gap));
    for (let i = 0; i < k; i++) spots[only ?? i % 4].push([at((i + 0.5) / k).add(new THREE.Vector3(0, -0.16, 0)), 0.13]);
  };
  // Between neighbouring buildings, except over the gate and the tree.
  const top = (b) => new THREE.Vector3(Math.cos(b.angle), 0, Math.sin(b.angle)).multiplyScalar(25 - b.def.footprint).setY(b.def.height * 0.66);
  buildings.forEach((b, i) => { if (i === 0 || i === buildings.length - 1) return; hang(top(b), top(buildings[i + 1]), 1.7, 0.85); });
  // Around the plaza, from banner pole to banner pole.
  const outer = [wires, spots]; wires = []; spots = [[], [], [], []];
  poles.forEach((p, i) => { const q = poles[(i + 1) % poles.length]; if (p.distanceTo(q) < 8) hang(p, q, 0.8, 0.6, i % 2 ? 0 : 3); });

  const inner = [wires, spots]; [wires, spots] = outer;

  // The fir.
  const tree = new THREE.Group(); tree.position.copy(treeAt); g.add(tree);
  const green = new THREE.MeshStandardMaterial({ color: 0x1c5534, roughness: 0.95, flatShading: true }), frost = new THREE.MeshStandardMaterial({ color: 0xdfe8f2, roughness: 1, flatShading: true });
  green.userData.noSnow = true;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 2, 8), new THREE.MeshStandardMaterial({ color: 0x4a2e22, roughness: 1 })); trunk.position.y = 1; tree.add(trunk);
  const H = 13, R = 4.1;
  for (let i = 0; i < 7; i++) { const u = i / 7, r = R * (1 - u * 0.86), c = new THREE.Mesh(new THREE.ConeGeometry(r, 3.4 - u * 1.3, 11), green); c.position.y = 2.7 + u * (H - 3.2); c.rotation.y = i * 0.7; c.castShadow = true; tree.add(c); const f = new THREE.Mesh(new THREE.ConeGeometry(r * 0.44, (3.4 - u * 1.3) * 0.44, 11), frost); f.position.y = c.position.y + (3.4 - u * 1.3) * 0.285; f.rotation.y = c.rotation.y; if (i > 1) tree.add(f); }
  const turns = 6.5, n = lowPower ? 90 : 190;
  for (let i = 0; i < n; i++) { const u = i / n, a = u * turns * Math.PI * 2, r = (R + 0.12) * (1 - u * 0.95); spots[i % 4].push([new THREE.Vector3(Math.cos(a) * r, 1.7 + u * (H - 2.1), Math.sin(a) * r).add(treeAt), 0.13]); }
  const ballGeo = new THREE.SphereGeometry(0.3, 14, 10);
  [0xc8261d, 0xe0a63a].forEach((col, k) => { const m = new THREE.InstancedMesh(ballGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.35, emissive: col, emissiveIntensity: 0.18 }), 24), M = new THREE.Matrix4(); m.material.userData.noSnow = true; for (let i = 0; i < 24; i++) { const u = (i + k * 0.5) / 25, a = i * 2.4 + k, r = (R + 0.05) * (1 - u * 0.93); m.setMatrixAt(i, M.makeTranslation(Math.cos(a) * r, 1.55 + u * (H - 2.6), Math.sin(a) * r)); } tree.add(m); });
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.42 : 1; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const starMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.24, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
  starMesh.position.y = H + 0.9; tree.add(starMesh);
  tree.lookAt(0, 0, 0);
  // Presents, in the village's own colours.
  [[2.6, 2.6, 1.3, 0x8b1a1a, 0xffcf85], [-2.4, 3, 1, 0x1f5a38, 0xe8ddd0], [0.6, 3.9, 0.8, 0xe8ddd0, 0x8b1a1a], [-0.9, 3.5, 1.15, 0xa8762a, 0x8b1a1a]].forEach(([x, z, s, c1, c2], i) => {
    const b = new THREE.Group(), ribbon = new THREE.MeshStandardMaterial({ color: c2, roughness: 0.6 }); ribbon.userData.noSnow = true;
    const box = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.8, s), new THREE.MeshStandardMaterial({ color: c1, roughness: 0.7 })); box.material.userData.noSnow = true; box.castShadow = true;
    b.add(box, new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 0.82, s * 0.16), ribbon), new THREE.Mesh(new THREE.BoxGeometry(s * 0.16, s * 0.82, s * 1.02), ribbon));
    b.position.set(x, s * 0.4, z); b.rotation.y = i * 0.8; tree.add(b);
  });

  const M = new THREE.Matrix4(), bulbGeo = new THREE.SphereGeometry(1, 8, 6);
  const bulbs = [[spots, g], [inner[1], ring]].flatMap(([sets, host]) => sets.map((list, k) => {
    const m = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ color: SETS[k] }), list.length);
    list.forEach(([p, s], i) => m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(p)));
    m.frustumCulled = false; m.userData.k = k; host.add(m); return m;
  }));
  [[wires, g], [inner[0], ring]].forEach(([w, host]) => host.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(w), new THREE.LineBasicMaterial({ color: 0x241c1c }))));
  const glow = new THREE.PointLight(WARM, 26, 24, 1.6); glow.position.copy(treeAt).multiplyScalar(0.62).setY(4); g.add(glow);

  scene.add(g);
  snowable(scene, skip);
  const base = SETS.map((c) => new THREE.Color(c));
  let night = true;
  return {
    group: g, ring,
    set(on, isNight) { g.visible = on; snow.value = on ? 1 : 0; night = isNight; glow.intensity = isNight ? 26 : 5; },
    update(t) {
      if (!g.visible) return;
      bulbs.forEach((b) => { const { k } = b.userData; b.material.color.copy(base[k]).multiplyScalar((night ? 1.05 : 0.95) * (reduceMotion ? 1 : 0.76 + 0.24 * Math.sin(t * 1.7 + k * 1.6))); });
      if (!reduceMotion) starMesh.rotation.y = Math.sin(t * 0.5) * 0.35;
    },
  };
}
