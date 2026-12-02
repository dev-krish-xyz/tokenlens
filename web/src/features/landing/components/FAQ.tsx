'use client'

import { useId, useState } from 'react'
import { IconPlus } from '@tabler/icons-react'

const ITEMS = [
  {
    q: 'Do you store my provider API keys?',
    a: 'Provider secrets are encrypted with AES-256-GCM at rest and decrypted only per request. They are never written to logs or ClickHouse. Your apps only ever see TokenLens virtual keys (tl-vk-…).',
  },
  {
    q: 'How does hard budget blocking work?',
    a: 'Before the provider call, the gateway atomically reserves spend against the key and workspace caps. Over-cap traffic returns HTTP 429 and never reaches OpenAI, Anthropic or Gemini, so blocked calls cost $0.',
  },
  {
    q: 'Does streaming work?',
    a: 'Yes. Stream and JSON both flow through the same OpenAI-compatible path. Budgets still enforce before the call; usage is costed asynchronously after the response.',
  },
  {
    q: 'Which providers are supported?',
    a: 'OpenAI, Anthropic and Gemini today. Point your existing SDK at the TokenLens gateway and use a virtual key bound to that provider.',
  },
  {
    q: 'What happens when I hit the budget?',
    a: 'The request is rejected at the gateway with HTTP 429. Your app can retry later or route elsewhere. The provider is never billed for the blocked call.',
  },
  {
    q: 'Is there a free tier?',
    a: 'Starter is free forever for light governance. Pro adds a 30-day trial with unlimited governed spend, all providers and advanced analytics.',
  },
] as const

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0)
  const base = useId()

  return (
    <section id="faq" className="lp-sec" aria-labelledby="faq-title">
      <div className="lp-wrap lp-faq">
        <div className="lp-faq-side">
          <h2 id="faq-title" className="lp-h2">
            Questions about keys, blocking and price.
          </h2>
          <p className="lp-head-sub">
            Something else? Email <a className="lp-inline-link" href="mailto:sales@tokenlens.ai">sales@tokenlens.ai</a>.
          </p>
        </div>
        <div className="lp-faq-list">
          {ITEMS.map((item, i) => {
            const isOpen = open === i
            return (
              <div key={item.q} className="lp-faq-item" data-open={isOpen || undefined}>
                <h3>
                  <button
                    type="button"
                    id={`${base}-q${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`${base}-a${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                  >
                    <span>{item.q}</span>
                    <IconPlus size={18} stroke={1.8} aria-hidden />
                  </button>
                </h3>
                <div id={`${base}-a${i}`} role="region" aria-labelledby={`${base}-q${i}`} className="lp-faq-a" hidden={!isOpen}>
                  <p>{item.a}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
