'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useQueryState, parseAsInteger, parseAsStringLiteral } from 'nuqs'
import {
  IconArrowDown,
  IconArrowUp,
  IconBan,
  IconChevronDown,
  IconChevronUp,
  IconCircleX,
  IconSearch,
  IconX,
} from '@tabler/icons-react'
import { trpc } from '../../../../trpc/client.ts'
import { Segmented } from '../../../../components/ui/Segmented.tsx'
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
import { change, int, money, moneyAuto, ms, pct, shortDay, signedPct, utcTime } from '../../../../components/ledger/format.ts'

const RANGES = [
  { label: '7d', value: 7 },
  { label: '30d', value: 30 },
  { label: '90d', value: 90 },
] as const

// getPerCustomerCost returns at most this many customers, ordered by spend.
const CUSTOMER_LIMIT = 50
const RECENT_LIMIT = 15

const SORTS = ['tag', 'requests', 'spend', 'cpr', 'latency', 'change'] as const
type SortKey = (typeof SORTS)[number]
const DIRS = ['asc', 'desc'] as const

const COLS = 'minmax(150px, 1.4fr) 88px 104px 100px 92px minmax(130px, 1fr) 84px minmax(120px, 0.9fr)'

type Customer = {
  userIdTag: string
  totalCost: number
  requestCount: number
  avgCostPerReq: number
  avgLatencyMs: number
  topModel: string
  priorCost: number
}

