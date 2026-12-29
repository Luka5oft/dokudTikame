import * as THREE from 'three';
import { connect, ONLINE } from './net.js';
import { buildWorld, makeFigure } from './world.js';
import * as L from './level.js';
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
  // stav mechanismů: čas a zmražení plošiny řídí Kotva, most spouští Jiskra
  const world = { t: 0, frozen: 0, pause: 0, bridge: false };

  const net = await connect(room, (m) => {
    if (!scene || (peer && peer.id !== m.id)) return; // třetí hráč se ignoruje
    if (!peer || peer.role !== m.role) {
      if (peer) scene.remove(peer.figure);
      peer = { id: m.id, role: m.role, figure: makeFigure(m.role === 'jiskra' ? 'jiskra' : 'kotva') };
      peer.figure.position.set(m.x, m.y, m.z);
      scene.add(peer.figure);
    }
    peer.target = m;
    if (m.bridge) world.bridge = true;
    if (role !== 'kotva' && m.role === 'kotva') { world.t = m.t; world.frozen = m.frozen; }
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
  let respawn = spawn, doorOpen = false, ability = false;
  const figure = makeFigure(role);
  scene.add(figure);

  const keys = new Set();
  addEventListener('keydown', (ev) => { keys.add(ev.code); if (!ev.repeat && (ev.code === 'KeyE' || ev.code.startsWith('Shift'))) ability = true; if (ev.code === 'Space') ev.preventDefault(); });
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

    world.frozen = Math.max(0, world.frozen - dt);
    world.pause = world.frozen > 0 ? L.FREEZE_PAUSE : Math.max(0, world.pause - dt);
    if (world.frozen === 0) world.t += dt;
    const stone = { ...L.STONE, x: L.stoneX(world.t) };

    if (ability && role === 'kotva' && world.pause === 0 &&
        Math.hypot(me.x - L.STONE.x, me.z - L.STONE.z) < L.FREEZE_RANGE) world.frozen = L.FREEZE_TIME;
    input.dash = ability && role === 'jiskra';
    ability = false;

    // dveře se nezavřou, dokud v nich někdo stojí
    const players = peer ? [me, peer.target] : [me];
    doorOpen = players.some(L.onPlate) ||
      (doorOpen && players.some((p) => Math.abs(p.z - L.DOOR.z) < L.DOOR.d / 2 + 0.4));

    const solids = [...L.PLATFORMS, stone];
    if (world.bridge) solids.push(L.BRIDGE);
    if (!doorOpen) solids.push(L.DOOR);
    step(me, input, solids, dt);

    if (me.dash > 0 && Math.hypot(me.x - L.WHEEL.x, me.z - L.WHEEL.z) < 1.3) world.bridge = true;
    const reached = L.CHECKPOINTS.find((c) => L.over(me, c));
    if (reached) respawn = { x: reached.x, y: reached.y, z: reached.z + 1 };
    if (me.y < -15) Object.assign(me, respawn, { vy: 0, dash: 0 });
    return stone.x;
  }

  // 15 zpráv za sekundu se vejde do limitu Supabase Free
  setInterval(() => net.send({ id, role, x: me.x, y: me.y, z: me.z, ry: me.ry,
    t: world.t, frozen: world.frozen, bridge: world.bridge }), 66);

  $('lobby').hidden = true;
  $('hud').hidden = false;
  $('help').textContent = 'WASD chůze · mezerník skok · tažení myší otáčí kameru · ' + (role === 'kotva'
    ? 'E zastaví kmitající plošinu' : 'E nebo Shift: výpad vpřed');
  $('win').textContent = 'Prošli jste spolu. Hodiny tikají o kus hlasitěji.';
  document.activeElement.blur();

  const DT = 1 / 60;
  let last = performance.now(), acc = 0, stoneX = L.stoneX(0);
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const frame = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (acc += frame; acc >= DT; acc -= DT) stoneX = update(DT);
    animateWorld(frame, { stoneX, bridge: world.bridge, doorOpen });

    figure.position.set(me.x, me.y, me.z);
    figure.rotation.y = me.ry;
    if (peer && now - peer.seen > 3000) { scene.remove(peer.figure); peer = null; }
    if (peer) {
      const t = peer.target, k = 1 - Math.exp(-12 * frame);
      peer.figure.position.lerp(new THREE.Vector3(t.x, t.y, t.z), k);
      peer.figure.rotation.y = t.ry;
    }

    $('status').textContent = `Místnost ${room} · ${NAMES[role]} · ` + (!peer ? 'čeká se na druhého'
      : peer.role === role ? 'oba máte stejnou postavu, jeden obnovte stránku' : 'jste oba') + (role !== 'kotva' ? '' : world.frozen > 0 ? ` · zastaveno ${Math.ceil(world.frozen)} s`
      : world.pause > 0 ? ' · schopnost se nabíjí' : '');
    $('win').hidden = !(peer && peer.role !== role && me.z < L.FINISH_Z && peer.target.z < L.FINISH_Z);

    camera.position.set(
      me.x + Math.sin(yaw) * Math.cos(pitch) * 8,
      me.y + 1 + Math.sin(pitch) * 8,
      me.z + Math.cos(yaw) * Math.cos(pitch) * 8);
    camera.lookAt(me.x, me.y + 1, me.z);
    renderer.render(scene, camera);
  });
}
