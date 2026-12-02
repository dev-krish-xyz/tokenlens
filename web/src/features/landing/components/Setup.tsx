'use client'

import { useMemo, useRef, useState } from 'react'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import { highlightCode } from '../lib/highlightCode.ts'
import { SectionHead } from './SectionHead.tsx'

type Tab = 'node' | 'python' | 'curl'

const SAMPLES: Array<{ id: Tab; label: string; code: string }> = [
  {
    id: 'node',
    label: 'Node',
    code: `import OpenAI from "openai"

const client = new OpenAI({
  baseURL: "https://gateway.tokenlens.ai/v1",
  apiKey: process.env.TOKENLENS_KEY, // tl-vk-…
})

const stream = await client.chat.completions.create(
  {
    model: "gpt-4.1",
    stream: true,
    messages: [{ role: "user", content: "Where is my order?" }],
  },
  { headers: { "X-TL-Feature": "support-chat", "X-TL-User-Id": "cus_8F2kQ" } },
)`,
  },
  {
    id: 'python',
    label: 'Python',
    code: `import os
from openai import OpenAI

client = OpenAI(
    base_url="https://gateway.tokenlens.ai/v1",
    api_key=os.environ["TOKENLENS_KEY"],
)

res = client.chat.completions.create(
    model="gpt-4.1",
    messages=[{"role": "user", "content": "Where is my order?"}],
    extra_headers={"X-TL-Feature": "support-chat", "X-TL-User-Id": "cus_8F2kQ"},
)`,
  },
  {
    id: 'curl',
    label: 'cURL',
    code: `curl https://gateway.tokenlens.ai/v1/chat/completions \\
  -H "Authorization: Bearer $TOKENLENS_KEY" \\
  -H "Content-Type: application/json" \\
  -H "X-TL-Env: production" \\
  -H "X-TL-Feature: support-chat" \\
  -d '{"model": "gpt-4.1", "messages": [{"role": "user", "content": "Where is my order?"}]}'`,
  },
]

const SECURITY = [
  { name: 'Provider keys', text: 'Encrypted with AES-256-GCM, decrypted only for the request that needs them, and never written to logs.' },
  { name: 'Prompts and completions', text: 'Never stored. The log keeps model, tokens, cost, latency, status and your tags.' },
  { name: 'Virtual keys in analytics', text: 'ClickHouse stores a hashed digest of each key, never the raw tl-vk- token.' },
  { name: 'Outbound calls', text: 'Requests pass an SSRF check. Alert webhooks go only to public hosts and never follow redirects.' },
]

export function Setup() {
  const [tab, setTab] = useState<Tab>('node')
  const [copied, setCopied] = useState(false)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const sample = SAMPLES.find((s) => s.id === tab) ?? SAMPLES[0]!
  const lines = useMemo(() => highlightCode(sample.code), [sample.code])

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (i + (e.key === 'ArrowRight' ? 1 : SAMPLES.length - 1)) % SAMPLES.length
    setTab(SAMPLES[next]!.id)
    tabRefs.current[next]?.focus()
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sample.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section id="setup" className="lp-sec" aria-labelledby="setup-title">
      <div className="lp-wrap">
        <SectionHead id="setup-title" title="One base URL to change. Your keys stay encrypted.">
          TokenLens takes the OpenAI chat completions format. Your app sends a tl-vk- virtual key, and that key decides whether the call goes to OpenAI, Anthropic or Gemini.
        </SectionHead>
        <div className="lp-setup">
          <div className="lp-code-card">
            <div className="lp-code-bar">
              <div role="tablist" aria-label="Client" className="lp-tabs">
                {SAMPLES.map((s, i) => (
                  <button
                    key={s.id}
                    ref={(el) => {
                      tabRefs.current[i] = el
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${s.id}`}
                    aria-selected={tab === s.id}
                    aria-controls="setup-code"
                    tabIndex={tab === s.id ? 0 : -1}
                    onClick={() => setTab(s.id)}
                    onKeyDown={(e) => onKey(e, i)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <button type="button" className="lp-copy" onClick={() => void copy()}>
                {copied ? <IconCheck size={15} stroke={2} aria-hidden /> : <IconCopy size={15} stroke={1.8} aria-hidden />}
                <span aria-live="polite">{copied ? 'Copied' : 'Copy code'}</span>
              </button>
            </div>
            <pre id="setup-code" role="tabpanel" aria-labelledby={`tab-${tab}`} className="lp-src" tabIndex={0}>
              <code>
                {lines.map((l) => (
                  <span key={l.n} className="lp-src-line">
                    <span className="lp-src-n" aria-hidden>
                      {l.n}
                    </span>
                    <span>
                      {l.tokens.map((t, i) => (
                        <span key={i} className={`tk-${t.t}`}>
                          {t.v}
                        </span>
                      ))}
                      {'\n'}
                    </span>
                  </span>
                ))}
              </code>
            </pre>
          </div>
          <ul className="lp-ruled lp-sec-list">
            {SECURITY.map((s) => (
              <li key={s.name}>
                <h3>{s.name}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
