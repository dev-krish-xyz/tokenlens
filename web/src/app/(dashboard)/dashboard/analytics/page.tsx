'use client'

import { useMemo } from 'react'
import { useQueryState, parseAsInteger, parseAsStringLiteral } from 'nuqs'
import { IconArrowDown } from '@tabler/icons-react'
import { trpc } from '../../../../trpc/client.ts'
import { Segmented } from '../../../../components/ui/Segmented.tsx'
import { StackedDaily, type StackSeries } from '../../../../components/ledger/StackedDaily.tsx'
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
import { change, compact, int, lastDays, money, moneyAuto, pct, signedPct } from '../../../../components/ledger/format.ts'
import { providerName } from '../../../../features/cost-dashboard/overview/OverviewPage.tsx'

const RANGES = [
  { label: '7d', value: 7 },
  { label: '30d', value: 30 },
  { label: '90d', value: 90 },
] as const

const GROUPS = ['provider', 'model'] as const
const GROUP_OPTIONS = [
  { label: 'Provider', value: 'provider' },
  { label: 'Model', value: 'model' },
] as const

// Providers keep a fixed slot so their colour never changes between ranges.
const PROVIDER_SLOT: Record<string, number> = { openai: 0, anthropic: 1, gemini: 2, google: 2 }
const COLORS = ['var(--m1)', 'var(--m2)', 'var(--m3)'] as const

