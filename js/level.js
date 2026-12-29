// x, z = střed, y = horní plocha, w/h/d = rozměry
export const PLATFORMS = [
  { x: 0, y: 0, z: 0, w: 12, h: 1, d: 12 },
  { x: 0, y: 0, z: -10, w: 4, h: 1, d: 4 },
  { x: 4, y: 1, z: -15, w: 3, h: 1, d: 3 },
  { x: 0, y: 2, z: -20, w: 3, h: 1, d: 3 },
  { x: -5, y: 3, z: -23, w: 3, h: 1, d: 3 },
  { x: -5, y: 4, z: -31, w: 8, h: 1, d: 8 },   // před mostem (hrana z = -35)
  { x: -5, y: 4, z: -44, w: 8, h: 1, d: 6 },   // ostrov s kolem (mezera 6 m)
  { x: -5, y: 4, z: -66, w: 8, h: 1, d: 18 },  // poslední ostrov (mezera 10 m)
];
export const BRIDGE = { x: -5, y: 4, z: -38, w: 2, h: 0.4, d: 6 };
export const WHEEL = { x: -5, y: 4, z: -46 };
export const STONE = { x: -5, y: 4, z: -52, w: 3, h: 0.6, d: 3 };
export const DOOR = { x: -5, y: 8, z: -66, w: 16, h: 4, d: 0.6 };
export const PLATES = [{ x: -7.5, y: 4, z: -62 }, { x: -2.5, y: 4, z: -70 }];
export const FINISH_Z = -72;

export const stoneX = (t) => STONE.x + 8 * Math.sin(1.1 * t);
export const FREEZE_TIME = 5, FREEZE_PAUSE = 2, FREEZE_RANGE = 22;

export const CHECKPOINTS = [PLATFORMS[5], PLATFORMS[6], { x: -5, y: 4, z: -60, w: 8, d: 6 }];
export const over = (s, p) =>
  Math.abs(s.x - p.x) < p.w / 2 && Math.abs(s.z - p.z) < p.d / 2 && Math.abs(s.y - p.y) < 0.1;
export const onPlate = (s) => PLATES.some((p) => over(s, { ...p, w: 1.6, d: 1.6 }));
