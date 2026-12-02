'use client'

import { IconAlertTriangle, IconClock } from '@tabler/icons-react'
import { BurnChart } from '../../../../components/ledger/BurnChart.tsx'
import { MONTH_CAP, NOV_DAILY, NOV_DATES, NOV_PROJECTION, sum } from '../../lib/sampleLedger.ts'
import { SecHead } from './Faux.tsx'

const MTD = sum(NOV_DAILY)

function money(n: number, d = 2) {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`
}

/** The dashboard Overview page body: the month burn and what needs attention. */
export function OverviewScreen({ compact, stacked = false }: { compact: boolean; stacked?: boolean }) {
  return (
    <div className="lg fx-main fx-ov">
      <div className="lg-head">
        <div>
          <div className="fx-h1">Overview</div>
          <div className="lg-head-sub">
            <span>Fernhill</span>
            <span>·</span>
            <span className="fx-inline">
              <span className="lg-live-dot" />
              Updated 14:32 UTC
            </span>
          </div>
        </div>
      </div>

      <div className="lg-cols fx-month" data-stacked={stacked || undefined}>
        <div className="fx-month-figs">
          <div className="fx-month-top">
            <div className="fx-h2">November so far</div>
            <span className="fx-big lg-num">{money(MTD)}</span>
            <span className="lg-num lg-muted">of {money(MONTH_CAP)} monthly cap</span>
          </div>
          {!compact && (
            <p className="fx-pace">
              <span className="fx-inline fx-strong">
                <span className="lg-live-dot" />
                On pace.
              </span>{' '}
              November should close near <b className="lg-num">{money(NOV_PROJECTION.mid, 0)}</b>, between{' '}
              <span className="lg-num">{money(NOV_PROJECTION.low, 0)}</span> and{' '}
              <span className="lg-num">{money(NOV_PROJECTION.high, 0)}</span>.
            </p>
          )}
        </div>
        <div className="fx-month-chart">
          <BurnChart daily={NOV_DAILY} dates={NOV_DATES} cap={MONTH_CAP} projection={NOV_PROJECTION} />
        </div>
      </div>

      <div className="fx-attn">
        <SecHead title="Needs attention" meta="2" />
        <div className="lg-alert lg-row">
          <IconAlertTriangle size={16} stroke={2} color="var(--err)" />
          <span className="lg-alert-text">
            <span className="lg-id">batch-backfill</span> reached its $1,000 cap. New requests get 429.
          </span>
          {!compact && <span className="lg-alert-meta">02:20 UTC</span>}
          {!compact && <span className="fx-link">Requests</span>}
        </div>
        <div className="lg-alert lg-row">
          <IconClock size={16} stroke={2} color="var(--warn)" />
          <span className="lg-alert-text">
            <span className="lg-id">support-bot-prod</span> will reach its $4,000 cap around Nov 21.
          </span>
          {!compact && <span className="lg-alert-meta">91% used</span>}
          {!compact && <span className="fx-link">Budgets</span>}
        </div>
      </div>
    </div>
  )
}
