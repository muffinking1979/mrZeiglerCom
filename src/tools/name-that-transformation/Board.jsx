import { GRID_MAX, GRID_MIN, LABELS, PRIMES, REFLECTIONS, ROTATIONS, stepPoint, stepTri } from './geometry.js';

const U = 30; // pixels per grid unit
const PAD = 1.2; // grid units of margin around the grid
const VIEW_MIN = (GRID_MIN - PAD) * U;
const VIEW_SIZE = (GRID_MAX - GRID_MIN + 2 * PAD) * U;

const sx = (x) => x * U;
const sy = (y) => -y * U;
const toPoints = (tri) => tri.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ');

export const COLORS = {
  original: '#f97316',
  target: '#9333ea',
  student: '#2563eb',
  answer: '#16a34a',
  guide: '#e11d48',
};
const LABEL_COLORS = {
  original: '#c2410c',
  target: '#7e22ce',
  student: '#1d4ed8',
  answer: '#15803d',
};

export const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

function centroid(tri) {
  return { x: (tri[0].x + tri[1].x + tri[2].x) / 3, y: (tri[0].y + tri[1].y + tri[2].y) / 3 };
}

function VertexLabels({ tri, color, suffix = '' }) {
  const c = centroid(tri);
  return tri.map((p, i) => {
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const len = Math.hypot(dx, dy) || 1;
    return (
      <text
        key={i}
        x={sx(p.x + (dx / len) * 0.7)}
        y={sy(p.y + (dy / len) * 0.7)}
        className="nt-vertex-label"
        fill={color}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {LABELS[i]}
        {suffix}
      </text>
    );
  });
}

function Triangle({ tri, color, fillOpacity = 0.35, dashed = false, strokeWidth = 2.5, opacity = 1 }) {
  return (
    <g opacity={opacity} pointerEvents="none">
      <polygon
        points={toPoints(tri)}
        fill={color}
        fillOpacity={fillOpacity}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={dashed ? '7 5' : undefined}
        strokeLinejoin="round"
      />
      {tri.map((p, i) => (
        <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={3.5} fill={color} />
      ))}
    </g>
  );
}

function GridLines() {
  const lines = [];
  for (let i = GRID_MIN; i <= GRID_MAX; i++) {
    const axis = i === 0;
    lines.push(
      <line key={`v${i}`} x1={sx(i)} y1={sy(GRID_MIN)} x2={sx(i)} y2={sy(GRID_MAX)} className={axis ? 'nt-axis' : 'nt-gridline'} />,
      <line key={`h${i}`} x1={sx(GRID_MIN)} y1={sy(i)} x2={sx(GRID_MAX)} y2={sy(i)} className={axis ? 'nt-axis' : 'nt-gridline'} />
    );
    if (i !== 0 && i % 2 === 0) {
      lines.push(
        <text key={`tx${i}`} x={sx(i)} y={sy(0) + 14} className="nt-tick" textAnchor="middle">
          {i}
        </text>,
        <text key={`ty${i}`} x={sx(0) - 6} y={sy(i) + 4} className="nt-tick" textAnchor="end">
          {i}
        </text>
      );
    }
  }
  const end = GRID_MAX + 0.7;
  return (
    <g pointerEvents="none">
      {lines}
      <line x1={sx(GRID_MIN - 0.7)} y1={0} x2={sx(end)} y2={0} className="nt-axis" markerEnd="url(#nt-arrow)" markerStart="url(#nt-arrow)" />
      <line x1={0} y1={sy(GRID_MIN - 0.7)} x2={0} y2={sy(end)} className="nt-axis" markerEnd="url(#nt-arrow)" markerStart="url(#nt-arrow)" />
      <text x={sx(end) - 4} y={-8} className="nt-axis-name" textAnchor="end">x</text>
      <text x={10} y={sy(end) + 12} className="nt-axis-name">y</text>
    </g>
  );
}

// The line of reflection, the center of rotation/dilation, and a label for the step being animated.
function Guide({ step }) {
  const ref = REFLECTIONS[step.kind];
  if (ref) {
    const { dir } = ref;
    const k = (GRID_MAX + 0.4) / Math.max(Math.abs(dir.x), Math.abs(dir.y));
    const a = { x: -dir.x * k, y: -dir.y * k };
    const b = { x: dir.x * k, y: dir.y * k };
    // Label just off the line, near its top (or right) end.
    const LABEL_AT = {
      rx: { x: 9, y: 0, dx: 0, dy: -10, anchor: 'end' },
      ry: { x: 0, y: 9, dx: 10, dy: 0, anchor: 'start' },
      ryx: { x: 9, y: 9, dx: -14, dy: 0, anchor: 'end' },
      rynx: { x: -9, y: 9, dx: 14, dy: 0, anchor: 'start' },
    };
    const l = LABEL_AT[step.kind];
    return (
      <g pointerEvents="none">
        <line x1={sx(a.x)} y1={sy(a.y)} x2={sx(b.x)} y2={sy(b.y)} className="nt-mirror" />
        <text x={sx(l.x) + l.dx} y={sy(l.y) + l.dy} className="nt-guide-label" textAnchor={l.anchor}>
          {ref.line}
        </text>
      </g>
    );
  }
  return (
    <g pointerEvents="none">
      {(ROTATIONS[step.kind] || step.kind === 'dil') && (
        <>
          <circle cx={0} cy={0} r={9} fill="#fff" fillOpacity={0.6} stroke={COLORS.guide} strokeWidth={3} />
          <circle cx={0} cy={0} r={3.5} fill={COLORS.guide} />
        </>
      )}
      {ROTATIONS[step.kind] && (
        <text x={12} y={22} className="nt-guide-label">
          {ROTATIONS[step.kind].deg}° ↺
        </text>
      )}
    </g>
  );
}

