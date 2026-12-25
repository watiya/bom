import { describe, expect, it } from 'vitest'
import { cleanLink, guessAmount, loadManual, mallFromLink, removeManual, saveManual, toOffer, upsertManual, validateManual } from './manual'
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

describe('validateManual: 전에 저장된 상품 고치기', () => {
  const half = { price: 9900, amountPerPack: 1.5, packCount: 1 }
  const f: ManualForm = { ...ok, title: '새 이름', price: '9,900', amountPerPack: '1.5', packCount: '1' }
  it('양 · 가격이 그대로면 이름만 고쳐 저장', () => {
    expect(validateManual(f, '개').ok).toBe(false)
    expect(validateManual(f, '개', half).ok).toBe(true)
    const dear = { price: 900000, amountPerPack: 1, packCount: 1 }
    const g = { ...f, price: '900,000', amountPerPack: '1' }
    expect(validateManual(g, '개').ok).toBe(false)
    expect(validateManual(g, '개', dear).ok).toBe(true)
  })
  it('양을 바꾸면 다시 검사', () => {
    expect(validateManual({ ...f, amountPerPack: '2.5' }, '개', half).ok).toBe(false)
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

describe('사람이 적는 꼴 그대로', () => {
  it('쉼표 · 띄어쓰기 · 원이 섞인 값', () => {
    const r = validateManual({ ...ok, price: '9,900 원', shipping: '3,000원' }, '매')
    expect(r.ok && [r.value.price, r.value.shipping]).toEqual([9900, 3000])
  })
  it('공유 글 속 주소와 앞이 빠진 주소', () => {
    expect(cleanLink('이 상품 어때요 https://link.coupang.com/a/abc')).toBe('https://link.coupang.com/a/abc')
    expect(cleanLink('www.11st.co.kr/products/1')).toBe('https://www.11st.co.kr/products/1')
    expect(cleanLink('그냥 글')).toBe('그냥 글')
    expect(cleanLink('javascript:alert(1)')).toBe('javascript:alert(1)')
  })
  it('매 · 롤 · 개는 소수로 넣을 수 없다', () => {
    const r = validateManual({ ...ok, amountPerPack: '10.5' }, '매')
    expect(!r.ok && r.errors.amountPerPack).toBe('매 수는 정수')
  })
  it('개 · 롤은 총수를 한 팩 양으로 채운다', () => {
    expect(guessAmount('신라면 5개입 x 8', '개')).toEqual({ amountPerPack: '40', packCount: '1' })
    expect(guessAmount('화장지 30롤', '롤')).toEqual({ amountPerPack: '30', packCount: '1' })
  })
})
