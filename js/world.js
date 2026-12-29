import * as THREE from 'three';

// x, z = střed, y = horní plocha, w/h/d = rozměry
export const PLATFORMS = [
  { x: 0, y: 0, z: 0, w: 12, h: 1, d: 12 },
  { x: 0, y: 0, z: -10, w: 4, h: 1, d: 4 },
  { x: 4, y: 1, z: -15, w: 3, h: 1, d: 3 },
  { x: 0, y: 2, z: -20, w: 3, h: 1, d: 3 },
  { x: -5, y: 3, z: -23, w: 3, h: 1, d: 3 },
  { x: -5, y: 4, z: -31, w: 8, h: 1, d: 8 },
];
export const GOAL = PLATFORMS[PLATFORMS.length - 1];
export const COLORS = { kotva: 0x3f8f9b, jiskra: 0xe8663c };

function gear(radius, teeth, color) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.45 });
  group.add(new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.12, 8, 48), mat));
  const tooth = new THREE.BoxGeometry(radius * 0.18, radius * 0.22, radius * 0.18);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const m = new THREE.Mesh(tooth, mat);
    m.position.set(Math.cos(a) * radius * 1.18, Math.sin(a) * radius * 1.18, 0);
    m.rotation.z = a - Math.PI / 2;
    group.add(m);
  }
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 2, radius * 0.1, radius * 0.1), mat);
    spoke.rotation.z = (i / 3) * Math.PI;
    group.add(spoke);
  }
  return group;
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x1b1622);
  scene.fog = new THREE.Fog(0x1b1622, 30, 90);
  scene.add(new THREE.HemisphereLight(0xfff1d0, 0x2a1f3a, 1.4));
  const sun = new THREE.DirectionalLight(0xffd9a0, 1.6);
  sun.position.set(8, 20, 10);
  scene.add(sun);

  const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.8 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc99a45, metalness: 0.5, roughness: 0.4 });
  for (const p of PLATFORMS) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), p === GOAL ? brass : wood);
    mesh.position.set(p.x, p.y - p.h / 2, p.z);
    scene.add(mesh);
  }

  const gears = [
    [gear(7, 20, 0x7a5c2e), -16, 4, -18, 0.15],
    [gear(4, 14, 0x9a7a3c), 14, 8, -26, -0.26],
    [gear(10, 26, 0x4d3b26), 4, 2, -48, 0.08],
  ].map(([g, x, y, z, speed]) => {
    g.position.set(x, y, z);
    scene.add(g);
    return { g, speed };
  });
  return (dt) => { for (const { g, speed } of gears) g.rotation.z += speed * dt; };
}

export function makeFigure(role) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: COLORS[role], roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.3, 4, 12), mat);
  body.position.y = 0.5;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), mat);
  head.position.y = 1.15;
  group.add(body, head);
  const eye = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const x of [-0.09, 0.09]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eye);
    e.position.set(x, 1.2, 0.22);
    group.add(e);
  }
  return group;
}
