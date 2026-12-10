import { describe, expect, it } from 'vitest'
import { bandOf, inBand, marketOf, median, quantile, series, won, type Trend } from './rent'

describe('금액 글자', () => {
  it('만원 단위를 억 · 천으로', () => {
    expect(won(null)).toBe('-')
    expect(won(500)).toBe('500만')
    expect(won(999)).toBe('999만')
    expect(won(1000)).toBe('1천')
    expect(won(5000)).toBe('5천')
    expect(won(10000)).toBe('1억')
    expect(won(32000)).toBe('3억 2천')
  })
  it('반올림으로 천이 열이 되면 억으로 올림', () => {
    expect(won(19500)).toBe('2억')
    expect(won(19499)).toBe('1억 9천')
  })
})

describe('중앙값 · 분위수', () => {
  it('빈 배열은 null', () => {
    expect(median([])).toBeNull()
    expect(quantile([], 0.5)).toBeNull()
  })
  it('홀수 · 짝수 개', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(median([7])).toBe(7)
  })
  it('분위수는 사이를 이음', () => {
    expect(quantile([1, 2, 3, 4, 5], 0)).toBe(1)
    expect(quantile([1, 2, 3, 4, 5], 1)).toBe(5)
    expect(quantile([1, 2, 3, 4, 5], 0.25)).toBe(2)
    expect(quantile([10, 20], 0.5)).toBe(15)
  })
})

describe('면적대', () => {
  it('경계: 33 이하 s, 60 이하 m, 그 위 l', () => {
    expect(bandOf(33)).toBe('s')
    expect(bandOf(33.01)).toBe('m')
    expect(bandOf(60)).toBe('m')
    expect(bandOf(60.01)).toBe('l')
    expect(inBand(40, 'all')).toBe(true)
    expect(inBand(33, 'm')).toBe(false)
  })
})

const trend: Trend = {
  months: ['202610', '202611', '202612', '202701'],
  dongs: {
    역삼동: {
      apt: [
        [[[1000, 20]], [[50, 20]]],
        [[[2000, 20], [9000, 70]], [[60, 20]]],
        [[[3000, 25]], []],
        [[[4000, 30], [5000, 40]], [[70, 30]]],
      ],
    },
  },
}

describe('월별 값과 시세', () => {
  it('달마다 유형 · 거래 · 면적대로 거름', () => {
    expect(series(trend, '역삼동', 'apt', 'jeonse', 's')).toEqual([[1000], [2000], [3000], [4000]])
    expect(series(trend, '역삼동', 'apt', 'wolse', 'all')).toEqual([[50], [60], [], [70]])
    expect(series(trend, '없는동', 'apt', 'jeonse', 'all')).toEqual([[], [], [], []])
  })
  it('최근 3개월 중앙값과 가운데 절반', () => {
    const m = marketOf(trend, '역삼동', 'apt', 'jeonse', 20)
    expect(m).toMatchObject({ band: 's', n: 3, med: 3000, lo: 2500, hi: 3500 })
  })
  it('면적을 모르면 모든 크기, 자료가 없으면 건수 0', () => {
    expect(marketOf(trend, '역삼동', 'apt', 'jeonse', 0).band).toBe('all')
    expect(marketOf(trend, '없는동', 'apt', 'jeonse', 20)).toMatchObject({ n: 0, med: null, lo: null, hi: null })
  })
})
