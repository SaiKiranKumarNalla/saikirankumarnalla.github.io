// The gate to VeriTomiX: a PET scanner ring standing in the village like a torii, with light in its bore.
import * as THREE from 'three';

export function makeGate({ lowPower, reduceMotion }) {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xe9eef5, roughness: 0.35, metalness: 0.1 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.6 });
  const blue = new THREE.MeshBasicMaterial({ color: 0x4ea8ff });
  const seg = lowPower ? 40 : 72;

  // Gantry: a lathe profile gives the soft, thick ring of a real scanner.
  const prof = [[2.15, -0.9], [2.15, 0.9], [2.45, 1.15], [3.5, 1.15], [3.85, 0.8], [3.85, -0.8], [3.5, -1.15], [2.45, -1.15], [2.15, -0.9]].map(([r, y]) => new THREE.Vector2(r, y));
  const ring = new THREE.Mesh(new THREE.LatheGeometry(prof, seg), shellMat);
  ring.rotation.x = Math.PI / 2; ring.castShadow = true;
  const head = new THREE.Group(); head.position.y = 4.1; head.add(ring); g.add(head);
  [-1.17, 1.17].forEach((z) => { const t = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.07, 10, seg), blue); t.position.z = z; head.add(t); });
  const detectors = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.16, 1.5), darkMat, 36);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; m.compose(new THREE.Vector3(Math.cos(a) * 2.08, Math.sin(a) * 2.08, 0), q.setFromAxisAngle(Z, a + Math.PI / 2), one); detectors.setMatrixAt(i, m); }
  head.add(detectors);

  // Base, bed and a stone step so it stands in the village.
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.1, 2.5), shellMat); base.position.y = 0.5; base.castShadow = true; g.add(base);
  const step = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.5, 0.3, 40), new THREE.MeshStandardMaterial({ color: 0x4a4448, roughness: 1 })); step.position.y = 0.08; step.receiveShadow = true; g.add(step);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 5.6), darkMat); bed.position.set(0, 3.1, 1.3); g.add(bed);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.7, 1.1), shellMat); leg.position.set(0, 1.7, 3.3); g.add(leg);

  // Light in the bore, and pairs of photons leaving it back to back.
  const veil = new THREE.Mesh(new THREE.CircleGeometry(2.05, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float t,k; void main(){ float r=length(v)*2., a=atan(v.y,v.x);
      float w=.5+.5*sin(r*16.-t*2.2+sin(a*3.+t*.6)*1.2); vec3 c=mix(vec3(.08,.35,.95),vec3(.45,.95,1.),w*(1.-r));
      gl_FragColor=vec4(c,(.22+.5*w*(1.-r*.6))*smoothstep(1.,.86,r)*k); }`,
  }));
  head.add(veil);
  const rays = [...Array(lowPower ? 5 : 9)].map((_, i) => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.05, 0, 0), new THREE.Vector3(2.05, 0, 0)]), new THREE.LineBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0 }));
    l.userData.ph = i / 9; l.position.z = 0.2; head.add(l); return l;
  });
  const glow = new THREE.PointLight(0x4ea8ff, 60, 22, 1.7); glow.position.set(0, 4.2, 3.4); g.add(glow);

  g.userData = {
    setNight(on) { glow.intensity = on ? 70 : 16; veil.material.uniforms.k.value = on ? 1 : 1.25; shellMat.color.set(on ? 0xc9d3e2 : 0xf4f7fb); },
    animate(t) {
      veil.material.uniforms.t.value = t;
      rays.forEach((l) => { const k = (t * 0.7 + l.userData.ph) % 1; if (k < 0.03) l.rotation.z = Math.random() * Math.PI; l.material.opacity = k < 0.35 ? 1 - k / 0.35 : 0; });
    },
  };
  if (reduceMotion) g.userData.animate = () => {};
  return g;
}
