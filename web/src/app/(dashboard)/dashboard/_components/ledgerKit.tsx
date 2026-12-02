'use client'

// Small Ledger pieces shared by the Keys and Budgets pages: a form drawer,
// form fields, inline notices, cap status and the cap editor. Built from the
// existing lg-* classes plus inline styles on theme tokens.

import { useEffect, useId, useRef, useState } from 'react'
import { IconAlertCircle, IconBan, IconCircleCheck, IconClockHour4, IconMinus, IconX } from '@tabler/icons-react'
import { money, shortDay, type MonthInfo } from '../../../../components/ledger/format.ts'

// ── Drawer ───────────────────────────────────────────────────────────

export function FormDrawer({
  eyebrow,
  title,
  onClose,
  children,
}: {
  eyebrow: string
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  const titleId = useId()
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [])

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, zIndex: 39, background: 'var(--t1)', opacity: 0.12 }}
      />
      <aside className="lg-drawer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="lg-drawer-h">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <span className="lg-muted" style={{ fontSize: 12.5 }}>
              {eyebrow}
            </span>
            <h2 id={titleId} className="lg-ellip" style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>
              {title}
            </h2>
          </div>
          <button type="button" className="lg-icon-btn" aria-label="Close" onClick={onClose}>
            <IconX size={16} stroke={1.8} />
          </button>
        </div>
        {children}
      </aside>
    </>
  )
}

/** Sticky action bar at the bottom of a drawer. */
export function DrawerFoot({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        marginTop: 'auto',
        position: 'sticky',
        bottom: 0,
        display: 'flex',
        justifyContent: 'flex-end',
        gap: 8,
        padding: '14px 20px',
        borderTop: '1px solid var(--border)',
        background: 'var(--elevated)',
      }}
    >
      {children}
    </div>
  )
}

// ── Form fields ──────────────────────────────────────────────────────

export const inputStyle: React.CSSProperties = {
  width: '100%',
  height: 36,
  padding: '0 12px',
  border: '1px solid var(--border-strong)',
  borderRadius: 8,
  background: 'var(--bg)',
  color: 'var(--t1)',
  font: 'inherit',
  fontSize: 13.5,
  boxSizing: 'border-box',
}

export function Field({
  id,
  label,
  hint,
  optional = false,
  children,
}: {
  id: string
  label: string
  hint?: React.ReactNode
  optional?: boolean
  children: React.ReactNode
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={id} style={{ fontSize: 13, fontWeight: 500, color: 'var(--t1)' }}>
        {label}
        {optional && (
          <span className="lg-muted" style={{ fontWeight: 400, marginLeft: 6 }}>
            optional
          </span>
        )}
      </label>
      {children}
      {hint && (
        <span id={`${id}-hint`} style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--t3)' }}>
          {hint}
        </span>
      )}
    </div>
  )
}

/** A dollar amount input with a leading $ affix. */
export function MoneyInput({
  id,
  value,
  onChange,
  placeholder,
  autoFocus,
  required,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  autoFocus?: boolean
  required?: boolean
}) {
  return (
    <div style={{ position: 'relative' }}>
      <span
        aria-hidden
        className="lg-muted"
        style={{ position: 'absolute', left: 12, top: 0, bottom: 0, display: 'flex', alignItems: 'center', fontSize: 13.5 }}
      >
        $
      </span>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0.01"
        max="1000000"
        step="0.01"
        className="lg-num"
        style={{ ...inputStyle, paddingLeft: 24 }}
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        required={required}
        aria-describedby={`${id}-hint`}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      style={{
        display: 'grid',
        gridTemplateColumns: '18px minmax(0, 1fr)',
        gap: 10,
        padding: '10px 12px',
        borderRadius: 8,
        background: 'var(--err-bg)',
        fontSize: 13.5,
        lineHeight: 1.5,
        color: 'var(--t1)',
      }}
    >
      <IconAlertCircle size={16} stroke={2} color="var(--err)" style={{ marginTop: 2 }} aria-hidden />
      <span>{children}</span>
    </div>
  )
}

/** Inline confirm strip shown under a ruled row before a destructive action. */
export function ConfirmStrip({
  text,
  confirmLabel,
  pendingLabel,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  text: React.ReactNode
  confirmLabel: string
  pendingLabel: string
  pending: boolean
  error?: string | null | undefined
  onCancel: () => void
  onConfirm: () => void
}) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  useEffect(() => cancelRef.current?.focus(), [])
  return (
    <div
      className="lg-row"
      role="group"
      aria-label="Confirm delete"
      style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '12px 6px 14px', background: 'var(--err-bg)' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <IconAlertCircle size={16} stroke={2} color="var(--err)" aria-hidden />
        <span style={{ flex: '1 1 260px', fontSize: 13.5, lineHeight: 1.5 }}>{text}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button ref={cancelRef} type="button" className="lg-btn" onClick={onCancel} disabled={pending}>
            Cancel
          </button>
          <button
            type="button"
            className="lg-btn"
            onClick={onConfirm}
            disabled={pending}
            style={{ background: 'var(--err)', borderColor: 'var(--err)', color: 'var(--bg)' }}
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
      {error && <Notice>{error}</Notice>}
    </div>
  )
}

