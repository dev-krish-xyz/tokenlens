import type { ReactNode } from 'react'

/** A section heading over a full-width ink rule, the way Ledger sections open. */
export function SectionHead({ id, title, children, wide = false }: { id: string; title: ReactNode; children?: ReactNode; wide?: boolean }) {
  return (
    <header className="lp-head" data-wide={wide || undefined}>
      <h2 id={id} className="lp-h2">
        {title}
      </h2>
      {children && <p className="lp-head-sub">{children}</p>}
    </header>
  )
}
