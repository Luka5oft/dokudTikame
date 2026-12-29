export const R = 0.35;      // poloviční šířka postavy
export const H = 1.4;       // výška postavy
const SPEED = 5, JUMP = 8, GRAVITY = 22, DASH_SPEED = 16, DASH_TIME = 0.2, E = 1e-6;

const hits = (s, p) =>
  Math.abs(s.x - p.x) < p.w / 2 + R - E && Math.abs(s.z - p.z) < p.d / 2 + R - E &&
  s.y < p.y - E && s.y + H > p.y - p.h + E;

// Jeden krok; input = { x, z, jump, dash }, x a z ve světových souřadnicích.
export function step(s, input, platforms, dt) {
  if (input.dash && !s.dashUsed) {
    s.dash = DASH_TIME;
    s.dashUsed = true;
    s.dashX = Math.sin(s.ry);
    s.dashZ = Math.cos(s.ry);
  }
  const dashing = s.dash > 0;
  const vel = dashing
    ? { x: s.dashX * DASH_SPEED, z: s.dashZ * DASH_SPEED }
    : { x: input.x * SPEED, z: input.z * SPEED };
  for (const axis of ['x', 'z']) {
    const size = axis === 'x' ? 'w' : 'd';
    const move = vel[axis] * dt;
    s[axis] += move;
    for (const p of platforms) {
      if (move && hits(s, p)) s[axis] = p[axis] - Math.sign(move) * (p[size] / 2 + R);
    }
  }
  if (input.jump && s.ground) s.vy = JUMP;
  if (dashing) { s.dash -= dt; s.vy = 0; }
  else s.vy -= GRAVITY * dt;
  const before = s.y;
  s.y += s.vy * dt;
  s.ground = false;
  for (const p of platforms) {
    if (!hits(s, p)) continue;
    if (s.vy <= 0 && before >= p.y - 0.3) { s.y = p.y; s.ground = true; s.vy = 0; }
    else if (s.vy > 0 && before + H <= p.y - p.h + 0.3) { s.y = p.y - p.h - H; s.vy = 0; }
  }
  if (s.ground && !(s.dash > 0)) s.dashUsed = false;
}
