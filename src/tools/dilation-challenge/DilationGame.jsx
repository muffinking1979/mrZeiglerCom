import { useEffect, useRef, useState } from 'react';
import Board, { COLORS } from './Board.jsx';
import Badge from './Badge.jsx';
import { CorrectBurst, IncorrectShake } from './Feedback.jsx';
import { LABELS, generatePuzzle, sameTriangle, sameVertexSet } from './geometry.js';
import './DilationGame.css';

const GOAL = 5;
const ANIM_MS = 2000; // motion time for the dilation
const OVERLAY_MS = 2000;

export const CATEGORIES = {
  origin: {
    title: 'Dilation from the origin',
    short: 'Dilations from the Origin',
    icon: 'O',
    centerName: 'O',
    blurb: 'Center of dilation is (0, 0). Scale factors like 2, 3, 1/2, 2/3, or 3/2',
  },
  point: {
    title: 'Dilation from another point',
    short: 'Dilations from Another Point',
    icon: 'P',
    centerName: 'P',
    blurb: 'Center of dilation is a point P that is not the origin',
  },
};

// A scale factor written as a whole number or a stacked fraction.
export function ScaleFactor({ t }) {
  if (t.den === 1) return <span className="dl-sf">{t.num}</span>;
  return (
    <span className="dl-frac" aria-label={`${t.num} over ${t.den}`}>
      <span className="dl-frac-num">{t.num}</span>
      <span className="dl-frac-den">{t.den}</span>
    </span>
  );
}

function Description({ t, category }) {
  return (
    <span>
      Dilate by a scale factor of <ScaleFactor t={t} />{' '}
      {category === 'origin' ? (
        <>
          centered at the <strong>origin</strong>
        </>
      ) : (
        <>
          centered at{' '}
          <strong>
            P({t.center.x}, {t.center.y})
          </strong>
        </>
      )}
    </span>
  );
}

function ProgressBar({ streak }) {
  return (
    <div className="dl-progress" aria-label={`${streak} of ${GOAL} correct in a row`}>
      <div className="dl-progress-label">
        Correct in a row: <strong>{streak}</strong> / {GOAL}
      </div>
      <div className="dl-progress-track">
        {Array.from({ length: GOAL }, (_, i) => (
          <div key={i} className={`dl-progress-seg ${i < streak ? 'dl-filled' : ''}`}>
            {i < streak ? '★' : ''}
          </div>
        ))}
      </div>
    </div>
  );
}

function CategoryPicker({ onPick }) {
  return (
    <div className="dl-level-picker">
      <h2>What do you want to practice?</h2>
      <p>Each problem is one dilation. Get {GOAL} correct in a row to earn a badge!</p>
      <div className="dl-level-options">
        {Object.entries(CATEGORIES).map(([key, c]) => (
          <button key={key} className="dl-level-card" onClick={() => onPick(key)}>
            <span className="dl-level-num">{c.icon}</span>
            <span className="dl-level-title">{c.title}</span>
            <span className="dl-level-sub">{c.blurb}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const fmt = (p) => `(${p.x}, ${p.y})`;

function CoordTable({ original, copy, image, showAnswer }) {
  return (
    <table className="dl-coords">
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
              <td style={{ color: '#1d4ed8' }} className={wrong ? 'dl-wrong' : undefined}>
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
  const t = puzzle.transform;
  const centerName = CATEGORIES[category].centerName;
  const enlarging = t.num > t.den;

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
    <div className="dl-round">
      <div className="dl-board-wrap">
        <Board puzzle={puzzle} copy={copy} onCopyChange={setCopy} mode={mode} u={u} centerName={centerName} />
        {overlay && (correct ? <CorrectBurst /> : <IncorrectShake />)}
      </div>

      <aside className="dl-panel">
        <h3>Your dilation</h3>
        <p className="dl-panel-intro">
          Dilate <span className="dl-chip dl-chip-orange">△ABC</span>:
        </p>
        <div className={`dl-task ${mode !== 'placing' ? 'dl-current' : ''}`}>
          <span className="dl-task-icon">{CATEGORIES[category].icon}</span>
          <Description t={t} category={category} />
        </div>

        {mode === 'placing' && (
          <>
            <ul className="dl-help">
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
            <p className="dl-tip">
              💡 Each image point lies on the ray from {centerName} through the original point, and is{' '}
              <ScaleFactor t={t} /> times as far from {centerName}. The image will be{' '}
              <strong>{enlarging ? 'larger' : 'smaller'}</strong>.
            </p>
            <div className="dl-actions">
              <button className="dl-btn dl-btn-primary dl-btn-big" disabled={!copy} onClick={() => setMode('animating')}>
                Check
              </button>
              <button className="dl-btn" disabled={!copy} onClick={() => setCopy(null)}>
                Clear copy
              </button>
            </div>
          </>
        )}

        {mode === 'animating' && <p className="dl-watching">Watch the dilation…</p>}

        {mode === 'result' && (
          <div className={`dl-result ${correct ? 'dl-result-ok' : 'dl-result-bad'}`}>
            <p>
              {correct
                ? 'Your triangle matches the image exactly!'
                : labelsMixedUp
                  ? 'Close! Your triangle is in the right place, but the vertex labels are in the wrong spots.'
                  : 'Not quite. The correct image is shown in purple; your guess is the dashed blue triangle.'}
            </p>
            <button className="dl-btn dl-btn-primary dl-btn-big" onClick={onNext} disabled={overlay}>
              Next problem →
            </button>
          </div>
        )}

        <CoordTable original={puzzle.original} copy={copy} image={puzzle.image} showAnswer={mode === 'result'} />

        <div className="dl-legend">
          <span><i style={{ background: COLORS.original }} /> Original</span>
          <span><i style={{ background: COLORS.copy }} /> Your guess</span>
          <span><i style={{ background: COLORS.answer }} /> Answer</span>
          <span><i style={{ background: COLORS.guide, borderRadius: '50%' }} /> Center</span>
        </div>
      </aside>
    </div>
  );
}

export default function DilationGame() {
  const [category, setCategory] = useState(null); // 'origin' | 'point'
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
    <div className="dl-root">
      <header className="dl-header">
        <h1>Dilation Challenge</h1>
        {category && <ProgressBar streak={streak} />}
        {category && (
          <div className="dl-level-tag">
            Practicing: {CATEGORIES[category].title}
            <button
              className="dl-link"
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
          title={CATEGORIES[category].short}
          otherTitle={CATEGORIES[category === 'origin' ? 'point' : 'origin'].short.toLowerCase()}
          goal={GOAL}
          onPlayAgain={() => pickCategory(category)}
          onChangeCategory={() => pickCategory(category === 'origin' ? 'point' : 'origin')}
        />
      )}
    </div>
  );
}
