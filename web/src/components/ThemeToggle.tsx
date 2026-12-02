'use client'

import { IconDeviceDesktop, IconMoon, IconSunHigh } from '@tabler/icons-react'
import { useTheme, type ThemePref } from '../providers/ThemeProvider.tsx'

const OPTIONS: { value: ThemePref; label: string; icon: React.ReactNode }[] = [
  { value: 'system', label: 'System theme', icon: <IconDeviceDesktop size={14} stroke={1.7} /> },
  { value: 'light', label: 'Light theme', icon: <IconSunHigh size={14} stroke={1.7} /> },
  { value: 'dark', label: 'Dark theme', icon: <IconMoon size={14} stroke={1.7} /> },
]

export function ThemeToggle() {
  const { pref, mounted, setTheme } = useTheme()

  return (
    <div className="tl-theme-toggle" role="group" aria-label="Color theme">
      {OPTIONS.map((opt) => {
        const on = mounted && pref === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            data-on={on}
            aria-pressed={on}
            title={opt.label}
            onClick={() => setTheme(opt.value)}
            // Pressed state is client-only: the sidebar hydrates inside a
            // Suspense boundary, after the provider has already read storage.
            suppressHydrationWarning
          >
            {opt.icon}
            <span className="tl-sr">{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