// ── Cap status ───────────────────────────────────────────────────────

/** ISO date a key is expected to hit its cap this month, or null if it will not. */
export function capDate(spend: number, cap: number, month: MonthInfo): string | null {
  const elapsed = Math.max(1, month.dayOfMonth - 1 + month.todayElapsed)
  const rate = spend / elapsed
  if (rate <= 0 || spend >= cap) return null
  const daysOut = (cap - spend) / rate
  const idx = Math.floor(month.dayOfMonth - 1 + month.todayElapsed + daysOut)
  return idx < month.daysInMonth ? (month.dates[idx] ?? null) : null
}

export type CapState = { kind: 'blocked' | 'risk' | 'ok'; hit: string | null }

export function capState(spend: number, cap: number, percentage: number, month: MonthInfo): CapState {
  if (percentage >= 100) return { kind: 'blocked', hit: null }
  const hit = capDate(spend, cap, month)
  return hit ? { kind: 'risk', hit } : { kind: 'ok', hit: null }
}

export function capColor(kind: CapState['kind']): string {
  return kind === 'blocked' ? 'var(--err)' : kind === 'risk' ? 'var(--warn)' : 'var(--t2)'
}

/** Today's position in the month as a percentage, for meter ticks. */
export function todayTick(month: MonthInfo): number {
  return ((month.dayOfMonth - 1 + month.todayElapsed) / month.daysInMonth) * 100
}

export function CapStatus({ state }: { state: CapState | null }) {
  const base: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, whiteSpace: 'nowrap' }
  if (!state)
    return (
      <span style={{ ...base, color: 'var(--t3)' }}>
        <IconMinus size={14} stroke={2} aria-hidden />
        No cap
      </span>
    )
  if (state.kind === 'blocked')
    return (
      <span style={{ ...base, color: 'var(--err)', fontWeight: 500 }}>
        <IconBan size={14} stroke={2} aria-hidden />
        Blocking requests
      </span>
    )
  if (state.kind === 'risk')
    return (
      <span style={{ ...base, color: 'var(--warn)', fontWeight: 500 }}>
        <IconClockHour4 size={14} stroke={2} aria-hidden />
        Hits cap ~{state.hit ? shortDay(state.hit) : 'soon'}
      </span>
    )
  return (
    <span style={{ ...base, color: 'var(--t2)' }}>
      <IconCircleCheck size={14} stroke={2} color="var(--t3)" aria-hidden />
      On pace
    </span>
  )
}

export function TickNote({ month }: { month: MonthInfo }) {
  return (
    <p className="lg-muted" style={{ margin: '10px 0 0', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ width: 1.5, height: 12, background: 'var(--t1)', opacity: 0.45, borderRadius: 1 }} />
      Tick marks today, day {month.dayOfMonth} of {month.daysInMonth}
    </p>
  )
}

// ── Cap editor ───────────────────────────────────────────────────────

/** Drawer to set, change or remove a monthly cap. Callers own the mutation. */
export function CapDrawer({
  eyebrow,
  title,
  current,
  spend,
  explain,
  pending,
  error,
  onSave,
  onClose,
}: {
  eyebrow: string
  title: string
  current: number | null
  spend?: number | undefined
  explain: string
  pending: boolean
  error?: string | null | undefined
  onSave: (cap: number | null) => void
  onClose: () => void
}) {
  const [value, setValue] = useState(current != null ? String(current) : '')
  const parsed = value.trim() === '' ? null : Number(value)
  const invalid = parsed != null && (!Number.isFinite(parsed) || parsed <= 0 || parsed > 1_000_000)
  const unchanged = parsed === current
  return (
    <FormDrawer eyebrow={eyebrow} title={title} onClose={onClose}>
      <form
        style={{ display: 'flex', flexDirection: 'column', flex: 1 }}
        onSubmit={(e) => {
          e.preventDefault()
          if (!invalid) onSave(parsed)
        }}
      >
        <div className="lg-drawer-sec" style={{ gap: 18 }}>
          {error && <Notice>{error}</Notice>}
          <Field
            id="cap-amount"
            label="Monthly cap"
            hint={
              <>
                {explain} Leave blank for no cap.
                {spend != null && (
                  <>
                    {' '}
                    Spent so far this month: <span className="lg-num">{money(spend)}</span>.
                  </>
                )}
              </>
            }
          >
            <MoneyInput id="cap-amount" value={value} onChange={setValue} placeholder="No cap" autoFocus />
          </Field>
          {invalid && <Notice>Enter an amount between $0.01 and $1,000,000.</Notice>}
        </div>
        <DrawerFoot>
          {current != null && (
            <button
              type="button"
              className="lg-btn"
              style={{ marginRight: 'auto' }}
              disabled={pending}
              onClick={() => onSave(null)}
            >
              Remove cap
            </button>
          )}
          <button type="button" className="lg-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="lg-btn" data-variant="primary" disabled={pending || invalid || unchanged}>
            {pending ? 'Saving…' : 'Save cap'}
          </button>
        </DrawerFoot>
      </form>
    </FormDrawer>
  )
}
