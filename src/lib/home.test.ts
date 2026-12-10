import { describe, expect, it } from 'vitest'
import { EMPTY_HOME, HOME_KEY, cleanHome, isEmptyHome, loadHome, normalizeHome, saveHome, showsLease } from './home'

describe('home', () => {
  it('빈 값', () => {
    expect(isEmptyHome(normalizeHome(null))).toBe(true)
    expect(normalizeHome({ contract: 'x' }).contract).toBeNull()
  })
  it('자가는 만기일 · 집주인 칸 없음', () => {
    const h = { ...EMPTY_HOME, contract: 'own' as const, expiry: '2027-01-01', landlord: 'a', address: 'x' }
    expect(showsLease(h)).toBe(false)
    expect(cleanHome(h)).toMatchObject({ expiry: '', landlord: '', address: 'x' })
  })
  it('저장하고 읽기', () => {
    const m = new Map<string, string>()
    saveHome({ ...EMPTY_HOME, contract: 'monthly', address: 'x' }, { setItem: (k, v) => void m.set(k, v) })
    expect(m.has(HOME_KEY)).toBe(true)
    expect(loadHome({ getItem: (k) => m.get(k) ?? null }).contract).toBe('monthly')
  })
})
