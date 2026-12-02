'use client'
import { useState } from 'react'
import { IconDownload } from '@tabler/icons-react'
import { trpc } from '../../../../trpc/client.ts'
import { SampleBadge, Section } from '../../../../components/ledger/primitives.tsx'
import { LedgerRow, RowNote } from '../settings/LedgerRow.tsx'

const NOT_WIRED = 'Not available yet. This export is not connected to the backend.'

const CONTROL_ROW: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }
const SELECT_STYLE: React.CSSProperties = { height: 36, width: 'auto', minWidth: 180, flex: '0 1 220px' }

export default function ExportPage() {
  const [logDays, setLogDays] = useState('7')
  const [reportPeriod, setReportPeriod] = useState('this_month')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [exporting, setExporting] = useState(false)

  // Real export: download CSV from existing request logs
  const logsQuery = trpc.cost.getRequestLogs.useQuery(
    { days: Number(logDays), limit: 10000, offset: 0 },
    { enabled: false }
  )
  const { refetch: fetchLogs } = logsQuery

  async function downloadLogsCsv() {
    setExporting(true)
    const result = await fetchLogs()
    const rows = result.data?.rows ?? []
    if (rows.length === 0) {
      setExporting(false)
      return
    }
    const headers = ['requestId', 'provider', 'model', 'tokensIn', 'tokensOut', 'costUsd', 'latencyMs', 'statusCode', 'envTag', 'userIdTag', 'createdAt']
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => JSON.stringify((r as Record<string, unknown>)[h] ?? '')).join(',')),
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tokenlens-logs-${logDays}d.csv`
    a.click()
    URL.revokeObjectURL(url)
    setExporting(false)
  }

  const exportedEmpty =
    !exporting && logsQuery.isFetched && logsQuery.isSuccess && (logsQuery.data?.rows.length ?? 0) === 0

  return (
    <div className="lg" style={{ maxWidth: 1080 }}>
      <header className="lg-head">
        <div>
          <h1>Export</h1>
          <div className="lg-head-sub">Download logs, cost data, and customer reports</div>
        </div>
      </header>

      <Section title="Request logs">
        <LedgerRow
          label="Request logs CSV"
          hint="All requests with token counts, costs, latency and model. Up to 90 days. Days are UTC."
          htmlFor="export-days"
        >
          <div style={CONTROL_ROW}>
            <select
              id="export-days"
              className="tl-select"
              style={SELECT_STYLE}
              value={logDays}
              onChange={(e) => setLogDays(e.target.value)}
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
            <button
              type="button"
              className="lg-btn"
              data-variant="primary"
              onClick={() => void downloadLogsCsv()}
              disabled={exporting}
            >
              <IconDownload size={14} stroke={1.8} aria-hidden />
              {exporting ? 'Preparing…' : 'Export CSV'}
            </button>
          </div>
          {exporting && <RowNote tone="muted">Fetching requests. Large ranges can take a few seconds.</RowNote>}
          {!exporting && logsQuery.isError && (
            <RowNote tone="err">The export failed. Try again, or pick a shorter range.</RowNote>
          )}
          {exportedEmpty && (
            <RowNote tone="muted">No requests in the last {logDays} days, so there is nothing to download.</RowNote>
          )}
        </LedgerRow>
      </Section>

      <Section title="Customer margin report" action={<SampleBadge title={NOT_WIRED} />}>
        <LedgerRow
          label="Margin report PDF"
          hint="Per-customer AI cost against revenue. Requires X-TL-User-Id tagging. PDF export is coming soon; the request logs CSV above is available now."
          htmlFor="export-period"
        >
          <div style={CONTROL_ROW}>
            <select
              id="export-period"
              className="tl-select"
              style={SELECT_STYLE}
              value={reportPeriod}
              disabled
              onChange={(e) => setReportPeriod(e.target.value)}
            >
              <option value="this_month">This month</option>
              <option value="last_month">Last month</option>
              <option value="last_quarter">Last quarter</option>
            </select>
            <button type="button" className="lg-btn" disabled title={NOT_WIRED}>
              Export PDF report
            </button>
          </div>
        </LedgerRow>
      </Section>

      <Section title="Webhook export" action={<SampleBadge title={NOT_WIRED} />}>
        <LedgerRow
          label="Endpoint URL"
          hint="Stream request events to your data warehouse in real time. Webhook streaming is coming soon."
          htmlFor="export-webhook"
        >
          <div style={CONTROL_ROW}>
            <input
              id="export-webhook"
              type="url"
              className="tl-input"
              style={{ height: 36, flex: '1 1 240px' }}
              value={webhookUrl}
              disabled
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://your-endpoint.com/webhook"
            />
            <button type="button" className="lg-btn" disabled title={NOT_WIRED}>
              Configure webhook
            </button>
          </div>
        </LedgerRow>
      </Section>

      <Section title="ClickHouse direct access" action={<SampleBadge title={NOT_WIRED} />}>
        <LedgerRow
          label="Read-only credentials"
          hint="Query your request logs directly with read-only ClickHouse credentials. Available once the access service is built."
        >
          <div style={CONTROL_ROW}>
            <code
              className="lg-id"
              aria-label="Connection string, not available yet"
              style={{
                flex: '1 1 240px',
                height: 36,
                display: 'flex',
                alignItems: 'center',
                padding: '0 12px',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                color: 'var(--t3)',
              }}
            >
              ••••••
            </code>
            <button type="button" className="lg-btn" disabled title={NOT_WIRED}>
              Reveal credentials
            </button>
          </div>
        </LedgerRow>
      </Section>
    </div>
  )
}
