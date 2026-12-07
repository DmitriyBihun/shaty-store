// Временный логотип (заглушка) — заменить на фирменный.
export default function Logo({ light = false }) {
  return (
    <span className={`logo ${light ? 'logo--light' : ''}`}>
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="8" fill="currentColor" />
        <path
          d="M21 11.5c-1-1.6-2.8-2.5-5-2.5-3 0-5 1.6-5 3.9 0 5 9.5 2.6 9.5 7 0 1.9-1.9 3.1-4.6 3.1-2.3 0-4.2-1-5.2-2.8"
          fill="none"
          stroke="var(--logo-ink)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      <span className="logo__text">
        Shaty<span className="logo__dot">.</span>Store
      </span>
    </span>
  )
}
