import { describe, expect, it } from 'vitest'
import { dayOf } from './weeks'

describe('dayOf', () => {
  it('defaults to UTC when no timezone is provided', () => {
    expect(dayOf('2026-11-17T22:15:00Z')).toBe('2026-11-17')
  })
})
