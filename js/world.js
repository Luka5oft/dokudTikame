import * as THREE from 'three';
import { PLATFORMS, BRIDGE, WHEEL, STONE, DOOR, PLATES, FINISH_Z } from './level.js';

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
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), wood);
    mesh.position.set(p.x, p.y - p.h / 2, p.z);
    scene.add(mesh);
  }

  const box = (p, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), material);
    mesh.position.set(p.x, p.y - p.h / 2, p.z);
    scene.add(mesh);
    return mesh;
  };
  const kotva = new THREE.MeshStandardMaterial({ color: COLORS.kotva, metalness: 0.4, roughness: 0.5 });
  const bridge = box(BRIDGE, brass);
  const stone = box(STONE, kotva);
  const door = box(DOOR, new THREE.MeshStandardMaterial({ color: 0x5b4327, metalness: 0.4, roughness: 0.6 }));

  // kolejnice kmitající plošiny a značka, kde ji zastavit
  box({ x: STONE.x, y: STONE.y - STONE.h, z: STONE.z, w: 19, h: 0.12, d: 0.12 }, brass);
  const mark = new THREE.Mesh(new THREE.BoxGeometry(STONE.w, 0.02, STONE.d),
    new THREE.MeshBasicMaterial({ color: COLORS.kotva, wireframe: true }));
  mark.position.set(STONE.x, STONE.y, STONE.z);
  scene.add(mark);

  const wheel = gear(0.8, 10, COLORS.jiskra);
  wheel.position.set(WHEEL.x, WHEEL.y + 1, WHEEL.z);
  scene.add(wheel);

  for (const p of PLATES) box({ x: p.x, y: p.y + 0.05, z: p.z, w: 1.6, h: 0.05, d: 1.6 }, brass);
  box({ x: -5, y: 4.03, z: FINISH_Z, w: 8, h: 0.03, d: 0.4 }, new THREE.MeshBasicMaterial({ color: 0xe0b354 }));

  const gears = [
    [gear(7, 20, 0x7a5c2e), -20, 4, -18, 0.15],
    [gear(4, 14, 0x9a7a3c), 14, 8, -40, -0.26],
    [gear(10, 26, 0x4d3b26), -5, 2, -92, 0.08],
  ].map(([g, x, y, z, speed]) => {
    g.position.set(x, y, z);
    scene.add(g);
    return { g, speed };
  });

  // state = { stoneX, bridge, doorOpen }
  return (dt, state) => {
    for (const { g, speed } of gears) g.rotation.z += speed * dt;
    stone.position.x = state.stoneX;
    bridge.visible = state.bridge;
    door.visible = !state.doorOpen;
    if (state.bridge) wheel.rotation.z += 3 * dt;
  };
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
