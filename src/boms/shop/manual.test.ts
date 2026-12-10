import { describe, expect, it } from 'vitest'
import { guessAmount, loadManual, mallFromLink, removeManual, saveManual, toOffer, upsertManual, validateManual } from './manual'
import type { ManualForm, ManualProduct } from './manual'
import { rankOffers } from './unitPrice'
import { categories } from './catalog'

const ok: ManualForm = { link: '', title: '플레인 물티슈 100매 10팩', price: '9900', shipping: '', amountPerPack: '100', packCount: '10' }
const memory = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('mallFromLink', () => {
  it('링크 없음·네이버 도메인은 네이버, 다른 도메인은 기타', () => {
    expect(mallFromLink('')).toBe('naver')
    expect(mallFromLink('https://smartstore.naver.com/a/products/1')).toBe('naver')
    expect(mallFromLink('https://naver.me/abc')).toBe('naver')
    expect(mallFromLink('https://www.coupang.com/vp/products/1')).toBe('coupang')
    expect(mallFromLink('https://link.coupang.com/a/xyz')).toBe('coupang')
    expect(mallFromLink('https://www.11st.co.kr/products/1')).toBe('11st')
    expect(mallFromLink('https://www.gmarket.co.kr/p/1')).toBe('other')
    expect(mallFromLink('https://evilnaver.com/x')).toBe('other')
  })
})

describe('validateManual', () => {
  it('정상값 통과, 배송비 빈칸은 0', () => {
    const r = validateManual(ok, '매')
    expect(r.ok && r.value.shipping).toBe(0)
  })
  it.each([
    ['price', '0'], ['price', '-100'], ['price', '99999999'], ['price', '12.5'], ['price', ''],
    ['shipping', '-1'], ['shipping', '999999'],
    ['amountPerPack', '0'], ['amountPerPack', '-5'], ['amountPerPack', '99999999'],
    ['packCount', '0'], ['packCount', '1.5'], ['packCount', '5000'],
    ['title', '   '], ['link', 'javascript:alert(1)'], ['link', '그냥 글'],
  ] as const)('%s=%s 거부', (key, value) => {
    const r = validateManual({ ...ok, [key]: value }, '매')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[key]).toBeTruthy()
  })
})

describe('guessAmount', () => {
  it('상품명에서 읽고, 못 읽으면 null', () => {
    expect(guessAmount('플레인 물티슈 100매 10팩', '매')).toEqual({ amountPerPack: '100', packCount: '10' })
    expect(guessAmount('그냥 물티슈', '매')).toBeNull()
  })
})

describe('저장과 순위', () => {
  const m: ManualProduct = { id: 'a', categoryId: 'wipes', title: '직접 물티슈', link: '', price: 3000, shipping: 0, packCount: 10, amountPerPack: 100 }
  it('저장·수정·삭제', () => {
    const store = memory()
    let list = upsertManual([], m)
    list = upsertManual(list, { ...m, price: 4000 })
    expect(list).toHaveLength(1)
    saveManual(list, store)
    expect(loadManual(store)[0].price).toBe(4000)
    expect(removeManual(list, 'a')).toEqual([])
    store.setItem('bom:shop-products:v1', '[{"id":1}]')
    expect(loadManual(store)).toEqual([])
  })
  it('같은 품목 순위에 섞여 계산된다', () => {
    const c = categories.find((x) => x.id === 'wipes')!
    const ranked = rankOffers([toOffer(m, c.unit)], c, true)
    expect(ranked[0].manual).toBe(true)
    expect(ranked[0].unitPrice).toBeCloseTo(300)
  })
})
