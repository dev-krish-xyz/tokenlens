/**
 * Illustrative numbers for the landing page's product shots. They describe one
 * made-up workspace in November 2026 and are only ever rendered inside faux
 * dashboard UI, never as marketing claims.
 */

export const MONTH_CAP = 20_000
export const MONTH_LABEL = 'November'
export const DAYS_IN_MONTH = 30

/** Spend per day so far in November. The last entry is today, still partial. */
export const NOV_DAILY: number[] = [
  412, 618, 655, 672, 640, 598, 431, 452, 702, 772, 801, 765, 742, 540, 512, 824, 846, 356.17,
]

export const NOV_DATES: string[] = Array.from(
  { length: DAYS_IN_MONTH },
  (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`,
)

export const NOV_PROJECTION = { mid: 19_240, low: 18_310, high: 20_470, ratePerDay: 658.49 }

export function sum(values: number[]): number {
  return Math.round(values.reduce((a, b) => a + b, 0) * 100) / 100
}

/** Index of the first day whose running total reaches `amount`, or -1. */
export function dayReaching(daily: number[], amount: number): number {
  let total = 0
  for (let i = 0; i < daily.length; i++) {
    total += daily[i] ?? 0
    if (total >= amount) return i
  }
  return -1
}

/* ── Keys closest to cap ─────────────────────────────────────────────── */

export type KeyCap = { name: string; spend: number; cap: number; note: string }

export const KEY_CAPS: KeyCap[] = [
  { name: 'batch-backfill', spend: 1_000, cap: 1_000, note: 'blocking new requests' },
  { name: 'support-bot-prod', spend: 3_640.55, cap: 4_000, note: 'hits cap ~Nov 21' },
  { name: 'search-rerank', spend: 1_951.2, cap: 2_500, note: 'hits cap ~Nov 26' },
  { name: 'docs-assistant', spend: 612.4, cap: 1_500, note: 'on pace' },
]

export function pctOf(spend: number, cap: number): number {
  return cap > 0 ? (spend / cap) * 100 : 0
}

export type Tone = 'bad' | 'risk' | 'ok'

/** Ledger colour rule: red only at the cap, amber when the key is on course to hit it. */
export function capTone(k: KeyCap): Tone {
  if (k.spend >= k.cap) return 'bad'
  return k.note.startsWith('hits cap') ? 'risk' : 'ok'
}

/* ── 30-day spend by model ───────────────────────────────────────────── */

export const MODELS = [
  { key: 'gpt', label: 'gpt-4.1', total: 7_684.1 },
  { key: 'claude', label: 'claude-sonnet-4.5', total: 5_061.38 },
  { key: 'gemini', label: 'gemini-2.5-pro', total: 2_544.92 },
] as const

export const OTHER_TOTAL = 2_621.27
export const THIRTY_DAY_TOTAL = 17_911.67

/** Relative day weights (weekday rhythm plus a mid-month rise), last day partial. */
const WEIGHTS = [
  0.82, 0.86, 0.62, 0.58, 0.9, 0.95, 0.97, 1.0, 0.98, 0.7, 0.66, 1.02, 1.06, 1.1, 1.08, 1.04, 0.74, 0.7, 1.12,
  1.18, 1.2, 1.14, 1.1, 0.78, 0.72, 1.22, 1.26, 1.3, 1.24, 0.52,
]

/** Per-model mix drifts slowly so the stacks don't look stamped. */
function mixFor(day: number): [number, number, number, number] {
  const t = day / (WEIGHTS.length - 1)
  const gpt = 0.45 - 0.04 * t
  const claude = 0.26 + 0.05 * t
  const gemini = 0.14 + 0.01 * Math.sin(day / 3)
  return [gpt, claude, gemini, 1 - gpt - claude - gemini]
}

export type StackDay = { day: string; parts: number[] }

/**
 * Thirty days ending today (Nov 18), stacked gpt / claude / gemini / other.
 * Each model's column sums to its 30-day total.
 */
export function thirtyDays(): StackDay[] {
  const totals = [MODELS[0].total, MODELS[1].total, MODELS[2].total, OTHER_TOTAL]
  const raw = WEIGHTS.map((w, i) => mixFor(i).map((m) => m * w))
  const colSums = [0, 1, 2, 3].map((s) => raw.reduce((a, r) => a + (r[s] ?? 0), 0))
  const start = Date.UTC(2026, 9, 20) // Oct 20 → Nov 18
  return raw.map((r, i) => ({
    day: new Date(start + i * 86_400_000).toISOString().slice(0, 10),
    parts: r.map((v, s) => Math.round(((v / (colSums[s] ?? 1)) * (totals[s] ?? 0)) * 100) / 100),
  }))
}

/* ── A retry loop meeting its cap ────────────────────────────────────── */

export const LOOP_CAP = 1_000

export type LoopPoint = { time: string; capped: number; uncapped: number; blocked: boolean }

/**
 * One night on a key with a $1,000 monthly cap, every ten minutes from 00:00
 * to 08:00 UTC. Normal traffic until 01:40, then a retry loop. `uncapped` is
 * what the loop would have spent with nothing in the way; `capped` is what the
 * gateway let through: it stops at the cap and stays there.
 */
export function overnight(): LoopPoint[] {
  const out: LoopPoint[] = []
  let spend = 760
  for (let i = 0; i <= 48; i++) {
    if (i > 0) spend += i <= 10 ? 8 : 46
    const h = Math.floor(i / 6)
    const m = (i % 6) * 10
    const blocked = spend > LOOP_CAP
    out.push({
      time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
      uncapped: spend,
      capped: blocked ? 999.98 : spend,
      blocked,
    })
  }
  return out
}