export default function CostPage() {
  const [days, setDays] = useQueryState('days', parseAsInteger.withDefault(30))
  const [group, setGroup] = useQueryState('by', parseAsStringLiteral(GROUPS).withDefault('provider'))

  const statsQ = trpc.cost.getSummaryStats.useQuery({ days })
  const dailyQ = trpc.cost.getDailySpendByModel.useQuery({ days })
  const modelsQ = trpc.cost.getModelComparison.useQuery({ days })
  const featureQ = trpc.cost.getSpendByTag.useQuery({ days, dimension: 'feature' })
  const envQ = trpc.cost.getSpendByTag.useQuery({ days, dimension: 'env' })

  const stats = statsQ.data
  const figures: StatItem[] = useMemo(() => {
    if (!stats) return []
    const p = stats.prior
    const tokens = stats.tokensIn + stats.tokensOut
    const priorTokens = p.tokensIn + p.tokensOut
    const per1k = tokens ? (stats.totalCost / tokens) * 1000 : 0
    const priorPer1k = priorTokens ? (p.totalCost / priorTokens) * 1000 : 0
    const cpr = stats.totalRequests ? stats.totalCost / stats.totalRequests : 0
    const priorCpr = p.totalRequests ? p.totalCost / p.totalRequests : 0
    const d = (c: number | null) =>
      c == null
        ? { value: 'no prior data', tone: 'muted' as const }
        : { value: signedPct(c), direction: c > 0 ? ('up' as const) : c < 0 ? ('down' as const) : null }
    return [
      { label: 'Spend', value: money(stats.totalCost), delta: d(change(stats.totalCost, p.totalCost)) },
      { label: 'Tokens in', value: compact(stats.tokensIn), delta: d(change(stats.tokensIn, p.tokensIn)) },
      { label: 'Tokens out', value: compact(stats.tokensOut), delta: d(change(stats.tokensOut, p.tokensOut)) },
      { label: 'Cost per 1K tokens', value: moneyAuto(per1k), delta: d(change(per1k, priorPer1k)) },
      { label: 'Cost per request', value: moneyAuto(cpr), delta: d(change(cpr, priorCpr)) },
    ]
  }, [stats])

  const dates = useMemo(() => lastDays(days), [days])
  const { series, stackDays } = useMemo(() => {
    const rows = dailyQ.data ?? []
    if (group === 'provider') {
      const totals = new Map<string, number>()
      for (const r of rows) totals.set(r.provider, (totals.get(r.provider) ?? 0) + r.totalCost)
      const providers = [...totals.keys()].sort((a, b) => (PROVIDER_SLOT[a] ?? 9) - (PROVIDER_SLOT[b] ?? 9))
      const s: (StackSeries & { total: number })[] = providers.map((p, i) => ({
        key: p,
        label: providerName(p),
        color: COLORS[PROVIDER_SLOT[p] ?? i] ?? 'var(--m3)',
        total: totals.get(p) ?? 0,
      }))
      const byDay = new Map<string, number[]>()
      for (const r of rows) {
        const parts = byDay.get(r.day) ?? new Array(s.length).fill(0)
        const i = providers.indexOf(r.provider)
        parts[i] = (parts[i] ?? 0) + r.totalCost
        byDay.set(r.day, parts)
      }
      return { series: s, stackDays: dates.map((day) => ({ day, parts: byDay.get(day) ?? new Array(s.length).fill(0) })) }
    }
    const totals = new Map<string, number>()
    for (const r of rows) totals.set(r.model, (totals.get(r.model) ?? 0) + r.totalCost)
    const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1])
    const named = ranked.slice(0, 2).map(([m]) => m)
    const rest = ranked.slice(2)
    const s: (StackSeries & { total: number })[] = named.map((m, i) => ({ key: m, label: m, color: COLORS[i] ?? 'var(--m3)', total: totals.get(m) ?? 0 }))
    if (rest.length) s.push({ key: '__others', label: `${rest.length} other ${rest.length === 1 ? 'model' : 'models'}`, color: 'var(--m3)', total: rest.reduce((a, [, v]) => a + v, 0) })
    const byDay = new Map<string, number[]>()
    for (const r of rows) {
      const parts = byDay.get(r.day) ?? new Array(s.length).fill(0)
      const idx = named.indexOf(r.model)
      const slot = idx >= 0 ? idx : s.length - 1
      parts[slot] = (parts[slot] ?? 0) + r.totalCost
      byDay.set(r.day, parts)
    }
    return { series: s, stackDays: dates.map((day) => ({ day, parts: byDay.get(day) ?? new Array(s.length).fill(0) })) }
  }, [dailyQ.data, group, dates])

  const models = modelsQ.data ?? []
  const totalNow = models.reduce((a, m) => a + m.totalCost, 0)
  const totalPrior = models.reduce((a, m) => a + m.priorCost, 0)
  const moves = models
    .map((m) => ({ ...m, delta: m.totalCost - m.priorCost }))
    .filter((m) => Math.abs(m.delta) >= 0.005)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 6)
  const maxMove = Math.max(...moves.map((m) => Math.abs(m.delta)), 0.01)

  return (
    <div className="lg">
      <header className="lg-head">
        <div>
          <h1>Cost</h1>
          <div className="lg-head-sub">Where spend goes, and what moved it.</div>
        </div>
        <div className="lg-head-actions">
          <Segmented options={GROUP_OPTIONS} value={group} onChange={(v) => void setGroup(v)} label="Break down by" />
          <Segmented options={RANGES} value={days} onChange={(v) => void setDays(v)} label="Date range" />
        </div>
      </header>

      {statsQ.isLoading ? (
        <StatStripSkeleton top labels={['Spend', 'Tokens in', 'Tokens out', 'Cost per 1K tokens', 'Cost per request']} />
      ) : statsQ.isError ? (
        <SectionError onRetry={() => void statsQ.refetch()} />
      ) : (
        <div style={{ marginTop: -8 }}>
          <StatStrip top items={figures} />
          <p className="lg-muted" style={{ margin: '10px 0 0', fontSize: 12.5 }}>
            Last {days} days, compared with the {days} days before.
          </p>
        </div>
      )}

      <Section title={`Daily spend by ${group}`} soft>
        {dailyQ.isLoading ? (
          <div style={{ paddingTop: 20 }}><Skel h={260} /></div>
        ) : dailyQ.isError ? (
          <SectionError onRetry={() => void dailyQ.refetch()} />
        ) : series.length === 0 ? (
          <Empty title="No spend in this range">Pick a longer range, or send traffic through the gateway.</Empty>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 14 }}>
            <div className="lg-legend">
              {series.map((s) => (
                <span key={s.key}>
                  <span className="lg-swatch" style={{ background: s.color }} />
                  <span className={group === 'model' && s.key !== '__others' ? 'lg-id' : undefined}>{s.label}</span>
                  <span className="lg-num lg-muted">{money(s.total)}</span>
                </span>
              ))}
              <span>
                <span className="lg-key-line" style={{ background: 'var(--t1)' }} />
                7-day average
              </span>
            </div>
            <StackedDaily days={stackDays} series={series} label={`Daily spend by ${group}, last ${days} days`} />
          </div>
        )}
      </Section>

      <Section
        title={`What changed vs the prior ${days} days`}
        meta={
          modelsQ.data ? (
            <span className="lg-num">
              {money(totalPrior)} → {money(totalNow)} ·{' '}
              <strong style={{ color: 'var(--t1)', fontWeight: 500 }}>
                {totalNow - totalPrior >= 0 ? '+' : '−'}
                {money(Math.abs(totalNow - totalPrior))}
              </strong>
            </span>
          ) : undefined
        }
      >
        {modelsQ.isLoading ? (
          [0, 1, 2].map((i) => (
            <div key={i} className="lg-row" style={{ height: 44, display: 'flex', alignItems: 'center' }}><Skel h={12} /></div>
          ))
        ) : modelsQ.isError ? (
          <SectionError onRetry={() => void modelsQ.refetch()} />
        ) : moves.length === 0 ? (
          <Empty title="Nothing to compare yet">Spend changes appear once there is traffic in both periods.</Empty>
        ) : (
          moves.map((m) => {
            const w = (Math.abs(m.delta) / maxMove) * 50
            const reqCh = change(m.requestCount, m.priorRequests)
            const why =
              m.priorCost === 0
                ? 'new in this period'
                : m.totalCost === 0
                  ? 'no traffic this period'
                  : reqCh == null
                    ? ''
                    : `requests ${reqCh >= 0 ? 'up' : 'down'} ${signedPct(reqCh)}, ${moneyAuto(m.totalCost / Math.max(1, m.requestCount))} per request`
            return (
              <div
                key={`${m.provider}-${m.model}`}
                className="lg-row"
                style={{ display: 'grid', gridTemplateColumns: 'minmax(150px,1fr) minmax(200px,2fr) 100px minmax(180px,1.3fr)', gap: 20, alignItems: 'center', minHeight: 44, padding: '0 4px' }}
              >
                <span className="lg-id lg-ellip">{m.model}</span>
                <span style={{ position: 'relative', height: 10 }} aria-hidden>
                  <span style={{ position: 'absolute', left: '50%', top: -6, bottom: -6, width: 1, background: 'var(--axis)' }} />
                  <span
                    style={{
                      position: 'absolute',
                      top: 0,
                      height: 10,
                      borderRadius: 2,
                      left: `${m.delta >= 0 ? 50 : 50 - w}%`,
                      width: `${w}%`,
                      background: m.delta >= 0 ? 'var(--t1)' : 'var(--axis)',
                    }}
                  />
                </span>
                <span className="lg-num lg-r" style={{ fontWeight: 500, color: m.delta >= 0 ? 'var(--t1)' : 'var(--t3)' }}>
                  {m.delta >= 0 ? '+' : '−'}
                  {money(Math.abs(m.delta))}
                </span>
                <span className="lg-muted lg-ellip" style={{ fontSize: 13 }}>{why}</span>
              </div>
            )
          })
        )}
      </Section>

      <Section title="Models" meta="Spend at list price, as priced at request time">
        {modelsQ.isError ? (
          <SectionError onRetry={() => void modelsQ.refetch()} />
        ) : (
          <ModelsTable rows={models} loading={modelsQ.isLoading} totals={stats ? { tokensIn: stats.tokensIn, tokensOut: stats.tokensOut, requests: stats.totalRequests, cost: stats.totalCost } : null} />
        )}
      </Section>

      <div className="lg-cols">
        <Section title="By feature tag" meta="from the X-TL-Feature header" style={{ flex: '3 1 420px' }}>
          <TagBars q={featureQ} color="var(--accent)" />
        </Section>
        <Section title="By environment" meta="from the X-TL-Env header" style={{ flex: '2 1 300px' }}>
          <TagBars q={envQ} color="var(--t1)" />
        </Section>
      </div>
    </div>
  )
}

