import { useState } from 'react';

// Letters/digits that can't be confused with each other (no 0/O, 1/I/L).
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// e.g. "K7QM-3XRP-WD9F": a fresh random code every time a badge is earned.
function makeBadgeCode() {
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
  return chars.match(/.{4}/g).join('-');
}

// A small triangle, its dilated image, and dashed rays from the center through matching vertices.
function MedalArt({ category }) {
  const c = [60, 112];
  const v = [
    [20, -14],
    [38, -32],
    [14, -36],
  ];
  const small = v.map(([x, y]) => `${c[0] + x},${c[1] + y}`).join(' ');
  const big = v.map(([x, y]) => `${c[0] + 2 * x},${c[1] + 2 * y}`).join(' ');
  return (
    <>
      {category === 'origin' && (
        <g stroke="#713f12" strokeWidth="2" opacity="0.55">
          <line x1={c[0] - 22} y1={c[1]} x2={c[0] + 100} y2={c[1]} />
          <line x1={c[0]} y1={c[1] + 18} x2={c[0]} y2={c[1] - 95} />
        </g>
      )}
      {v.map(([x, y], i) => (
        <line key={i} x1={c[0]} y1={c[1]} x2={c[0] + 2.3 * x} y2={c[1] + 2.3 * y} stroke="#e11d48" strokeWidth="2.5" strokeDasharray="5 4" />
      ))}
      <polygon points={big} fill="#9333ea" fillOpacity="0.55" stroke="#4c1d95" strokeWidth="3" strokeLinejoin="round" strokeDasharray="5 4" />
      <polygon points={small} fill="#f97316" fillOpacity="0.9" stroke="#7c2d12" strokeWidth="3" strokeLinejoin="round" />
      <circle cx={c[0]} cy={c[1]} r="5" fill="#e11d48" />
    </>
  );
}

export default function Badge({ category, title, otherTitle, goal, onPlayAgain, onChangeCategory }) {
  const [name, setName] = useState('');
  const [code] = useState(makeBadgeCode);
  const [earnedAt] = useState(() => new Date());
  const date = earnedAt.toLocaleString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className="dl-modal-backdrop">
      <div className="dl-badge-card">
        <div className="dl-badge-confetti" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} style={{ '--i': i }} />
          ))}
        </div>
        <p className="dl-badge-source">Dilation Challenge</p>
        <svg className="dl-medal" viewBox="0 0 200 230" width="190" aria-hidden="true">
          <defs>
            <radialGradient id="dl-gold" cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#fff7c2" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#ca8a04" />
            </radialGradient>
          </defs>
          <path d="M62 120 L40 225 L70 205 L88 228 L100 140 Z" fill="#2563eb" />
          <path d="M138 120 L160 225 L130 205 L112 228 L100 140 Z" fill="#9333ea" />
          <circle cx="100" cy="95" r="80" fill="url(#dl-gold)" stroke="#a16207" strokeWidth="5" />
          <circle cx="100" cy="95" r="64" fill="none" stroke="#a16207" strokeWidth="2" strokeDasharray="4 5" />
          <MedalArt category={category} />
          <text x="100" y="155" textAnchor="middle" fontSize="20" fontWeight="800" fill="#713f12">{goal} in a row</text>
        </svg>

        <h2 className="dl-badge-title">{title} Master</h2>
        <input
          className="dl-name-input"
          placeholder="Type your name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          aria-label="Your name"
        />
        <p className="dl-badge-text">
          got <strong>{goal} correct in a row</strong> on <strong>{title.toLowerCase()}</strong>
          <br />
          in the <strong>Dilation Challenge</strong>
        </p>
        <p className="dl-badge-date">{date}</p>
        <div className="dl-badge-code" aria-label={`Badge code ${code}`}>
          <span>Badge code</span>
          <strong>{code}</strong>
        </div>
        <p className="dl-badge-hint">📸 Take a screenshot of this badge to get credit!</p>
        <div className="dl-badge-actions">
          <button className="dl-btn dl-btn-primary" onClick={onPlayAgain}>
            Play again
          </button>
          <button className="dl-btn" onClick={onChangeCategory}>
            Switch to {otherTitle}
          </button>
        </div>
      </div>
    </div>
  );
}
