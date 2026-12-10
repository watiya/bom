import { describe, expect, it } from 'vitest'
import { categories } from './catalog'
import { baseLabel, formula, rankOffers, unitPrice, type Category, type Offer } from './unitPrice'

const wipes: Category = { id: 'wipes', name: '물티슈', unit: '매', baseAmount: 100 }
const base: Offer = {
  id: 'x', categoryId: 'wipes', mall: 'coupang', title: 't', seller: 's',
  price: 10000, shipping: 0, packCount: 10, amountPerPack: 100, unit: '매', isAd: false,
}

describe('unitPrice', () => {
  it('기준량당 가격', () => {
    expect(unitPrice(base, 100)).toBe(1000)
  })

  it('배송비 포함 여부', () => {
    const o = { ...base, shipping: 2000 }
    expect(unitPrice(o, 100)).toBe(1200)
    expect(unitPrice(o, 100, false)).toBe(1000)
  })

  it('양이 0이면 맨 뒤로', () => {
    expect(unitPrice({ ...base, amountPerPack: 0 }, 100)).toBe(Infinity)
  })
})

describe('rankOffers', () => {
  it('광고와 상관없이 단위 가격 낮은 순', () => {
    const ad = { ...base, id: 'ad', price: 12000, isAd: true }
    const cheap = { ...base, id: 'cheap', price: 9000 }
    expect(rankOffers([ad, cheap], wipes).map((o) => o.id)).toEqual(['cheap', 'ad'])
  })

  it('배송비 때문에 순위가 바뀜', () => {
    const a = { ...base, id: 'a', price: 9000, shipping: 3000 }
    const b = { ...base, id: 'b', price: 11000 }
    expect(rankOffers([a, b], wipes).map((o) => o.id)).toEqual(['b', 'a'])
    expect(rankOffers([a, b], wipes, false).map((o) => o.id)).toEqual(['a', 'b'])
  })

  it('품목 단위와 다른 상품은 순위에서 빠짐', () => {
    const roll = { ...base, id: 'r', unit: '롤' as const }
    expect(rankOffers([base, roll], wipes).map((o) => o.id)).toEqual(['x'])
  })

  it('품목 목록은 42개, 품목마다 단위 기준량이 양수', () => {
    expect(categories).toHaveLength(42)
    for (const c of categories) expect(c.baseAmount).toBeGreaterThan(0)
  })
})

describe('baseLabel', () => {
  it('1이면 숫자 그대로', () => {
    expect(baseLabel({ ...wipes, unit: '롤', baseAmount: 1 })).toBe('1롤당')
    expect(baseLabel(wipes)).toBe('100매당')
  })
})

describe('formula', () => {
  const o = { id: 'f', categoryId: 'wipes', mall: 'naver', title: 't', seller: 's', price: 15000, shipping: 1500, packCount: 12, amountPerPack: 100, unit: '매', isAd: false } as const
  it('배송비를 더한 값을 총량으로 나누고 기준량을 곱함', () => {
    expect(formula(o, 100)).toBe('16,500원 ÷ 1,200매 × 100')
  })
  it('배송비 빼기와 기준량 1', () => {
    expect(formula(o, 1, false)).toBe('15,000원 ÷ 1,200매')
  })
})
