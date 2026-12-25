// 계약 확인: 계약 전에 볼 것 다섯 가지. 단독 앱 이사해봄의 계약 전 · 계약 당일 항목 문구를 옮김. 이 앱은 안전 여부를 판정하지 않는다
import type { Contract } from '../../lib/home'
import type { Link } from './tasks'

export interface Check {
  id: string
  title: string
  /** 줄 아래 한 줄 */
  short: string
  why: string
  how?: string
  links?: Link[]
  /** 복사해 쓸 예시 문구 */
  copy?: string[]
  /** 세 들어 살 때만 볼 것. 계약 유형이 자가면 뺌 */
  lease?: true
}

const iros = { label: '인터넷등기소', url: 'https://www.iros.go.kr' }
const eais = { label: '세움터', url: 'https://www.eais.go.kr' }
const khug = { label: '안심전세포털', url: 'https://www.khug.or.kr/jeonse/' }

export const CHECKS: Check[] = [
  {
    id: 'reg',
    title: '등기부등본',
    short: '소유자와 계약할 사람이 같은지',
    why: '집주인이 실제 소유자인지, 근저당(빚) · 신탁 · 압류가 잡혀 있는지 확인',
    how: '주소로 열람. 갑구에서 소유자 · 압류, 을구에서 근저당 금액 확인',
    links: [iros],
  },
  {
    id: 'bld',
    title: '건축물대장',
    short: '위반 건축물 표시 여부',
    why: '위반건축물 표시 여부와 건물 용도가 주택인지 확인',
    links: [eais],
  },
  {
    id: 'senior',
    title: '선순위 보증금',
    lease: true,
    short: '내 앞의 권리 확인',
    why: '다가구는 한 건물에 세입자가 여럿. 나보다 먼저 들어온 보증금 합계 확인',
    how: '중개사에게 선순위 보증금 내역 요청',
  },
  {
    id: 'ins',
    title: '보증보험',
    lease: true,
    short: '가입 가능한 집인지',
    why: '보증 기관(HUG · HF · SGI)마다 요건이 다름. 계약 전에 가입되는 집인지 확인',
    links: [khug],
  },
  {
    id: 'special',
    title: '특약',
    lease: true,
    short: '계약서에 넣을 문구',
    why: '계약서에 따로 적는 약속. 아래는 흔히 쓰는 예시라 중개사와 상의해서 고침',
    copy: [
      '임대인은 잔금 지급일 다음 날까지 이 주택에 근저당권 등 새 권리를 설정하지 않음',
      '위 약속을 어기면 임차인은 계약을 해제할 수 있고 임대인은 받은 금액을 바로 돌려줌',
      '전세보증보험 가입이 거절되면 계약을 없던 것으로 하고 계약금을 돌려줌',
    ],
  },
]

export type Checks = Record<string, boolean>

export const checksFor = (contract: Contract | null) => CHECKS.filter((x) => !(x.lease && contract === 'own'))
export const checkedCount = (c: Checks, list = CHECKS) => list.filter((x) => c[x.id]).length

export function normalizeChecks(raw: unknown): Checks {
  const out: Checks = {}
  if (!raw || typeof raw !== 'object') return out
  for (const c of CHECKS) if ((raw as Record<string, unknown>)[c.id] === true) out[c.id] = true
  return out
}
