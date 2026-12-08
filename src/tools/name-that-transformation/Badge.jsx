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

// A small triangle, a curved arrow, and its transformed (flipped, larger) image.
function MedalArt({ level }) {
  return (
    <>
      <g stroke="#713f12" strokeWidth="2" opacity="0.45">
        <line x1="36" y1="90" x2="164" y2="90" />
        <line x1="100" y1="34" x2="100" y2="140" />
      </g>
      <polygon points="54,84 80,84 60,62" fill="#f97316" fillOpacity="0.9" stroke="#7c2d12" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="112,98 146,98 118,128" fill="#9333ea" fillOpacity="0.6" stroke="#4c1d95" strokeWidth="3" strokeLinejoin="round" />
      <path d="M68 92 Q 74 118 102 116" fill="none" stroke="#e11d48" strokeWidth="3" strokeDasharray="5 4" />
      <path d="M104 116 l-9 -6 l1 10 z" fill="#e11d48" />
      <g fill="#713f12" fontSize="15" fontWeight="800" textAnchor="middle">
        {Array.from({ length: level }, (_, i) => (
          <text key={i} x={100 + (i - (level - 1) / 2) * 20} y="52">
            ★
          </text>
        ))}
      </g>
    </>
  );
}

export default function Badge({ level, title, goal, onPlayAgain, nextLabel, onNext }) {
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
    <div className="nt-modal-backdrop">
      <div className="nt-badge-card">
        <div className="nt-badge-confetti" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} style={{ '--i': i }} />
          ))}
        </div>
        <p className="nt-badge-source">Name That Transformation</p>
        <svg className="nt-medal" viewBox="0 0 200 230" width="190" aria-hidden="true">
          <defs>
            <radialGradient id="nt-gold" cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#fff7c2" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#ca8a04" />
            </radialGradient>
          </defs>
          <path d="M62 120 L40 225 L70 205 L88 228 L100 140 Z" fill="#2563eb" />
          <path d="M138 120 L160 225 L130 205 L112 228 L100 140 Z" fill="#9333ea" />
          <circle cx="100" cy="95" r="80" fill="url(#nt-gold)" stroke="#a16207" strokeWidth="5" />
          <circle cx="100" cy="95" r="64" fill="none" stroke="#a16207" strokeWidth="2" strokeDasharray="4 5" />
          <MedalArt level={level} />
          <text x="100" y="163" textAnchor="middle" fontSize="20" fontWeight="800" fill="#713f12">{goal} in a row</text>
        </svg>

        <h2 className="nt-badge-title">{title} Master</h2>
        <input
          className="nt-name-input"
          placeholder="Type your name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          aria-label="Your name"
        />
        <p className="nt-badge-text">
          got <strong>{goal} correct in a row</strong> on <strong>{title.toLowerCase()}</strong>
          <br />
          in <strong>Name That Transformation</strong>
        </p>
        <p className="nt-badge-date">{date}</p>
        <div className="nt-badge-code" aria-label={`Badge code ${code}`}>
          <span>Badge code</span>
          <strong>{code}</strong>
        </div>
        <p className="nt-badge-hint">📸 Take a screenshot of this badge to get credit!</p>
        <div className="nt-badge-actions">
          <button className="nt-btn nt-btn-primary" onClick={onPlayAgain}>
            Play again
          </button>
          <button className="nt-btn" onClick={onNext}>
            {nextLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
