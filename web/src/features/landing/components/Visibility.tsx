'use client'

import { useMemo, useRef } from 'react'
import { Meter } from '../../../components/ledger/primitives.tsx'
import { StackedDaily, type StackSeries } from '../../../components/ledger/StackedDaily.tsx'
import { Stage, Window } from '../stage/index.ts'
import { MODELS, OTHER_TOTAL, thirtyDays } from '../lib/sampleLedger.ts'
import { SecHead, useCompactWidth } from './faux/Faux.tsx'
import { SectionHead } from './SectionHead.tsx'

const SERIES: StackSeries[] = [
  { key: 'gpt', label: 'gpt-4.1', color: 'var(--m1)' },
  { key: 'claude', label: 'claude-sonnet-4.5', color: 'var(--m2)' },
  { key: 'gemini', label: 'gemini-2.5-pro', color: 'var(--m3)' },
  { key: '__others', label: 'Other models', color: 'var(--axis)' },
]

const TOTALS = [...MODELS.map((m) => m.total), OTHER_TOTAL]

const FEATURES: Array<[string, number]> = [
  ['support-chat', 7_912.4],
  ['search', 4_388.1],
  ['summarize', 3_110.53],
  ['', 2_500.64],
]

const CUSTOMERS: Array<[string, number]> = [
  ['cus_8F2kQ', 2_140.12],
  ['cus_Q4mz7', 1_688.4],
  ['cus_Tn3Vb', 1_204.77],
  ['cus_W7d1R', 958.02],
]

function money(n: number) {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function Visibility() {
  return (
    <section id="visibility" className="lp-sec" aria-labelledby="visibility-title">
      <div className="lp-wrap">
        <SectionHead id="visibility-title" title="Cost by model, feature and customer.">
          Every request is logged with its model, provider, tokens and cost. Add <code>X-TL-Env</code>, <code>X-TL-Feature</code> and <code>X-TL-User-Id</code> headers to split the same spend by environment, feature and end customer.
        </SectionHead>
        <CostShot />
      </div>
    </section>
  )
}

function CostShot() {
  const days = useMemo(() => thirtyDays(), [])
  const ref = useRef<HTMLDivElement>(null)
  const cw = useCompactWidth(ref, 720)
  return (
    <div className="lp-cost-shot" ref={ref}>
      <Stage width={1280} height={760} compact={{ below: 720, width: cw, height: 690 }} className="lp-app fx-cost">
        {(_s, _r, layout) => {
          const compact = layout === 'compact'
          return (
            <Window url="app.tokenlens.ai/dashboard/analytics" urlShape="pill" className="fx-window">
              <div className="lg fx-main fx-costmain">
                <div className="lg-head">
                  <div>
                    <div className="fx-h1">Cost</div>
                    <div className="lg-head-sub">Where spend goes, and what moved it.</div>
                  </div>
                  {!compact && (
                    <div className="lg-head-actions">
                      <span className="fx-seg">
                        <span>7d</span>
                        <span data-on>30d</span>
                        <span>90d</span>
                      </span>
                    </div>
                  )}
                </div>

                <div className="lg-sec">
                  <SecHead title="Daily spend by model" meta={compact ? undefined : 'Hover a day for the split'} soft />
                  <div className="fx-daily">
                    <div className="lg-legend">
                      {SERIES.map((s, i) => (
                        <span key={s.key}>
                          <span className="lg-swatch" style={{ background: s.color }} />
                          <span className={s.key !== '__others' ? 'lg-id' : undefined}>{s.label}</span>
                          {!compact && <span className="lg-num lg-muted">{money(TOTALS[i] ?? 0)}</span>}
                        </span>
                      ))}
                      {!compact && (
                        <span>
                          <span className="lg-key-line" style={{ background: 'var(--t1)' }} />
                          7-day average
                        </span>
                      )}
                    </div>
                    <StackedDaily days={days} series={SERIES} height={compact ? 180 : 230} label="Daily spend by model, last 30 days" />
                  </div>
                </div>

                <div className="lg-cols fx-splits">
                  <div className="lg-sec">
                    <SecHead title="By feature tag" meta="X-TL-Feature" />
                    {FEATURES.map(([tag, v]) => (
                      <TagRow key={tag || 'untagged'} tag={tag} value={v} top={FEATURES[0]?.[1] ?? 1} color="var(--accent)" compact={compact} />
                    ))}
                  </div>
                  {!compact && (
                    <div className="lg-sec">
                      <SecHead title="Top customers" meta="X-TL-User-Id" />
                      {CUSTOMERS.map(([tag, v]) => (
                        <TagRow key={tag} tag={tag} value={v} top={CUSTOMERS[0]?.[1] ?? 1} color="var(--t2)" compact={false} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Window>
          )
        }}
      </Stage>
    </div>
  )
}

function TagRow({ tag, value, top, color, compact }: { tag: string; value: number; top: number; color: string; compact: boolean }) {
  return (
    <div className="lg-row fx-tag" data-compact={compact || undefined}>
      <span className={tag ? 'lg-id lg-ellip' : 'lg-muted'}>{tag || 'untagged'}</span>
      <Meter pct={(value / top) * 100} color={color} />
      <span className="lg-num lg-r fx-strong">{money(value)}</span>
    </div>
  )
}
