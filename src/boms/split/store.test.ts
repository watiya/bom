import { describe, expect, it } from 'vitest'
import { normalizeFixed, normalizeHouse, normalizeMonths, normalizeSpends } from './store'
import { savingsAmount } from './adapter'

describe('저장값 읽기', () => {
  it('사람이 없으면 집 없음', () => {
    expect(normalizeHouse(null)).toBeNull()
    expect(normalizeHouse({ people: [] })).toBeNull()
    expect(normalizeHouse({ people: [{ id: 'p1', name: ' ' }] })).toBeNull()
  })
  it('이름 앞뒤 공백을 걷고 중복 id 는 버린다', () => {
    const h = normalizeHouse({ people: [{ id: 'p1', name: ' 나 ' }, { id: 'p1', name: 'B' }, { id: 'p2', name: 'B', hidden: true, memo: '계좌' }], mode: 'ratio', ratio: { p1: 2 } })
    expect(h?.people).toEqual([{ id: 'p1', name: '나' }, { id: 'p2', name: 'B', hidden: true, memo: '계좌' }])
    expect(h?.mode).toBe('ratio')
  })
  it('깨진 쓴 돈 줄은 버린다', () => {
    const l = normalizeSpends([{ id: 'a', date: '2026-12-01', amount: 100, payer: 'p1', shares: { p1: 100 } }, { id: 'b', date: 'x', amount: 1, payer: 'p1' }, { id: 'c', date: '2026-12-01', amount: -5, payer: 'p1' }, null])
    expect(l.length).toBe(1)
    expect(l[0].month).toBe('2026-12')
    expect(l[0].category).toBe('그 밖')
  })
  it('고정비 나가는 날은 0~31', () => {
    expect(normalizeFixed([{ id: 'f', name: '월세', payer: 'p1', day: 99 }])[0].day).toBe(31)
    expect(normalizeFixed([{ id: 'f', name: '', payer: 'p1' }])).toEqual([])
  })
  it('달 기록: 보냄 표시와 이월을 읽는다', () => {
    const m = normalizeMonths({ '2026-12': { inserted: ['f'], sent: [{ from: 'a', to: 'b', amount: 5, at: 't' }, { from: 'a', to: 'b', amount: 0 }], carry: { a: 3 }, closedAt: '2026-12-31' }, bad: {} })
    expect(Object.keys(m)).toEqual(['2026-12'])
    expect(m['2026-12'].sent.length).toBe(1)
    expect(m['2026-12'].carry).toEqual({ a: 3 })
  })
})

describe('아끼기 금액 어댑터', () => {
  const st = (v: unknown) => ({ getItem: () => (v === null ? null : JSON.stringify(v)) })
  it('같은 달 같은 항목 금액', () => {
    expect(savingsAmount('mgmt', '2026-12', st([{ kind: 'mgmt', month: '2026-12', amount: 120000 }]))).toEqual({ status: 'ok', amount: 120000 })
  })
  it('없으면 자료 없음', () => {
    expect(savingsAmount('mgmt', '2026-12', st(null))).toEqual({ status: 'none' })
    expect(savingsAmount('elec', '2026-12', st([{ kind: 'mgmt', month: '2026-12', amount: 1 }]))).toEqual({ status: 'none' })
    expect(savingsAmount(undefined, '2026-12', st([]))).toEqual({ status: 'none' })
    expect(savingsAmount('mgmt', '2026-11', st([{ kind: 'mgmt', month: '2026-12', amount: 1 }]))).toEqual({ status: 'none' })
  })
  it('깨진 값도 자료 없음', () => {
    expect(savingsAmount('mgmt', '2026-12', { getItem: () => '{' })).toEqual({ status: 'none' })
  })
})
