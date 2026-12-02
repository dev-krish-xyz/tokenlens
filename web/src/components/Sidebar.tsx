'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useWorkspace } from '../providers/WorkspaceProvider.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'
import {
  IconLayoutDashboard,
  IconListDetails,
  IconKey,
  IconUsers,
  IconChartLine,
  IconBell,
  IconTargetArrow,
  IconTrendingUp,
  IconCreditCard,
  IconUsersGroup,
  IconDownload,
  IconAdjustmentsHorizontal,
  IconSearch,
  IconLogout,
} from '@tabler/icons-react'
import { signOut } from '../lib/auth-client.ts'

type NavItem = { href: string; label: string; icon: React.ReactNode }
type NavSection = { title: string; items: NavItem[] }

const I = { size: 16, stroke: 1.6 } as const

// Only routes with a real router behind them appear here. Pages still backed by
// placeholder data (health, cache, environments, audit, providers, guardrails,
// traces) stay unlinked until their services exist.
const SECTIONS: NavSection[] = [
  {
    title: 'Monitor',
    items: [
      { href: '/dashboard', label: 'Overview', icon: <IconLayoutDashboard {...I} /> },
      { href: '/dashboard/logs', label: 'Requests', icon: <IconListDetails {...I} /> },
      { href: '/dashboard/analytics', label: 'Cost', icon: <IconChartLine {...I} /> },
      { href: '/dashboard/customers', label: 'Customers', icon: <IconUsers {...I} /> },
      { href: '/dashboard/forecasting', label: 'Forecast', icon: <IconTrendingUp {...I} /> },
    ],
  },
  {
    title: 'Control',
    items: [
      { href: '/dashboard/keys', label: 'Keys', icon: <IconKey {...I} /> },
      { href: '/dashboard/budget', label: 'Budgets', icon: <IconTargetArrow {...I} /> },
      { href: '/dashboard/budget?tab=alerts', label: 'Alerts', icon: <IconBell {...I} /> },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { href: '/dashboard/settings?tab=team', label: 'Team', icon: <IconUsersGroup {...I} /> },
      { href: '/dashboard/billing', label: 'Billing', icon: <IconCreditCard {...I} /> },
      { href: '/dashboard/export', label: 'Export', icon: <IconDownload {...I} /> },
      { href: '/dashboard/settings', label: 'Settings', icon: <IconAdjustmentsHorizontal {...I} /> },
    ],
  },
]

export function Sidebar() {
  const pathname = usePathname()
  const search = useSearchParams()
  const router = useRouter()
  const { workspace, user } = useWorkspace()
  const tab = search.get('tab')
  const [q, setQ] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function isActive(item: NavItem): boolean {
    if (item.href === '/dashboard') return pathname === '/dashboard'
    if (item.label === 'Team') return pathname.startsWith('/dashboard/settings') && tab === 'team'
    if (item.label === 'Settings') return pathname.startsWith('/dashboard/settings') && tab !== 'team'
    if (item.label === 'Alerts') return pathname.startsWith('/dashboard/budget') && tab === 'alerts'
    if (item.label === 'Budgets') return pathname.startsWith('/dashboard/budget') && tab !== 'alerts'
    return pathname.startsWith(item.href.split('?')[0] ?? item.href)
  }

  return (
    <aside className="dash-side">
      <div className="dash-brand">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
          <rect x="2" y="2" width="20" height="20" rx="5" fill="var(--t1)" />
          <circle cx="11.5" cy="11.5" r="4.5" fill="none" stroke="var(--bg)" strokeWidth="2" />
          <path d="M15 15l3.5 3.5" stroke="var(--bg)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span>TokenLens</span>
      </div>

      <div className="dash-ws" title={workspace.name}>
        <span className="dash-ws-mark" aria-hidden>
          {workspace.name.trim().charAt(0).toUpperCase() || 'W'}
        </span>
        <span className="dash-ws-meta">
          <strong>{workspace.name}</strong>
          <span>Workspace</span>
        </span>
      </div>

      <form
        className="dash-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          router.push(q.trim() ? `/dashboard/logs?model=${encodeURIComponent(q.trim())}` : '/dashboard/logs')
        }}
      >
        <IconSearch size={14} stroke={1.8} />
        <input
          ref={searchRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search requests"
          aria-label="Find requests by model"
        />
        <kbd>⌘K</kbd>
      </form>

      <nav className="dash-nav" aria-label="Primary">
        {SECTIONS.map((section) => (
          <div key={section.title} className="nav-group">
            <div className="nav-label">{section.title}</div>
            {section.items.map((item) => {
              const on = isActive(item)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="nav-item"
                  data-on={on}
                  aria-current={on ? 'page' : undefined}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="dash-side-foot">
        <div className="dash-theme-row">
          <span>Theme</span>
          <ThemeToggle />
        </div>
        <div className="dash-user">
          <div className="dash-avatar" aria-hidden>
            {user.initials}
          </div>
          <div className="dash-user-meta">
            <div className="dash-user-name">{user.name ?? user.firstName}</div>
            <div className="dash-user-email">{user.email}</div>
          </div>
          <button
            type="button"
            className="dash-signout"
            title="Sign out"
            onClick={async () => {
              await signOut()
              router.push('/login')
            }}
          >
            <IconLogout size={15} stroke={1.7} />
            <span className="tl-sr">Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
