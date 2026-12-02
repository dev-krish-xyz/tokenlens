'use client'

import { IconAlertTriangle } from '@tabler/icons-react'
import { Button } from './Button.tsx'

export function ErrorState({
  title = "Couldn't load this data",
  detail,
  onRetry,
  compact = false,
}: {
  title?: string
  detail?: string
  onRetry?: () => void
  compact?: boolean
}) {
  return (
    <div className="tl-state tl-state-err" data-compact={compact || undefined} role="alert">
      <div className="tl-state-icon">
        <IconAlertTriangle size={18} stroke={1.6} />
      </div>
      <div className="tl-state-title">{title}</div>
      {detail && <p className="tl-state-detail">{detail}</p>}
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  )
}
