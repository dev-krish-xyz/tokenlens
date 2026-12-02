'use client'

import { Suspense } from 'react'
import { Sidebar } from './Sidebar.tsx'
import './ledger/ledger.css'

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="dash-shell">
      <div className="dash-frame">
        <Suspense fallback={<aside className="dash-side" />}>
          <Sidebar />
        </Suspense>
        <main className="dash-main">{children}</main>
      </div>
    </div>
  )
}
