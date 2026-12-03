import { useEffect, useRef, useState } from 'react';
import {
  GRID_MAX,
  GRID_MIN,
  LABELS,
  clampCoord,
  clampIntoGrid,
  interpolateTransform,
  reflectPoint,
  signedAngle,
  translate,
} from './geometry.js';

const U = 30; // pixels per grid unit
const PAD = 1.2; // grid units of margin around the grid
const VIEW_MIN = (GRID_MIN - PAD) * U;
const VIEW_SIZE = (GRID_MAX - GRID_MIN + 2 * PAD) * U;

const sx = (x) => x * U;
const sy = (y) => -y * U;
const toPoints = (tri) => tri.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ');

export const COLORS = {
  original: '#f97316',
  copy: '#2563eb',
  answer: '#9333ea',
  guide: '#e11d48',
};

function centroid(tri) {
  return { x: (tri[0].x + tri[1].x + tri[2].x) / 3, y: (tri[0].y + tri[1].y + tri[2].y) / 3 };
}

function VertexLabels({ tri, color, suffix = '' }) {
  const c = centroid(tri);
  return tri.map((p, i) => {
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const len = Math.hypot(dx, dy) || 1;
    const lx = p.x + (dx / len) * 0.65;
    const ly = p.y + (dy / len) * 0.65;
    return (
      <text
        key={i}
        x={sx(lx)}
        y={sy(ly)}
        className="rr-vertex-label"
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

function Triangle({ tri, color, fillOpacity = 0.35, dashed = false, strokeWidth = 2.5, className, dots = true, ...rest }) {
  return (
    <g className={className} {...rest}>
      <polygon
        points={toPoints(tri)}
        fill={color}
        fillOpacity={fillOpacity}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={dashed ? '7 5' : undefined}
        strokeLinejoin="round"
      />
      {dots && tri.map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={3.5} fill={color} pointerEvents="none" />)}
    </g>
  );
}

function GridLines() {
  const lines = [];
  for (let i = GRID_MIN; i <= GRID_MAX; i++) {
    const axis = i === 0;
    lines.push(
      <line key={`v${i}`} x1={sx(i)} y1={sy(GRID_MIN)} x2={sx(i)} y2={sy(GRID_MAX)} className={axis ? 'rr-axis' : 'rr-gridline'} />,
      <line key={`h${i}`} x1={sx(GRID_MIN)} y1={sy(i)} x2={sx(GRID_MAX)} y2={sy(i)} className={axis ? 'rr-axis' : 'rr-gridline'} />
    );
    if (i !== 0 && i % 2 === 0) {
      lines.push(
        <text key={`tx${i}`} x={sx(i)} y={sy(0) + 14} className="rr-tick" textAnchor="middle">
          {i}
        </text>,
        <text key={`ty${i}`} x={sx(0) - 6} y={sy(i) + 4} className="rr-tick" textAnchor="end">
          {i}
        </text>
      );
    }
  }
  const end = GRID_MAX + 0.7;
  return (
    <g pointerEvents="none">
      {lines}
      <line x1={sx(GRID_MIN - 0.7)} y1={0} x2={sx(end)} y2={0} className="rr-axis" markerEnd="url(#rr-arrow)" markerStart="url(#rr-arrow)" />
      <line x1={0} y1={sy(GRID_MIN - 0.7)} x2={0} y2={sy(end)} className="rr-axis" markerEnd="url(#rr-arrow)" markerStart="url(#rr-arrow)" />
      <text x={sx(end) - 4} y={-8} className="rr-axis-name" textAnchor="end">x</text>
      <text x={10} y={sy(end) + 12} className="rr-axis-name">y</text>
    </g>
  );
}

// Mirror line (reflections) or origin pivot (rotations).
function Guide({ t }) {
  if (t.kind === 'reflect') {
    const a = GRID_MIN - 0.5;
    const b = GRID_MAX + 0.5;
    const seg = {
      x: [a, 0, b, 0],
      y: [0, a, 0, b],
      'y=x': [a, a, b, b],
      'y=-x': [a, -a, b, -b],
    }[t.axis];
    return (
      <line
        x1={sx(seg[0])}
        y1={sy(seg[1])}
        x2={sx(seg[2])}
        y2={sy(seg[3])}
        stroke={COLORS.guide}
        strokeWidth={3}
        strokeDasharray="10 6"
        pointerEvents="none"
      />
    );
  }
  return (
    <g pointerEvents="none">
      <circle cx={0} cy={0} r={9} fill="none" stroke={COLORS.guide} strokeWidth={3} />
      <circle cx={0} cy={0} r={3.5} fill={COLORS.guide} />
    </g>
  );
}

// Paths each vertex travels: arcs about the origin, or straight segments across the mirror.
function Traces({ from, t, u }) {
  if (u <= 0) return null;
  if (t.kind === 'reflect') {
    return (
      <g pointerEvents="none">
        {from.map((p, i) => {
          const q = reflectPoint(p, t.axis);
          return (
            <line
              key={i}
              x1={sx(p.x)}
              y1={sy(p.y)}
              x2={sx(p.x + (q.x - p.x) * u)}
              y2={sy(p.y + (q.y - p.y) * u)}
              className="rr-trace"
            />
          );
        })}
      </g>
    );
  }
  const ang = signedAngle(t) * u;
  const rad = (ang * Math.PI) / 180;
  return (
    <g pointerEvents="none">
      {from.map((p, i) => {
        const r = Math.hypot(p.x, p.y) * U;
        const q = { x: p.x * Math.cos(rad) - p.y * Math.sin(rad), y: p.x * Math.sin(rad) + p.y * Math.cos(rad) };
        const large = Math.abs(ang) > 180 ? 1 : 0;
        // Screen y is flipped, so a counterclockwise (math) turn is sweep-flag 0.
        const sweep = ang > 0 ? 0 : 1;
        return (
          <g key={i}>
            <line x1={0} y1={0} x2={sx(q.x)} y2={sy(q.y)} className="rr-radius" />
            <path d={`M${sx(p.x)},${sy(p.y)} A${r},${r} 0 ${large} ${sweep} ${sx(q.x)},${sy(q.y)}`} className="rr-trace" fill="none" />
          </g>
        );
      })}
    </g>
  );
}

const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

/**
 * mode: 'placing' | 'animating' | 'result'
 * u: animation progress (0..1) while animating
 */
export default function Board({ puzzle, copy, onCopyChange, mode, u }) {
  const svgRef = useRef(null);
  // drag: { type: 'shape', base, start, delta, isNew } | { type: 'vertex', index, base, pos }
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const interactive = mode === 'placing';

  const toMath = (e) => {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x / U, y: -p.y / U };
  };

  // Drag handling on window so the pointer can leave the shape.
  useEffect(() => {
    if (!drag) return undefined;
    const move = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const m = toMath(e);
      const next =
        d.type === 'vertex'
          ? { ...d, pos: { x: clampCoord(m.x), y: clampCoord(m.y) } }
          : { ...d, delta: { x: m.x - d.start.x, y: m.y - d.start.y } };
      dragRef.current = next;
      setDrag(next);
    };
    const up = () => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d) return;
      if (d.type === 'vertex') {
        onCopyChange(d.base.map((p, i) => (i === d.index ? d.pos : p)));
        return;
      }
      const dx = Math.round(d.delta.x);
      const dy = Math.round(d.delta.y);
      if (!(d.isNew && dx === 0 && dy === 0)) {
        onCopyChange(clampIntoGrid(translate(d.base, dx, dy)));
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null]);

  const begin = (e, d) => {
    if (!interactive) return;
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = d;
    setDrag(d);
  };
  const startShapeDrag = (e, base, isNew) =>
    begin(e, { type: 'shape', base, start: toMath(e), delta: { x: 0, y: 0 }, isNew });
  const startVertexDrag = (e, index) => begin(e, { type: 'vertex', index, base: copy, pos: copy[index] });

  // What the student's copy looks like right now.
  let shownCopy = copy;
  if (drag?.type === 'shape') shownCopy = translate(drag.base, drag.delta.x, drag.delta.y);
  else if (drag?.type === 'vertex') shownCopy = drag.base.map((p, i) => (i === drag.index ? drag.pos : p));

  const { original, transform, image } = puzzle;
  const showCheck = mode === 'animating' || mode === 'result';
  const progress = mode === 'result' ? 1 : ease(u ?? 0);
  const moving = mode === 'animating' ? interpolateTransform(original, transform, progress) : null;

  return (
    <svg
      ref={svgRef}
      className={`rr-board ${drag ? 'rr-dragging' : ''}`}
      viewBox={`${VIEW_MIN} ${VIEW_MIN} ${VIEW_SIZE} ${VIEW_SIZE}`}
    >
      <defs>
        <marker id="rr-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#334155" />
        </marker>
      </defs>
      <rect x={VIEW_MIN} y={VIEW_MIN} width={VIEW_SIZE} height={VIEW_SIZE} fill="#fff" />
      <GridLines />

      {showCheck && <Guide t={transform} />}
      {showCheck && <Traces from={original} t={transform} u={progress} />}

      <Triangle
        tri={original}
        color={COLORS.original}
        className={interactive ? 'rr-grab' : undefined}
        onPointerDown={(e) => startShapeDrag(e, original, true)}
      />
      <VertexLabels tri={original} color="#c2410c" />

      {shownCopy && (
        <g>
          <Triangle
            tri={shownCopy}
            color={COLORS.copy}
            fillOpacity={interactive ? 0.35 : 0.15}
            dashed={!interactive}
            dots={!interactive}
            className={interactive ? 'rr-grab' : undefined}
            onPointerDown={(e) => startShapeDrag(e, copy, false)}
          />
          <VertexLabels tri={shownCopy} color="#1d4ed8" suffix="′" />
          {interactive &&
            shownCopy.map((p, i) => {
              const active = drag?.type === 'vertex' && drag.index === i;
              return (
                <g
                  key={i}
                  className={`rr-handle ${active ? 'rr-handle-active' : ''}`}
                  onPointerDown={(e) => startVertexDrag(e, i)}
                  role="slider"
                  aria-label={`Vertex ${LABELS[i]}′ at (${p.x}, ${p.y}). Drag to move.`}
                >
                  <circle cx={sx(p.x)} cy={sy(p.y)} r={15} className="rr-handle-hit" />
                  <circle cx={sx(p.x)} cy={sy(p.y)} r={7} className="rr-handle-dot" />
                </g>
              );
            })}
          {drag?.type === 'vertex' && (
            <text
              x={sx(drag.pos.x) + 14}
              y={sy(drag.pos.y) - 14}
              className="rr-coord-tip"
              textAnchor={drag.pos.x > GRID_MAX - 3 ? 'end' : 'start'}
              dx={drag.pos.x > GRID_MAX - 3 ? -28 : 0}
            >
              {LABELS[drag.index]}′({drag.pos.x}, {drag.pos.y})
            </text>
          )}
        </g>
      )}

      {moving && <Triangle tri={moving} color={COLORS.answer} fillOpacity={0.4} pointerEvents="none" />}

      {mode === 'result' && (
        <g pointerEvents="none">
          <Triangle tri={image} color={COLORS.answer} fillOpacity={0.4} />
          <VertexLabels tri={image} color="#7e22ce" suffix="′" />
        </g>
      )}
    </svg>
  );
}
