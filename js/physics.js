export const R = 0.35;      // poloviční šířka postavy
export const H = 1.4;       // výška postavy
const SPEED = 5, JUMP = 8, GRAVITY = 22;

const hits = (s, p) =>
  Math.abs(s.x - p.x) < p.w / 2 + R && Math.abs(s.z - p.z) < p.d / 2 + R &&
  s.y < p.y && s.y + H > p.y - p.h;

// Jeden krok; input = { x, z, jump }, x a z ve světových souřadnicích.
export function step(s, input, platforms, dt) {
  for (const axis of ['x', 'z']) {
    const size = axis === 'x' ? 'w' : 'd';
    const move = input[axis] * SPEED * dt;
    s[axis] += move;
    for (const p of platforms) {
      if (move && hits(s, p)) s[axis] = p[axis] - Math.sign(move) * (p[size] / 2 + R);
    }
  }
  if (input.jump && s.ground) s.vy = JUMP;
  s.vy -= GRAVITY * dt;
  s.y += s.vy * dt;
  s.ground = false;
  for (const p of platforms) {
    if (!hits(s, p)) continue;
    if (s.vy <= 0) { s.y = p.y; s.ground = true; }
    else s.y = p.y - p.h - H;
    s.vy = 0;
  }
}
