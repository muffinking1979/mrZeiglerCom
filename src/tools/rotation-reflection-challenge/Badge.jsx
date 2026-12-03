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

function MedalArt({ category }) {
  if (category === 'reflections') {
    return (
      <>
        <line x1="100" y1="35" x2="100" y2="135" stroke="#e11d48" strokeWidth="3" strokeDasharray="6 4" />
        <polygon points="90,120 62,70 78,52" fill="#f97316" fillOpacity="0.85" stroke="#7c2d12" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="110,120 138,70 122,52" fill="#9333ea" fillOpacity="0.55" stroke="#4c1d95" strokeWidth="3" strokeLinejoin="round" strokeDasharray="5 4" />
      </>
    );
  }
  return (
    <>
      <path d="M100 95 m-46 0 a46 46 0 0 1 46 -46" fill="none" stroke="#e11d48" strokeWidth="3" strokeDasharray="6 4" />
      <path d="M96 44 l8 5 l-8 5" fill="none" stroke="#e11d48" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="100" cy="95" r="4" fill="#e11d48" />
      <polygon points="62,98 92,98 70,126" fill="#f97316" fillOpacity="0.85" stroke="#7c2d12" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="103,57 103,87 131,65" fill="#9333ea" fillOpacity="0.55" stroke="#4c1d95" strokeWidth="3" strokeLinejoin="round" strokeDasharray="5 4" />
    </>
  );
}

export default function Badge({ category, goal, onPlayAgain, onChangeCategory }) {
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
  const Title = category === 'reflections' ? 'Reflections' : 'Rotations';

  return (
    <div className="rr-modal-backdrop">
      <div className="rr-badge-card">
        <div className="rr-badge-confetti" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} style={{ '--i': i }} />
          ))}
        </div>
        <p className="rr-badge-source">Rotation / Reflection Challenge</p>
        <svg className="rr-medal" viewBox="0 0 200 230" width="190" aria-hidden="true">
          <defs>
            <radialGradient id="rr-gold" cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#fff7c2" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#ca8a04" />
            </radialGradient>
          </defs>
          <path d="M62 120 L40 225 L70 205 L88 228 L100 140 Z" fill="#2563eb" />
          <path d="M138 120 L160 225 L130 205 L112 228 L100 140 Z" fill="#9333ea" />
          <circle cx="100" cy="95" r="80" fill="url(#rr-gold)" stroke="#a16207" strokeWidth="5" />
          <circle cx="100" cy="95" r="64" fill="none" stroke="#a16207" strokeWidth="2" strokeDasharray="4 5" />
          <MedalArt category={category} />
          <text x="100" y="155" textAnchor="middle" fontSize="20" fontWeight="800" fill="#713f12">{goal} in a row</text>
        </svg>

        <h2 className="rr-badge-title">{Title} Master</h2>
        <input
          className="rr-name-input"
          placeholder="Type your name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          aria-label="Your name"
        />
        <p className="rr-badge-text">
          got <strong>{goal} correct in a row</strong> on <strong>{category}</strong>
          <br />
          in the <strong>Rotation / Reflection Challenge</strong>
        </p>
        <p className="rr-badge-date">{date}</p>
        <div className="rr-badge-code" aria-label={`Badge code ${code}`}>
          <span>Badge code</span>
          <strong>{code}</strong>
        </div>
        <p className="rr-badge-hint">📸 Take a screenshot of this badge to get credit!</p>
        <div className="rr-badge-actions">
          <button className="rr-btn rr-btn-primary" onClick={onPlayAgain}>
            Play again
          </button>
          <button className="rr-btn" onClick={onChangeCategory}>
            Switch to {category === 'reflections' ? 'rotations' : 'reflections'}
          </button>
        </div>
      </div>
    </div>
  );
}
