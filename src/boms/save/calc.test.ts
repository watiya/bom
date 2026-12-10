import { describe, expect, it } from 'vitest'
import { cmp, isRise, risers, scaleBars, seasonChange, seasonMonths, seasonOf, stackSeries, tierPos, totalDiffPrev, trendSummary, usageNote, yoyRows, nextEmpty, monthSummary } from './calc'
import { addMonths, monthsEndingAt, type Bill, type Kind, type Month, type Unit } from './model'

const b = (kind: Kind, month: Month, amount: number, usage?: number, unit?: Unit): Bill => ({ id: `${kind}:${month}`, kind, month, amount, usage, unit, from: 'direct', at: '' })

describe('cmp', () => {
  it('기준이 없거나 0 이면 null', () => {
    expect(cmp(100, null)).toBeNull()
    expect(cmp(100, 0)).toBeNull()
  })
  it('방향과 퍼센트', () => {
    expect(cmp(120, 100)).toMatchObject({ dir: 'up', pct: 20, diff: 20 })
    expect(cmp(80, 100)).toMatchObject({ dir: 'down', pct: 20 })
    expect(cmp(100, 100)).toMatchObject({ dir: 'same', pct: 0 })
  })
  it('달라졌는데 반올림이 0 이면 1', () => {
    expect(cmp(100001, 100000)?.pct).toBe(1)
  })
})

describe('눈에 띄는 항목 경계', () => {
  it('딱 20% 이고 차이 5천 이상이면 오름', () => {
    expect(isRise(5000, 25000, 20)).toBe(true)
  })
  it('20% 에서 1원 모자라면 아님', () => {
    expect(isRise(4999, 25000, 20)).toBe(false)
    expect(isRise(5000, 25001, 20)).toBe(false)
  })
  it('차이 4,999 는 아님, 5,000 은 오름', () => {
    expect(isRise(4999, 10000, 20)).toBe(false)
    expect(isRise(5000, 10000, 20)).toBe(true)
  })
  it('작년 있으면 작년 기준, 없으면 지난달 30%', () => {
    const bills = [b('gas', '2025-12', 50000), b('gas', '2026-11', 40000), b('gas', '2026-12', 60000)]
    expect(risers(bills, ['gas'], '2026-12')).toEqual([{ kind: 'gas', basis: 'yoy', pct: 20, diff: 10000, base: 50000 }])
    const only = [b('gas', '2026-11', 40000), b('gas', '2026-12', 51999)]
    expect(risers(only, ['gas'], '2026-12')).toEqual([])
    expect(risers([b('gas', '2026-11', 40000), b('gas', '2026-12', 52000)], ['gas'], '2026-12')[0]).toMatchObject({ basis: 'prev', pct: 30 })
  })
  it('비율이 큰 항목이 먼저', () => {
    const bills = [b('gas', '2025-12', 100000), b('gas', '2026-12', 130000), b('elec', '2025-12', 20000), b('elec', '2026-12', 40000)]
    expect(risers(bills, ['gas', 'elec'], '2026-12').map((r) => r.kind)).toEqual(['elec', 'gas'])
  })
})

describe('합계', () => {
  const bills = [b('mgmt', '2026-11', 100000), b('gas', '2026-11', 30000), b('mgmt', '2026-12', 110000), b('gas', '2026-12', 40000)]
  it('넣은 항목만 합산', () => {
    expect(monthSummary(bills, ['mgmt', 'elec', 'gas'], '2026-12')).toMatchObject({ total: 150000, count: 2, of: 3 })
  })
  it('지난달 차이는 넣은 항목 모두 지난달이 있을 때만', () => {
    expect(totalDiffPrev(bills, ['mgmt', 'gas'], '2026-12')).toBe(20000)
    expect(totalDiffPrev([...bills, b('elec', '2026-12', 1000)], ['mgmt', 'elec', 'gas'], '2026-12')).toBeNull()
    expect(totalDiffPrev([], ['gas'], '2026-12')).toBeNull()
  })
  it('다음 빈 항목', () => {
    expect(nextEmpty(bills, ['mgmt', 'elec', 'gas'], '2026-12')).toBe('elec')
    expect(nextEmpty(bills, ['mgmt', 'gas'], '2026-12')).toBeNull()
  })
})

describe('12달 막대', () => {
  it('가장 큰 값이 100%, 빈 달 0, 작은 값은 최소 4%', () => {
    const r = scaleBars([null, 50, 100, 1], null)
    expect(r.heights).toEqual([0, 50, 100, 4])
    expect(r.refPct).toBeNull()
  })
  it('기준 값이 더 크면 기준이 100%', () => {
    const r = scaleBars([50], 200)
    expect(r.heights[0]).toBe(25)
    expect(r.refPct).toBe(100)
  })
  it('모두 비면 0', () => {
    expect(scaleBars([null, null]).heights).toEqual([0, 0])
  })
  it('12달 창은 오래된 달부터', () => {
    const ms = monthsEndingAt('2026-12')
    expect(ms).toHaveLength(12)
    expect(ms[0]).toBe('2026-01')
    expect(ms[11]).toBe('2026-12')
  })
})

