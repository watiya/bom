// 아끼기 정적 자료. 값마다 출처 · 기준일을 함께 둔다. 화면은 이 파일 밖의 숫자를 지어내지 않는다 (근거: akkyeobom/RESEARCH.md)
import type { Contract, Kind, Month } from './model'

/** 자료 한 번 찾기의 결과. 없으면 「자료 없음」으로 화면이 비워 둔다 (다른 봄 adapter 와 같은 모양) */
export type Lookup<T> = { status: 'ok'; data: T } | { status: 'none' }

// ---- 한전 주택용 전력 요금표 (누진 구간) ----
export const TARIFF_META = {
  effective: '2023-11-09',
  checked: '2026-12-25',
  source: '한전 사이버지점 주택용 전력 요금표',
  url: 'https://cyber.kepco.co.kr/ckepco/front/jsp/CY/E/E/CYEEHP00101.jsp',
} as const

export interface Tariff {
  /** 단계별 기본요금(원) */
  fees: [number, number, number]
  /** 단계별 kWh당(원) */
  rates: [number, number, number]
  /** 1,000kWh 초과 kWh당(원) (하계 · 12~2월) */
  over1000: number
  /** 고압 표는 원문 제목이 깨져 추정값. 화면에 밝힌다 */
  estimate: boolean
}

const TARIFFS: Record<Exclude<Contract, 'unknown'>, Tariff> = {
  low: { fees: [910, 1600, 7300], rates: [120.0, 214.6, 307.3], over1000: 736.2, estimate: false },
  high: { fees: [730, 1260, 6060], rates: [105.0, 174.0, 242.3], over1000: 593.3, estimate: true },
}

export function tariffLookup(contract: Contract): Lookup<Tariff> {
  return contract === 'unknown' ? { status: 'none' } : { status: 'ok', data: TARIFFS[contract] }
}

export const fmtRate = (n: number): string => n.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

// ---- 줄이는 법 ----
export const TIP_SRC = '정책브리핑 · 기후에너지환경부 · 2025-12-18'
export const TIP_URL = 'https://www.korea.kr/news/policyNewsView.do?newsId=148956664'

export interface Tip {
  id: string
  kind: Kind
  title: string
  detail?: string
  /** 절감액 한 줄. 출처가 있는 것만 */
  saving?: string
  src: string
  /** 오른 항목이 없을 때 겨울(11~3월)에 보이는 계절 팁 */
  season?: boolean
  /** 관리 봄 기본 목록으로 챙기기 */
  care?: 'boiler'
}

const SAVE = (n: number) => `월 ${n.toLocaleString('ko-KR')}원 절감 (가구당)`
const SAVE_ABOUT = (n: number) => `월 약 ${n.toLocaleString('ko-KR')}원 절감 (가구당)`

export const TIPS: Tip[] = [
  { id: 'heat20', kind: 'gas', title: '실내 난방온도 20도 유지', saving: SAVE_ABOUT(5150), src: TIP_SRC, season: true },
  { id: 'hotwater', kind: 'gas', title: '온수 40~50도로 맞추기', detail: '온수 쓴 뒤 수도꼭지를 냉수 쪽으로, 보일러 공회전 막기', src: TIP_SRC },
  { id: 'wrap', kind: 'gas', title: '창문 안쪽 단열 에어캡', detail: '두 겹으로 창틀 전체', src: TIP_SRC },
  { id: 'boiler', kind: 'gas', title: '보일러 점검', detail: '관리 일로 받아 두기', src: '관리 봄 기본 목록', care: 'boiler' },
  { id: 'warm', kind: 'gas', title: '보온 의류, 내복 · 수면양말', saving: SAVE(10300), src: TIP_SRC, season: true },
  { id: 'humid', kind: 'gas', title: '가습기로 체감온도 올리기', src: TIP_SRC },
  { id: 'doors', kind: 'gas', title: '현관문 · 방문 닫기', src: TIP_SRC },
  { id: 'eff1', kind: 'elec', title: '효율 1등급 제품 사용', saving: SAVE(5390), src: TIP_SRC, season: true },
  { id: 'plug', kind: 'elec', title: '안 쓰는 전자제품 플러그 뽑기', saving: SAVE(778), src: TIP_SRC, season: true },
]

export const tipsOf = (kind: Kind): Tip[] => TIPS.filter((t) => t.kind === kind)
export const seasonTips = (kinds: Kind[]): Tip[] => TIPS.filter((t) => t.season && kinds.includes(t.kind))
export const tipById = (id: string): Tip | undefined => TIPS.find((t) => t.id === id)
/** 11~3월 */
export const isWinter = (monthNo: number): boolean => monthNo >= 11 || monthNo <= 3

// ---- 받을 수 있는 돈 (캐시백) ----
export interface Rebate {
  id: 'gas' | 'elec'
  title: string
  rule: string
  /** 덧붙이는 조건 한 줄 */
  more: string
  src: string
  url: string
  /** 이 기준이 확인된 마지막 달. 지나면 새 공고를 보라고 알린다 */
  until: Month
}

// 가스: 시행 · 신청 기간은 K-가스캐시백 공지 「26년 동절기 도시가스 절약 캐시백 시행 알림」(전차와 동일), 단가 · 기온 보정은 「캐시백 지급안내」. 2026-12-25 확인
// 전기: 정책브리핑 newsId=148967484 · 148967308 (2026년 7~12월 한시 기준). 2026-12-25 확인. 2027년 기준은 못 찾음
export const REBATES: Rebate[] = [
  {
    id: 'gas',
    title: '도시가스 캐시백',
    rule: '12~3월 사용량이 작년 같은 기간보다 3% 이상 줄면 ㎥당 50~200원',
    more: '2027년 3월까지 신청, 기온이 오른 지역은 기준도 오름',
    src: 'K-가스캐시백 · 2026-12-25 확인',
    url: 'https://k-gascashback.or.kr/ko/',
    until: '2027-03',
  },
  {
    id: 'elec',
    title: '주택용 전기 캐시백',
    rule: '직전 2개년 같은 달 평균보다 1% 이상 줄면 kWh당 최대 120원',
    more: '2026년 7~12월 기준, 절감률 30%까지 인정',
    src: '정책브리핑 2026-07-02 · 2026-12-25 확인',
    url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148967484',
    until: '2026-12',
  },
]
/** 확인된 기간이 지난 기준인가 */
export const rebateOld = (r: Rebate, now: Month): boolean => now > r.until

// ---- 바깥 도움 (열어 본 주소만) ----
export interface Outside {
  id: string
  title: string
  sub: string
  url: string
}

export const OUTSIDE: Outside[] = [
  { id: 'eff', title: '효율등급 찾기', sub: '한국에너지공단', url: 'https://www.energy.or.kr' },
  { id: 'kapt', title: '우리 단지 관리비', sub: 'K-apt', url: 'https://www.k-apt.go.kr' },
  { id: 'water', title: '수도 요금표', sub: 'K-water', url: 'https://www.kwater.or.kr/cust/sub04/rateconsumerPage.do?s_mid=1548' },
]
export const outsideOf = (id: string): Outside => OUTSIDE.find((o) => o.id === id) as Outside
