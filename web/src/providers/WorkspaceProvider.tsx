'use client'

import { createContext, useContext } from 'react'
import type { Workspace } from '@tokenlens/shared'

export type DashboardUser = {
  name: string | null
  email: string
  firstName: string
  initials: string
}

type WorkspaceContextValue = {
  workspace: Workspace
  user: DashboardUser
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({
  workspace,
  user,
  children,
}: {
  workspace: Workspace
  user: DashboardUser
  children: React.ReactNode
}) {
  return (
    <WorkspaceContext.Provider value={{ workspace, user }}>
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider')
  return ctx
}