export default function CustomersPage() {
  const [days, setDays] = useQueryState('days', parseAsInteger.withDefault(30))
  const [selected, setSelected] = useQueryState('userId')
  const [sort, setSort] = useQueryState('sort', parseAsStringLiteral(SORTS).withDefault('spend'))
  const [dir, setDir] = useQueryState('dir', parseAsStringLiteral(DIRS).withDefault('desc'))
  const [search, setSearch] = useState('')

  const customersQ = trpc.cost.getPerCustomerCost.useQuery({ days })
  const statsQ = trpc.cost.getSummaryStats.useQuery({ days })

  const customers: Customer[] = useMemo(() => customersQ.data ?? [], [customersQ.data])
  const total = customers.reduce((a, c) => a + c.totalCost, 0)
  const topSpend = customers.reduce((a, c) => Math.max(a, c.totalCost), 0)

  const figures: StatItem[] = useMemo(() => {
    const n = customers.length
    const newCount = customers.filter((c) => c.priorCost === 0).length
    const top5 = [...customers].sort((a, b) => b.totalCost - a.totalCost).slice(0, 5).reduce((a, c) => a + c.totalCost, 0)
    const workspace = statsQ.data?.totalCost ?? 0
    const capped = n >= CUSTOMER_LIMIT
    return [
      {
        label: 'Customers with spend',
        value: `${int(n)}${capped ? '+' : ''}`,
        delta: { value: newCount ? `${int(newCount)} new this period` : 'no new customers', tone: 'muted' },
      },
      {
        label: 'Customer spend',
        value: money(total),
        delta: workspace > 0 ? { value: `${pct(Math.min(100, (total / workspace) * 100))} of all spend`, tone: 'muted' } : null,
      },
      {
        label: 'Average per customer',
        value: moneyAuto(n ? total / n : 0),
        delta: { value: `over ${days} days`, tone: 'muted' },
      },
      {
        label: 'Share from top 5',
        value: total ? pct((top5 / total) * 100) : '0%',
        delta: { value: n > 5 ? `of ${int(n)} customers` : 'five or fewer customers', tone: 'muted' },
      },
    ]
  }, [customers, total, statsQ.data, days])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = q ? customers.filter((c) => c.userIdTag.toLowerCase().includes(q)) : customers
    const val = (c: Customer): number | string => {
      if (sort === 'tag') return c.userIdTag.toLowerCase()
      if (sort === 'requests') return c.requestCount
      if (sort === 'cpr') return c.avgCostPerReq
      if (sort === 'latency') return c.avgLatencyMs
      // New customers have no prior spend: rank them above any growth.
      if (sort === 'change') return change(c.totalCost, c.priorCost) ?? Number.POSITIVE_INFINITY
      return c.totalCost
    }
    const sign = dir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      const va = val(a)
      const vb = val(b)
      const cmp = typeof va === 'string' && typeof vb === 'string' ? va.localeCompare(vb) : (va as number) - (vb as number)
      return cmp * sign || b.totalCost - a.totalCost
    })
  }, [customers, search, sort, dir])

  const onSort = (key: SortKey) => {
    if (key === sort) {
      void setDir(dir === 'asc' ? 'desc' : 'asc')
    } else {
      void setSort(key)
      void setDir(key === 'tag' ? 'asc' : 'desc')
    }
  }

  const selIdx = rows.findIndex((c) => c.userIdTag === selected)
  const selRow = customers.find((c) => c.userIdTag === selected)

  const noData = customersQ.isSuccess && customers.length === 0

  return (
    <div className="lg">
      <header className="lg-head">
        <div>
          <h1>Customers</h1>
          <div className="lg-head-sub">
            Spend per end customer, grouped by the <span className="lg-id">X-TL-User-Id</span> request header.
          </div>
        </div>
        <div className="lg-head-actions">
          <Segmented options={RANGES} value={days} onChange={(v) => void setDays(v)} label="Date range" />
        </div>
      </header>

      {customersQ.isLoading ? (
        <StatStripSkeleton top labels={['Customers with spend', 'Customer spend', 'Average per customer', 'Share from top 5']} />
      ) : customersQ.isError ? (
        <SectionError onRetry={() => void customersQ.refetch()} />
      ) : noData ? null : (
        <div style={{ marginTop: -8 }}>
          <StatStrip top items={figures} />
          <p className="lg-muted" style={{ margin: '10px 0 0', fontSize: 12.5 }}>
            Last {days} days. Requests without a customer tag are not counted here.
          </p>
        </div>
      )}

      <Section
        title="Customers"
        count={customers.length ? (search ? `${rows.length} of ${customers.length}` : customers.length) : undefined}
        meta={customers.length >= CUSTOMER_LIMIT ? `Top ${CUSTOMER_LIMIT} by spend` : undefined}
      >
        {customersQ.isError ? (
          <SectionError onRetry={() => void customersQ.refetch()} />
        ) : noData ? (
          <Empty
            title={`No tagged requests in the last ${days} days`}
            action={
              days < 90 ? (
                <button type="button" className="lg-btn" onClick={() => void setDays(90)}>
                  Show last 90 days
                </button>
              ) : undefined
            }
          >
            Send your own customer or account ID in the X-TL-User-Id header on each gateway request. Spend is grouped by
            that value here.
          </Empty>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 14 }}>
            <div className="lg-toolbar" role="search">
              <label className="lg-search">
                <IconSearch size={14} stroke={1.8} aria-hidden />
                <span className="tl-sr">Search customer tags</span>
                <input
                  type="search"
                  className="lg-id"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search customer tags"
                  disabled={customersQ.isLoading}
                />
              </label>
            </div>
            <div className="lg-scroll">
              <div style={{ minWidth: 960 }} role="table" aria-label="Customers by spend">
                <div role="rowgroup">
                  <div
                    role="row"
                    className="lg-th"
                    style={{ display: 'grid', gridTemplateColumns: COLS, gap: 14, height: 36, alignItems: 'center', padding: '0 8px' }}
                  >
                    <SortHead k="tag" label="Customer tag" sort={sort} dir={dir} onSort={onSort} />
                    <SortHead k="requests" label="Requests" sort={sort} dir={dir} onSort={onSort} right />
                    <SortHead k="spend" label="Spend" sort={sort} dir={dir} onSort={onSort} right />
                    <SortHead k="cpr" label="Per request" sort={sort} dir={dir} onSort={onSort} right />
                    <SortHead k="latency" label="Avg latency" sort={sort} dir={dir} onSort={onSort} right />
                    <span role="columnheader">Top model</span>
                    <SortHead k="change" label="Change" sort={sort} dir={dir} onSort={onSort} right />
                    <span role="columnheader">Share of spend</span>
                  </div>
                </div>
                <div role="rowgroup">
                  {customersQ.isLoading &&
                    Array.from({ length: 6 }, (_, i) => (
                      <div key={i} className="lg-row" style={{ height: 44, display: 'flex', alignItems: 'center', padding: '0 8px' }}>
                        <Skel h={12} />
                      </div>
                    ))}
                  {!customersQ.isLoading && rows.length === 0 && (
                    <Empty
                      title="No customer tags match"
                      action={
                        <button type="button" className="lg-btn" onClick={() => setSearch('')}>
                          Clear search
                        </button>
                      }
                    >
                      Search matches any part of the tag and ignores case.
                    </Empty>
                  )}
                  {rows.map((c) => (
                    <CustomerRow
                      key={c.userIdTag}
                      c={c}
                      total={total}
                      top={topSpend}
                      on={c.userIdTag === selected}
                      onOpen={() => void setSelected(c.userIdTag)}
                    />
                  ))}
                </div>
              </div>
            </div>
            <p className="lg-muted" style={{ margin: 0, fontSize: 12.5 }}>
              Change compares spend with the {days} days before. New means the tag had no spend in that window.
            </p>
          </div>
        )}
      </Section>

      {selected && (
        <CustomerDrawer
          tag={selected}
          row={selRow}
          days={days}
          onClose={() => void setSelected(null)}
          onPrev={selIdx > 0 ? () => void setSelected(rows[selIdx - 1]?.userIdTag ?? null) : undefined}
          onNext={selIdx >= 0 && selIdx < rows.length - 1 ? () => void setSelected(rows[selIdx + 1]?.userIdTag ?? null) : undefined}
        />
      )}
    </div>
  )
}

