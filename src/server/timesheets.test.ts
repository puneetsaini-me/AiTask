import { describe, expect, it } from 'vitest'
import { createHandler } from './handlers'
import { Store } from './store'

function setup() {
  const store = new Store()
  store.addUser({ id: 'tom', name: 'Tom', role: 'employee', timeZone: 'Europe/London' })
  store.addUser({ id: 'reni', name: 'Reni', role: 'employee', timeZone: 'Europe/Sofia' })
  store.addUser({ id: 'sydney', name: 'Sydney', role: 'employee', timeZone: 'Australia/Sydney' })
  store.addUser({ id: 'max', name: 'Max', role: 'manager', timeZone: 'America/New_York' })
  return { store, handle: createHandler(store) }
}

const dayMinutes = (body: unknown) =>
  Object.fromEntries((body as { days: { date: string; minutes: number }[] }).days.map((day) => [day.date, day.minutes]))

describe('GET /api/timesheets/:userId', () => {
  it('adds up each day of the week, Monday to Sunday', () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'tom', startedAt: '2026-11-16T09:00:00Z', minutes: 120, note: 'Inventory' })
    store.addEntry({ userId: 'tom', startedAt: '2026-11-16T14:00:00Z', minutes: 60, note: 'Calls' })
    store.addEntry({ userId: 'tom', startedAt: '2026-11-20T09:00:00Z', minutes: 30, note: 'Review' })
    const response = handle({ method: 'GET', url: '/api/timesheets/tom?week=2026-W47', userId: 'tom' })
    expect(response.status).toBe(200)
    const days = dayMinutes(response.body)
    expect(Object.keys(days)).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
      '2026-11-22'
    ])
    expect(days['2026-11-16']).toBe(180)
    expect(days['2026-11-20']).toBe(30)
    expect((response.body as { totalMinutes: number }).totalMinutes).toBe(210)
  })

  it("shows employees only their own, and managers anyone's", () => {
    const { handle } = setup()
    expect(handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W47', userId: 'tom' }).status).toBe(404)
    expect(handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W47', userId: 'max' }).status).toBe(200)
  })

  it('refuses a week it can’t read', () => {
    const { handle } = setup()
    expect(handle({ method: 'GET', url: '/api/timesheets/tom?week=47', userId: 'tom' }).status).toBe(400)
  })

  // The bug report: Reni, in Sofia, started at 00:15 on Wednesday 18 November
  it('counts an entry on the day it starts where the employee lives', () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'reni', startedAt: '2026-11-17T22:15:00Z', minutes: 90, note: 'Night shift handover' })
    const days = dayMinutes(handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W47', userId: 'reni' }).body)
    expect(days['2026-11-18']).toBe(90)
    expect(days['2026-11-17']).toBe(0)
  })

  it('keeps an employee local Monday in the correct week when it is still Sunday in UTC', () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'reni', startedAt: '2026-11-15T22:30:00Z', minutes: 120, note: 'Early start' })

    const currentWeek = handle({
      method: 'GET',
      url: '/api/timesheets/reni?week=2026-W47',
      userId: 'reni'
    }).body
    const previousWeek = handle({
      method: 'GET',
      url: '/api/timesheets/reni?week=2026-W46',
      userId: 'reni'
    }).body

    expect(dayMinutes(currentWeek)['2026-11-16']).toBe(120)
    expect((currentWeek as { totalMinutes: number }).totalMinutes).toBe(120)
    expect((previousWeek as { totalMinutes: number }).totalMinutes).toBe(0)
  })

  it('uses the employee timezone for Sydney starts that fall on the prior UTC date', () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'sydney', startedAt: '2026-11-15T13:15:00Z', minutes: 60, note: 'Morning start' })

    const currentWeek = handle({
      method: 'GET',
      url: '/api/timesheets/sydney?week=2026-W47',
      userId: 'sydney'
    }).body
    const previousWeek = handle({
      method: 'GET',
      url: '/api/timesheets/sydney?week=2026-W46',
      userId: 'sydney'
    }).body

    expect(dayMinutes(currentWeek)['2026-11-16']).toBe(60)
    expect((previousWeek as { totalMinutes: number }).totalMinutes).toBe(0)
  })

  it('uses the timesheet owner timezone when a manager views it', () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'reni', startedAt: '2026-11-17T22:15:00Z', minutes: 90, note: 'Night shift handover' })

    const response = handle({
      method: 'GET',
      url: '/api/timesheets/reni?week=2026-W47',
      userId: 'max'
    })
    const days = dayMinutes(response.body)

    expect(response.status).toBe(200)
    expect(days['2026-11-18']).toBe(90)
    expect(days['2026-11-17']).toBe(0)
    expect((response.body as { totalMinutes: number }).totalMinutes).toBe(90)
  })
})
