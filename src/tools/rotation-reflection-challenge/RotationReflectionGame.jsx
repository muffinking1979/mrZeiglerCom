import { useEffect, useRef, useState } from 'react';
import Board, { COLORS } from './Board.jsx';
import Badge from './Badge.jsx';
import { CorrectBurst, IncorrectShake } from './Feedback.jsx';
import { LABELS, describeTransform, generatePuzzle, sameTriangle, sameVertexSet } from './geometry.js';
import './RotationReflectionGame.css';

const GOAL = 5;
const ANIM_MS = 1800; // motion time for the transformation
const OVERLAY_MS = 2000;

const CATEGORIES = {
  reflections: {
    title: 'Reflections',
    icon: '⇋',
    blurb: 'Across the x-axis, the y-axis, y = x, or y = −x',
  },
  rotations: {
    title: 'Rotations',
    icon: '↻',
    blurb: '90°, 180°, or 270° about the origin, clockwise or counterclockwise',
  },
};

function ProgressBar({ streak }) {
  return (
    <div className="rr-progress" aria-label={`${streak} of ${GOAL} correct in a row`}>
      <div className="rr-progress-label">
        Correct in a row: <strong>{streak}</strong> / {GOAL}
      </div>
      <div className="rr-progress-track">
        {Array.from({ length: GOAL }, (_, i) => (
          <div key={i} className={`rr-progress-seg ${i < streak ? 'rr-filled' : ''}`}>
            {i < streak ? '★' : ''}
          </div>
        ))}
      </div>
    </div>
  );
}

