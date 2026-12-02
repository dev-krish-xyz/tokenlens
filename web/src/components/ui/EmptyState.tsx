import Link from 'next/link'

export function EmptyState({
  icon,
  title,
  detail,
  action,
  compact = false,
}: {
  icon?: React.ReactNode
  title: string
  detail?: string
  action?: { href: string; label: string }
  compact?: boolean
}) {
  return (
    <div className="tl-state" data-compact={compact || undefined}>
      {icon && <div className="tl-state-icon">{icon}</div>}
      <div className="tl-state-title">{title}</div>
      {detail && <p className="tl-state-detail">{detail}</p>}
      {action && (
        <Link href={action.href} className="tl-btn tl-btn-secondary tl-btn-sm">
          {action.label}
        </Link>
      )}
    </div>
  )
}
