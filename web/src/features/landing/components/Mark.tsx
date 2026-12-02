/** The TokenLens mark as the dashboard sidebar draws it: an ink tile with a lens. */
export function Mark({ size = 22, ink = 'var(--lp-ink)', paper = 'var(--lp-paper)' }: { size?: number; ink?: string; paper?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false">
      <rect x="2" y="2" width="20" height="20" rx="5" fill={ink} />
      <circle cx="11.5" cy="11.5" r="4.5" fill="none" stroke={paper} strokeWidth="2" />
      <path d="M15 15l3.5 3.5" stroke={paper} strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`lp-wordmark ${className}`}>
      <Mark />
      <span>TokenLens</span>
    </span>
  )
}
