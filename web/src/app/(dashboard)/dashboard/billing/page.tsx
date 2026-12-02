'use client'
import { useSearchParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { IconCheck, IconMinus } from '@tabler/icons-react'
import { trpc } from '../../../../trpc/client.ts'
import {
  Meter,
  SampleBadge,
  Section,
  SectionError,
  Skel,
  StatStrip,
  StatStripSkeleton,
} from '../../../../components/ledger/primitives.tsx'
import { int, money, pct, shortDay } from '../../../../components/ledger/format.ts'
import { LedgerNotice } from '../settings/LedgerRow.tsx'

const MAX_FREE = 50_000

function barColor(pct: number): string {
  if (pct >= 90) return 'var(--err)'
  if (pct >= 70) return 'var(--warn)'
  return 'var(--accent)'
}

const TIER_LABEL = { free: 'Starter', pro: 'Pro', enterprise: 'Enterprise' } as const

// Plan comparison as shown on the previous billing page. Cells set to true
// render as "Included", false as "Not included".
const PLAN_ROWS: ReadonlyArray<{ label: string; free: string | boolean; pro: string | boolean }> = [
  { label: 'Requests per month', free: `${MAX_FREE.toLocaleString()} max`, pro: 'Unlimited' },
  { label: 'Virtual keys', free: '3 keys', pro: 'Unlimited' },
  { label: 'Per-customer tracking', free: false, pro: true },
  { label: 'Alert rules', free: '1 alert', pro: 'Unlimited' },
]

// No invoice backend exists yet. Shown with a Sample badge so it is never
// mistaken for real billing history.
const SAMPLE_INVOICES: ReadonlyArray<{ id: string; date: string; description: string; amount: number; status: string }> = [
  { id: 'sample-3', date: '2026-11-01', description: 'Pro plan, monthly', amount: 49, status: 'Paid' },
  { id: 'sample-2', date: '2026-10-01', description: 'Pro plan, monthly', amount: 49, status: 'Paid' },
  { id: 'sample-1', date: '2026-09-01', description: 'Pro plan, monthly', amount: 49, status: 'Paid' },
]

const PLAN_COLS = 'minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr)'
const INVOICE_COLS = '110px minmax(0, 1.6fr) 100px 90px'

function PlanCell({ value, strong }: { value: string | boolean; strong?: boolean }) {
  if (value === true)
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--t1)' }}>
        <IconCheck size={14} stroke={2.2} color="var(--accent)" aria-hidden />
        Included
      </span>
    )
  if (value === false)
    return (
      <span className="lg-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <IconMinus size={14} stroke={2} aria-hidden />
        Not included
      </span>
    )
  return (
    <span className="lg-num" style={{ color: strong ? 'var(--t1)' : 'var(--t2)', fontWeight: strong ? 500 : 400 }}>
      {value}
    </span>
  )
}

