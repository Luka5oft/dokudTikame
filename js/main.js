import * as THREE from 'three';
import { connect, ONLINE } from './net.js';
import { buildWorld, makeFigure, PLATFORMS, GOAL } from './world.js';
import { step } from './physics.js';

const $ = (id) => document.getElementById(id);
const NAMES = { kotva: 'Kotva', jiskra: 'Jiskra' };
$('mode').textContent = ONLINE ? '' : 'Zkušební režim: otevři hru ve dvou oknech vedle sebe.';
$('room').value = new URLSearchParams(location.search).get('mistnost') || '';

$('lobby').addEventListener('submit', async (e) => {
  e.preventDefault();
  const room = $('room').value.trim().toLowerCase();
  if (!room) return;
  const role = new FormData(e.target).get('role');
  const button = e.target.querySelector('button');
  button.disabled = true;
  try {
    await start(room, role);
  } catch (err) {
    console.error(err);
    $('mode').textContent = 'Nepodařilo se spustit: ' + err.message;
    button.disabled = false;
  }
});

async function start(room, role) {
  const id = crypto.randomUUID();
  let peer = null; // { id, role, target, figure, seen }
  let scene;

  const net = await connect(room, (m) => {
    if (!scene || (peer && peer.id !== m.id)) return; // třetí hráč se ignoruje
    if (!peer || peer.role !== m.role) {
      if (peer) scene.remove(peer.figure);
      peer = { id: m.id, role: m.role, figure: makeFigure(m.role === 'jiskra' ? 'jiskra' : 'kotva') };
      peer.figure.position.set(m.x, m.y, m.z);
      scene.add(peer.figure);
    }
    peer.target = m;
    peer.seen = performance.now();
  });

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  document.body.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  const animateWorld = buildWorld(scene);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  const spawn = { x: role === 'kotva' ? -1.5 : 1.5, y: 0, z: 2, vy: 0, ground: true };
  const me = { ...spawn, ry: Math.PI };
  const figure = makeFigure(role);
  scene.add(figure);

  const keys = new Set();
  addEventListener('keydown', (ev) => { keys.add(ev.code); if (ev.code === 'Space') ev.preventDefault(); });
  addEventListener('keyup', (ev) => keys.delete(ev.code));
  addEventListener('blur', () => keys.clear());
  let yaw = 0, pitch = 0.4, drag = false;
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (ev) => { drag = true; canvas.setPointerCapture(ev.pointerId); });
  canvas.addEventListener('pointerup', () => { drag = false; });
  canvas.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    yaw -= ev.movementX * 0.005;
    pitch = Math.min(1.2, Math.max(0.1, pitch + ev.movementY * 0.004));
  });

  const axis = (plus, minus) => (keys.has(plus) ? 1 : 0) - (keys.has(minus) ? 1 : 0);
  function update(dt) {
    const f = axis('KeyW', 'KeyS'), r = axis('KeyD', 'KeyA');
    const len = Math.hypot(f, r) || 1;
    const input = {
      x: (-Math.sin(yaw) * f + Math.cos(yaw) * r) / len,
      z: (-Math.cos(yaw) * f - Math.sin(yaw) * r) / len,
      jump: keys.has('Space'),
    };
    if (input.x || input.z) me.ry = Math.atan2(input.x, input.z);
    step(me, input, PLATFORMS, dt);
    if (me.y < -15) Object.assign(me, spawn);
  }

  // 15 zpráv za sekundu se vejde do limitu Supabase Free
  setInterval(() => net.send({ id, role, x: me.x, y: me.y, z: me.z, ry: me.ry }), 66);

  const onGoal = (p) => Math.abs(p.x - GOAL.x) < GOAL.w / 2 && Math.abs(p.z - GOAL.z) < GOAL.d / 2 &&
    Math.abs(p.y - GOAL.y) < 0.1;

  $('lobby').hidden = true;
  $('hud').hidden = false;
  document.activeElement.blur();

  const DT = 1 / 60;
  let last = performance.now(), acc = 0;
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const frame = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (acc += frame; acc >= DT; acc -= DT) update(DT);
    animateWorld(frame);

    figure.position.set(me.x, me.y, me.z);
    figure.rotation.y = me.ry;
    if (peer && now - peer.seen > 3000) { scene.remove(peer.figure); peer = null; }
    if (peer) {
      const t = peer.target, k = 1 - Math.exp(-12 * frame);
      peer.figure.position.lerp(new THREE.Vector3(t.x, t.y, t.z), k);
      peer.figure.rotation.y = t.ry;
    }

    $('status').textContent = `Místnost ${room} · ${NAMES[role]} · ` + (!peer ? 'čeká se na druhého'
      : peer.role === role ? 'oba máte stejnou postavu, jeden obnovte stránku' : 'jste oba');
    $('win').hidden = !(peer && peer.role !== role && onGoal(me) && onGoal(peer.target));

    camera.position.set(
      me.x + Math.sin(yaw) * Math.cos(pitch) * 8,
      me.y + 1 + Math.sin(pitch) * 8,
      me.z + Math.cos(yaw) * Math.cos(pitch) * 8);
    camera.lookAt(me.x, me.y + 1, me.z);
    renderer.render(scene, camera);
  });
}
