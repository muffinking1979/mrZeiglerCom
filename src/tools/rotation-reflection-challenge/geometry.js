// Pure geometry + puzzle generation for the Rotation / Reflection Challenge.
// A triangle is an array of three points [{x, y}, {x, y}, {x, y}] whose
// order matches the vertex labels A, B, C.

export const GRID_MIN = -10;
export const GRID_MAX = 10;
export const LABELS = ['A', 'B', 'C'];

const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ---------- transformations ----------
// { kind: 'reflect', axis: 'x' | 'y' | 'y=x' | 'y=-x' }
// { kind: 'rotate', degrees: 90 | 180 | 270, dir: 'cw' | 'ccw' }   (always about the origin)

export const REFLECTIONS = ['x', 'y', 'y=x', 'y=-x'].map((axis) => ({ kind: 'reflect', axis }));
export const ROTATIONS = [
  { kind: 'rotate', degrees: 90, dir: 'cw' },
  { kind: 'rotate', degrees: 90, dir: 'ccw' },
  { kind: 'rotate', degrees: 180, dir: 'ccw' },
  { kind: 'rotate', degrees: 270, dir: 'cw' },
  { kind: 'rotate', degrees: 270, dir: 'ccw' },
];

export function reflectPoint(p, axis) {
  switch (axis) {
    case 'x':
      return { x: p.x, y: -p.y };
    case 'y':
      return { x: -p.x, y: p.y };
    case 'y=x':
      return { x: p.y, y: p.x };
    case 'y=-x':
      return { x: -p.y, y: -p.x };
    default:
      throw new Error(`Unknown axis ${axis}`);
  }
}

// Rotate p about the origin by `deg` degrees counterclockwise (negative = clockwise).
export function rotatePoint(p, deg) {
  const r = (deg * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  return { x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos };
}

export const signedAngle = (t) => (t.dir === 'cw' ? -t.degrees : t.degrees);

const snap = (p) => ({ x: Math.round(p.x), y: Math.round(p.y) });

export function applyTransform(tri, t) {
  if (t.kind === 'reflect') return tri.map((p) => reflectPoint(p, t.axis));
  return tri.map((p) => snap(rotatePoint(p, signedAngle(t))));
}

// Intermediate shape for animation, progress u in [0, 1].
export function interpolateTransform(tri, t, u) {
  if (t.kind === 'reflect') {
    // Points travel straight toward their mirror images: looks like a flip.
    return tri.map((p) => {
      const q = reflectPoint(p, t.axis);
      return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u };
    });
  }
  return tri.map((p) => rotatePoint(p, signedAngle(t) * u));
}

export function describeTransform(t) {
  if (t.kind === 'reflect') {
    const what = {
      x: 'the x-axis',
      y: 'the y-axis',
      'y=x': 'the line y = x',
      'y=-x': 'the line y = −x',
    }[t.axis];
    return `Reflect across ${what}`;
  }
  const amount = t.degrees === 180 ? '180°' : `${t.degrees}° ${t.dir === 'cw' ? 'clockwise' : 'counterclockwise'}`;
  return `Rotate ${amount} about the origin`;
}

// ---------- helpers ----------

export const inBounds = (tri, lo = GRID_MIN, hi = GRID_MAX) =>
  tri.every((p) => p.x >= lo && p.x <= hi && p.y >= lo && p.y <= hi);

const samePoint = (p, q) => Math.round(p.x) === Math.round(q.x) && Math.round(p.y) === Math.round(q.y);

// Same vertices with the same labels.
export const sameTriangle = (a, b) => a.every((p, i) => samePoint(p, b[i]));

// Same three positions, ignoring which label sits where.
export const sameVertexSet = (a, b) => a.every((p) => b.some((q) => samePoint(p, q)));

// Shift a triangle by whole units so it fits inside the grid.
export function clampIntoGrid(tri) {
  const xs = tri.map((p) => p.x);
  const ys = tri.map((p) => p.y);
  let dx = 0;
  let dy = 0;
  if (Math.min(...xs) < GRID_MIN) dx = GRID_MIN - Math.min(...xs);
  if (Math.max(...xs) > GRID_MAX) dx = GRID_MAX - Math.max(...xs);
  if (Math.min(...ys) < GRID_MIN) dy = GRID_MIN - Math.min(...ys);
  if (Math.max(...ys) > GRID_MAX) dy = GRID_MAX - Math.max(...ys);
  return tri.map((p) => ({ x: p.x + dx, y: p.y + dy }));
}

export const translate = (tri, dx, dy) => tri.map((p) => ({ x: p.x + dx, y: p.y + dy }));

export const clampCoord = (v) => Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(v)));

// ---------- puzzle generation ----------

const dist2 = (p, q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2;

function isScalene(tri) {
  const [a, b, c] = tri;
  const area2 = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));
  if (area2 < 6) return false; // degenerate or too skinny/small
  const s = [dist2(a, b), dist2(b, c), dist2(c, a)];
  return s[0] !== s[1] && s[1] !== s[2] && s[0] !== s[2];
}

function randomTriangle() {
  for (;;) {
    const a = { x: randInt(-8, 8), y: randInt(-8, 8) };
    const tri = [a, { x: a.x + randInt(-4, 4), y: a.y + randInt(-4, 4) }, { x: a.x + randInt(-4, 4), y: a.y + randInt(-4, 4) }];
    if (isScalene(tri) && inBounds(tri, -9, 9)) return tri;
  }
}

// category: 'reflections' | 'rotations'. `prev` avoids repeating the last transformation.
export function generatePuzzle(category, prev) {
  const pool = category === 'reflections' ? REFLECTIONS : ROTATIONS;
  const choices = prev ? pool.filter((t) => describeTransform(t) !== describeTransform(prev)) : pool;
  const transform = pick(choices);
  for (let attempt = 0; attempt < 5000; attempt++) {
    const original = randomTriangle();
    // Avoid triangles sitting on the mirror line / origin (image would overlap the original).
    const image = applyTransform(original, transform);
    const shared = image.filter((p) => original.some((q) => samePoint(p, q))).length;
    if (shared > 0) continue;
    if (original.some((p) => p.x === 0 && p.y === 0)) continue;
    return { original, transform, image };
  }
  throw new Error('Could not generate puzzle');
}
