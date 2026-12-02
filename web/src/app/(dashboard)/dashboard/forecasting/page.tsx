'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { IconAlertTriangle, IconArrowDown, IconArrowUp, IconCircleCheck, IconClockHour4 } from '@tabler/icons-react'
import { trpc } from '../../../../trpc/client.ts'
import { BurnChart, type Projection } from '../../../../components/ledger/BurnChart.tsx'
import {
  Empty,
  Meter,
  Section,
  SectionError,
  Skel,
  StatStrip,
  StatStripSkeleton,
  type StatItem,
} from '../../../../components/ledger/primitives.tsx'
import {
  change,
  lastDays,
  money,
  moneyAuto,
  monthInfo,
  pct,
  shortDay,
  signedPct,
  type MonthInfo,
} from '../../../../components/ledger/format.ts'
import { providerName } from '../../../../features/cost-dashboard/overview/OverviewPage.tsx'

// Growth steps for the "if traffic grows" table, applied to next month's run rate.
const GROWTH = [0, 0.1, 0.25, 0.5, 1] as const
// A model's recent trend is only meaningful with enough complete days behind it.
const TREND_MIN_DAYS = 10

export default function ForecastPage() {
  const month = useMemo(() => monthInfo(), [])
  const next = useMemo(() => {
    const [y, m] = month.key.split('-').map(Number)
    return monthInfo(new Date(Date.UTC(y ?? 1970, m ?? 1, 1)))
  }, [month])
  const trailingDates = useMemo(() => lastDays(31).slice(0, -1), [])

  const mtdQ = trpc.cost.getDailySpend.useQuery({ days: month.dayOfMonth })
  const byModelQ = trpc.cost.getDailySpendByModel.useQuery({ days: month.dayOfMonth })
  const trailQ = trpc.cost.getDailySpend.useQuery({ days: 31 })
  const wsQ = trpc.budget.getWorkspaceBudgetStatus.useQuery()

  const elapsedDates = useMemo(() => month.dates.slice(0, month.dayOfMonth), [month])
  const daily = useMemo(() => {
    const map = new Map((mtdQ.data ?? []).map((r) => [r.day, r.totalCost]))
    return elapsedDates.map((d) => map.get(d) ?? 0)
  }, [mtdQ.data, elapsedDates])
  const projection = useMemo(() => project(daily, month), [daily, month])
  const mtd = daily.reduce((a, b) => a + b, 0)
  const cap = wsQ.data?.cap ?? null

  // Trailing 30 complete days, today excluded so a partial day does not drag the average.
  const trailingAvg = useMemo(() => {
    const map = new Map((trailQ.data ?? []).map((r) => [r.day, r.totalCost]))
    return trailingDates.reduce((a, d) => a + (map.get(d) ?? 0), 0) / trailingDates.length
  }, [trailQ.data, trailingDates])

  const models = useMemo(() => {
    const byKey = new Map<string, { model: string; provider: string; daily: number[] }>()
    const idx = new Map(elapsedDates.map((d, i) => [d, i]))
    for (const r of byModelQ.data ?? []) {
      const i = idx.get(r.day)
      if (i == null) continue
      const key = `${r.provider}:${r.model}`
      const entry = byKey.get(key) ?? { model: r.model, provider: r.provider, daily: new Array<number>(elapsedDates.length).fill(0) }
      entry.daily[i] = (entry.daily[i] ?? 0) + r.totalCost
      byKey.set(key, entry)
    }
    return [...byKey.entries()]
      .map(([key, e]) => {
        const p = project(e.daily, month)
        const complete = e.daily.slice(0, -1)
        const recent = complete.slice(-7)
        const trend =
          complete.length >= TREND_MIN_DAYS ? change(recent.reduce((a, b) => a + b, 0) / recent.length, p.ratePerDay) : null
        return { key, model: e.model, provider: e.provider, mtd: e.daily.reduce((a, b) => a + b, 0), rate: p.ratePerDay, mid: p.mid, trend }
      })
      .filter((m) => m.mtd > 0)
      .sort((a, b) => b.mid - a.mid)
  }, [byModelQ.data, elapsedDates, month])

  const noSpend = mtdQ.isSuccess && mtd === 0

  return (
    <div className="lg">
      <header className="lg-head">
        <div>
          <h1>Forecast</h1>
          <div className="lg-head-sub">
            Where {month.label} will close and what {next.label} costs at the same pace. Days are UTC.
          </div>
        </div>
      </header>

      <ForecastHero
        month={month}
        daily={daily}
        mtd={mtd}
        cap={cap}
        projection={projection}
        loading={mtdQ.isLoading || wsQ.isLoading}
        error={mtdQ.isError}
        onRetry={() => void mtdQ.refetch()}
      />

      <Section
        title="Run rate by model"
        meta={`${month.label} to date, projected to ${shortDay(month.dates[month.daysInMonth - 1] ?? '')}`}
      >
        {byModelQ.isError ? (
          <SectionError onRetry={() => void byModelQ.refetch()} />
        ) : (
          <ModelRates rows={models} loading={byModelQ.isLoading} total={projection.mid} />
        )}
      </Section>

      <Section title={`${next.label} at this rate`} meta={`${next.daysInMonth} days`} soft>
        {mtdQ.isLoading || trailQ.isLoading || wsQ.isLoading ? (
          <StatStripSkeleton labels={['At this month’s rate', 'At the 30-day average', 'Against workspace cap', 'Daily spend that fits the cap']} />
        ) : mtdQ.isError || trailQ.isError ? (
          <SectionError onRetry={() => void (mtdQ.isError ? mtdQ.refetch() : trailQ.refetch())} />
        ) : noSpend && trailingAvg === 0 ? (
          <Empty title="Nothing to project yet">Next month’s figures appear once there is spend to measure a rate from.</Empty>
        ) : (
          <NextMonth month={month} next={next} projection={projection} trailingAvg={trailingAvg} cap={cap} />
        )}
      </Section>

      <Section
        title="If traffic grows"
        meta={`${next.label}, from this month’s daily rate`}
      >
        {mtdQ.isLoading || wsQ.isLoading ? (
          [0, 1, 2, 3].map((i) => (
            <div key={i} className="lg-row" style={{ height: 44, display: 'flex', alignItems: 'center' }}>
              <Skel h={12} />
            </div>
          ))
        ) : mtdQ.isError ? (
          <SectionError onRetry={() => void mtdQ.refetch()} />
        ) : noSpend ? (
          <Empty title="Nothing to scale yet">Growth scenarios use this month’s daily rate, which is still zero.</Empty>
        ) : (
          <Growth base={projection.ratePerDay * next.daysInMonth} cap={cap} />
        )}
      </Section>

      <footer className="lg-muted" style={{ fontSize: 12.5, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
        Projections use the average of this month’s complete days. The range covers 80% of outcomes given day-to-day
        variation. All amounts in USD at list price.
      </footer>
    </div>
  )
}

// ── Hero: month-end projection ───────────────────────────────────────

function ForecastHero({
  month,
  daily,
  mtd,
  cap,
  projection,
  loading,
  error,
  onRetry,
}: {
  month: MonthInfo
  daily: number[]
  mtd: number
  cap: number | null
  projection: Projection
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const daysLeft = month.daysInMonth - month.dayOfMonth
  const capStatus = useMemo(() => capOutlook(daily, month, cap, projection), [daily, month, cap, projection])
  const empty = !loading && !error && mtd === 0

  return (
    <section
      aria-labelledby="fc-hero"
      className="lg-cols"
      style={{ padding: '28px 0 30px', borderTop: '1px solid var(--rule)', borderBottom: '1px solid var(--border)', gap: '32px 56px' }}
    >
      <div style={{ flex: '1 1 300px', maxWidth: 360, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 id="fc-hero" style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
            {month.label} month-end forecast
          </h2>
          {loading ? (
            <Skel w={240} h={48} />
          ) : (
            <span className="lg-num" style={{ fontSize: 48, fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1 }}>
              {error ? '–' : money(projection.mid, 0)}
            </span>
          )}
          {!loading && !error && mtd > 0 && (
            <span className="lg-num lg-muted" style={{ fontSize: 14 }}>
              likely between {money(projection.low, 0)} and {money(projection.high, 0)}
            </span>
          )}
          {!loading && !error && mtd > 0 && <CapLine status={capStatus} cap={cap} />}
        </div>
        {!loading && !error && (
          <dl className="lg-dl lg-num">
            <dt>Spent so far</dt>
            <dd>{money(mtd)}</dd>
            <dt>Daily run rate</dt>
            <dd>{money(projection.ratePerDay)}</dd>
            <dt>Workspace cap</dt>
            <dd>{cap != null ? money(cap, 0) : <Link href="/dashboard/budget">Set a cap</Link>}</dd>
            {cap != null && (
              <>
                <dt>Reaches cap</dt>
                <dd style={{ color: capStatus.kind === 'reached' ? 'var(--err)' : capStatus.kind === 'will-pass' ? 'var(--warn)' : undefined }}>
                  {capStatus.kind === 'reached'
                    ? `Reached ${shortDay(capStatus.date)}`
                    : capStatus.kind === 'will-pass'
                      ? `Around ${shortDay(capStatus.date)}`
                      : 'Not this month'}
                </dd>
              </>
            )}
            <dt>Days left</dt>
            <dd>{daysLeft}</dd>
          </dl>
        )}
      </div>
      <div style={{ flex: '999 1 460px', minWidth: 0 }}>
        {error ? (
          <SectionError onRetry={onRetry} />
        ) : loading ? (
          <Skel h={300} />
        ) : empty ? (
          <Empty title={`No spend in ${month.label} yet`} action={<Link href="/dashboard/logs">View requests</Link>}>
            The forecast starts once a request with a cost goes through the gateway this month.
          </Empty>
        ) : (
          <BurnChart daily={daily} dates={month.dates} cap={cap} projection={projection} />
        )}
      </div>
    </section>
  )
}

type CapStatus =
  | { kind: 'none' }
  | { kind: 'under' }
  | { kind: 'reached'; date: string }
  | { kind: 'will-pass'; date: string }

function CapLine({ status, cap }: { status: CapStatus; cap: number | null }) {
  const line = (icon: React.ReactNode, color: string, text: React.ReactNode) => (
    <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.5, color: 'var(--t2)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
      <span style={{ display: 'inline-flex', paddingTop: 2, color }}>{icon}</span>
      <span>{text}</span>
    </p>
  )
  if (status.kind === 'none' || cap == null)
    return line(
      <IconCircleCheck size={16} stroke={2} aria-hidden />,
      'var(--t3)',
      <>No workspace cap is set, so nothing will be blocked.</>,
    )
  if (status.kind === 'reached')
    return line(
      <IconAlertTriangle size={16} stroke={2} aria-label="Critical" />,
      'var(--err)',
      <>
        <strong style={{ color: 'var(--err)', fontWeight: 500 }}>Cap reached.</strong> Spend passed the {money(cap, 0)} cap on{' '}
        {shortDay(status.date)}. New requests are blocked until it is raised or the month ends.
      </>,
    )
  if (status.kind === 'will-pass')
    return line(
      <IconClockHour4 size={16} stroke={2} aria-label="Warning" />,
      'var(--warn)',
      <>
        <strong style={{ color: 'var(--warn)', fontWeight: 500 }}>At risk.</strong> At this rate spend reaches the {money(cap, 0)} cap
        around <span className="lg-num" style={{ color: 'var(--t1)' }}>{shortDay(status.date)}</span>, then requests are blocked.
      </>,
    )
  return line(
    <IconCircleCheck size={16} stroke={2} aria-hidden />,
    'var(--accent)',
    <>
      <strong style={{ color: 'var(--t1)', fontWeight: 500 }}>On pace.</strong> Expected to stay under the {money(cap, 0)} cap.
    </>,
  )
}

/** Whether and when the running total reaches the cap this month. */
function capOutlook(daily: number[], month: MonthInfo, cap: number | null, projection: Projection): CapStatus {
  if (cap == null) return { kind: 'none' }
  let run = 0
  for (let i = 0; i < daily.length; i++) {
    run += daily[i] ?? 0
    if (run >= cap) return { kind: 'reached', date: month.dates[i] ?? '' }
  }
  if (projection.ratePerDay <= 0) return { kind: 'under' }
  const daysOut = (cap - run) / projection.ratePerDay
  const idx = Math.floor(month.dayOfMonth - 1 + month.todayElapsed + daysOut)
  return idx < month.daysInMonth ? { kind: 'will-pass', date: month.dates[idx] ?? '' } : { kind: 'under' }
}

/** Run-rate projection with an 80% band from day-to-day variance. Same method as the Overview. */
function project(daily: number[], month: MonthInfo): Projection {
  const mtd = daily.reduce((a, b) => a + b, 0)
  const complete = daily.slice(0, -1)
  const rate = complete.length
    ? complete.reduce((a, b) => a + b, 0) / complete.length
    : (daily[0] ?? 0) / Math.max(0.05, month.todayElapsed)
  const remaining = month.daysInMonth - month.dayOfMonth + (1 - month.todayElapsed)
  const today = daily[daily.length - 1] ?? 0
  const todayLeft = Math.max(0, rate - today) * 1
  const mid = mtd + todayLeft + rate * (month.daysInMonth - month.dayOfMonth)
  const mean = rate
  const variance = complete.length > 1 ? complete.reduce((a, v) => a + (v - mean) ** 2, 0) / (complete.length - 1) : (rate * 0.2) ** 2
  const spread = 1.28 * Math.sqrt(variance) * Math.sqrt(Math.max(0, remaining))
  return { mid, low: Math.max(mtd, mid - spread), high: mid + spread, ratePerDay: rate }
}

// ── Run rate by model ────────────────────────────────────────────────

const MODEL_COLS = 'minmax(170px, 1.5fr) 96px 110px 104px 96px 128px minmax(150px, 1fr)'

type ModelRate = { key: string; model: string; provider: string; mtd: number; rate: number; mid: number; trend: number | null }

function ModelRates({ rows, loading, total }: { rows: ModelRate[]; loading: boolean; total: number }) {
  const top = rows[0]?.mid ?? 0
  const sum = rows.reduce((a, r) => a + r.mid, 0) || total
  return (
    <div className="lg-scroll">
      <div style={{ minWidth: 880 }}>
        <div className="lg-th" style={{ display: 'grid', gridTemplateColumns: MODEL_COLS, gap: 14, height: 36, alignItems: 'center' }}>
          <span>Model</span>
          <span>Provider</span>
          <span className="lg-r">Spent so far</span>
          <span className="lg-r">Per day</span>
          <span className="lg-r" title="Last 7 complete days against the month average">7-day trend</span>
          <span
            className="lg-r"
            style={{ color: 'var(--t1)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}
          >
            Month-end
            <IconArrowDown size={12} stroke={2.2} aria-label="sorted descending" />
          </span>
          <span>Share of forecast</span>
        </div>
        {loading &&
          [0, 1, 2, 3].map((i) => (
            <div key={i} className="lg-row" style={{ height: 44, display: 'flex', alignItems: 'center' }}>
              <Skel h={12} />
            </div>
          ))}
        {!loading && rows.length === 0 && (
          <Empty title="No model spend this month">Each model gets a run rate once it has spend in the current month.</Empty>
        )}
        {rows.map((r) => (
          <div
            key={r.key}
            className="lg-row"
            style={{ display: 'grid', gridTemplateColumns: MODEL_COLS, gap: 14, height: 44, alignItems: 'center', fontSize: 13.5 }}
          >
            <span className="lg-id lg-ellip">{r.model}</span>
            <span className="lg-2">{providerName(r.provider)}</span>
            <span className="lg-num lg-r lg-2">{money(r.mtd)}</span>
            <span className="lg-num lg-r lg-2">{moneyAuto(r.rate)}</span>
            <span className="lg-num lg-r" style={{ fontSize: 13, color: 'var(--t2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 2 }}>
              {r.trend == null ? (
                <span className="lg-muted">–</span>
              ) : (
                <>
                  {r.trend > 0 && <IconArrowUp size={12} stroke={2.4} aria-label="up" />}
                  {r.trend < 0 && <IconArrowDown size={12} stroke={2.4} aria-label="down" />}
                  {signedPct(r.trend)}
                </>
              )}
            </span>
            <span className="lg-num lg-r" style={{ fontWeight: 500 }}>{money(r.mid)}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Meter pct={top ? (r.mid / top) * 100 : 0} color="var(--t1)" />
              <span className="lg-num lg-muted" style={{ fontSize: 12.5, width: 44, textAlign: 'right', flex: 'none' }}>
                {sum ? pct((r.mid / sum) * 100) : '0%'}
              </span>
            </span>
          </div>
        ))}
        {!loading && rows.length > 1 && (
          <div
            style={{ display: 'grid', gridTemplateColumns: MODEL_COLS, gap: 14, height: 46, alignItems: 'center', fontSize: 13.5, fontWeight: 600, borderBottom: '1px solid var(--rule)' }}
          >
            <span>Total</span>
            <span />
            <span className="lg-num lg-r">{money(rows.reduce((a, r) => a + r.mtd, 0))}</span>
            <span className="lg-num lg-r">{moneyAuto(rows.reduce((a, r) => a + r.rate, 0))}</span>
            <span />
            <span className="lg-num lg-r">{money(sum)}</span>
            <span className="lg-num lg-muted" style={{ fontWeight: 400, fontSize: 12.5 }}>100%</span>
          </div>
        )}
        {!loading && rows.length > 0 && (
          <p className="lg-muted" style={{ margin: '12px 0 0', fontSize: 12.5 }}>
            Trend compares the last 7 complete days with the month average. It needs {TREND_MIN_DAYS} complete days.
          </p>
        )}
      </div>
    </div>
  )
}

// ── Next month ───────────────────────────────────────────────────────

function NextMonth({
  month,
  next,
  projection,
  trailingAvg,
  cap,
}: {
  month: MonthInfo
  next: MonthInfo
  projection: Projection
  trailingAvg: number
  cap: number | null
}) {
  const atRate = projection.ratePerDay * next.daysInMonth
  const atTrailing = trailingAvg * next.daysInMonth
  const vsThis = change(atRate, projection.mid)
  const items: StatItem[] = [
    {
      label: 'At this month’s rate',
      value: money(atRate, 0),
      delta:
        vsThis == null
          ? { value: 'no rate yet', tone: 'muted' }
          : {
              value: `${signedPct(vsThis)} vs ${month.label} forecast`,
              direction: vsThis > 0 ? 'up' : vsThis < 0 ? 'down' : null,
            },
    },
    {
      label: 'At the 30-day average',
      value: money(atTrailing, 0),
      delta: { value: `${moneyAuto(trailingAvg)} per day`, tone: 'muted' },
    },
  ]
  if (cap != null) {
    const used = (atRate / cap) * 100
    const fit = cap / next.daysInMonth
    items.push(
      {
        label: 'Against workspace cap',
        value: pct(used, 0),
        delta:
          atRate > cap
            ? { value: `${money(atRate - cap, 0)} over ${money(cap, 0)}`, direction: 'up', tone: 'bad' }
            : { value: `${money(cap - atRate, 0)} of ${money(cap, 0)} left`, tone: 'muted' },
      },
      {
        label: 'Daily spend that fits the cap',
        value: moneyAuto(fit),
        delta:
          projection.ratePerDay > fit
            ? { value: `now ${moneyAuto(projection.ratePerDay)} per day`, direction: 'up', tone: 'bad' }
            : { value: `now ${moneyAuto(projection.ratePerDay)} per day`, tone: 'muted' },
      },
    )
  } else {
    items.push({ label: 'Against workspace cap', value: 'No cap', delta: { value: 'nothing will be blocked', tone: 'muted' } })
  }
  return (
    <>
      <StatStrip items={items} />
      {cap == null && (
        <p className="lg-muted" style={{ margin: '10px 0 0', fontSize: 12.5 }}>
          <Link href="/dashboard/budget">Set a workspace cap</Link> to see how next month compares.
        </p>
      )}
    </>
  )
}

// ── Growth scenarios ─────────────────────────────────────────────────

const GROWTH_COLS = 'minmax(140px, 1fr) 140px minmax(160px, 1.4fr) minmax(170px, 1.2fr)'

function Growth({ base, cap }: { base: number; cap: number | null }) {
  const top = base * (1 + (GROWTH[GROWTH.length - 1] ?? 0))
  const scaleMax = Math.max(top, cap ?? 0)
  const capTick = cap != null && scaleMax > 0 ? (cap / scaleMax) * 100 : undefined
  const headroom = cap != null && base > 0 ? cap / base - 1 : null
  return (
    <>
      <div className="lg-scroll">
        <div style={{ minWidth: 640 }}>
          <div className="lg-th" style={{ display: 'grid', gridTemplateColumns: GROWTH_COLS, gap: 16, height: 36, alignItems: 'center' }}>
            <span>Traffic</span>
            <span className="lg-r">Next month</span>
            <span>{cap != null ? 'Against cap' : 'Relative cost'}</span>
            <span>Outcome</span>
          </div>
          {GROWTH.map((g) => {
            const v = base * (1 + g)
            const over = cap != null && v > cap
            const near = cap != null && !over && v > cap * 0.9
            return (
              <div
                key={g}
                className="lg-row"
                style={{ display: 'grid', gridTemplateColumns: GROWTH_COLS, gap: 16, height: 44, alignItems: 'center', fontSize: 13.5 }}
              >
                <span className={g === 0 ? undefined : 'lg-num'}>{g === 0 ? 'Same as now' : `+${Math.round(g * 100)}%`}</span>
                <span className="lg-num lg-r" style={{ fontWeight: 500 }}>{money(v, 0)}</span>
                <Meter
                  pct={scaleMax ? (v / scaleMax) * 100 : 0}
                  color={over ? 'var(--err)' : near ? 'var(--warn)' : 'var(--t1)'}
                  {...(capTick != null ? { tick: capTick } : {})}
                />
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: over ? 'var(--err)' : near ? 'var(--warn)' : 'var(--t3)' }}>
                  {cap == null ? (
                    'No cap set'
                  ) : over ? (
                    <>
                      <IconAlertTriangle size={14} stroke={2} aria-hidden />
                      Over cap by <span className="lg-num">{money(v - cap, 0)}</span>
                    </>
                  ) : near ? (
                    <>
                      <IconClockHour4 size={14} stroke={2} aria-hidden />
                      Within 10% of cap
                    </>
                  ) : (
                    <>
                      <span className="lg-num">{money(cap - v, 0)}</span> under cap
                    </>
                  )}
                </span>
              </div>
            )
          })}
        </div>
      </div>
      <p className="lg-muted" style={{ margin: '12px 0 0', fontSize: 12.5 }}>
        {headroom == null
          ? 'Assumes the same mix of models and the same cost per request.'
          : headroom <= 0
            ? 'Next month passes the cap even with no growth. Assumes the same model mix and cost per request.'
            : `Traffic can grow about ${Math.floor(headroom * 100)}% before next month reaches the cap. Assumes the same model mix and cost per request.`}
        {capTick != null && ' The tick marks the cap.'}
      </p>
    </>
  )
}
