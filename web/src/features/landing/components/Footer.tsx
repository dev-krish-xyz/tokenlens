import Link from 'next/link'
import { Wordmark } from './Mark.tsx'

const COLS = [
  {
    title: 'Product',
    links: [
      ['How it works', '#gateway'],
      ['Budgets and alerts', '#controls'],
      ['Analytics', '#visibility'],
      ['Setup', '#setup'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['Pricing', '#pricing'],
      ['FAQ', '#faq'],
      ['Contact sales', 'mailto:sales@tokenlens.ai'],
    ],
  },
  {
    title: 'Account',
    links: [
      ['Sign in', '/login'],
      ['Start free', '/register'],
    ],
  },
] as const

export function Footer() {
  return (
    <footer className="lp-footer">
      <div className="lp-wrap">
        <div className="lp-footer-top">
          <div className="lp-footer-brand">
            <Wordmark />
            <p>An AI gateway with hard spend caps for OpenAI, Anthropic and Gemini.</p>
          </div>
          {COLS.map((c) => (
            <nav key={c.title} aria-label={c.title} className="lp-footer-col">
              <h2>{c.title}</h2>
              <ul>
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    {href.startsWith('/') ? (
                      <Link href={href} className="lp-link">
                        {label}
                      </Link>
                    ) : (
                      <a href={href} className="lp-link">
                        {label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="lp-footer-bottom">
          <span>© 2026 TokenLens</span>
          <span>Provider keys encrypted with AES-256-GCM. Prompts never stored.</span>
        </div>
      </div>
    </footer>
  )
}