function SortHead({
  k,
  label,
  sort,
  dir,
  onSort,
  right = false,
}: {
  k: SortKey
  label: string
  sort: SortKey
  dir: 'asc' | 'desc'
  onSort: (k: SortKey) => void
  right?: boolean
}) {
  const on = sort === k
  return (
    <span role="columnheader" aria-sort={on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={right ? 'lg-r' : undefined}>
      <button
        type="button"
        onClick={() => onSort(k)}
        style={{
          border: 0,
          background: 'transparent',
          padding: 0,
          font: 'inherit',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          color: on ? 'var(--t1)' : 'inherit',
          fontWeight: on ? 500 : 400,
        }}
      >
        {label}
        {on && (dir === 'asc' ? <IconArrowUp size={12} stroke={2.2} aria-hidden /> : <IconArrowDown size={12} stroke={2.2} aria-hidden />)}
      </button>
    </span>
  )
}

function CustomerRow({
  c,
  total,
  top,
  on,
  onOpen,
}: {
  c: Customer
  total: number
  top: number
  on: boolean
  onOpen: () => void
}) {
  return (
    <div
      role="row"
      className="lg-row"
      onClick={onOpen}
      style={{
        display: 'grid',
        gridTemplateColumns: COLS,
        gap: 14,
        alignItems: 'center',
        height: 44,
        padding: '0 8px',
        fontSize: 13.5,
        cursor: 'pointer',
        background: on ? 'var(--accent-bg)' : undefined,
        boxShadow: on ? 'inset 0 0 0 1px var(--accent)' : undefined,
      }}
    >
      <span role="cell" style={{ minWidth: 0, display: 'flex' }}>
        <button
          type="button"
          className="lg-id lg-ellip"
          onClick={(e) => {
            e.stopPropagation()
            onOpen()
          }}
          aria-label={`Open customer ${c.userIdTag}`}
          style={{ border: 0, background: 'transparent', padding: 0, color: 'var(--t1)', cursor: 'pointer', textAlign: 'left', maxWidth: '100%' }}
        >
          {c.userIdTag}
        </button>
      </span>
      <span role="cell" className="lg-num lg-r lg-2">{int(c.requestCount)}</span>
      <span role="cell" className="lg-num lg-r" style={{ fontWeight: 500 }}>{money(c.totalCost)}</span>
      <span role="cell" className="lg-num lg-r lg-2">{moneyAuto(c.avgCostPerReq)}</span>
      <span role="cell" className="lg-num lg-r lg-2">{ms(c.avgLatencyMs)}</span>
      <span role="cell" className="lg-id lg-ellip lg-2">{c.topModel || '–'}</span>
      <span role="cell" className="lg-r">
        <ChangeCell current={c.totalCost} prior={c.priorCost} />
      </span>
      <span role="cell" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Meter pct={top ? (c.totalCost / top) * 100 : 0} color="var(--t1)" />
        <span className="lg-num lg-muted" style={{ fontSize: 12.5, width: 44, textAlign: 'right', flex: 'none' }}>
          {total ? pct((c.totalCost / total) * 100) : '0%'}
        </span>
      </span>
    </div>
  )
}

function ChangeCell({ current, prior }: { current: number; prior: number }) {
  const ch = change(current, prior)
  if (ch == null)
    return (
      <span className="lg-num" style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 500 }}>
        New
      </span>
    )
  return (
    <span
      className="lg-num"
      style={{ fontSize: 13, color: 'var(--t2)', display: 'inline-flex', alignItems: 'center', gap: 2, justifyContent: 'flex-end' }}
    >
      {ch > 0 && <IconArrowUp size={12} stroke={2.4} aria-label="up" />}
      {ch < 0 && <IconArrowDown size={12} stroke={2.4} aria-label="down" />}
      {signedPct(ch)}
    </span>
  )
}

