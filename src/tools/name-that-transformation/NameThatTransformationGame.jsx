import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Board, { COLORS } from './Board.jsx';
import Badge from './Badge.jsx';
import { CorrectBurst, IncorrectShake } from './Feedback.jsx';
import {
  LABELS,
  PRIMES,
  REFLECTIONS,
  ROTATIONS,
  SCALE_CHOICES,
  generatePuzzle,
  ruleText,
  runSteps,
  sameTriangle,
  sameVertexSet,
  scaleText,
} from './geometry.js';
import './NameThatTransformation.css';

const GOAL = 5;
const STEP_MS = 1500; // motion time for each transformation
const PAUSE_MS = 400; // pause between transformations
const OVERLAY_MS = 2000;

export const LEVELS = {
  1: {
    title: 'One transformation',
    short: 'One-Step Transformations',
    blurb: 'A single reflection, rotation, dilation, or translation',
  },
  2: {
    title: 'Two transformations',
    short: 'Two-Step Transformations',
    blurb: 'Two transformations, one after the other',
  },
  3: {
    title: 'Three transformations',
    short: 'Three-Step Transformations',
    blurb: 'A rigid motion, a dilation, and a translation, in some order',
  },
};

// ---------- how a step is written ----------

// A scale factor written as a whole number or a stacked fraction.
function ScaleFactor({ num, den }) {
  if (den === 1) return <span className="nt-sf">{num}</span>;
  return (
    <span className="nt-frac" aria-label={`${num} over ${den}`}>
      <span className="nt-frac-num">{num}</span>
      <span className="nt-frac-den">{den}</span>
    </span>
  );
}

export function StepText({ step }) {
  if (REFLECTIONS[step.kind]) return <span>Reflect across {REFLECTIONS[step.kind].name}</span>;
  if (ROTATIONS[step.kind]) return <span>Rotate {ROTATIONS[step.kind].deg}° counterclockwise</span>;
  if (step.kind === 'dil')
    return (
      <span>
        Dilate by <ScaleFactor num={step.num} den={step.den} /> from the origin
      </span>
    );
  return (
    <span>
      Translate <span className="nt-rule-text">{ruleText(step.dx, step.dy)}</span>
    </span>
  );
}

// Tiny pictures for the bank cards.
function MiniIcon({ kind }) {
  let art;
  if (REFLECTIONS[kind]) {
    const { dir } = REFLECTIONS[kind];
    const k = 12 / Math.max(Math.abs(dir.x), Math.abs(dir.y));
    art = <line x1={-dir.x * k} y1={dir.y * k} x2={dir.x * k} y2={-dir.y * k} stroke={COLORS.guide} strokeWidth="3" strokeDasharray="4 2.5" />;
  } else if (ROTATIONS[kind]) {
    const deg = ROTATIONS[kind].deg;
    const r = 8;
    const t = (deg * Math.PI) / 180;
    const end = { x: r * Math.cos(t), y: -r * Math.sin(t) };
    const tan = { x: -Math.sin(t), y: -Math.cos(t) }; // counterclockwise direction on screen
    const nrm = { x: tan.y, y: -tan.x };
    const tip = { x: end.x + tan.x * 3.5, y: end.y + tan.y * 3.5 };
    const b1 = { x: end.x - tan.x * 1.5 + nrm.x * 3.5, y: end.y - tan.y * 1.5 + nrm.y * 3.5 };
    const b2 = { x: end.x - tan.x * 1.5 - nrm.x * 3.5, y: end.y - tan.y * 1.5 - nrm.y * 3.5 };
    art = (
      <>
        <path d={`M ${r} 0 A ${r} ${r} 0 ${deg > 180 ? 1 : 0} 0 ${end.x} ${end.y}`} fill="none" stroke={COLORS.guide} strokeWidth="2.5" />
        <path d={`M ${tip.x} ${tip.y} L ${b1.x} ${b1.y} L ${b2.x} ${b2.y} Z`} fill={COLORS.guide} />
        <circle r="2" fill={COLORS.guide} />
      </>
    );
  } else if (kind === 'dil') {
    art = (
      <>
        <polygon points="0,0 5,-2 2,-5" fill={COLORS.original} stroke={COLORS.original} strokeWidth="1" />
        <polygon points="0,0 11,-4.4 4.4,-11" fill="none" stroke={COLORS.target} strokeWidth="2" strokeLinejoin="round" />
        <circle r="2" fill={COLORS.guide} />
      </>
    );
  } else {
    art = (
      <>
        <line x1="-9" y1="7" x2="6" y2="-5" stroke={COLORS.guide} strokeWidth="2.5" />
        <path d="M 10 -8 L 2.5 -6.5 L 7 -1 Z" fill={COLORS.guide} />
      </>
    );
  }
  return (
    <svg className="nt-mini" viewBox="-14 -14 28 28" width="28" height="28" aria-hidden="true">
      <line x1="-13" y1="0" x2="13" y2="0" className="nt-mini-axis" />
      <line x1="0" y1="-13" x2="0" y2="13" className="nt-mini-axis" />
      {art}
    </svg>
  );
}

