export type Mall = 'coupang' | 'naver' | '11st' | 'other'
export type Unit = 'ml' | 'g' | '매' | '롤' | '개'

export interface Offer {
  id: string
  categoryId: string
  mall: Mall
  title: string
  seller: string
  /** 판매가(원), 배송비 제외 */
  price: number
  /** 배송비(원), 무료면 0 */
  shipping: number
  /** 묶음 수 (예: 10팩) */
  packCount: number
  /** 한 팩당 양 (예: 100매, 500ml) */
  amountPerPack: number
  unit: Unit
  /** 쇼핑몰 검색 결과에서 광고 자리였는지 */
  isAd: boolean
  /** 사용자가 직접 넣은 상품 */
  manual?: boolean
  /** 실데이터일 때만 */
  image?: string
  link?: string
}

export interface Category {
  id: string
  name: string
  unit: Unit
  /** 단위 가격 기준량 (예: 100ml당, 1롤당) */
  baseAmount: number
  /** 쇼핑 검색어 */
  query?: string
  /** 큰 분류 id (sample.ts 의 groups) */
  group?: string
  /** 검색창 매칭용 별칭 */
  aliases?: string[]
}

export interface RankedOffer extends Offer {
  totalAmount: number
  totalPrice: number
  /** 기준량당 가격(원), 배송비 포함 */
  unitPrice: number
}

export function totalAmount(o: Offer): number {
  return o.packCount * o.amountPerPack
}

export function unitPrice(o: Offer, baseAmount: number, withShipping = true): number {
  const amount = totalAmount(o)
  if (amount <= 0) return Number.POSITIVE_INFINITY
  const price = o.price + (withShipping ? o.shipping : 0)
  return (price / amount) * baseAmount
}

/** 광고 여부와 상관없이 단위 가격 낮은 순 */
export function rankOffers(offers: Offer[], category: Category, withShipping = true): RankedOffer[] {
  return offers
    .filter((o) => o.categoryId === category.id && o.unit === category.unit)
    .map((o) => ({
      ...o,
      totalAmount: totalAmount(o),
      totalPrice: o.price + (withShipping ? o.shipping : 0),
      unitPrice: unitPrice(o, category.baseAmount, withShipping),
    }))
    .sort((a, b) => a.unitPrice - b.unitPrice || a.totalPrice - b.totalPrice)
}

export function formatWon(n: number): string {
  return `${Math.round(n).toLocaleString('ko-KR')}원`
}

export function baseLabel(c: Category): string {
  if (c.baseAmount === 1000 && (c.unit === 'ml' || c.unit === 'g')) return c.unit === 'ml' ? '1L당' : '1kg당'
  return c.baseAmount === 1 ? `1${c.unit}당` : `${c.baseAmount}${c.unit}당`
}

/** 단가 계산 근거 한 줄. 예: 「16,500원 ÷ 1,200매 × 100」 */
export function formula(o: Offer, baseAmount: number, withShipping = true): string {
  const price = o.price + (withShipping ? o.shipping : 0)
  const amount = `${totalAmount(o).toLocaleString('ko-KR')}${o.unit}`
  return `${formatWon(price)} ÷ ${amount}${baseAmount === 1 ? '' : ` × ${baseAmount.toLocaleString('ko-KR')}`}`
}
