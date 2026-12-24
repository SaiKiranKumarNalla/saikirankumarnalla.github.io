// The printed phantom with 36 porous cubes, drawn from its real design: a sheet gyroid in every cube (pore size and solidity),
// a round target in the middle of 27 of them, four support plates and the round vessel. Two upper corners of each cube are open to show the target.
import * as THREE from 'three';

// Layers from the cap down, rows from the top, columns from the left: solidity %, pore mm, target mm.
const LAYERS = [
  [168, '60-7-15 70-7-15 60-7-0 70-7-0 50-7-15 70-7-20 60-7-20 70-7-10 60-7-10'],
  [121, '70-10-0 70-5-20 70-10-20 70-5-0 50-7-20 70-5-10 70-10-10 70-5-15 70-10-15'],
  [74, '60-10-0 60-5-20 60-10-10 60-5-0 50-7-10 60-5-15 60-10-15 60-5-10 60-10-20'],
  [27, '50-10-10 50-5-10 50-10-20 50-5-20 50-7-0 50-5-0 50-10-15 50-5-15 50-10-0'],
];
const LIMIT = { 50: 0.7661, 60: 0.9143, 70: 1.0581 }; // |gyroid| below this is plastic

const material = (side) => new THREE.ShaderMaterial({
  uniforms: { h: { value: side / 2 } },
  vertexShader: `attribute vec3 design; varying vec3 vP, vO; varying vec3 vD;
    void main(){ mat4 m = modelMatrix * instanceMatrix; vP = position; vO = (inverse(m) * vec4(cameraPosition, 1.)).xyz; vD = design; gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.); }`,
  fragmentShader: `uniform float h; varying vec3 vP, vO, vD;
    float plastic(vec3 p){
      vec3 a = p * 6.2831853 / vD.y; float g = abs(dot(sin(a), cos(a.yzx)));
      float side = p.x > 0. ? 1. : -1.; vec3 b = abs(p) - h, c = vec3(-p.x * side, p.y * side, -p.z);
      return max(max((g - vD.x) * vD.y / 12.6, max(b.x, max(b.y, b.z))), max(vD.z - length(p), -max(c.x, max(c.y, c.z))));
    }
    float target(vec3 p){ return vD.z > 0. ? length(p) - vD.z : 1e3; }
    float dist(vec3 p){ return min(plastic(p), target(p)); }
    void main(){
      vec3 d = normalize(vP - vO), p = vP; float t = 0., s = 0.; bool hit = false;
      for (int i = 0; i < 72; i++) {
        p = vP + d * t; s = dist(p);
        if (s < .07) { hit = true; break; }
        t += max(s, .16);
        vec3 q = abs(vP + d * t); if (max(q.x, max(q.y, q.z)) > h + .3) break;
      }
      if (!hit) discard;
      vec2 e = vec2(.14, 0.);
      vec3 n = normalize(vec3(dist(p + e.xyy) - dist(p - e.xyy), dist(p + e.yxy) - dist(p - e.yxy), dist(p + e.yyx) - dist(p - e.yyx)) + 1e-5);
      bool hot = target(p) < plastic(p);
      float k = max(dot(n, normalize(vec3(.45, -.6, .75))), 0.), r = pow(1. - abs(dot(n, d)), 3.), deep = 1. - .55 * smoothstep(0., h * 1.1, t);
      vec3 c = hot ? mix(vec3(1., .5, .14), vec3(1., .76, .42), k) : mix(vec3(.3, .42, .58), vec3(.93, .96, 1.), k) * deep + vec3(.3, .6, 1.) * r * .25;
      gl_FragColor = vec4(c, 1.);
    }`,
});

export function cubes(id, glass) {
  const [side, pitch] = id === 'abs36-insert' ? [40, 45] : [39, 50], g = new THREE.Group(), list = [], m = new THREE.Matrix4();
  LAYERS.forEach(([z, names]) => names.split(' ').forEach((n, k) => { const [s, pore, t] = n.split('-').map(Number); list.push([(k % 3 - 1) * pitch, (1 - Math.floor(k / 3)) * pitch, z, LIMIT[s], pore, t / 2]); }));
  const geo = new THREE.BoxGeometry(side, side, side);
  geo.setAttribute('design', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((c) => c.slice(3))), 3));
  const mesh = new THREE.InstancedMesh(geo, material(side), list.length);
  list.forEach((c, i) => mesh.setMatrixAt(i, m.makeTranslation(c[0], c[1], c[2])));
  g.add(mesh);
  const tube = (r, len, z, mat, order, open) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 96, 1, open), mat); o.rotation.x = Math.PI / 2; o.position.z = z; o.renderOrder = order; g.add(o); };
  LAYERS.forEach(([z]) => tube(100, 7, z - 23.5, glass('a9d4f5', 0.16, 0.05), 50));
  tube(105, 205, 97.5, glass('a9d4f5', 0.7, 0.04), 60);
  return g;
}