// ---------- header pieces ----------

function ProgressBar({ streak }) {
  return (
    <div className="nt-progress" aria-label={`${streak} of ${GOAL} correct in a row`}>
      <div className="nt-progress-label">
        Correct in a row: <strong>{streak}</strong> / {GOAL}
      </div>
      <div className="nt-progress-track">
        {Array.from({ length: GOAL }, (_, i) => (
          <div key={i} className={`nt-progress-seg ${i < streak ? 'nt-filled' : ''}`}>
            {i < streak ? '★' : ''}
          </div>
        ))}
      </div>
    </div>
  );
}

function LevelPicker({ onPick }) {
  return (
    <div className="nt-level-picker">
      <h2>Choose your difficulty</h2>
      <p>
        How many transformations turn the original triangle into its image? Get {GOAL} correct in a row to earn a badge!
      </p>
      <div className="nt-level-options">
        {[1, 2, 3].map((n) => (
          <button key={n} className="nt-level-card" onClick={() => onPick(n)}>
            <span className="nt-level-num">{n}</span>
            <span className="nt-level-title">{LEVELS[n].title}</span>
            <span className="nt-level-sub">{LEVELS[n].blurb}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const fmt = (p) => `(${+p.x.toFixed(2)}, ${+p.y.toFixed(2)})`;

function CoordTable({ original, target, primes, mine, showMine }) {
  const sfx = PRIMES[primes];
  return (
    <table className="nt-coords">
      <thead>
        <tr>
          <th>Original</th>
          <th>Image</th>
          {showMine && <th>Yours</th>}
        </tr>
      </thead>
      <tbody>
        {LABELS.map((l, i) => {
          const wrong = showMine && (Math.abs(mine[i].x - target[i].x) > 1e-6 || Math.abs(mine[i].y - target[i].y) > 1e-6);
          return (
            <tr key={l}>
              <td className="nt-c-orig">
                {l}
                {fmt(original[i])}
              </td>
              <td className="nt-c-target">
                {l}
                {sfx}
                {fmt(target[i])}
              </td>
              {showMine && (
                <td className={`nt-c-mine ${wrong ? 'nt-wrong' : ''}`}>
                  {l}
                  {sfx}
                  {fmt(mine[i])}
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// ---------- the bank of transformations ----------

const REFLECT_KINDS = ['rx', 'ry', 'ryx', 'rynx'];
const ROTATE_KINDS = ['r90', 'r180', 'r270'];
const CARD_TEXT = {
  rx: 'x-axis',
  ry: 'y-axis',
  ryx: 'y = x',
  rynx: 'y = −x',
  r90: '90°',
  r180: '180°',
  r270: '270°',
};

const EMPTY_BANK = { scale: '', sx: 1, x: '', sy: 1, y: '' };

const parseMag = (v) => (/^\d+$/.test(v) && +v <= 10 ? +v : null);

// The step a bank card would add right now, or null if its settings aren't filled in yet.
function bankStep(kind, bank) {
  if (kind === 'dil') {
    if (bank.scale === '') return null;
    const [num, den] = SCALE_CHOICES[+bank.scale];
    return { kind, num, den };
  }
  if (kind === 'tr') {
    const x = parseMag(bank.x);
    const y = parseMag(bank.y);
    if (x === null || y === null || (x === 0 && y === 0)) return null;
    return { kind, dx: bank.sx * x, dy: bank.sy * y };
  }
  return { kind };
}

function BankCard({ kind, bank, flash, onGrab, onKeyAdd, className = '', children }) {
  const step = bankStep(kind, bank);
  return (
    <div
      className={`nt-card ${step ? 'nt-ready' : 'nt-not-ready'} ${flash ? 'nt-flash' : ''} ${className}`}
      role="button"
      tabIndex={0}
      aria-disabled={!step}
      onPointerDown={(e) => onGrab(e, kind, step)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onKeyAdd(kind, step);
        }
      }}
    >
      {children}
    </div>
  );
}

function SignButton({ sign, onFlip, label }) {
  return (
    <button type="button" className="nt-sign" onClick={onFlip} aria-label={`${label}: ${sign > 0 ? 'plus' : 'minus'}. Click to switch.`}>
      {sign > 0 ? '+' : '−'}
    </button>
  );
}

function Bank({ bank, setBank, flash, onGrab, onKeyAdd }) {
  const cardProps = { bank, onGrab, onKeyAdd };
  const magInput = (key, label) => (
    <input
      className="nt-mag"
      inputMode="numeric"
      maxLength={2}
      placeholder="?"
      value={bank[key]}
      aria-label={label}
      onChange={(e) => {
        const v = e.target.value.replace(/[^\d]/g, '').slice(0, 2);
        setBank((b) => ({ ...b, [key]: v }));
      }}
    />
  );
  return (
    <div className="nt-bank">
      <h4>Reflect across…</h4>
      <div className="nt-bank-row nt-cols-2">
        {REFLECT_KINDS.map((k) => (
          <BankCard key={k} kind={k} {...cardProps} flash={flash?.kind === k}>
            <MiniIcon kind={k} />
            <span className="nt-card-text">{CARD_TEXT[k]}</span>
          </BankCard>
        ))}
      </div>

      <h4>Rotate counterclockwise about the origin…</h4>
      <div className="nt-bank-row nt-cols-3">
        {ROTATE_KINDS.map((k) => (
          <BankCard key={k} kind={k} {...cardProps} flash={flash?.kind === k}>
            <MiniIcon kind={k} />
            <span className="nt-card-text">{CARD_TEXT[k]}</span>
          </BankCard>
        ))}
      </div>

      <h4>Dilate from the origin</h4>
      <BankCard kind="dil" {...cardProps} flash={flash?.kind === 'dil'} className="nt-card-wide">
        <MiniIcon kind="dil" />
        <span className="nt-card-text">
          Scale factor{' '}
          <select
            className="nt-select"
            value={bank.scale}
            aria-label="Scale factor"
            onChange={(e) => setBank((b) => ({ ...b, scale: e.target.value }))}
          >
            <option value="">choose…</option>
            {SCALE_CHOICES.map(([n, d], i) => (
              <option key={i} value={i}>
                {scaleText(n, d)}
              </option>
            ))}
          </select>
        </span>
      </BankCard>
      {flash?.kind === 'dil' && <p className="nt-need">Choose a scale factor first, then drag.</p>}

      <h4>Translate</h4>
      <BankCard kind="tr" {...cardProps} flash={flash?.kind === 'tr'} className="nt-card-wide">
        <MiniIcon kind="tr" />
        <span className="nt-card-text nt-rule">
          (x, y) → (x{' '}
          <SignButton sign={bank.sx} label="x sign" onFlip={() => setBank((b) => ({ ...b, sx: -b.sx }))} />
          {magInput('x', 'Horizontal shift')}, y{' '}
          <SignButton sign={bank.sy} label="y sign" onFlip={() => setBank((b) => ({ ...b, sy: -b.sy }))} />
          {magInput('y', 'Vertical shift')})
        </span>
      </BankCard>
      {flash?.kind === 'tr' && (
        <p className="nt-need">Fill in both numbers of the rule first (0–10, not both 0), then drag.</p>
      )}
    </div>
  );
}

// ---------- one puzzle ----------

function Round({ level, prevKey, onResult, onNext }) {
  const [puzzle] = useState(() => generatePuzzle(level, prevKey));
  const [slots, setSlots] = useState(() => Array(level).fill(null));
  const [bank, setBank] = useState(EMPTY_BANK);
  const [mode, setMode] = useState('building'); // building | animating | result
  const [play, setPlay] = useState(null); // { steps, shapes, who }
  const [clock, setClock] = useState({ step: 0, u: 0 });
  const [correct, setCorrect] = useState(null);
  const [overlay, setOverlay] = useState(false);
  const [flash, setFlash] = useState(null); // { kind } — a bank card that needs its settings, or 'full'
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const resultSent = useRef(false);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  const flashTimer = useRef(null);

  const primes = level;
  const full = slots.every(Boolean);

  const showFlash = (f) => {
    clearTimeout(flashTimer.current);
    setFlash(f);
    flashTimer.current = setTimeout(() => setFlash(null), 2200);
  };
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  // ----- editing the list -----
  const addToNext = (step) => {
    const i = slotsRef.current.indexOf(null);
    if (i < 0) {
      showFlash({ kind: 'full' });
      return;
    }
    setSlots(slotsRef.current.map((s, j) => (j === i ? step : s)));
  };
  const place = (step, target, from) => {
    const next = [...slotsRef.current];
    if (typeof from === 'number') next[from] = next[target]; // moving within the list swaps
    next[target] = step;
    setSlots(next);
  };
  const remove = (i) => setSlots(slotsRef.current.map((s, j) => (j === i ? null : s)));

  // ----- dragging (pointer events, so it works with a mouse, a pen, or a finger) -----
  const beginDrag = (e, step, from) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const d = { step, from, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, started: false, over: null };
    dragRef.current = d;
    setDrag(d);
  };

  const grabFromBank = (e, kind, step) => {
    if (mode !== 'building') return;
    if (e.target.closest('select, input, button')) return; // using the card's own controls
    if (!step) {
      showFlash({ kind });
      return;
    }
    beginDrag(e, step, 'bank');
  };
  const keyAddFromBank = (kind, step) => {
    if (mode !== 'building') return;
    if (!step) showFlash({ kind });
    else addToNext(step);
  };

  useEffect(() => {
    if (!drag) return undefined;
    const move = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const started = d.started || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5;
      let over = null;
      if (started) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const slot = el && el.closest('[data-nt-slot]');
        over = slot ? Number(slot.dataset.ntSlot) : null;
      }
      const next = { ...d, started, over, x: e.clientX, y: e.clientY };
      dragRef.current = next;
      setDrag(next);
    };
    const up = () => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d) return;
      if (!d.started) {
        if (d.from === 'bank') addToNext(d.step); // a tap adds it to the next open spot
        return;
      }
      if (d.over !== null) place(d.step, d.over, d.from);
      else if (typeof d.from === 'number') remove(d.from); // dragged out of the list
    };
    const cancel = () => {
      dragRef.current = null;
      setDrag(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null]);

  // ----- animation -----
  const startPlay = (steps, who) => {
    setPlay({ steps, shapes: runSteps(puzzle.original, steps), who });
    setClock({ step: 0, u: 0 });
    setMode('animating');
  };

  useEffect(() => {
    if (mode !== 'animating' || !play) return undefined;
    const n = play.steps.length;
    const per = STEP_MS + PAUSE_MS;
    let raf;
    const start = performance.now() + 300;
    const tick = (now) => {
      const el = Math.max(0, now - start);
      const step = Math.floor(el / per);
      if (step >= n) {
        setClock({ step: n, u: 0 });
        setMode('result');
        if (play.who === 'student' && !resultSent.current) {
          resultSent.current = true;
          const ok = sameTriangle(play.shapes[n], puzzle.target);
          setCorrect(ok);
          setOverlay(true);
          onResultRef.current(ok, puzzle.key);
        }
        return;
      }
      setClock({ step, u: Math.min(1, (el - step * per) / STEP_MS) });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, play, puzzle]);

  useEffect(() => {
    if (!overlay) return undefined;
    const id = setTimeout(() => setOverlay(false), OVERLAY_MS);
    return () => clearTimeout(id);
  }, [overlay]);

  const studentFinal = correct !== null ? runSteps(puzzle.original, slots)[level] : null;
  const labelsMixedUp = correct === false && sameVertexSet(studentFinal, puzzle.target);
  const boardPlay = play && { ...play, ...clock, wrong: play.who === 'student' && correct === false };
  const listSteps = play?.who === 'answer' ? puzzle.steps : slots;
  const sfx = PRIMES[primes];
  const imageName = `△A${sfx}B${sfx}C${sfx}`;

  return (
    <div className="nt-round">
      <div className="nt-board-wrap">
        <Board
          original={puzzle.original}
          target={puzzle.target}
          primes={primes}
          play={boardPlay}
          ghost={play?.who === 'answer' && correct === false ? studentFinal : null}
        />
        {overlay && (correct ? <CorrectBurst /> : <IncorrectShake />)}
      </div>

      <aside className="nt-panel">
        <p className="nt-panel-intro">
          Which {level === 1 ? 'transformation maps' : `${level} transformations, in order, map`}{' '}
          <span className="nt-chip nt-chip-orange">△ABC</span> onto{' '}
          <span className="nt-chip nt-chip-purple">{imageName}</span>?
        </p>

        <h3>{play?.who === 'answer' ? 'One answer that works' : 'Your transformations'}</h3>
        <ol className="nt-slots">
          {listSteps.map((s, i) => {
            const current = mode === 'animating' && clock.step === i;
            const finished = mode !== 'building' && play && clock.step > i;
            const over = drag?.started && drag.over === i;
            const dragging = drag?.started && drag.from === i;
            return (
              <li
                key={i}
                data-nt-slot={mode === 'building' ? i : undefined}
                className={`nt-slot ${s ? 'nt-filled' : 'nt-empty'} ${over ? 'nt-over' : ''} ${current ? 'nt-current' : ''} ${
                  finished ? 'nt-done' : ''
                } ${dragging ? 'nt-lifted' : ''} ${play?.who === 'answer' ? 'nt-answer' : ''}`}
              >
                <span className="nt-slot-num">{i + 1}</span>
                {s ? (
                  <span
                    className={`nt-slot-step ${mode === 'building' ? 'nt-movable' : ''}`}
                    onPointerDown={mode === 'building' ? (e) => beginDrag(e, s, i) : undefined}
                  >
                    <MiniIcon kind={s.kind} />
                    <StepText step={s} />
                  </span>
                ) : (
                  <span className="nt-slot-placeholder">{over ? 'Drop it here' : 'Drag a transformation here'}</span>
                )}
                {s && mode === 'building' && (
                  <button className="nt-remove" onClick={() => remove(i)} aria-label={`Remove step ${i + 1}`}>
                    ×
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        {flash?.kind === 'full' && <p className="nt-need">Your list is full. Remove a step (×) or drag a new one onto a step to replace it.</p>}

        {mode === 'building' && (
          <>
            <div className="nt-actions">
              <button className="nt-btn nt-btn-primary nt-btn-big" disabled={!full} onClick={() => startPlay(slots, 'student')}>
                Check
              </button>
              <button className="nt-btn" disabled={!slots.some(Boolean)} onClick={() => setSlots(Array(level).fill(null))}>
                Clear list
              </button>
            </div>
            <p className="nt-help">
              <strong>Drag</strong> transformations from the bank into the list, in the order they happen (or tap one to
              add it to the next open spot). Set the scale factor or the translation rule <em>before</em> you drag.
            </p>
            <Bank bank={bank} setBank={setBank} flash={flash} onGrab={grabFromBank} onKeyAdd={keyAddFromBank} />
          </>
        )}

        {mode === 'animating' && (
          <p className="nt-watching">{play.who === 'answer' ? 'Watch a correct answer…' : 'Watch your transformations…'}</p>
        )}

        {mode === 'result' && (
          <div className={`nt-result ${correct ? 'nt-result-ok' : 'nt-result-bad'}`}>
            <p>
              {correct
                ? `Yes! ${level === 1 ? 'That transformation maps' : 'Those transformations map'} △ABC onto ${imageName}.`
                : labelsMixedUp
                  ? `Close! Your triangle lands in the right spot, but the vertices don't match: A must land on A${sfx}, B on B${sfx}, and C on C${sfx}.`
                  : `Not quite. Your triangle ended up at the dashed blue triangle, not on ${imageName}.`}
            </p>
            <div className="nt-actions">
              <button className="nt-btn nt-btn-primary nt-btn-big" onClick={onNext} disabled={overlay}>
                Next problem →
              </button>
              <button className="nt-btn" onClick={() => startPlay(slots, 'student')}>
                ↻ Replay mine
              </button>
              {correct === false && (
                <button className="nt-btn" onClick={() => startPlay(puzzle.steps, 'answer')}>
                  Show a correct answer
                </button>
              )}
            </div>
          </div>
        )}

        <CoordTable
          original={puzzle.original}
          target={puzzle.target}
          primes={primes}
          mine={studentFinal}
          showMine={mode === 'result' && play?.who === 'student'}
        />

        <div className="nt-legend">
          <span><i style={{ background: COLORS.original }} /> Original</span>
          <span><i style={{ background: COLORS.target }} /> Image</span>
          <span><i style={{ background: COLORS.student }} /> Yours</span>
          {play?.who === 'answer' && <span><i style={{ background: COLORS.answer }} /> Answer</span>}
        </div>
      </aside>

      {drag?.started &&
        createPortal(
          <div className="nt-drag-ghost" style={{ left: drag.x, top: drag.y }}>
            <MiniIcon kind={drag.step.kind} />
            <StepText step={drag.step} />
          </div>,
          document.body
        )}
    </div>
  );
}

// ---------- the whole game ----------

export default function NameThatTransformationGame() {
  const [level, setLevel] = useState(null); // 1 | 2 | 3
  const [streak, setStreak] = useState(0);
  const [round, setRound] = useState(0);
  const [showBadge, setShowBadge] = useState(false);
  const lastKey = useRef(null);
  const badgeTimer = useRef(null);

  useEffect(() => () => clearTimeout(badgeTimer.current), []);

  const handleResult = (ok, key) => {
    lastKey.current = key;
    const next = ok ? Math.min(streak + 1, GOAL) : 0;
    setStreak(next);
    if (next >= GOAL) {
      clearTimeout(badgeTimer.current);
      badgeTimer.current = setTimeout(() => setShowBadge(true), OVERLAY_MS);
    }
  };

  const pickLevel = (n) => {
    clearTimeout(badgeTimer.current);
    lastKey.current = null;
    setLevel(n);
    setStreak(0);
    setRound((r) => r + 1);
    setShowBadge(false);
  };

  const next = () => {
    if (streak >= GOAL) setStreak(0);
    setRound((r) => r + 1);
  };

  return (
    <div className="nt-root">
      {level && (
        <header className="nt-header">
          <ProgressBar streak={streak} />
          <div className="nt-level-tag">
            Level {level}: {LEVELS[level].title}
            <button
              className="nt-link"
              onClick={() => {
                clearTimeout(badgeTimer.current);
                setLevel(null);
              }}
            >
              change
            </button>
          </div>
        </header>
      )}

      {!level ? (
        <LevelPicker onPick={pickLevel} />
      ) : (
        <Round key={round} level={level} prevKey={lastKey.current} onResult={handleResult} onNext={next} />
      )}

      {showBadge && (
        <Badge
          level={level}
          title={LEVELS[level].short}
          goal={GOAL}
          onPlayAgain={() => pickLevel(level)}
          nextLabel={level < 3 ? `Try level ${level + 1}` : 'Choose a level'}
          onNext={() => (level < 3 ? pickLevel(level + 1) : (clearTimeout(badgeTimer.current), setShowBadge(false), setLevel(null)))}
        />
      )}
    </div>
  );
}
