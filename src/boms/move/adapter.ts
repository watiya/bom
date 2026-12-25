// 자료 어댑터: 국토교통부 실거래 자료. 서버와 자료 파일이 있어야 하는 부분이라 이 앱에는 연결하지 않았다.
// 입력 -> 결과 | 「자료 없음」(null). 호출하는 화면은 null 이면 「자료 준비 중」 빈 상태를 그린다.
// 단독 앱 이사해봄이 쓴 주소(앱 정적 파일):
//   /data/<구 코드>/data.json · /data/<구 코드>/trend.json              동별 이번 달 요약 · 월별 추이
//   /data/<구 코드>/deals/index.json · /data/<구 코드>/deals/<동>.json   동별 최근 12개월 거래
//   /data/<구 코드>/deals/buildings.json                                건물 검색 목록
//   /data/<구 코드>/sale/index.json · /data/<구 코드>/sale/b.json       매매 실거래(전세가율, 이 앱 1단계에선 안 씀)
import type { DealRow } from './price'
import type { Deal, TypeKey } from './rent'

export interface PriceQuery {
  /** 사용자가 적은 건물 이름 · 번지 */
  place: string
  deal: Deal
  type: TypeKey
  area: number
}

export interface PriceData {
  /** 같은 건물 거래 */
  building: DealRow[]
  /** 같은 동네 · 같은 유형 · 같은 크기 최근 3개월 */
  town: { n: number; med: number | null }
  /** 자료 기준일 YYYY-MM-DD */
  asOf: string
}

/** 실거래 자료가 연결됐나. lookupPrice 를 채울 때 같이 true 로 (화면 안내 문구가 이걸 봄) */
export const PRICE_READY: boolean = false

export function lookupPrice(_q: PriceQuery): PriceData | null {
  return null
}