const MODEL_COLS = 'minmax(170px,1.5fr) 96px 104px 104px 104px 112px 160px'

function ModelsTable({
  rows,
  loading,
  totals,
}: {
  rows: Array<{ model: string; provider: string; totalCost: number; requestCount: number; tokensIn: number; tokensOut: number }>
  loading: boolean
  totals: { tokensIn: number; tokensOut: number; requests: number; cost: number } | null
}) {
  const live = rows.filter((r) => r.totalCost > 0 || r.requestCount > 0)
  const total = live.reduce((a, r) => a + r.totalCost, 0)
  const top = live[0]?.totalCost ?? 0
  return (
    <div className="lg-scroll">
      <div style={{ minWidth: 860 }}>
        <div className="lg-th" style={{ display: 'grid', gridTemplateColumns: MODEL_COLS, gap: 14, height: 36, alignItems: 'center' }}>
          <span>Model</span>
          <span>Provider</span>
          <span className="lg-r">Tokens in</span>
          <span className="lg-r">Tokens out</span>
          <span className="lg-r">Requests</span>
          <span className="lg-r" style={{ color: 'var(--t1)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
            Spend
            <IconArrowDown size={12} stroke={2.2} aria-label="sorted descending" />
          </span>
          <span>Share</span>
        </div>
        {loading &&
          [0, 1, 2, 3].map((i) => (
            <div key={i} className="lg-row" style={{ height: 44, display: 'flex', alignItems: 'center' }}><Skel h={12} /></div>
          ))}
        {!loading && live.length === 0 && <Empty title="No model traffic in this range" />}
        {live.map((r) => (
          <div key={`${r.provider}-${r.model}`} className="lg-row" style={{ display: 'grid', gridTemplateColumns: MODEL_COLS, gap: 14, height: 44, alignItems: 'center', fontSize: 13.5 }}>
            <span className="lg-id lg-ellip">{r.model}</span>
            <span className="lg-2">{providerName(r.provider)}</span>
            <span className="lg-num lg-r lg-2">{compact(r.tokensIn)}</span>
            <span className="lg-num lg-r lg-2">{compact(r.tokensOut)}</span>
            <span className="lg-num lg-r lg-2">{int(r.requestCount)}</span>
            <span className="lg-num lg-r" style={{ fontWeight: 500 }}>{money(r.totalCost)}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Meter pct={top ? (r.totalCost / top) * 100 : 0} color="var(--t1)" />
              <span className="lg-num lg-muted" style={{ fontSize: 12.5, width: 44, textAlign: 'right', flex: 'none' }}>
                {total ? pct((r.totalCost / total) * 100) : '0%'}
              </span>
            </span>
          </div>
        ))}
        {!loading && live.length > 0 && totals && (
          <div style={{ display: 'grid', gridTemplateColumns: MODEL_COLS, gap: 14, height: 46, alignItems: 'center', fontSize: 13.5, fontWeight: 600, borderBottom: '1px solid var(--rule)' }}>
            <span>Total</span>
            <span />
            <span className="lg-num lg-r">{compact(totals.tokensIn)}</span>
            <span className="lg-num lg-r">{compact(totals.tokensOut)}</span>
            <span className="lg-num lg-r">{int(totals.requests)}</span>
            <span className="lg-num lg-r">{money(totals.cost)}</span>
            <span className="lg-num lg-muted" style={{ fontWeight: 400, fontSize: 12.5 }}>100%</span>
          </div>
        )}
      </div>
    </div>
  )
}

function TagBars({
  q,
  color,
}: {
  q: { data?: Array<{ tag: string; totalCost: number; requestCount: number }> | undefined; isLoading: boolean; isError: boolean; refetch: () => unknown }
  color: string
}) {
  if (q.isError) return <SectionError onRetry={() => void q.refetch()} />
  if (q.isLoading)
    return (
      <>
        {[0, 1, 2].map((i) => (
          <div key={i} className="lg-row" style={{ height: 44, display: 'flex', alignItems: 'center' }}><Skel h={12} /></div>
        ))}
      </>
    )
  const rows = q.data ?? []
  if (rows.length === 0) return <Empty title="No tagged traffic in this range" />
  const total = rows.reduce((a, r) => a + r.totalCost, 0)
  const top = rows[0]?.totalCost ?? 0
  return (
    <>
      {rows.slice(0, 8).map((r) => (
        <div key={r.tag || '__untagged'} className="lg-row" style={{ display: 'grid', gridTemplateColumns: '110px minmax(0,1fr) 100px 52px', gap: 16, alignItems: 'center', height: 44 }}>
          <span className={r.tag ? 'lg-id lg-ellip' : 'lg-muted'} style={r.tag ? undefined : { fontSize: 13 }}>{r.tag || 'untagged'}</span>
          <Meter pct={top ? (r.totalCost / top) * 100 : 0} color={color} />
          <span className="lg-num lg-r" style={{ fontSize: 13.5, fontWeight: 500 }}>{money(r.totalCost)}</span>
          <span className="lg-num lg-r lg-muted" style={{ fontSize: 12.5 }}>{total ? pct((r.totalCost / total) * 100) : '0%'}</span>
        </div>
      ))}
    </>
  )
}
