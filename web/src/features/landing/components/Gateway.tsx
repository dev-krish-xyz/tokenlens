'use client'

import { useEffect, useRef, useState } from 'react'
import { IconBan, IconCheck, IconMinus } from '@tabler/icons-react'
import { SectionHead } from './SectionHead.tsx'

type Mode = 'over' | 'under'

const STEPS = [
  { name: 'requestId', duty: 'Tags the call with a request id and returns it in the X-Request-Id header.' },
  { name: 'rateLimiter', duty: 'Holds each client to a sliding-window request rate.' },
  { name: 'requestValidator', duty: 'Checks the request body shape and runs an SSRF check.' },
  { name: 'virtualKeyResolver', duty: 'Maps the tl-vk- key to its workspace, cap and provider. The provider key is decrypted for this call only.' },
  { name: 'budgetEnforcer', duty: 'Reserves the estimated cost against the key and workspace caps in one atomic step.' },
  { name: 'providerProxy', duty: 'Calls OpenAI, Anthropic or Gemini and returns the stream or JSON.' },
] as const

const STOP = 4

const RESPONSE: Record<Mode, string[]> = {
  over: [
    'HTTP/1.1 429 Too Many Requests',
    'X-Request-Id: V1StGXR8_Z5jdHi6B-myT',
    '',
    '{',
    '  "error": "Virtual key budget exceeded. Spent: $3999.9800, Cap: $4000.0000",',
    '  "code": "BUDGET_EXCEEDED",',
    '  "requestId": "V1StGXR8_Z5jdHi6B-myT"',
    '}',
  ],
  under: [
    'HTTP/1.1 200 OK',
    'X-Request-Id: Qc5mR0yWn8TbLx2Vh9KpA',
    'Content-Type: text/event-stream',
    '',
    'data: {"choices":[{"delta":{"content":"Your order shipped"}}]}',
    'data: {"choices":[{"delta":{"content":" on Tuesday."}}]}',
    'data: [DONE]',
  ],
}

const LOGGED: Record<Mode, Array<[string, string]>> = {
  over: [
    ['Status', '429 Blocked by budget'],
    ['Provider', 'not called'],
    ['Tokens', 'none sent'],
    ['Billed', '$0.0000'],
  ],
  under: [
    ['Status', '200'],
    ['Provider', 'OpenAI · 1,388 ms'],
    ['Tokens', '2,690 in · 412 out'],
    ['Billed', '$0.0412'],
  ],
}

export function Gateway() {
  const [mode, setMode] = useState<Mode>('over')
  const [run, setRun] = useState(0)
  const [armed, setArmed] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Hold the request at the door until the diagram is in view, then send it once.
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (el.getBoundingClientRect().top < window.innerHeight * 0.8) return
    setArmed(true)
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setArmed(false)
          setRun((r) => r + 1)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -35% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const choose = (m: Mode) => {
    setMode(m)
    setRun((r) => r + 1)
  }

  const reach = mode === 'over' ? STOP : STEPS.length

  return (
    <section id="gateway" className="lp-sec lp-dark" aria-labelledby="gateway-title">
      <div className="lp-wrap">
        <SectionHead id="gateway-title" title="Six checks run before any provider sees the request.">
          Swap your base URL and every call takes the same ordered path. The budget check reserves spend atomically, so parallel requests can’t slip past a cap together.
        </SectionHead>

        <div className="lp-chain-bar">
          <div className="lp-seg" role="group" aria-label="Request to trace">
            <button type="button" aria-pressed={mode === 'over'} onClick={() => choose('over')}>
              Request over the cap
            </button>
            <button type="button" aria-pressed={mode === 'under'} onClick={() => choose('under')}>
              Request under the cap
            </button>
          </div>
          <p className="lp-chain-note" aria-live="polite">
            {mode === 'over'
              ? 'Stopped at budgetEnforcer. Nothing goes upstream, so the provider bills $0.'
              : 'Passes every check, then providerProxy makes the call.'}
          </p>
        </div>

        <div ref={ref} className="lp-chain" data-mode={mode} data-armed={armed || undefined} key={run}>
          <div className="lp-rail" aria-hidden>
            <span className="lp-rail-fill" style={{ '--p': armed ? 0 : (reach === STEPS.length ? STEPS.length : reach) / STEPS.length } as React.CSSProperties} />
          </div>
          <ol className="lp-steps">
            {STEPS.map((s, i) => {
              const state = armed ? 'idle' : i < reach ? 'pass' : i === reach ? 'stop' : 'skip'
              return (
                <li key={s.name} className="lp-step" data-state={state} style={{ '--i': i } as React.CSSProperties}>
                  <span className="lp-node" aria-hidden>
                    {state === 'stop' ? <IconBan size={14} stroke={2.4} /> : state === 'skip' ? <IconMinus size={14} stroke={2.4} /> : <IconCheck size={14} stroke={2.4} />}
                  </span>
                  <span className="lp-step-n lg-num" aria-hidden>
                    {i + 1}
                  </span>
                  <code className="lp-step-name">{s.name}</code>
                  <span className="lp-step-duty">{s.duty}</span>
                  <span className="lp-step-out">
                    {state === 'stop' ? '429 BUDGET_EXCEEDED' : state === 'skip' ? 'Skipped' : state === 'pass' ? 'Passed' : ''}
                  </span>
                </li>
              )
            })}
            <li className="lp-step lp-step-up" data-state={armed ? 'idle' : mode === 'over' ? 'skip' : 'pass'} style={{ '--i': STEPS.length } as React.CSSProperties}>
              <span className="lp-node" aria-hidden>
                {mode === 'over' ? <IconMinus size={14} stroke={2.4} /> : <IconCheck size={14} stroke={2.4} />}
              </span>
              <span className="lp-step-n" aria-hidden />
              <span className="lp-step-name lp-step-provider">Provider</span>
              <span className="lp-step-duty">OpenAI, Anthropic or Gemini, with your encrypted provider key.</span>
              <span className="lp-step-out">{mode === 'over' ? 'Not called · $0.00' : 'Called · billed at list price'}</span>
            </li>
          </ol>
        </div>

        <div className="lp-chain-out">
          <div className="lp-code-panel">
            <div className="lp-code-title">Response to your app</div>
            <pre className="lp-code" tabIndex={0} aria-label="Gateway response">
              <code>{RESPONSE[mode].join('\n')}</code>
            </pre>
          </div>
          <div className="lp-logged">
            <div className="lp-code-title">Row in your request log</div>
            <dl>
              {LOGGED[mode].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd data-tone={k === 'Status' && mode === 'over' ? 'warn' : undefined}>{v}</dd>
                </div>
              ))}
            </dl>
            <p>Cost and tags are queued after the response and written to ClickHouse off the request path. Prompt and completion bodies are never stored.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
