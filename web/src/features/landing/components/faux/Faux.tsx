'use client'

/*
 * Pieces of the real TokenLens dashboard, rebuilt for product shots. They use
 * the dashboard's own Ledger classes (lg-*, dash-*, nav-*) and tokens, scoped
 * under .lp-app, so the shots stay in step with the app. Nothing here is
 * interactive or announced: each shot is wrapped in role="img" with a label.
 */

import { useLayoutEffect, useState, type ReactNode, type RefObject } from 'react'
import {
  IconAdjustmentsHorizontal,
  IconBell,
  IconChartLine,
  IconCreditCard,
  IconDownload,
  IconKey,
  IconLayoutDashboard,
  IconListDetails,
  IconSearch,
  IconTargetArrow,
  IconTrendingUp,
  IconUsers,
  IconUsersGroup,
} from '@tabler/icons-react'
import { Mark } from '../Mark.tsx'

const I = { size: 16, stroke: 1.6 } as const

const NAV: Array<{ title: string; items: Array<[string, ReactNode]> }> = [
  {
    title: 'Monitor',
    items: [
      ['Overview', <IconLayoutDashboard key="o" {...I} />],
      ['Requests', <IconListDetails key="r" {...I} />],
      ['Cost', <IconChartLine key="c" {...I} />],
      ['Customers', <IconUsers key="u" {...I} />],
      ['Forecast', <IconTrendingUp key="f" {...I} />],
    ],
  },
  {
    title: 'Control',
    items: [
      ['Keys', <IconKey key="k" {...I} />],
      ['Budgets', <IconTargetArrow key="b" {...I} />],
      ['Alerts', <IconBell key="a" {...I} />],
    ],
  },
  {
    title: 'Workspace',
    items: [
      ['Team', <IconUsersGroup key="t" {...I} />],
      ['Billing', <IconCreditCard key="bi" {...I} />],
      ['Export', <IconDownload key="e" {...I} />],
      ['Settings', <IconAdjustmentsHorizontal key="s" {...I} />],
    ],
  },
]

/** The dashboard sidebar, as DashboardNav renders it. */
export function AppSidebar({ active }: { active: string }) {
  return (
    <div className="dash-side fx-side">
      <div className="dash-brand">
        <Mark ink="var(--t1)" paper="var(--bg)" />
        <span>TokenLens</span>
      </div>
      <div className="dash-ws">
        <span className="dash-ws-mark">F</span>
        <span className="dash-ws-meta">
          <strong>Fernhill</strong>
          <span>Workspace</span>
        </span>
      </div>
      <div className="dash-search">
        <IconSearch size={14} stroke={1.8} />
        <span className="fx-search-ph">Search</span>
        <kbd>⌘K</kbd>
      </div>
      <div className="dash-nav">
        {NAV.map((g) => (
          <div key={g.title} className="nav-group">
            <div className="nav-label">{g.title}</div>
            {g.items.map(([label, icon]) => (
              <div key={label} className="nav-item" data-on={label === active || undefined}>
                {icon}
                {label}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/** A Ledger section heading over its rule, with a div in place of the h2. */
export function SecHead({ title, meta, action, soft }: { title: string; meta?: ReactNode; action?: ReactNode; soft?: boolean }) {
  return (
    <div className="lg-sec-h" data-soft={soft || undefined}>
      <div className="fx-h2">{title}</div>
      {(meta || action) && (
        <div className="fx-sec-end">
          {meta && <span className="lg-sec-meta">{meta}</span>}
          {action && <span className="fx-link">{action}</span>}
        </div>
      )}
    </div>
  )
}

/**
 * The compact design fills its column exactly: 358 on a phone, wider on a
 * tablet, so a narrow shot never floats in a wide column.
 */
export function useCompactWidth(ref: RefObject<HTMLElement | null>, below: number): number {
  const [w, setW] = useState(358)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setW(Math.max(320, Math.min(Math.floor(el.clientWidth), below - 1)))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, below])
  return w
}
