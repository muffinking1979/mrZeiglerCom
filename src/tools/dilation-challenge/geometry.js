// Pure geometry + puzzle generation for the Dilation Challenge.
// A triangle is an array of three points [{x, y}, {x, y}, {x, y}] whose
// order matches the vertex labels A, B, C.
//
// A dilation is { center: {x, y}, num, den } with scale factor k = num / den
// (always in lowest terms). Puzzles are built so that every original AND image
// coordinate is a whole number: each vertex is center + den·m, and its image is
// center + num·m, for some whole-number vector m.

export const GRID_MIN = -10;
export const GRID_MAX = 10;
export const LABELS = ['A', 'B', 'C'];

const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Scale factors as [numerator, denominator], lowest terms.
export const SCALE_FACTORS = [
  [2, 1],
  [3, 1],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [3, 4],
  [3, 2],
  [5, 2],
];

export const scaleValue = (t) => t.num / t.den;

// Image of p under the dilation, at partial progress u (0 = original, 1 = image).
export function dilatePoint(p, t, u = 1) {
  const s = 1 + (scaleValue(t) - 1) * u;
  return { x: t.center.x + (p.x - t.center.x) * s, y: t.center.y + (p.y - t.center.y) * s };
}

const snap = (p) => ({ x: Math.round(p.x), y: Math.round(p.y) });

export const applyTransform = (tri, t) => tri.map((p) => snap(dilatePoint(p, t)));

export const interpolateTransform = (tri, t, u) => tri.map((p) => dilatePoint(p, t, u));

export const isOrigin = (p) => p.x === 0 && p.y === 0;

// Plain-text scale factor: "2", "1/2", "3/2".
export const scaleText = (t) => (t.den === 1 ? `${t.num}` : `${t.num}/${t.den}`);

export const transformKey = (t) => `${t.num}/${t.den}@${t.center.x},${t.center.y}`;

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
const area2 = ([a, b, c]) => Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));

const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

// Point inside the triangle or on its boundary.
function insideOrOn(p, [a, b, c]) {
  const d1 = cross(a, b, p);
  const d2 = cross(b, c, p);
  const d3 = cross(c, a, p);
  const neg = d1 < 0 || d2 < 0 || d3 < 0;
  const pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

function isScalene(tri) {
  const [a, b, c] = tri;
  const s = [dist2(a, b), dist2(b, c), dist2(c, a)];
  return s[0] !== s[1] && s[1] !== s[2] && s[0] !== s[2];
}

// category: 'origin' | 'point'. `prev` avoids repeating the last scale factor.
export function generatePuzzle(category, prev) {
  const choices = prev ? SCALE_FACTORS.filter(([n, d]) => n !== prev.num || d !== prev.den) : SCALE_FACTORS;
  for (let tries = 0; tries < 40; tries++) {
    const [num, den] = pick(choices);
    const puzzle = tryScale(category, num, den);
    if (puzzle) return puzzle;
  }
  throw new Error('Could not generate puzzle');
}

function tryScale(category, num, den) {
  for (let attempt = 0; attempt < 2000; attempt++) {
    let center = { x: 0, y: 0 };
    if (category === 'point') {
      center = { x: randInt(-6, 6), y: randInt(-6, 6) };
      if (center.x === 0 || center.y === 0) continue; // keep it clearly off the axes
    }

    const big = Math.max(num, den);
    const r = Math.max(1, Math.floor(18 / big));
    const m = Array.from({ length: 3 }, () => ({ x: randInt(-r, r), y: randInt(-r, r) }));
    if (m.some(isOrigin)) continue; // a vertex on the center wouldn't move
    if (!isScalene(m) || area2(m) < 2) continue;

    const original = m.map((v) => ({ x: center.x + den * v.x, y: center.y + den * v.y }));
    const image = m.map((v) => ({ x: center.x + num * v.x, y: center.y + num * v.y }));
    if (!inBounds(original, -9, 9) || !inBounds(image, -9, 9)) continue;

    // Keep both triangles a readable size.
    const small = Math.min(area2(original), area2(image));
    const large = Math.max(area2(original), area2(image));
    if (small < 3 || large < 12) continue;

    // Keep the center outside the triangle so the image doesn't sit on top of the original.
    if (insideOrOn(center, original)) continue;

    // Don't let an image vertex land on an original vertex (confusing labels).
    if (image.some((p) => original.some((q) => samePoint(p, q)))) continue;

    return { original, transform: { center, num, den }, image };
  }
  return null;
}
