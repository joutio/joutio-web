import { describe, expect, it } from 'vitest'
import { durationParts } from '@/shared/duration'
import { dayOf } from './inbox'

describe('dayOf', () => {
  const now = new Date(2026, 10, 12, 15)
  it('splits today, the last six days and older', () => {
    expect(dayOf(new Date(2026, 10, 12, 1).toISOString(), now)).toBe('today')
    expect(dayOf(new Date(2026, 10, 8, 12).toISOString(), now)).toBe('week')
    expect(dayOf(new Date(2026, 10, 1, 12).toISOString(), now)).toBe('older')
  })
})

describe('durationParts', () => {
  it('reads days beyond two days, hours beyond an hour, minutes otherwise', () => {
    expect(durationParts(3 * 86_400_000)).toEqual({ unit: 'days', count: 3 })
    expect(durationParts(23 * 3_600_000 + 1)).toEqual({ unit: 'hours', count: 23 })
    expect(durationParts(10_000)).toEqual({ unit: 'minutes', count: 1 })
  })
})