describe('흐름 요약', () => {
  const bills = [b('mgmt', '2026-10', 100000), b('gas', '2026-10', 10000), b('mgmt', '2026-11', 100000), b('gas', '2026-11', 30000), b('mgmt', '2026-12', 100000), b('gas', '2026-12', 30000)]
  const s = trendSummary(stackSeries(bills, ['mgmt', 'gas'], '2026-12'))
  it('합계 평균 가장 많은 달(같으면 최근)', () => {
    expect(s.sum).toBe(370000)
    expect(s.avg).toBe(123333)
    expect(s.maxMonth).toBe('2026-12')
    expect(s.months).toBe(3)
  })
  it('기록 없으면 0', () => {
    expect(trendSummary(stackSeries([], ['gas'], '2026-12'))).toMatchObject({ sum: 0, avg: 0, maxMonth: null })
  })
})

describe('작년 같은 달 표', () => {
  it('같은 항목 구성인 달만, 최근부터', () => {
    const bills = [b('gas', '2025-12', 50000), b('gas', '2026-12', 60000), b('gas', '2025-11', 10000), b('gas', '2026-11', 12000), b('elec', '2026-11', 5000)]
    const rows = yoyRows(bills, ['gas', 'elec'], '2026-12')
    expect(rows.map((r) => r.month)).toEqual(['2026-12'])
    expect(rows[0].cmp.pct).toBe(20)
  })
})

describe('사용량 메모', () => {
  it('5% 미만 차이인데 요금이 오르면 단가 변동 가능', () => {
    const bills = [b('gas', '2025-12', 50000, 100, '㎥'), b('gas', '2026-12', 60000, 104, '㎥')]
    expect(usageNote(bills, 'gas', '2026-12')?.kind).toBe('similar-price')
  })
  it('딱 5% 는 늘어남', () => {
    const bills = [b('gas', '2025-12', 50000, 100, '㎥'), b('gas', '2026-12', 60000, 105, '㎥')]
    expect(usageNote(bills, 'gas', '2026-12')?.kind).toBe('up')
  })
  it('단위가 다르면 비교 안 함', () => {
    const bills = [b('gas', '2025-12', 50000, 100, 'MJ'), b('gas', '2026-12', 60000, 130, '㎥')]
    expect(usageNote(bills, 'gas', '2026-12')).toBeNull()
  })
})

describe('누진 구간', () => {
  it('기타 계절 200 / 201 / 400 / 401', () => {
    expect(tierPos(200, 'base')).toMatchObject({ stage: 1, toNext: 1 })
    expect(tierPos(201, 'base')).toMatchObject({ stage: 2, toNext: 200 })
    expect(tierPos(400, 'base')).toMatchObject({ stage: 2, toNext: 1 })
    expect(tierPos(401, 'base')).toMatchObject({ stage: 3, toNext: null })
  })
  it('하계 300 / 301 / 450 / 451', () => {
    expect(tierPos(300, 'summer').stage).toBe(1)
    expect(tierPos(301, 'summer').stage).toBe(2)
    expect(tierPos(450, 'summer').stage).toBe(2)
    expect(tierPos(451, 'summer').stage).toBe(3)
  })
  it('점 위치는 0~100', () => {
    expect(tierPos(0, 'base').pin).toBe(0)
    expect(tierPos(900, 'base').pin).toBe(100)
    expect(tierPos(300, 'base').pin).toBe(50)
  })
  it('7 · 8월만 하계', () => {
    expect(seasonOf('2026-06')).toBe('base')
    expect(seasonOf('2026-07')).toBe('summer')
    expect(seasonOf('2026-08')).toBe('summer')
    expect(seasonOf('2026-09')).toBe('base')
  })
})

describe('12~3월 시즌', () => {
  it('시즌 중이면 지금 달까지, 아니면 지난 시즌 전체', () => {
    expect(seasonMonths('2026-12')).toEqual(['2026-12'])
    expect(seasonMonths('2027-02')).toEqual(['2026-12', '2027-01', '2027-02'])
    expect(seasonMonths('2027-07')).toEqual(['2026-12', '2027-01', '2027-02', '2027-03'])
  })
  it('올해 · 작년 사용량이 모두 있어야 비교', () => {
    const bills = [b('gas', '2025-12', 50000, 100, '㎥'), b('gas', '2026-12', 40000, 90, '㎥')]
    const c = seasonChange(bills, 'gas', '2026-12')
    expect(c).toMatchObject({ cur: 90, prev: 100, unit: '㎥', partial: true })
    expect(c?.cmp.dir).toBe('down')
    expect(seasonChange([b('gas', '2026-12', 40000, 90, '㎥')], 'gas', '2026-12')).toBeNull()
  })
  it('addMonths 연도 넘김', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
  })
})
