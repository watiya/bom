import { describe, expect, it } from 'vitest'
import { searchCatalog } from './search'

describe('searchCatalog', () => {
  it('품목 이름으로 찾는다', () => {
    expect(searchCatalog('샴푸')?.category.id).toBe('shampoo')
    expect(searchCatalog('휴지')?.category.id).toBe('tissue')
    expect(searchCatalog('화장지')?.category.id).toBe('tissue')
  })
  it('띄어쓰기와 덧붙은 말을 넘긴다', () => {
    expect(searchCatalog('액체 세탁 세제')?.category.id).toBe('detergent')
    expect(searchCatalog('물티슈 100매')?.category.id).toBe('wipes')
  })
  it('없는 말과 빈 말은 null', () => {
    expect(searchCatalog('자동차')).toBeNull()
    expect(searchCatalog('   ')).toBeNull()
  })
  it('별칭으로 찾는다', () => {
    expect(searchCatalog('휴지')?.category.id).toBe('tissue')
    expect(searchCatalog('설거지세제')?.category.id).toBe('dish')
    expect(searchCatalog('컵라면')?.category.id).toBe('ramen')
    expect(searchCatalog('달걀')?.category.id).toBe('egg')
    expect(searchCatalog('티슈')?.category.id).toBe('tissue')
  })
  it('청소·반려동물·생활 품목도 찾는다', () => {
    expect(searchCatalog('쓰레기봉투')?.category.id).toBe('trashbag')
    expect(searchCatalog('청소포')?.category.id).toBe('mopsheet')
    expect(searchCatalog('곰팡이제거제')?.category.id).toBe('bathcleaner')
    expect(searchCatalog('개사료')?.category.id).toBe('dogfood')
    expect(searchCatalog('두부모래')?.category.id).toBe('litter')
    expect(searchCatalog('강아지 배변패드')?.category.id).toBe('peepad')
    expect(searchCatalog('손난로')?.category.id).toBe('hotpack')
    expect(searchCatalog('AA건전지')?.category.id).toBe('battery')
    expect(searchCatalog('화장솜')?.category.id).toBe('cotton')
  })
  it('여러 품목에 걸리면 고를 수 있게 돌려준다', () => {
    const hit = searchCatalog('세제')
    const ids = hit?.choices?.map((c) => c.id)
    expect(ids).toEqual(expect.arrayContaining(['dish', 'detergent', 'capsule']))
    expect(searchCatalog('세탁세제')?.choices?.map((c) => c.id)).toEqual(['detergent', 'capsule'])
  })
  it('품목 말을 품은 검색어는 가장 긴 말이 맞은 품목 하나', () => {
    const hit = searchCatalog('물티슈 100매')
    expect(hit?.category.id).toBe('wipes')
    expect(hit?.choices).toBeUndefined()
  })
})

describe('치는 도중', () => {
  it('한 글자는 하나로 단정하지 않고 후보를 보인다. 꼭 맞는 품목이 앞', () => {
    const r = searchCatalog('물')
    expect(r?.category.id).toBe('water')
    expect(r?.choices?.map((c) => c.id)).toContain('wipes')
  })
  it('마지막 낱자는 떼고 찾는다', () => {
    expect(searchCatalog('샴푸ㅅ')?.category.id).toBe('shampoo')
    expect(searchCatalog('ㅅ')).toBeNull()
  })
})