// The path each vertex has travelled so far in this step (an arc for rotations,
// a segment otherwise), plus rays from the origin for dilations.
function Traces({ from, step, u }) {
  if (u <= 0) return null;
  const N = 28;
  return (
    <g pointerEvents="none">
      {from.map((p, i) => {
        const pts = Array.from({ length: N + 1 }, (_, j) => stepPoint(p, step, (u * j) / N));
        const path = pts.map((q) => `${sx(q.x)},${sy(q.y)}`).join(' ');
        let ray = null;
        if (step.kind === 'dil') {
          const q = stepPoint(p, step, 1);
          const far = Math.hypot(q.x, q.y) > Math.hypot(p.x, p.y) ? q : p;
          const len = Math.hypot(far.x, far.y) || 1;
          const ext = { x: far.x + (far.x / len) * 0.8, y: far.y + (far.y / len) * 0.8 };
          ray = <line x1={0} y1={0} x2={sx(ext.x)} y2={sy(ext.y)} className="nt-radius" />;
        }
        return (
          <g key={i}>
            {ray}
            <polyline points={path} className="nt-trace" markerEnd={step.kind === 'tr' && u > 0.15 ? 'url(#nt-trace-arrow)' : undefined} />
          </g>
        );
      })}
    </g>
  );
}

/**
 * original, target: the puzzle's triangles. primes: how many primes the image's labels get.
 * play: { steps, shapes, who: 'student' | 'answer', step, u, wrong } or null.
 *   step < steps.length → that step is animating at progress u; step === steps.length → finished.
 * ghost: an extra dashed triangle to keep on screen (the student's last answer while the correct one plays).
 */
export default function Board({ original, target, primes, play, ghost }) {
  const n = play?.steps.length ?? 0;
  const done = play && play.step >= n;
  const color = play ? COLORS[play.who] : null;
  const labelColor = play ? LABEL_COLORS[play.who] : null;
  const cur = play && !done ? play.steps[play.step] : null;
  const e = cur ? ease(play.u) : 0;
  const moving = cur ? stepTri(play.shapes[play.step], cur, e) : null;
  const final = done ? play.shapes[n] : null;
  const finalMatches = final && final.every((p, i) => Math.abs(p.x - target[i].x) < 1e-6 && Math.abs(p.y - target[i].y) < 1e-6);

  return (
    <svg className="nt-board" viewBox={`${VIEW_MIN} ${VIEW_MIN} ${VIEW_SIZE} ${VIEW_SIZE}`} role="img" aria-label="Coordinate grid">
      <defs>
        <marker id="nt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#334155" />
        </marker>
        <marker id="nt-trace-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill={COLORS.guide} />
        </marker>
      </defs>
      <rect x={VIEW_MIN} y={VIEW_MIN} width={VIEW_SIZE} height={VIEW_SIZE} fill="#fff" />
      <GridLines />

      {cur && <Guide step={cur} />}

      <Triangle tri={target} color={COLORS.target} fillOpacity={0.3} />
      <VertexLabels tri={target} color={LABEL_COLORS.target} suffix={PRIMES[primes]} />

      <Triangle tri={original} color={COLORS.original} />
      <VertexLabels tri={original} color={LABEL_COLORS.original} />

      {ghost && <Triangle tri={ghost} color={COLORS.student} fillOpacity={0.08} dashed opacity={0.8} />}

      {play && (
        <g>
          {/* Where the triangle was after each finished step. */}
          {play.shapes.slice(1, done ? n : play.step + 1).map((t, i) => (
            <Triangle key={i} tri={t} color={color} fillOpacity={0.06} dashed strokeWidth={1.5} opacity={0.6} />
          ))}
          {cur && <Traces from={play.shapes[play.step]} step={cur} u={e} />}
          {moving && (
            <>
              <Triangle tri={moving} color={color} fillOpacity={0.4} />
              <VertexLabels tri={moving} color={labelColor} suffix={PRIMES[play.step + 1] ?? ''} />
            </>
          )}
          {final && (
            <>
              <Triangle tri={final} color={color} fillOpacity={play.wrong ? 0.12 : 0.4} dashed={play.wrong} />
              {!finalMatches && <VertexLabels tri={final} color={labelColor} suffix={PRIMES[n] ?? ''} />}
            </>
          )}
        </g>
      )}
    </svg>
  );
}
