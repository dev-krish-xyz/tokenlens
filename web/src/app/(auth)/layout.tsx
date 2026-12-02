import Link from 'next/link'
import { IconArrowUpRight, IconBan } from '@tabler/icons-react'
import { Mark } from '../../features/landing/components/Mark.tsx'
import { BurnChart } from '../../components/ledger/BurnChart.tsx'
import { MONTH_CAP, NOV_DAILY, NOV_DATES, NOV_PROJECTION, sum } from '../../features/landing/lib/sampleLedger.ts'
import '../../components/ledger/ledger.css'
import './auth.css'

const MTD = sum(NOV_DAILY)

function money(n: number, d = 2) {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <main className="auth-main" id="main">
        <header className="auth-header">
          <Link href="/" className="auth-brand" aria-label="TokenLens home">
            <Mark size={24} ink="#111110" paper="#fff" />
            <span>TokenLens</span>
          </Link>
          <Link href="/" className="auth-header-link">
            Back to the site
            <IconArrowUpRight size={14} stroke={2} aria-hidden />
          </Link>
        </header>
        <div className="auth-body">
          <div className="auth-form-wrap">{children}</div>
        </div>
        <footer className="auth-footer">
          <span>© {new Date().getFullYear()} TokenLens</span>
          <span>Provider keys encrypted with AES-256-GCM. Prompts never stored.</span>
        </footer>
      </main>

      <aside className="auth-side" aria-label="TokenLens product preview">
        <div className="auth-side-ground" aria-hidden />
        <div className="auth-side-copy">
          <p className="auth-side-title">Every request checks its cap before the provider sees it.</p>
          <dl className="auth-side-facts">
            <div>
              <dt>Caps</dt>
              <dd>Per key and workspace</dd>
            </div>
            <div>
              <dt>Blocked calls</dt>
              <dd>Billed $0.00</dd>
            </div>
          </dl>
        </div>

        <div
          className="auth-shot"
          role="img"
          aria-label={`TokenLens Overview, sample workspace. November so far ${money(MTD)} of a ${money(MONTH_CAP, 0)} monthly cap, projected to close near ${money(NOV_PROJECTION.mid, 0)}.`}
        >
          <div className="auth-window">
            <div className="auth-window-bar">
              <span className="auth-dot" />
              <span className="auth-dot" />
              <span className="auth-dot" />
              <span className="auth-url">app.tokenlens.ai/dashboard</span>
            </div>
            <div className="auth-window-body">
              <div className="auth-window-head">
                <span className="auth-window-title">Overview</span>
                <span className="auth-window-sub">Sample workspace</span>
              </div>
              <div className="auth-month">
                <div className="auth-month-figs">
                  <span className="auth-month-label">November so far</span>
                  <span className="auth-month-big lg-num">{money(MTD)}</span>
                  <span className="auth-month-cap lg-num">of {money(MONTH_CAP)} monthly cap</span>
                </div>
                <BurnChart daily={NOV_DAILY} dates={NOV_DATES} cap={MONTH_CAP} projection={NOV_PROJECTION} />
              </div>
            </div>
          </div>

          <div className="auth-receipt" aria-hidden>
            <div className="auth-receipt-head">
              <IconBan size={15} stroke={2.2} />
              <span className="lg-num">429</span> Blocked by budget
            </div>
            <dl className="auth-receipt-lines">
              <dt>Key</dt>
              <dd className="auth-mono">batch-backfill</dd>
              <dt>Cap</dt>
              <dd className="lg-num">$1,000.00</dd>
              <dt>Sent upstream</dt>
              <dd>Nothing</dd>
            </dl>
            <div className="auth-receipt-total">
              <span>Billed</span>
              <span className="lg-num">$0.00</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}
