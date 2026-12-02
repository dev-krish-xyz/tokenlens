'use client'

import { useEffect, useState } from 'react'
import { useTheme } from '../providers/ThemeProvider.tsx'

// Recharts takes literal color props, so CSS vars have to be resolved in JS
// and re-read whenever the theme flips — otherwise charts stay dark on light.
const DARK: ChartTokens = {
  stroke: '#e7e7ea',
  fill: '#f4f4f5',
  grid: 'rgba(255,255,255,0.06)',
  axis: '#8b8b93',
  peakBg: '#f4f4f5',
  peakFg: '#111111',
  card: '#141416',
}

const VAR_NAMES: Record<keyof ChartTokens, string> = {
  stroke: '--chart-stroke',
  fill: '--chart-fill',
  grid: '--chart-grid',
  axis: '--chart-axis',
  peakBg: '--chart-peak-bg',
  peakFg: '--chart-peak-fg',
  card: '--card',
}

export type ChartTokens = {
  stroke: string
  fill: string
  grid: string
  axis: string
  peakBg: string
  peakFg: string
  card: string
}

export function useChartTokens(): ChartTokens {
  const { resolved } = useTheme()
  const [tokens, setTokens] = useState<ChartTokens>(DARK)

  useEffect(() => {
    const el = document.querySelector('.dash-shell')
    if (!el) return
    const styles = getComputedStyle(el)
    const next = {} as ChartTokens
    for (const key of Object.keys(VAR_NAMES) as (keyof ChartTokens)[]) {
      next[key] = styles.getPropertyValue(VAR_NAMES[key]).trim() || DARK[key]
    }
    setTokens(next)
  }, [resolved])

  return tokens
}
