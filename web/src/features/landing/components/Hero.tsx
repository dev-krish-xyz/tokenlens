'use client'

import { useRef } from 'react'
import Link from 'next/link'
import { IconArrowRight, IconBan } from '@tabler/icons-react'
import { Stage, Window } from '../stage/index.ts'
import { AppSidebar, useCompactWidth } from './faux/Faux.tsx'
import { OverviewScreen } from './faux/OverviewScreen.tsx'

const FACTS = [
  { term: 'Caps', value: 'Per key and workspace' },
  { term: 'Providers', value: 'OpenAI, Anthropic, Gemini' },
  { term: 'Blocked calls', value: 'Billed $0.00' },
]

export function Hero() {
  return (
    <section className="lp-hero" aria-labelledby="hero-title" data-enter>
      <div className="lp-hero-ground" aria-hidden />
      <div className="lp-wrap lp-hero-grid">
        <div className="lp-hero-copy">
          <h1 id="hero-title" className="lp-display">
            <span className="lp-line" style={{ '--i': 0 } as React.CSSProperties}>
              <span>Stop AI overspend</span>
            </span>{' '}
            <span className="lp-line" style={{ '--i': 1 } as React.CSSProperties}>
              <span>
                <span className="lp-double">before the provider call.</span>
              </span>
            </span>
          </h1>
          <p className="lp-hero-sub lp-rise" style={{ '--i': 2 } as React.CSSProperties}>
            Point your OpenAI, Anthropic and Gemini calls at TokenLens. Each request reserves its cost against your cap
            first. Over the cap, it gets a 429 and costs you nothing.
          </p>
          <div className="lp-hero-actions lp-rise" style={{ '--i': 3 } as React.CSSProperties}>
            <Link href="/register" className="lp-btn" data-variant="primary">
              Start free
              <IconArrowRight size={16} stroke={2} aria-hidden />
            </Link>
            <a href="#gateway" className="lp-btn">
              See the gateway chain
            </a>
          </div>
          <dl className="lp-hero-facts lp-rise" style={{ '--i': 4 } as React.CSSProperties}>
            {FACTS.map((f) => (
              <div key={f.term}>
                <dt>{f.term}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lp-hero-visual lp-rise" style={{ '--i': 3 } as React.CSSProperties}>
          <HeroShot />
          <Receipt />
        </div>
      </div>
    </section>
  )
}

/** The Overview page in its browser window, running off the right and bottom edges. */
function HeroShot() {
  const ref = useRef<HTMLDivElement>(null)
  const cw = useCompactWidth(ref, 640)
  return (
    <div
      ref={ref}
      className="lp-hero-window"
      role="img"
      aria-label="The TokenLens Overview page. November so far: $11,338.17 of a $20,000 monthly cap, projected to close near $19,240, with the cap line, projected range and milestone pins. Below it, batch-backfill has reached its cap and support-bot-prod is at 91%."
    >
      <Stage width={980} height={760} compact={{ below: 640, width: cw, height: 560 }} className="lp-app fx-overview">
        {(_s, _r, layout) => {
          const compact = layout === 'compact'
          return (
            <Window url="app.tokenlens.ai/dashboard" urlShape="pill" className="fx-window">
              <div className="fx-app">
                {!compact && <AppSidebar active="Overview" />}
                <OverviewScreen compact={compact} stacked />
              </div>
            </Window>
          )
        }}
      </Stage>
    </div>
  )
}

/** What a blocked request leaves behind: a receipt that totals $0.00. */
function Receipt() {
  return (
    <aside className="lp-receipt" aria-label="Receipt for a request blocked by budget">
      <div className="lp-receipt-head">
        <IconBan size={15} stroke={2.2} aria-hidden />
        <span className="lg-num">429</span> Blocked by budget
      </div>
      <dl className="lp-receipt-lines">
        <dt>Key</dt>
        <dd className="lp-receipt-id">batch-backfill</dd>
        <dt>Cap</dt>
        <dd className="lg-num">$1,000.00</dd>
        <dt>Sent upstream</dt>
        <dd>Nothing</dd>
      </dl>
      <div className="lp-receipt-total">
        <span>Billed</span>
        <span className="lg-num">$0.00</span>
      </div>
    </aside>
  )
}
