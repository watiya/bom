// 고장 봄 순수 규칙: 증상 찾기 · 위험 안내 · 누가 내나 · 시세 글자 (테스트: logic.test.ts)
import type { Contract } from '../../lib/home'
import type { Group, PriceRange, Symptom } from './data'

export const GROUP_LABEL: Record<Group, string> = { water: '물', electric: '전기', heating: '난방' }
export const GROUP_ORDER: Group[] = ['water', 'electric', 'heating']
/** 첫 화면 「자주 찾는 증상」 (급한 순서로 손으로 고름) */
export const FREQUENT_IDS = ['toilet-clog', 'breaker-trip', 'no-hot-water', 'faucet-leak', 'boiler-error', 'leak-downstairs']

const squash = (s: string) => s.replace(/\s+/g, '')

/** 이름 · 한 줄 설명에서 찾기. group 이 null 이면 전체 */
export function filterSymptoms(list: Symptom[], query: string, group: Group | null): Symptom[] {
  const k = squash(query.trim())
  return list.filter((s) => (!group || s.group === group) && (!k || squash(s.title + s.summary).includes(k)))
}

/** 위험 신호 한 줄. 카드 자료에 위험 안내가 있으면 그 문장, 없으면 묶음의 일반 문장 */
const GROUP_SIGNAL: Record<Group, string> = {
  water: '물이 넘치거나 전기 근처로 번짐',
  electric: '탄내가 나거나 불꽃이 보임',
  heating: '가스 냄새가 나거나 보일러에서 탄내 · 연기가 남',
}
export const signalOf = (s: Symptom): string => s.danger?.message ?? GROUP_SIGNAL[s.group]

/** 카드를 열자마자 위험 상태로 시작하나 (자료에 위험 안내가 있는 카드) */
export const startsInDanger = (s: Symptom): boolean => !!s.danger

/** 「우리 집 설비 보기」 줄 아래 글 */
export const EQUIPMENT_HINT: Record<Group, string> = { water: '수도 밸브 위치', electric: '차단기 위치', heating: '보일러 위치' }

/** 5만 ~ 15만 원 / 5만 원부터 */
function won(n: number): string {
  if (n >= 10000 && n % 10000 === 0) return `${n / 10000}만`
  if (n >= 10000) return `${Math.floor(n / 10000)}만 ${(n % 10000).toLocaleString('ko-KR')}`
  return n.toLocaleString('ko-KR')
}
export function priceText(p: Pick<PriceRange, 'min' | 'max'>): string {
  return p.max ? `${won(p.min)} ~ ${won(p.max)} 원` : `${won(p.min)} 원부터`
}

/**
 * 누가 내나 칸 상태.
 * ask = 계약 유형을 묻는 중(없고 건너뛰지 않음), set = 기준 보여 주기, own = 자가라 칸 전체 숨김
 */
export type PayMode = 'ask' | 'set' | 'own'
export function payMode(contract: Contract | null, skipped: boolean): PayMode {
  if (contract === 'own') return 'own'
  if (contract) return 'set'
  return skipped ? 'set' : 'ask'
}

/** 문자 보내기 링크. 번호는 숫자와 + 만 남김 */
export function smsHref(phone: string, body: string): string {
  const n = phone.replace(/[^\d+]/g, '')
  return `sms:${n}?&body=${encodeURIComponent(body)}`
}

export const telHref = (phone: string): string => {
  const n = phone.replace(/[^\d+]/g, '')
  return n ? `tel:${n}` : ''
}

/** 업체 찾기 검색 주소 (업체 종류 글자 그대로) */
export const vendorSearchHref = (trade: string): string => `https://m.search.naver.com/search.naver?query=${encodeURIComponent(trade)}`
