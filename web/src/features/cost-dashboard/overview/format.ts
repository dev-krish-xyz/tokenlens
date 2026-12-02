export function fmtMoney(n: number, digits = 2): string {
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`
}

export function fmtCompact(n: number): string {
  const abs = Math.abs(n)
  if (abs >= 1000) return `$${(n / 1000).toFixed(abs >= 10_000 ? 0 : 1)}k`
  if (abs >= 100) return fmtMoney(n, 0)
  if (abs >= 1) return fmtMoney(n, 2)
  return fmtMoney(n, 4)
}

export function fmtDay(iso: string): string {
  const p = iso.split('-').map(Number)
  return new Date(p[0] ?? 2000, (p[1] ?? 1) - 1, p[2] ?? 1).toLocaleDateString(
    'en-US',
    { month: 'short', day: 'numeric' },
  )
}

export function localIso(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export type DayPoint = { day: string; totalCost: number; requestCount: number }

export function fillDays(rows: DayPoint[], days: number): DayPoint[] {
  const map = new Map(rows.map((r) => [r.day, r]))
  const out: DayPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - i)
    const iso = localIso(d)
    out.push(map.get(iso) ?? { day: iso, totalCost: 0, requestCount: 0 })
  }
  return out
}

export function barTone(pct: number): string {
  if (pct >= 100) return 'var(--err)'
  if (pct >= 80) return 'var(--warn)'
  return 'var(--ok)'
}

export type PeriodDelta = { change: number; priorDays: number }

/**
 * Daily-average change of the later half of `series` against the earlier half.
 * Returns null when there is no prior activity to compare against — a jump
 * from $0 is not "+100%", it is simply new.
 */
export function periodDelta(
  series: DayPoint[],
  key: 'totalCost' | 'requestCount' = 'totalCost',
): PeriodDelta | null {
  if (series.length < 4) return null
  const mid = Math.floor(series.length / 2)
  const prior = series.slice(0, mid)
  const recent = series.slice(mid)
  const a = prior.reduce((s, d) => s + d[key], 0) / prior.length
  const b = recent.reduce((s, d) => s + d[key], 0) / recent.length
  if (a === 0) return null
  return { change: (b - a) / a, priorDays: prior.length }
}

export function fmtDelta(n: number): string {
  const pct = Math.round(n * 100)
  if (pct === 0) return '0%'
  return `${pct > 0 ? '+' : ''}${pct}%`
}

type WarnRow = { keyName: string; percentage: number }

export function budgetCopy(
  blocked: number,
  warning: WarnRow[],
  ws: { remaining: number; cap: number; percentage: number } | null | undefined,
  cappedKeys: number,
): { value: string; hint: string; color: string } {
  if (blocked > 0 || (ws && ws.percentage >= 100)) {
    return {
      value: blocked > 0 ? `${blocked} blocked` : 'Blocked',
      hint: 'Over cap — requests return 429',
      color: 'var(--err)',
    }
  }
  if (warning.length > 0 || (ws && ws.percentage >= 80)) {
    return {
      value: 'At risk',
      hint:
        warning[0] !== undefined
          ? `${warning[0].keyName} at ${Math.round(warning[0].percentage)}%`
          : `${Math.round(ws?.percentage ?? 0)}% of workspace`,
      color: 'var(--warn)',
    }
  }
  if (ws) {
    return {
      value: `${fmtCompact(Math.max(0, ws.remaining))} left`,
      hint: `${Math.round(ws.percentage)}% of ${fmtCompact(ws.cap)} workspace`,
      color: 'var(--ok)',
    }
  }
  if (cappedKeys > 0) {
    return {
      value: 'Healthy',
      hint: `${cappedKeys} key${cappedKeys === 1 ? '' : 's'} with a cap`,
      color: 'var(--ok)',
    }
  }
  return { value: 'No cap', hint: 'Set a monthly limit on a key', color: 'var(--t3)' }
}
