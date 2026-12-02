import Link from 'next/link'
import { IconCheck } from '@tabler/icons-react'
import { SectionHead } from './SectionHead.tsx'

const PLANS = [
  {
    name: 'Starter',
    price: '$0',
    period: '',
    detail: 'Free forever · up to $500 governed',
    cta: 'Start free',
    href: '/register',
    featured: false,
    features: ['3 virtual keys', '1 provider', '7-day log retention', 'Community support'],
  },
  {
    name: 'Pro',
    price: '$49',
    period: '/mo',
    detail: 'Unlimited governed spend',
    cta: 'Start 30-day trial',
    href: '/register',
    featured: true,
    features: ['Unlimited virtual keys', 'All providers', 'Per-customer margin tracking', 'Forecasting & anomaly alerts'],
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    detail: 'SSO · SLA · dedicated support',
    cta: 'Talk to sales',
    href: 'mailto:sales@tokenlens.ai',
    featured: false,
    features: ['Dedicated support', 'SAML / SCIM', 'Custom contracts', 'SLA options'],
  },
]

export function Pricing() {
  return (
    <section id="pricing" className="lp-sec" aria-labelledby="pricing-title">
      <div className="lp-wrap">
        <SectionHead id="pricing-title" title="Free to start. $49 a month for unlimited governed spend.">
          No credit card required for Starter. Cancel anytime on Pro.
        </SectionHead>
        <div className="lp-plans">
          {PLANS.map((p) => (
            <article key={p.name} className="lp-plan" data-featured={p.featured || undefined} aria-labelledby={`plan-${p.name}`}>
              <h3 id={`plan-${p.name}`} className="lp-plan-name">
                {p.name}
              </h3>
              <p className="lp-plan-price lg-num" data-custom={p.price === 'Custom' || undefined}>
                {p.price}
                {p.period && <span>{p.period}</span>}
              </p>
              <p className="lp-plan-detail">{p.detail}</p>
              <ul className="lp-plan-list">
                {p.features.map((f) => (
                  <li key={f}>
                    <IconCheck size={15} stroke={2.2} aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href={p.href} className="lp-btn lp-plan-cta" data-variant={p.featured ? 'invert' : undefined}>
                {p.cta}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
