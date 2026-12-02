'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { IconAlertTriangle } from '@tabler/icons-react'
import { LOOP_CAP, overnight } from '../lib/sampleLedger.ts'
import { SectionHead } from './SectionHead.tsx'

const H = 300
const TOP = 3_000

function money(n: number) {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function Runaway() {
  return (
    <section id="problem" className="lp-sec" aria-labelledby="problem-title">
      <div className="lp-wrap">
        <SectionHead id="problem-title" title="Provider bills arrive after the money is spent.">
          A retry loop or a leaked key can run all night, and the provider dashboard shows it the next day. TokenLens counts every request as it happens and refuses the one that would cross the cap.
        </SectionHead>
        <LoopChart />
      </div>
    </section>
  )
}

/** One night of a retry loop on a key capped at $1,000: what the gateway let through against what the loop asked for. */
function LoopChart() {
  const pts = useMemo(() => overnight(), [])
  const n = pts.length
  const first = pts.findIndex((p) => p.blocked)
  const x = (i: number) => (i / (n - 1)) * 1000
  const y = (v: number) => H - (v / TOP) * H
  const path = (key: 'capped' | 'uncapped', from = 0) =>
    'M' + pts.slice(from).map((p, i) => `${x(i + from).toFixed(1)} ${y(p[key]).toFixed(1)}`).join(' L')
  const capY = y(LOOP_CAP)
  const last = pts[n - 1]!
  const ticks = [1000, 2000, 3000]
  const xLabels = [0, 12, 24, 36, 48]

  const ref = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<'still' | 'armed' | 'play'>('still')
  const [hov, setHov] = useState<number | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = el.getBoundingClientRect()
    if (box.top < window.innerHeight * 0.85) return
    setPhase('armed')
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setPhase('play')
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -35% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left) / r.width) * (n - 1))
    setHov(Math.max(0, Math.min(n - 1, i)))
  }
  const hp = hov != null ? pts[hov] : null

  return (
    <figure className="lp-loop" ref={ref} data-phase={phase}>
      <figcaption className="lp-loop-legend">
        <span>
          <span className="lp-key-line" style={{ background: 'var(--lp-accent)' }} />
          Through TokenLens
        </span>
        <span>
          <span className="lp-key-dash" />
          The same loop with no cap
        </span>
        <span>
          <span className="lp-key-line" style={{ background: 'var(--lp-err)' }} />
          Monthly cap on the key, $1,000
        </span>
      </figcaption>
      <div className="lp-loop-plot">
        <div className="lp-loop-y lg-num" aria-hidden>
          {ticks.map((t) => (
            <span key={t} style={{ top: y(t) }}>
              ${t / 1000}K
            </span>
          ))}
          <span style={{ top: H }}>$0</span>
        </div>
        <div
          className="lp-loop-canvas"
          style={{ height: H }}
          onPointerMove={onMove}
          onPointerLeave={() => setHov(null)}
          role="img"
          aria-label={`Spend on one key from 00:00 to 08:00 UTC. A retry loop starts at 01:40. Through TokenLens, spend stops at ${money(999.98)} when the next request would cross the $1,000 cap at ${pts[first]?.time}, and every request after that gets a 429. With no cap, the same loop reaches ${money(last.uncapped)} by 08:00.`}
        >
          <div className="lp-loop-over" style={{ height: capY }} aria-hidden />
          <span className="lp-loop-over-label" style={{ top: Math.max(8, capY / 2 - 9) }} aria-hidden>
            <IconAlertTriangle size={13} stroke={2.2} />
            Over cap, requests get 429
          </span>
          <svg viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" aria-hidden>
            {ticks.map((t) => (
              <path key={t} d={`M0 ${y(t) + 0.5}H1000`} stroke="var(--lp-grid)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            <path d={`M0 ${H - 0.5}H1000`} stroke="var(--lp-axis)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <path d={`M0 ${capY}H1000`} stroke="var(--lp-err)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            <g className="lp-loop-draw">
              <path
                d={path('uncapped', first - 1)}
                fill="none"
                stroke="var(--lp-prior)"
                strokeWidth={2}
                strokeDasharray="5 5"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={`${path('capped')} L1000 ${H} L0 ${H} Z`}
                fill="var(--lp-accent)"
                fillOpacity={0.08}
                stroke="none"
              />
              <path
                d={path('capped')}
                fill="none"
                stroke="var(--lp-accent)"
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
            {hov != null && (
              <path d={`M${x(hov)} 0V${H}`} stroke="var(--lp-ink)" strokeOpacity={0.35} strokeWidth={1} vectorEffect="non-scaling-stroke" />
            )}
          </svg>
          <span className="lp-loop-pin lp-loop-late" style={{ left: `${(first / (n - 1)) * 100}%`, top: capY }} aria-hidden />
          <span className="lp-loop-ann lp-loop-late lg-num" style={{ left: `calc(${(first / (n - 1)) * 100}% + 10px)`, top: capY + 10 }} aria-hidden>
            {pts[first]?.time} · first 429
            <br />
            <span>key stays at {money(999.98)}</span>
          </span>
          <span className="lp-loop-end lp-loop-late lg-num" style={{ top: y(last.uncapped) - 8 }} aria-hidden>
            {money(last.uncapped)}
          </span>
          {hp && hov != null && (
            <div
              className="lp-tip lg-num"
              style={{ left: `${(hov / (n - 1)) * 100}%`, transform: hov > n / 2 ? 'translateX(calc(-100% - 14px))' : 'translateX(14px)' }}
              aria-hidden
            >
              <div className="lp-tip-head">{hp.time} UTC</div>
              <div className="lp-tip-row">
                <span>
                  <span className="lp-key-line" style={{ background: 'var(--lp-accent-dark)' }} />
                  Through TokenLens
                </span>
                {money(hp.capped)}
              </div>
              <div className="lp-tip-row">
                <span>
                  <span className="lp-key-dash" data-on-dark />
                  No cap
                </span>
                {money(hp.uncapped)}
              </div>
              {hp.blocked && <div className="lp-tip-foot">New requests answered 429, $0 each</div>}
            </div>
          )}
        </div>
        <span aria-hidden />
        <div className="lp-loop-x lg-num" aria-hidden>
          {xLabels.map((i) => (
            <span key={i}>{pts[i]?.time}</span>
          ))}
        </div>
      </div>
    </figure>
  )
}
