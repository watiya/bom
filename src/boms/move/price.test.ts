import { describe, expect, it } from 'vitest'
import { barPos, compareBuilding, ENOUGH, mineOf, signed, type DealRow } from './price'

const row = (dep: number, rent = 0, area = 30): DealRow => ({ ym: '202611', day: 1, dep, rent, area, floor: null })
const jeonse = (deps: number[]) => deps.map((d) => row(d))

describe('같은 건물 비교: 전세', () => {
  const mine = { deal: 'jeonse' as const, dep: 3000, rent: 0, area: 30 }
  it('건수가 5 미만이면 위치와 중앙값을 내지 않고 건수만', () => {
    const c = compareBuilding(jeonse([1000, 2000, 4000, 5000]), mine)
    expect(c.n).toBe(ENOUGH - 1)
    expect(c.enough).toBe(false)
    expect(c.posPct).toBeNull()
    expect(c.med).toBeNull()
    expect(c.vsMed).toBeNull()
    expect(c.lo).toBeNull()
  })
  it('정확히 5건이면 위치와 중앙값을 냄', () => {
    const c = compareBuilding(jeonse([1000, 2000, 3500, 4000, 5000]), mine)
    expect(c.enough).toBe(true)
    expect(c.lower).toBe(2)
    expect(c.higher).toBe(3)
    expect(c.posPct).toBe(40)
    expect(c.med).toBe(3500)
    expect(c.lo).toBe(1000)
    expect(c.hi).toBe(5000)
    expect(Math.round(c.vsMed!)).toBe(-14)
  })
  it('같은 값은 절반으로 셈', () => {
    const c = compareBuilding(jeonse([3000, 3000, 3000, 3000]).concat(row(1000)), mine)
    expect(c.equal).toBe(4)
    expect(c.posPct).toBe(Math.round(((1 + 2) / 5) * 100))
  })
  it('월세 거래는 전세 비교에서 빠짐', () => {
    expect(compareBuilding([row(1000, 50), row(2000)], mine).n).toBe(1)
  })
  it('면적 차이 5㎡까지만 비교, 0 이면 구분 없음', () => {
    const rows = [row(1, 0, 25), row(2, 0, 35), row(3, 0, 24.9), row(4, 0, 35.1)]
    expect(compareBuilding(rows, mine).n).toBe(2)
    expect(compareBuilding(rows, { ...mine, area: 0 }).n).toBe(4)
  })
  it('자료가 없으면 건수 0', () => {
    const c = compareBuilding([], mine)
    expect(c).toMatchObject({ n: 0, enough: false, posPct: null })
  })
})

describe('같은 건물 비교: 월세', () => {
  const mine = { deal: 'wolse' as const, dep: 1000, rent: 60, area: 30 }
  const w = (dep: number, rent: number) => row(dep, rent)
  it('보증금 ±30% 거래가 3건 이상이면 그 거래끼리', () => {
    const rows = [w(700, 40), w(1300, 80), w(1000, 60), w(5000, 20), w(200, 90)]
    const c = compareBuilding(rows, mine)
    expect(c.depFiltered).toBe(true)
    expect(c.n).toBe(3)
  })
  it('경계 밖(699, 1301)은 빠짐', () => {
    const rows = [w(699, 40), w(1301, 80), w(1000, 60), w(1100, 60)]
    const c = compareBuilding(rows, mine)
    expect(c.depFiltered).toBe(false)
    expect(c.n).toBe(4)
  })
  it('보증금이 비슷한 거래가 3건 미만이면 전부', () => {
    const c = compareBuilding([w(1000, 60), w(1050, 55), w(9000, 10)], mine)
    expect(c.depFiltered).toBe(false)
    expect(c.n).toBe(3)
  })
  it('비교 기준 값은 월세', () => {
    expect(mineOf(mine)).toBe(60)
  })
})

describe('글자와 막대', () => {
  it('부호 있는 퍼센트', () => {
    expect(signed(4.6)).toBe('+5%')
    expect(signed(-3.2)).toBe('-3%')
    expect(signed(0.4)).toBe('0%')
    expect(signed(-0.4)).toBe('0%')
  })
  it('막대 위치는 0~100 안', () => {
    for (const mine of [50, 100, 150, 20, 300]) {
      const { rng, me } = barPos(80, 120, mine)
      expect(me).toBeGreaterThanOrEqual(0)
      expect(me).toBeLessThanOrEqual(100)
      expect(rng[0]).toBeGreaterThanOrEqual(0)
      expect(rng[0] + rng[1]).toBeLessThanOrEqual(100.0001)
    }
  })
  it('범위가 한 점이어도 계산됨', () => {
    const { rng, me } = barPos(100, 100, 100)
    expect(Number.isFinite(rng[0])).toBe(true)
    expect(me).toBeCloseTo(50, 5)
  })
})