// ── Customer drawer ──────────────────────────────────────────────────

function CustomerDrawer({
  tag,
  row,
  days,
  onClose,
  onPrev,
  onNext,
}: {
  tag: string
  row: Customer | undefined
  days: number
  onClose: () => void
  onPrev?: (() => void) | undefined
  onNext?: (() => void) | undefined
}) {
  const statsQ = trpc.cost.getRequestStats.useQuery({ days, userId: tag })
  const logsQ = trpc.cost.getRequestLogs.useQuery({ days, userId: tag, limit: RECENT_LIMIT, offset: 0 })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowUp' && onPrev) {
        e.preventDefault()
        onPrev()
      }
      if (e.key === 'ArrowDown' && onNext) {
        e.preventDefault()
        onNext()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, onPrev, onNext])

  const logs = logsQ.data?.rows ?? []
  const s = statsQ.data
  // The customer list already knows the top model; fall back to the most
  // frequent model in recent requests for tags outside that list.
  const topModel = useMemo(() => {
    if (row?.topModel) return { model: row.topModel, fromRecent: false }
    const counts = new Map<string, number>()
    for (const r of logs) counts.set(r.model, (counts.get(r.model) ?? 0) + 1)
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
    return best ? { model: best[0], fromRecent: true } : null
  }, [row, logs])

  const logsHref = `/dashboard/logs?userId=${encodeURIComponent(tag)}&days=${days}`

  return (
    <aside className="lg-drawer" role="dialog" aria-modal="false" aria-labelledby="cust-title">
      <div className="lg-drawer-h">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <span className="lg-muted" style={{ fontSize: 12.5 }}>Customer</span>
          <h2 id="cust-title" className="lg-id lg-ellip" style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>{tag}</h2>
        </div>
        <div style={{ display: 'flex', gap: 2 }}>
          <button type="button" className="lg-icon-btn" aria-label="Previous customer" disabled={!onPrev} onClick={onPrev}>
            <IconChevronUp size={16} stroke={1.8} />
          </button>
          <button type="button" className="lg-icon-btn" aria-label="Next customer" disabled={!onNext} onClick={onNext}>
            <IconChevronDown size={16} stroke={1.8} />
          </button>
          <button type="button" className="lg-icon-btn" aria-label="Close" onClick={onClose}>
            <IconX size={16} stroke={1.8} />
          </button>
        </div>
      </div>

      <div className="lg-drawer-sec">
        <span className="lg-muted" style={{ fontSize: 12.5 }}>Spend, last {days} days</span>
        {statsQ.isLoading ? (
          <Skel w={160} h={32} />
        ) : statsQ.isError ? (
          <SectionError onRetry={() => void statsQ.refetch()} />
        ) : (
          <span className="lg-num" style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1 }}>
            {money(s?.totalCost ?? row?.totalCost ?? 0)}
          </span>
        )}
        {row && (
          <span className="lg-2" style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {row.priorCost === 0 ? (
              'New this period. No spend in the window before.'
            ) : (
              <>
                <ChangeCell current={row.totalCost} prior={row.priorCost} />
                <span>vs {money(row.priorCost)} in the {days} days before</span>
              </>
            )}
          </span>
        )}
        {s && s.total === 0 && !row && (
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--t2)' }}>
            No requests carried this tag in the last {days} days. Tags are matched exactly, including case.
          </p>
        )}
      </div>

      {s && s.total > 0 && (
        <dl className="lg-dl" style={{ padding: '6px 20px 14px', borderBottom: '1px solid var(--border)' }}>
          <dt>Requests</dt>
          <dd className="lg-num">{int(s.total)}</dd>
          <dt>Per request</dt>
          <dd className="lg-num">{moneyAuto(s.totalCost / s.total)}</dd>
          <dt>Top model</dt>
          <dd className="lg-id">
            {topModel ? topModel.model : '–'}
            {topModel?.fromRecent && <span className="lg-muted" style={{ fontFamily: 'inherit' }}> (recent)</span>}
          </dd>
          <dt>p95 latency</dt>
          <dd className="lg-num">{ms(s.p95LatencyMs)}</dd>
          <dt>Failed</dt>
          <dd className="lg-num" style={{ color: s.failed > 0 ? 'var(--err)' : undefined }}>
            {int(s.failed)} · {pct((s.failed / s.total) * 100, 1)}
          </dd>
          <dt>Blocked by budget</dt>
          <dd className="lg-num" style={{ color: s.blocked > 0 ? 'var(--warn)' : undefined }}>{int(s.blocked)}</dd>
        </dl>
      )}

      <section aria-labelledby="cust-recent" className="lg-drawer-sec" style={{ borderBottom: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <h3 id="cust-recent" style={{ margin: 0, fontSize: 13.5, fontWeight: 600 }}>Recent requests</h3>
          <Link href={logsHref} className="lg-sec-link">All requests</Link>
        </div>
        {logsQ.isError ? (
          <SectionError onRetry={() => void logsQ.refetch()} />
        ) : logsQ.isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[0, 1, 2, 3].map((i) => (
              <Skel key={i} h={14} />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <p className="lg-muted" style={{ margin: 0, fontSize: 13.5 }}>No requests in this range.</p>
        ) : (
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: '1px solid var(--border)' }}>
            {logs.map((r) => {
              const blocked = r.statusCode === 429
              const failed = !blocked && r.statusCode >= 400
              return (
                <li key={r.requestId} className="lg-row">
                  <Link
                    href={`${logsHref}&req=${encodeURIComponent(r.requestId)}`}
                    aria-label={`Request ${r.requestId}, ${r.model}, ${blocked ? 'blocked by budget' : failed ? `failed with ${r.statusCode}` : 'succeeded'}`}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '64px minmax(0,1fr) 18px 72px',
                      gap: 10,
                      alignItems: 'center',
                      height: 38,
                      padding: '0 2px',
                      fontSize: 13,
                      color: 'inherit',
                      textDecoration: 'none',
                    }}
                  >
                    <span className="lg-num lg-muted" title={`${r.createdAt} UTC`}>
                      {days > 1 ? shortDay(r.createdAt.slice(0, 10)) : utcTime(r.createdAt).slice(0, 5)}
                    </span>
                    <span className="lg-id lg-ellip">{r.model}</span>
                    <span style={{ display: 'grid', placeItems: 'center' }}>
                      {blocked ? (
                        <IconBan size={14} stroke={2} color="var(--warn)" aria-hidden />
                      ) : failed ? (
                        <IconCircleX size={14} stroke={2} color="var(--err)" aria-hidden />
                      ) : null}
                    </span>
                    <span className="lg-num lg-r">{r.costUsd > 0 ? moneyAuto(r.costUsd) : '–'}</span>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
        {logsQ.data && logsQ.data.total > logs.length && (
          <p className="lg-muted" style={{ margin: 0, fontSize: 12.5 }}>
            Showing the latest {logs.length} of {int(logsQ.data.total)}. Times in UTC.
          </p>
        )}
      </section>
    </aside>
  )
}
