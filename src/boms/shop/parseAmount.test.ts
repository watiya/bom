import { describe, expect, it } from 'vitest'
import { detectUnit, parseAmount, plausibleUnitPrice } from './parseAmount'
import type { Unit } from './unitPrice'

const cases: [title: string, unit: Unit, per: number, count: number][] = [
  ['무향 물티슈 100매 10팩', '매', 100, 10],
  ['생수 2L x 6병', 'ml', 2000, 6],
  ['삼다수 500ml 20개입', 'ml', 500, 20],
  ['3겹 화장지 30m 30롤', '롤', 1, 30],
  ['액체세제 3L 2개', 'ml', 3000, 2],
  ['불소 치약 120g 3입', 'g', 120, 3],
  ['생수 1.5L*12', 'ml', 1500, 12],
  ['(100매x10팩) 캡형 물티슈', '매', 100, 10],
  ['물티슈 100매 X 10', '매', 100, 10],
  ['물티슈 1,000매 대용량', '매', 1000, 1],
  ['물티슈 100매 10+2팩', '매', 100, 12],
  ['샴푸 1L', 'ml', 1000, 1],
  ['샴푸 500ml 리필', 'ml', 500, 1],
  ['세탁세제 2.5kg 4개', 'g', 2500, 4],
  ['치약 150 g x 5', 'g', 150, 5],
  ['생수 500 ML 40병입', 'ml', 500, 40],
  ['두루마리 화장지 27m 24롤 2팩', '롤', 1, 48],
  ['화장지 10롤 x 3', '롤', 1, 30],
  ['롤휴지 30롤', '롤', 1, 30],
  ['[무료배송] 천연펄프 3겹 데코 30롤', '롤', 1, 30],
  ['물티슈 80장 20개', '매', 80, 20],
  ['생수 2리터 6개', 'ml', 2000, 6],
  ['세제 1.5L 리필 x 2개 (총 3L)', 'ml', 1500, 2],
  ['물티슈 100매 10팩 (총 1,000매)', '매', 100, 10],
  ['샴푸 750ml 2개입', 'ml', 750, 2],
  ['물티슈 20매 캡형 60팩', '매', 20, 60],
  ['생수 330ml 20병', 'ml', 330, 20],
  ['치약 100g 5개 SPF50+ 향', 'g', 100, 5],
  ['물티슈 100매 x 30cm', '매', 100, 1],
]

describe('parseAmount 읽기', () => {
  for (const [title, unit, per, count] of cases) {
    it(title, () => {
      expect(parseAmount(title, unit)).toEqual({ amountPerPack: per, packCount: count, unit })
    })
  }
})

describe('parseAmount null', () => {
  const nulls: [string, Unit][] = [
    ['물티슈 캡형 대용량', '매'],
    ['생수 500ml 2L 혼합', 'ml'],
    ['샴푸 500ml 1+1', 'ml'],
    ['물티슈 100매 20개입 10팩', '매'],
    ['생수 100L 대용량', 'ml'],
    ['물티슈 1매 20000팩', '매'],
    ['물티슈 100매 2개 50매 3개', '매'],
    ['세제 3L', '매'],
    ['화장지 30m', '롤'],
  ]
  for (const [title, unit] of nulls) {
    it(`${title} (${unit})`, () => {
      expect(parseAmount(title, unit)).toBeNull()
    })
  }
})

describe('detectUnit', () => {
  it('가장 많이 읽히는 단위', () => {
    expect(detectUnit(['세제 3L 2개', '세제 1L', '세제 500g', '이름만'])).toBe('ml')
    expect(detectUnit(['물티슈 100매 10팩', '물티슈 80매', '물티슈 500g'])).toBe('매')
  })
  it('하나도 못 읽으면 개', () => {
    expect(detectUnit(['알 수 없음'])).toBe('개')
  })
})

describe('plausibleUnitPrice', () => {
  it('상식 밖 단가는 버림', () => {
    const wipes = { amountPerPack: 100, packCount: 10, unit: '매' as const }
    expect(plausibleUnitPrice(12900, wipes)).toBe(true)
    expect(plausibleUnitPrice(900000, wipes)).toBe(false)
    expect(plausibleUnitPrice(100, wipes)).toBe(false)
  })
})
