import Link from 'next/link'
import { IconArrowRight } from '@tabler/icons-react'

export function Close() {
  return (
    <section className="lp-close lp-dark" aria-labelledby="close-title">
      <div className="lp-wrap">
        <h2 id="close-title" className="lp-close-title">
          Put a cap on it before the next invoice does.
        </h2>
        <div className="lp-total" aria-label="A blocked request is billed $0.00">
          <span>Billed for a blocked request</span>
          <span className="lp-total-fill" aria-hidden />
          <span className="lp-total-sum lg-num">$0.00</span>
        </div>
        <div className="lp-close-row">
          <p>Starter is free forever. Pro has a 30-day trial.</p>
          <div className="lp-close-actions">
            <Link href="/register" className="lp-btn" data-variant="invert">
              Start free
              <IconArrowRight size={16} stroke={2} aria-hidden />
            </Link>
            <a href="mailto:sales@tokenlens.ai" className="lp-btn" data-variant="ghost-dark">
              Talk to sales
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