export default function BillingPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [toast, setToast] = useState<string | null>(null)
  const [toastType, setToastType] = useState<'success' | 'error'>('success')

  const { data, isLoading, isError, refetch } = trpc.billing.getSubscriptionStatus.useQuery()
  const checkoutMutation = trpc.billing.createCheckoutSession.useMutation({
    onSuccess: ({ url }) => {
      if (url) window.location.href = url
    },
    onError: (err) => {
      setToastType('error')
      setToast(`Error: ${err.message}`)
    },
  })

  useEffect(() => {
    const success = searchParams.get('success')
    const canceled = searchParams.get('canceled')
    if (success === '1') {
      setToastType('success')
      setToast("You're now on Pro!")
      router.replace('/dashboard/billing')
    } else if (canceled === '1') {
      setToastType('error')
      setToast('Upgrade canceled')
      router.replace('/dashboard/billing')
    }
  }, [searchParams, router])

  const usedPct = data ? Math.min(100, (data.requestsUsed / MAX_FREE) * 100) : 0

  return (
    <div className="lg" style={{ maxWidth: 1080 }}>
      <header className="lg-head">
        <div>
          <h1>Billing</h1>
          <div className="lg-head-sub">Manage your plan and request usage</div>
        </div>
      </header>

      {toast && (
        <LedgerNotice tone={toastType === 'success' ? 'ok' : 'err'} onDismiss={() => setToast(null)}>
          {toast}
        </LedgerNotice>
      )}

      <Section title="Current plan" soft>
        {isError ? (
          <SectionError detail="Your plan and usage could not be loaded." onRetry={() => void refetch()} />
        ) : isLoading || !data ? (
          <StatStripSkeleton labels={['Plan', 'Status', 'Requests this month']} />
        ) : (
          <>
            <StatStrip
              items={[
                { label: 'Plan', value: TIER_LABEL[data.tier] },
                { label: 'Status', value: data.tier === 'free' ? 'Free tier' : 'Active' },
                {
                  label: 'Requests this month',
                  value: int(data.requestsUsed),
                  delta: {
                    value: data.tier === 'free' ? `of ${int(MAX_FREE)} included` : 'Unlimited requests',
                    tone: 'muted',
                  },
                },
              ]}
            />
            {data.tier === 'free' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 18, maxWidth: 560 }}>
                <div
                  className="lg-num"
                  style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--t2)' }}
                >
                  <span>Free tier usage</span>
                  <span>
                    {int(data.requestsUsed)} / {int(MAX_FREE)}
                    <span className="lg-muted"> · {pct(usedPct, 0)}</span>
                  </span>
                </div>
                <Meter pct={usedPct} color={barColor(usedPct)} />
                {usedPct >= 90 && (
                  <span role="status" style={{ fontSize: 12.5, color: 'var(--err)' }}>
                    Approaching free tier limit. Upgrade to avoid interruptions.
                  </span>
                )}
              </div>
            ) : (
              <p className="lg-2" style={{ margin: 0, paddingTop: 16, fontSize: 14, lineHeight: 1.5 }}>
                You have unrestricted access to the gateway. No request limits.
              </p>
            )}
          </>
        )}
      </Section>

      <Section title="Plans">
        {isError ? (
          <SectionError detail="Plan options could not be loaded." onRetry={() => void refetch()} />
        ) : isLoading || !data ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingTop: 18 }}>
            {[0, 1, 2, 3].map((i) => (
              <Skel key={i} h={14} />
            ))}
          </div>
        ) : (
          <div className="lg-scroll">
            <div style={{ minWidth: 520 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: PLAN_COLS,
                  gap: 16,
                  padding: '18px 0 16px',
                  borderBottom: '1px solid var(--border)',
                  alignItems: 'start',
                }}
              >
                <span className="lg-muted" style={{ fontSize: 12.5, alignSelf: 'end' }}>
                  Feature
                </span>
                <PlanHeading name="Starter" price="Free" current={data.tier === 'free'} />
                <PlanHeading name="Pro" price="$49/mo" current={data.tier === 'pro'} />
              </div>
              {PLAN_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="lg-row"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: PLAN_COLS,
                    gap: 16,
                    alignItems: 'center',
                    minHeight: 44,
                    fontSize: 13.5,
                  }}
                >
                  <span className="lg-2">{row.label}</span>
                  <PlanCell value={row.free} />
                  <PlanCell value={row.pro} strong />
                </div>
              ))}
              {data.tier === 'free' && (
                <div
                  style={{ display: 'grid', gridTemplateColumns: PLAN_COLS, gap: 16, paddingTop: 16, alignItems: 'start' }}
                >
                  <span />
                  <span />
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
                    <button
                      type="button"
                      className="lg-btn"
                      data-variant="primary"
                      onClick={() => checkoutMutation.mutate()}
                      disabled={checkoutMutation.isPending}
                    >
                      {checkoutMutation.isPending ? 'Redirecting to Stripe…' : 'Upgrade to Pro'}
                    </button>
                    <span className="lg-muted" style={{ fontSize: 12.5 }}>
                      Pro plan: $49/mo · Unlimited requests · Priority support
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </Section>

      <Section title="Invoices" action={<SampleBadge title="Sample data. Invoice history is not connected to the backend yet." />}>
        <div className="lg-scroll">
          <div style={{ minWidth: 480 }}>
            <div
              className="lg-th"
              style={{ display: 'grid', gridTemplateColumns: INVOICE_COLS, gap: 16, height: 36, alignItems: 'center' }}
            >
              <span>Date</span>
              <span>Description</span>
              <span className="lg-r">Amount</span>
              <span>Status</span>
            </div>
            {SAMPLE_INVOICES.map((inv) => (
              <div
                key={inv.id}
                className="lg-row"
                style={{
                  display: 'grid',
                  gridTemplateColumns: INVOICE_COLS,
                  gap: 16,
                  alignItems: 'center',
                  minHeight: 44,
                  fontSize: 13.5,
                }}
              >
                <span className="lg-num">{`${shortDay(inv.date)}, ${inv.date.slice(0, 4)}`}</span>
                <span className="lg-2 lg-ellip">{inv.description}</span>
                <span className="lg-num lg-r" style={{ fontWeight: 500 }}>
                  {money(inv.amount)}
                </span>
                <span className="lg-2">{inv.status}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="lg-muted" style={{ margin: '12px 0 0', fontSize: 12.5 }}>
          Invoice history will appear here once Stripe billing records are connected.
        </p>
      </Section>
    </div>
  )
}

function PlanHeading({ name, price, current }: { name: string; price: string; current: boolean }) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600 }}>
        {name}
        {current && (
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 500,
              padding: '1px 7px',
              borderRadius: 999,
              background: 'var(--accent-bg)',
              color: 'var(--accent)',
            }}
          >
            Current
          </span>
        )}
      </span>
      <span className="lg-num lg-2" style={{ fontSize: 13 }}>
        {price}
      </span>
    </span>
  )
}
