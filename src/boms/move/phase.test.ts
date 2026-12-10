import { describe, expect, it } from 'vitest'
import { phaseOf } from './phase'

const T = '2026-12-10'
const p = (o: Partial<Parameters<typeof phaseOf>[0]>) => phaseOf({ contracted: true, moveDate: '', today: T, manual: null, ...o })

describe('이사 단계', () => {
  it('계약 전이면 이사일이 있어도 집 찾기', () => {
    expect(p({ contracted: false, moveDate: '2027-01-01' })).toBe('find')
    expect(p({ contracted: false })).toBe('find')
  })
  it('계약했는데 이사일이 없으면 계약 앞', () => {
    expect(p({})).toBe('before')
  })
  it('이사일이 8일 남으면 계약 앞, 7일 남으면 이사 주간', () => {
    expect(p({ moveDate: '2026-12-18' })).toBe('before')
    expect(p({ moveDate: '2026-12-17' })).toBe('week')
  })
  it('이사일 당일과 지나고 7일까지는 이사 주간, 8일째부터 이사 뒤', () => {
    expect(p({ moveDate: '2026-12-10' })).toBe('week')
    expect(p({ moveDate: '2026-12-03' })).toBe('week')
    expect(p({ moveDate: '2026-12-02' })).toBe('after')
  })
  it('직접 고른 단계가 먼저', () => {
    expect(p({ contracted: false, manual: 'after' })).toBe('after')
    expect(p({ moveDate: '2026-12-10', manual: 'find' })).toBe('find')
  })
  it('월 경계와 윤년을 건너도 날수가 맞음', () => {
    expect(phaseOf({ contracted: true, moveDate: '2028-03-01', today: '2028-02-23', manual: null })).toBe('week')
    expect(phaseOf({ contracted: true, moveDate: '2028-03-01', today: '2028-02-22', manual: null })).toBe('before')
  })
})