function CategoryPicker({ onPick }) {
  return (
    <div className="rr-level-picker">
      <h2>What do you want to practice?</h2>
      <p>Each problem is one transformation. Get {GOAL} correct in a row to earn a badge!</p>
      <div className="rr-level-options">
        {Object.entries(CATEGORIES).map(([key, c]) => (
          <button key={key} className="rr-level-card" onClick={() => onPick(key)}>
            <span className="rr-level-num">{c.icon}</span>
            <span className="rr-level-title">{c.title}</span>
            <span className="rr-level-sub">{c.blurb}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const fmt = (p) => `(${p.x}, ${p.y})`;

function CoordTable({ original, copy, image, showAnswer }) {
  return (
    <table className="rr-coords">
      <thead>
        <tr>
          <th>Original</th>
          <th>Your guess</th>
          {showAnswer && <th>Answer</th>}
        </tr>
      </thead>
      <tbody>
        {LABELS.map((l, i) => {
          const wrong = showAnswer && copy && (copy[i].x !== image[i].x || copy[i].y !== image[i].y);
          return (
            <tr key={l}>
              <td style={{ color: '#c2410c' }}>
                {l}
                {fmt(original[i])}
              </td>
              <td style={{ color: '#1d4ed8' }} className={wrong ? 'rr-wrong' : undefined}>
                {copy ? `${l}′${fmt(copy[i])}` : '—'}
              </td>
              {showAnswer && (
                <td style={{ color: '#7e22ce' }}>
                  {l}′{fmt(image[i])}
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Round({ category, prevTransform, onResult, onNext }) {
  const [puzzle] = useState(() => generatePuzzle(category, prevTransform));
  const [copy, setCopy] = useState(null);
  const [mode, setMode] = useState('placing'); // placing | animating | result
  const [u, setU] = useState(0);
  const [correct, setCorrect] = useState(null);
  const [overlay, setOverlay] = useState(false);
  const resultSent = useRef(false);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  useEffect(() => {
    if (mode !== 'animating') return undefined;
    let raf;
    const start = performance.now() + 250;
    const tick = (now) => {
      const p = Math.max(0, now - start) / ANIM_MS;
      if (p >= 1) {
        const ok = sameTriangle(copy, puzzle.image);
        setCorrect(ok);
        setMode('result');
        setOverlay(true);
        if (!resultSent.current) {
          resultSent.current = true;
          onResultRef.current(ok, puzzle.transform);
        }
        return;
      }
      setU(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, puzzle, copy]);

  useEffect(() => {
    if (!overlay) return undefined;
    const id = setTimeout(() => setOverlay(false), OVERLAY_MS);
    return () => clearTimeout(id);
  }, [overlay]);

  const labelsMixedUp = mode === 'result' && !correct && copy && sameVertexSet(copy, puzzle.image);

  return (
    <div className="rr-round">
      <div className="rr-board-wrap">
        <Board puzzle={puzzle} copy={copy} onCopyChange={setCopy} mode={mode} u={u} />
        {overlay && (correct ? <CorrectBurst /> : <IncorrectShake />)}
      </div>

      <aside className="rr-panel">
        <h3>Your transformation</h3>
        <p className="rr-panel-intro">
          Transform <span className="rr-chip rr-chip-orange">△ABC</span>:
        </p>
        <div className={`rr-task ${mode !== 'placing' ? 'rr-current' : ''}`}>
          <span className="rr-task-icon">{CATEGORIES[category].icon}</span>
          <span>{describeTransform(puzzle.transform)}</span>
        </div>

        {mode === 'placing' && (
          <>
            <ul className="rr-help">
              <li>
                <strong>Drag</strong> the orange triangle to pull out a blue copy, △A′B′C′.
              </li>
              <li>
                <strong>Drag each blue dot</strong> to move that vertex to where you think it lands. You can also drag the
                middle of the blue triangle to slide the whole thing.
              </li>
              <li>
                Make sure each label (A′, B′, C′) ends up in the right spot, then press <strong>Check</strong>.
              </li>
            </ul>
            <div className="rr-actions">
              <button className="rr-btn rr-btn-primary rr-btn-big" disabled={!copy} onClick={() => setMode('animating')}>
                Check
              </button>
              <button className="rr-btn" disabled={!copy} onClick={() => setCopy(null)}>
                Clear copy
              </button>
            </div>
          </>
        )}

        {mode === 'animating' && <p className="rr-watching">Watch the transformation…</p>}

        {mode === 'result' && (
          <div className={`rr-result ${correct ? 'rr-result-ok' : 'rr-result-bad'}`}>
            <p>
              {correct
                ? 'Your triangle matches the image exactly!'
                : labelsMixedUp
                  ? 'Close! Your triangle is in the right place, but the vertex labels are in the wrong spots.'
                  : 'Not quite. The correct image is shown in purple; your guess is the dashed blue triangle.'}
            </p>
            <button className="rr-btn rr-btn-primary rr-btn-big" onClick={onNext} disabled={overlay}>
              Next problem →
            </button>
          </div>
        )}

        <CoordTable original={puzzle.original} copy={copy} image={puzzle.image} showAnswer={mode === 'result'} />

        <div className="rr-legend">
          <span><i style={{ background: COLORS.original }} /> Original</span>
          <span><i style={{ background: COLORS.copy }} /> Your guess</span>
          <span><i style={{ background: COLORS.answer }} /> Answer</span>
        </div>
      </aside>
    </div>
  );
}

export default function RotationReflectionGame() {
  const [category, setCategory] = useState(null); // 'reflections' | 'rotations'
  const [streak, setStreak] = useState(0);
  const [round, setRound] = useState(0);
  const [showBadge, setShowBadge] = useState(false);
  const lastTransform = useRef(null);
  const badgeTimer = useRef(null);

  useEffect(() => () => clearTimeout(badgeTimer.current), []);

  const handleResult = (ok, transform) => {
    lastTransform.current = transform;
    const next = ok ? Math.min(streak + 1, GOAL) : 0;
    setStreak(next);
    if (next >= GOAL) {
      clearTimeout(badgeTimer.current);
      badgeTimer.current = setTimeout(() => setShowBadge(true), OVERLAY_MS);
    }
  };

  const pickCategory = (c) => {
    clearTimeout(badgeTimer.current);
    lastTransform.current = null;
    setCategory(c);
    setStreak(0);
    setRound((r) => r + 1);
    setShowBadge(false);
  };

  const next = () => {
    if (streak >= GOAL) setStreak(0);
    setRound((r) => r + 1);
  };

  return (
    <div className="rr-root">
      <header className="rr-header">
        <h1>Rotation / Reflection Challenge</h1>
        {category && <ProgressBar streak={streak} />}
        {category && (
          <div className="rr-level-tag">
            Practicing: {CATEGORIES[category].title}
            <button
              className="rr-link"
              onClick={() => {
                clearTimeout(badgeTimer.current);
                setCategory(null);
              }}
            >
              change
            </button>
          </div>
        )}
      </header>

      {!category ? (
        <CategoryPicker onPick={pickCategory} />
      ) : (
        <Round
          key={round}
          category={category}
          prevTransform={lastTransform.current}
          onResult={handleResult}
          onNext={next}
        />
      )}

      {showBadge && (
        <Badge
          category={category}
          goal={GOAL}
          onPlayAgain={() => pickCategory(category)}
          onChangeCategory={() => pickCategory(category === 'reflections' ? 'rotations' : 'reflections')}
        />
      )}
    </div>
  );
}
