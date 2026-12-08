// Pure geometry + puzzle generation for Name That Transformation.
// A triangle is an array of three points [{x, y}, {x, y}, {x, y}] whose order
// matches the vertex labels A, B, C.
//
// A step is one transformation:
//   { kind: 'rx' | 'ry' | 'ryx' | 'rynx' }      reflection across a line through the origin
//   { kind: 'r90' | 'r180' | 'r270' }           counterclockwise rotation about the origin
//   { kind: 'dil', num, den }                   dilation from the origin, scale factor num/den
//   { kind: 'tr', dx, dy }                      translation (x, y) → (x + dx, y + dy)

export const GRID_MIN = -10;
export const GRID_MAX = 10;
export const LABELS = ['A', 'B', 'C'];
export const PRIMES = ['', '′', '″', '‴'];

const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const REFLECTIONS = {
  rx: { name: 'the x-axis', line: 'x-axis', dir: { x: 1, y: 0 }, map: (p) => ({ x: p.x, y: -p.y }) },
  ry: { name: 'the y-axis', line: 'y-axis', dir: { x: 0, y: 1 }, map: (p) => ({ x: -p.x, y: p.y }) },
  ryx: { name: 'y = x', line: 'y = x', dir: { x: 1, y: 1 }, map: (p) => ({ x: p.y, y: p.x }) },
  rynx: { name: 'y = −x', line: 'y = −x', dir: { x: 1, y: -1 }, map: (p) => ({ x: -p.y, y: -p.x }) },
};

export const ROTATIONS = {
  r90: { deg: 90, map: (p) => ({ x: -p.y, y: p.x }) },
  r180: { deg: 180, map: (p) => ({ x: -p.x, y: -p.y }) },
  r270: { deg: 270, map: (p) => ({ x: p.y, y: -p.x }) },
};

// Scale factors offered in the bank (more than the puzzles use, so the menu doesn't give it away).
export const SCALE_CHOICES = [
  [1, 4],
  [1, 3],
  [1, 2],
  [2, 3],
  [3, 2],
  [2, 1],
  [3, 1],
  [4, 1],
];
const PUZZLE_SCALES = [
  [2, 1],
  [3, 1],
  [1, 2],
  [1, 3],
  [3, 2],
];
const ISO_KINDS = ['rx', 'ry', 'ryx', 'rynx', 'r90', 'r180', 'r270'];

export const scaleText = (num, den) => (den === 1 ? `${num}` : `${num}/${den}`);

// "x + 3", "y − 2", or just "x".
const term = (v, d) => (d === 0 ? v : d > 0 ? `${v} + ${d}` : `${v} − ${-d}`);
export const ruleText = (dx, dy) => `(x, y) → (${term('x', dx)}, ${term('y', dy)})`;

export function stepKey(s) {
  if (s.kind === 'dil') return `dil${s.num}/${s.den}`;
  if (s.kind === 'tr') return `tr${s.dx},${s.dy}`;
  return s.kind;
}

// Where p is after the step, at progress u (0 = start, 1 = done).
export function stepPoint(p, s, u = 1) {
  if (REFLECTIONS[s.kind]) {
    const q = REFLECTIONS[s.kind].map(p);
    return u >= 1 ? q : { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u };
  }
  if (ROTATIONS[s.kind]) {
    if (u >= 1) return ROTATIONS[s.kind].map(p);
    const a = (ROTATIONS[s.kind].deg * u * Math.PI) / 180;
    return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) };
  }
  if (s.kind === 'dil') {
    if (u >= 1) return { x: (p.x * s.num) / s.den, y: (p.y * s.num) / s.den };
    const f = 1 + (s.num / s.den - 1) * u;
    return { x: p.x * f, y: p.y * f };
  }
  return { x: p.x + s.dx * u, y: p.y + s.dy * u };
}

export const stepTri = (tri, s, u = 1) => tri.map((p) => stepPoint(p, s, u));

// [original, after step 1, after step 2, ...]
export function runSteps(tri, steps) {
  const out = [tri];
  for (const s of steps) out.push(stepTri(out[out.length - 1], s));
  return out;
}

const EPS = 1e-6;
export const samePoint = (p, q) => Math.abs(p.x - q.x) < EPS && Math.abs(p.y - q.y) < EPS;
// Same vertices with the same labels.
export const sameTriangle = (a, b) => a.every((p, i) => samePoint(p, b[i]));
// Same three positions, ignoring which label sits where.
export const sameVertexSet = (a, b) => a.every((p) => b.some((q) => samePoint(p, q)));

// ---------- puzzle generation ----------

const dist2 = (p, q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
const area2 = ([a, b, c]) => Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));
const isWhole = (v) => Math.abs(v - Math.round(v)) < EPS;
const inBounds = (tri, lim) => tri.every((p) => Math.abs(p.x) <= lim && Math.abs(p.y) <= lim);

function isScalene([a, b, c]) {
  const s = [dist2(a, b), dist2(b, c), dist2(c, a)];
  return s[0] !== s[1] && s[1] !== s[2] && s[0] !== s[2];
}

// Kinds of step a puzzle uses. Each kind appears at most once so that the
// answer really needs that many steps (an isometry, a dilation and a
// translation can't stand in for one another).
function categoriesFor(n) {
  if (n === 1) {
    const r = Math.random();
    return [r < 0.6 ? 'iso' : r < 0.8 ? 'dil' : 'tr'];
  }
  return shuffle(['iso', 'dil', 'tr']).slice(0, n);
}

function tryCategories(cats) {
  const dilAt = cats.indexOf('dil');
  for (let attempt = 0; attempt < 500; attempt++) {
    const [num, den] = pick(PUZZLE_SCALES);
    const g = dilAt >= 0 ? den : 1; // coordinates going into the dilation must be multiples of den
    const steps = cats.map((c, i) => {
      if (c === 'iso') return { kind: pick(ISO_KINDS) };
      if (c === 'dil') return { kind: 'dil', num, den };
      const m = dilAt > i ? g : 1;
      const r = Math.floor(8 / m);
      let dx;
      let dy;
      do {
        dx = randInt(-r, r) * m;
        dy = randInt(-r, r) * m;
      } while (Math.abs(dx) + Math.abs(dy) < 3);
      return { kind: 'tr', dx, dy };
    });

    const lim = Math.floor(9 / g);
    const original = Array.from({ length: 3 }, () => ({ x: randInt(-lim, lim) * g, y: randInt(-lim, lim) * g }));
    if (!isScalene(original)) continue;
    const a0 = area2(original);
    if (a0 < 8 || a0 > 110) continue;

    const shapes = runSteps(original, steps);
    if (!shapes.every((t) => t.every((p) => isWhole(p.x) && isWhole(p.y)))) continue;
    const clean = shapes.map((t) => t.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })));
    if (!clean.every((t) => inBounds(t, GRID_MAX))) continue;
    const target = clean[clean.length - 1];
    if (!inBounds(original, 9) || !inBounds(target, 9)) continue;
    const a1 = area2(target);
    if (a1 < 6 || a1 > 130) continue;
    // The image should sit clearly apart from the original.
    if (target.filter((p) => original.some((q) => samePoint(p, q))).length > 1) continue;

    return { original, steps, target, key: steps.map(stepKey).join('|') };
  }
  return null;
}

// n: number of transformations (1, 2, or 3). `prevKey` avoids repeating the last puzzle's steps.
export function generatePuzzle(n, prevKey) {
  for (let tries = 0; tries < 200; tries++) {
    const p = tryCategories(categoriesFor(n));
    if (p && p.key !== prevKey) return p;
  }
  throw new Error('Could not generate puzzle');
}
