'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export type ThemePref = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'tl-theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

type ThemeContextValue = {
  pref: ThemePref
  resolved: ResolvedTheme
  mounted: boolean
  setTheme: (pref: ThemePref) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function systemTheme(): ResolvedTheme {
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

function apply(resolved: ResolvedTheme) {
  document.documentElement.setAttribute('data-tl-theme', resolved)
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [pref, setPref] = useState<ThemePref>('system')
  const [resolved, setResolved] = useState<ResolvedTheme>('dark')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    const next: ThemePref = stored === 'light' || stored === 'dark' ? stored : 'system'
    const nextResolved = next === 'system' ? systemTheme() : next
    setPref(next)
    setResolved(nextResolved)
    setMounted(true)
    apply(nextResolved)
  }, [])

  useEffect(() => {
    if (pref !== 'system') return
    const mq = window.matchMedia(DARK_QUERY)
    const onChange = () => {
      const next = systemTheme()
      setResolved(next)
      apply(next)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [pref])

  const setTheme = useCallback((next: ThemePref) => {
    const nextResolved = next === 'system' ? systemTheme() : next
    setPref(next)
    setResolved(nextResolved)
    apply(nextResolved)
    if (next === 'system') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, next)
  }, [])

  const value = useMemo(
    () => ({ pref, resolved, mounted, setTheme }),
    [pref, resolved, mounted, setTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
