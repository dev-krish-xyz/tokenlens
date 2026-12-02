'use client'

import { useRef } from 'react'
import { Stage, Window } from '../stage/index.ts'
import { KEY_CAPS, capTone, pctOf, type Tone } from '../lib/sampleLedger.ts'
import { SecHead, useCompactWidth } from './faux/Faux.tsx'
import { SectionHead } from './SectionHead.tsx'

const CONTROLS = [
  {
    name: 'Key caps',
    text: 'A monthly limit on each tl-vk- key. Give every app, team or customer its own key, and its own ceiling.',
  },
  {
    name: 'Workspace cap',
    text: 'One limit over every key in the workspace, checked in the same atomic step as the key cap.',
  },
  {
    name: 'Threshold alerts',
    text: 'Email or an HTTPS webhook when spend crosses a share of a cap, with a cooldown so one alert arrives, not hundreds.',
  },
  {
    name: 'Anomaly alerts',
    text: 'A warning when a key spends more than three times its usual hourly rate.',
  },
]

export function Controls() {
  return (
    <section id="controls" className="lp-sec" aria-labelledby="controls-title">
      <div className="lp-wrap">
        <SectionHead id="controls-title" title="Caps per key and per workspace, with alerts before either.">
          Set a monthly cap where the money is spent. The Budgets page shows how much of each cap is gone and which keys
          will hit theirs first.
        </SectionHead>
        <div className="lp-split">
          <ul className="lp-ruled">
            {CONTROLS.map((c) => (
              <li key={c.name}>
                <h3>{c.name}</h3>
                <p>{c.text}</p>
              </li>
            ))}
          </ul>
          <div
            className="lp-split-shot"
            role="img"
            aria-label="The TokenLens Budgets page. Four key caps: batch-backfill at 100% and blocking requests, support-bot-prod at 91% and set to hit its cap around November 21, search-rerank at 78% and set to hit its cap around November 26, docs-assistant at 41% and on pace."
          >
            <KeyCapsShot />
          </div>
        </div>
      </div>
    </section>
  )
}

function money(n: number, d = 2) {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`
}

const TONE: Record<Tone, string> = { bad: 'var(--err)', risk: 'var(--warn)', ok: 'var(--t2)' }

/** The Budgets page: every capped key, how much of its cap is gone, and when it will hit it. */
function KeyCapsShot() {
  const ref = useRef<HTMLDivElement>(null)
  const cw = useCompactWidth(ref, 640)
  // Day 18 of 30 in the sample month: where "today" sits on every meter.
  const today = (17.6 / 30) * 100
  return (
    <div ref={ref}>
      <Stage width={860} height={620} compact={{ below: 640, width: cw, height: 540 }} className="lp-app fx-overview">
        {(_s, _r, layout) => {
          const compact = layout === 'compact'
          return (
            <Window url="app.tokenlens.ai/dashboard/budget" urlShape="pill" className="fx-window">
              <div className="lg fx-main fx-ov">
                <div className="lg-head">
                  <div>
                    <div className="fx-h1">Budgets</div>
                    <div className="lg-head-sub">
                      <span>Fernhill</span>
                      <span>·</span>
                      <span>Caps reset on the 1st, UTC</span>
                    </div>
                  </div>
                </div>
                <div className="fx-attn">
                  <SecHead title="Key caps" meta={String(KEY_CAPS.length)} />
                  {KEY_CAPS.map((k) => {
                    const tone = capTone(k)
                    const pct = pctOf(k.spend, k.cap)
                    const color = TONE[tone]
                    const note = tone === 'bad' ? 'Blocking requests' : tone === 'risk' ? k.note.replace('hits', 'Hits') : 'On pace'
                    return (
                      <div key={k.name} className="lg-row fx-cap">
                        <div className="fx-cap-top">
                          <span className="lg-id">{k.name}</span>
                          <span
                            className="lg-num"
                            style={{ color: tone === 'ok' ? 'var(--t1)' : color, fontWeight: tone === 'ok' ? 400 : 500 }}
                          >
                            {Math.round(pct)}%
                          </span>
                        </div>
                        <span className="lg-track">
                          <span style={{ width: `${Math.min(100, pct)}%`, background: color }} />
                          <span className="lg-track-tick" style={{ left: `${today}%` }} />
                        </span>
                        <div className="fx-cap-foot lg-num">
                          <span>
                            {money(k.spend)} of {money(k.cap, 0)}
                          </span>
                          {!compact && <span style={{ color: tone === 'ok' ? undefined : color }}>{note}</span>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Window>
          )
        }}
      </Stage>
    </div>
  )
}
