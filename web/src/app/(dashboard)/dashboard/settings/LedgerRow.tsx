'use client'

import { IconX } from '@tabler/icons-react'

// Presentational helpers for Ledger form and settings pages. A row is a ruled
// line: label and description on the left, the control on the right. Columns
// collapse to one when the page is narrow.

const ROW_STYLE: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
  gap: '12px 40px',
  alignItems: 'start',
  padding: '18px 0',
  borderBottom: '1px solid var(--border)',
}

type RowBase = {
  label: React.ReactNode
  hint?: React.ReactNode
  htmlFor?: string | undefined
  children: React.ReactNode
}

function RowLabel({ label, hint, htmlFor }: Omit<RowBase, 'children'>) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
      {htmlFor ? (
        <label htmlFor={htmlFor} style={{ fontSize: 14, fontWeight: 500, color: 'var(--t1)' }}>
          {label}
        </label>
      ) : (
        <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--t1)' }}>{label}</span>
      )}
      {hint && <span style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--t3)', maxWidth: '52ch' }}>{hint}</span>}
    </div>
  )
}

const CONTROL_STYLE: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }

export function LedgerRow({ label, hint, htmlFor, children }: RowBase) {
  return (
    <div style={ROW_STYLE}>
      <RowLabel label={label} hint={hint} htmlFor={htmlFor} />
      <div style={CONTROL_STYLE}>{children}</div>
    </div>
  )
}

export function LedgerFormRow({
  label,
  hint,
  htmlFor,
  children,
  onSubmit,
}: RowBase & { onSubmit: (e: React.FormEvent<HTMLFormElement>) => void }) {
  return (
    <form style={ROW_STYLE} onSubmit={onSubmit}>
      <RowLabel label={label} hint={hint} htmlFor={htmlFor} />
      <div style={CONTROL_STYLE}>{children}</div>
    </form>
  )
}

/** Inline feedback under a control: pending, saved or error text. */
export function RowNote({ tone, children }: { tone: 'err' | 'muted'; children: React.ReactNode }) {
  return (
    <span
      role={tone === 'err' ? 'alert' : 'status'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 12.5,
        lineHeight: 1.5,
        color: tone === 'err' ? 'var(--err)' : 'var(--t3)',
      }}
    >
      {children}
    </span>
  )
}

/** Banner for page-level outcomes (invite sent, checkout canceled). */
export function LedgerNotice({
  tone,
  children,
  onDismiss,
}: {
  tone: 'ok' | 'err'
  children: React.ReactNode
  onDismiss?: (() => void) | undefined
}) {
  return (
    <div
      role={tone === 'err' ? 'alert' : 'status'}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        minHeight: 44,
        padding: '0 6px 0 14px',
        borderRadius: 8,
        background: tone === 'err' ? 'var(--err-bg)' : 'var(--accent-bg)',
        color: tone === 'err' ? 'var(--err)' : 'var(--t1)',
        fontSize: 13.5,
      }}
    >
      <span style={{ flex: 1, minWidth: 0 }}>{children}</span>
      {onDismiss && (
        <button type="button" className="lg-icon-btn" aria-label="Dismiss" onClick={onDismiss}>
          <IconX size={14} stroke={2} aria-hidden />
        </button>
      )}
    </div>
  )
}
