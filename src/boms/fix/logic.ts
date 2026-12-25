// 고장 봄 순수 규칙: 증상 찾기 · 위험 안내 · 누가 내나 · 시세 글자 (테스트: logic.test.ts)
import { enc } from '../../lib/text'
import type { Contract } from '../../lib/home'
import type { Group, PriceRange, Symptom } from './data'
import type { SpotId } from './equipment'

export const GROUP_LABEL: Record<Group, string> = { water: '물', electric: '전기', heating: '난방', door: '문', wall: '벽' }
export const GROUP_ORDER: Group[] = ['water', 'electric', 'heating', 'door', 'wall']
/** 첫 화면 「자주 찾는 증상」 (급한 순서로 손으로 고름) */
export const FREQUENT_IDS = ['toilet-clog', 'breaker-trip', 'no-hot-water', 'faucet-leak', 'boiler-error', 'leak-downstairs']

const squash = (s: string) => s.replace(/\s+/g, '')

/** 급할 때 쓰는 일상말. 띄어쓰기를 뺀 입력에 맞으면 그 카드도 결과에 넣음 (카드 이름 · 설명에 없는 말만) */
const SPOKEN: Record<string, RegExp> = {
  'toilet-clog': /변기.*(막|안내|넘|차오|역류|뚫)|화장실.*(막|넘|역류)/,
  'toilet-running': /변기.*(물|소리|흐|계속|새|샌|샜)|물탱크/,
  'sink-clog': /(싱크대|세면대|하수구|배수구|욕조|샤워|욕실|주방).*(막|안내|안빠|고여|고임|역류|넘|뚫)|물이?안(빠|내려)/,
  'faucet-leak': /(수도|꼭지|수전|샤워기).*(새|샌|샜|떨어|흘|안잠)|^물이?.*(새|샌|샜|떨어)|누수/,
  'leak-downstairs': /아래층|아랫집|^물이?.*(새|샌|샜)|누수/,
  'drain-smell': /(하수|배수|화장실|욕실|싱크|주방|변기).*(냄새|악취)|^(냄새|악취)/,
  'breaker-trip': /정전|두꺼비집|누전|감전|전기.*(나가|나갔|나감|안들|안와|안나|끊)|불이?.*(안들|안켜|나갔|나감)|탄내|타는냄새|불꽃|스파크/,
  'outlet-dead': /콘센트|플러그|감전|전기.*(안들|안와|안나)|탄내|타는냄새|불꽃|스파크/,
  'light-flicker': /깜빡|깜박|전구|조명|불이?.*(안들|안켜|나갔|나감)/,
  'boiler-error': /보일러|난방|가스냄새|가스.*새|방이?.*(추|차가|차갑|안따)|바닥.*(차가|차갑|안따)/,
  'no-hot-water': /(뜨거운|따뜻한|더운)물|온수|찬물|(물|샤워).*(차가|차갑|안뜨|안따|미지근)|보일러/,
  'frozen-pipe': /동파|얼었|얼어|얼음|언것|계량기|^물이?안나|수도.*안나/,
  'doorlock-dead': /도어락|도어록|비밀번호|번호키|열쇠|문이?.*(안열|잠겼|잠김)/,
  'door-latch': /문고리|손잡이|문이?.*(안닫|안잠|덜렁|덜컹|헐거|뻑뻑|처졌|처짐|삐걱)/,
  'screen-torn': /방충망|모기장|망이?.*(찢|구멍)/,
  'wall-mold': /곰팡|벽.*(검|까만|까맣|얼룩|축축)/,
  'window-condensation': /결로|습기|창.*(물|습|젖|축축)/,
  'ceiling-sag': /천장|천정|윗집|위층|빗물|^물이?.*(새|샌|샜|떨어)|누수/,
}

/** 이름 · 한 줄 설명 · 일상말에서 찾기. 글자가 그대로 있는 카드가 먼저. group 이 null 이면 전체 */
export function filterSymptoms(list: Symptom[], query: string, group: Group | null): Symptom[] {
  const k = squash(query)
  const inGroup = list.filter((s) => !group || s.group === group)
  if (!k) return inGroup
  const rank = (s: Symptom) => (squash(s.title).includes(k) ? 0 : squash(s.summary).includes(k) ? 1 : SPOKEN[s.id]?.test(k) ? 2 : 3)
  return [0, 1, 2].flatMap((r) => inGroup.filter((s) => rank(s) === r))
}

/** 위험 신호 한 줄. 카드 자료에 위험 안내가 있으면 그 문장, 없으면 묶음의 일반 문장 */
const GROUP_SIGNAL: Record<Group, string> = {
  water: '물이 넘치거나 전기 근처로 번짐',
  electric: '탄내가 나거나 불꽃이 보임',
  heating: '가스 냄새가 나거나 보일러에서 탄내 · 연기가 남',
  door: '안에 사람이 갇히거나 문이 떨어지려 함',
  wall: '물이 조명이나 콘센트에 닿거나 천장이 처짐',
}
export const signalOf = (s: Symptom): string => s.danger?.message ?? GROUP_SIGNAL[s.group]

/** 카드를 열자마자 위험 상태로 시작하나 (자료에 위험 안내가 있는 카드) */
export const startsInDanger = (s: Symptom): boolean => !!s.danger

/** 위험 상태에서 걸 번호. 자료에 없으면 119 */
export const dangerCalls = (s: Symptom) => s.danger?.calls ?? [{ label: '119 화재·구조', tel: '119' }]

/** 이 증상에서 볼 우리 집 설비 자리. 관련 자리가 없으면 null */
export function spotFor(s: Symptom): SpotId | null {
  if (s.id === 'frozen-pipe') return 'water'
  if (s.id === 'ceiling-sag') return 'breaker'
  return s.group === 'water' ? 'water' : s.group === 'electric' ? 'breaker' : s.group === 'heating' ? 'boiler' : null
}

/** 계약 유형에 따라 더해지는 기준. 원문을 연 것만 (2026-12-25 확인) */
export const CONTRACT_NOTE: Partial<Record<Contract, { text: string; label: string; url: string; checkedAt: string }>> = {
  jeonse: {
    text: '전세권 등기를 한 집이면 통상 관리에 드는 수선은 전세권자(세입자) 몫',
    label: '국가법령정보센터 민법 제309조(전세권자의 유지, 수선의무)',
    url: 'https://www.law.go.kr/법령/민법/제309조',
    checkedAt: '2026-12-25',
  },
}

/** 고치고 나서 버릴 물건이 뚜렷한 증상 */
const DISCARD_ITEM: Record<string, string> = { 'light-flicker': '형광등', 'doorlock-dead': '폐건전지' }
/** 「버리는 법」 주소. 증상 이름으로 찾으면 빈 결과라, 버릴 물건을 알 때만 검색어를 붙임. has = 버리기에 그 이름이 있나 */
export function discardHref(e: { symptomId?: string; title: string }, has: (q: string) => boolean): string {
  const word = e.symptomId ? DISCARD_ITEM[e.symptomId] : [e.title, ...e.title.split(/\s+/)].find((w) => w.length > 1 && has(w))
  return word ? `/discard?q=${enc(word)}` : '/discard'
}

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
  return `sms:${n}?&body=${enc(body)}`
}

export const telHref = (phone: string): string => {
  const n = phone.replace(/[^\d+]/g, '')
  return n ? `tel:${n}` : ''
}

/** 업체 찾기 검색 주소 (업체 종류 글자 그대로) */
export const vendorSearchHref = (trade: string): string => `https://m.search.naver.com/search.naver?query=${enc(trade)}`
