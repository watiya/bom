// 쇼핑몰 가격 자료 어댑터. 입력 품목 -> 가격 자료 | null(자료 없음).
// 단독 앱(골라봄)은 /api/search?q=<검색어> 에서 쿠팡 · 11번가 값을 받았다. 서버와 키가 필요해 합친 판에서는 아직 잇지 않는다.
// 지금은 항상 null 이고, 화면은 「자료 준비 중」을 그린다. 나중에 이 함수 안만 바꾼다.
import type { Category, Offer } from './unitPrice'

export interface OfferSet {
  offers: Offer[]
  /** 가격을 받은 때 (YYYY-MM-DD HH:mm) */
  updatedAt: string
}

export function fetchOffers(_category: Category): OfferSet | null {
  return null
}
