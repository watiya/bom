// 써 보고 고친 계산: 0원 기준 · 빈 달과 0원 달 · 숨은 기록 · 지난 시즌 · 눈금 · 캐시백 기간
import { describe, expect, it } from 'vitest'
import { fromFirst, hiddenBills, kindCompare, seasonLess, stackSeries, ticks, tierPos, trendSummary, yoyRows, zeroBase } from './calc'
import { REBATES, rebateOld, seasonTips } from './data'
import type { Bill, Kind, Month, Setup } from './model'
import { baseWord } from './parts'

const b = (kind: Kind, month: Month, amount: number): Bill => ({ id: `${kind}:${month}`, kind, month, amount, from: 'direct', at: '' })

describe('비교 기준', () => {
  it('지난달이 0원이면 비율 없이 0원이라고 알린다', () => {
    const l = [b('elec', '2026-11', 0), b('elec', '2026-12', 30000)]
    expect(kindCompare(l, 'elec', '2026-12')?.prev).toBeNull()
    expect(zeroBase(l, 'elec', '2026-12')).toBe('prev')
    expect(zeroBase([b('elec', '2026-12', 30000)], 'elec', '2026-12')).toBeNull()
  })
  it('1월은 작년 12월과 비교', () => {
    const l = [b('elec', '2025-12', 20000), b('elec', '2026-01', 25000)]
    expect(kindCompare(l, 'elec', '2026-01')?.prev).toMatchObject({ dir: 'up', pct: 25 })
    expect(baseWord('prev', '2026-01', '2026-12')).toContain('12월')
  })
  it('이번 달일 때만 지난달이라고 부른다', () => {
    expect(baseWord('prev', '2026-12', '2026-12')).toBe('지난달')
    expect(baseWord('prev', '2026-11', '2026-12')).toBe('10월')
  })
})

describe('흐름', () => {
  it('0원 달은 평균에 들고 빈 달은 안 든다', () => {
    const s = stackSeries([b('elec', '2026-10', 20000), b('elec', '2026-12', 0)], ['elec'], '2026-12')
    expect(trendSummary(s)).toMatchObject({ sum: 20000, months: 2, avg: 10000 })
    expect(fromFirst(s).map((x) => [x.month, x.count])).toEqual([['2026-10', 1], ['2026-11', 0], ['2026-12', 1]])
    expect(fromFirst(stackSeries([], ['elec'], '2026-12'))).toEqual([])
  })
  it('눈금은 두 칸에서 네 칸이고 끝이 가장 큰 값 이상', () => {
    for (const v of [1, 7, 999, 32000, 73000, 101000, 890000, 999999999]) {
      const t = ticks(v)
      expect(t.length).toBeGreaterThanOrEqual(2)
      expect(t.length).toBeLessThanOrEqual(4)
      expect(t[t.length - 1]).toBeGreaterThanOrEqual(v)
      expect(new Set(t).size).toBe(t.length)
    }
    expect(ticks(0)).toEqual([])
  })
  it('캐시백 안내는 이번 시즌만 본다', () => {
    const l = [b('gas', '2025-01', 90000), b('gas', '2026-01', 50000), b('gas', '2025-12', 50000), b('gas', '2026-12', 60000)]
    expect(seasonLess(yoyRows(l, ['gas'], '2026-12'), '2026-12')).toBe(false)
  })
})

describe('항목 구성에서 빠진 기록', () => {
  const setup: Setup = { on: ['elec', 'gas'], included: [], contract: 'low', created: '' }
  it('그 달 것만 찾는다', () => {
    const l = [b('mgmt', '2026-11', 120000), b('mgmt', '2026-12', 125000), b('elec', '2026-12', 1)]
    expect(hiddenBills(l, setup, '2026-12').map((x) => x.amount)).toEqual([125000])
    expect(hiddenBills(l, setup, '2026-10')).toEqual([])
  })
})

it('누진 다음 단계까지는 소수 사용량에서도 정수', () => {
  expect(tierPos(250.5, 'base')).toMatchObject({ stage: 2, toNext: 150 })
  expect(tierPos(200, 'base').toNext).toBe(1)
})

it('계절 팁은 켠 항목 것만, 지난 캐시백 기준은 지났다고 안다', () => {
  expect(seasonTips(['elec']).every((t) => t.kind === 'elec')).toBe(true)
  const elec = REBATES.find((r) => r.id === 'elec')!
  expect(rebateOld(elec, '2026-12')).toBe(false)
  expect(rebateOld(elec, '2027-01')).toBe(true)
})
