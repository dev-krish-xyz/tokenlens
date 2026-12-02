import { describe, expect, test } from 'bun:test'
import {
  KEY_CAPS,
  MODELS,
  MONTH_CAP,
  NOV_DAILY,
  NOV_PROJECTION,
  OTHER_TOTAL,
  THIRTY_DAY_TOTAL,
  capTone,
  dayReaching,
  overnight,
  LOOP_CAP,
  sum,
  thirtyDays,
} from './sampleLedger.ts'

describe('sample ledger', () => {
  test('November so far matches the figure shown in the product shot', () => {
    expect(sum(NOV_DAILY)).toBe(11_338.17)
    expect(NOV_DAILY).toHaveLength(18)
  })

  test('milestones land on the days the burn chart pins', () => {
    expect(dayReaching(NOV_DAILY, MONTH_CAP * 0.25)).toBe(8) // Nov 9
    expect(dayReaching(NOV_DAILY, MONTH_CAP * 0.5)).toBe(15) // Nov 16
    expect(dayReaching(NOV_DAILY, MONTH_CAP * 0.75)).toBe(-1)
  })

  test('projection range brackets the midpoint and straddles the cap', () => {
    expect(NOV_PROJECTION.low).toBeLessThan(NOV_PROJECTION.mid)
    expect(NOV_PROJECTION.high).toBeGreaterThan(MONTH_CAP)
    expect(NOV_PROJECTION.mid).toBeLessThan(MONTH_CAP)
  })

  test('thirty days stack to each model total', () => {
    const days = thirtyDays()
    expect(days).toHaveLength(30)
    expect(days[0]!.day).toBe('2026-10-20')
    expect(days.at(-1)!.day).toBe('2026-11-18')
    const col = (s: number) => sum(days.map((d) => d.parts[s] ?? 0))
    MODELS.forEach((m, s) => expect(Math.abs(col(s) - m.total)).toBeLessThan(0.2))
    expect(Math.abs(col(3) - OTHER_TOTAL)).toBeLessThan(0.2)
    expect(sum([...MODELS.map((m) => m.total), OTHER_TOTAL])).toBe(THIRTY_DAY_TOTAL)
  })

  test('capTone keeps red for the cap and amber for keys on course to hit it', () => {
    expect(KEY_CAPS.map(capTone)).toEqual(['bad', 'risk', 'risk', 'ok'])
  })

  test('overnight loop: the capped line never crosses the cap, the uncapped one keeps going', () => {
    const pts = overnight()
    expect(pts).toHaveLength(49)
    expect(pts[0]!.time).toBe('00:00')
    expect(pts.at(-1)!.time).toBe('08:00')
    pts.forEach((p) => expect(p.capped).toBeLessThanOrEqual(LOOP_CAP))
    const first = pts.findIndex((p) => p.blocked)
    expect(pts[first]!.time).toBe('02:20')
    pts.slice(first).forEach((p) => expect(p.capped).toBe(999.98))
    expect(pts.at(-1)!.uncapped).toBeGreaterThan(LOOP_CAP * 2)
  })
})
