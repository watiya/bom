// 우리 집(`bom:home:v1`). 한 번 넣으면 모든 봄이 읽는다 (BOM-IA 4-1, 3-4)

export type Contract = 'jeonse' | 'monthly' | 'half' | 'own'
export type Dwelling = 'apt' | 'other'

export interface HomeData {
  address: string
  contract: Contract | null
  dwelling: Dwelling | null
  /** YYYY-MM-DD, 없으면 빈 문자열 */
  moveDate: string
  expiry: string
  landlord: string
  mgmt: string
}

export const HOME_KEY = 'bom:home:v1'
export const EMPTY_HOME: HomeData = { address: '', contract: null, dwelling: null, moveDate: '', expiry: '', landlord: '', mgmt: '' }

export const CONTRACT_LABEL: Record<Contract, string> = { jeonse: '전세', monthly: '월세', half: '반전세', own: '자가' }
export const CONTRACT_ORDER: Contract[] = ['jeonse', 'monthly', 'half', 'own']
export const DWELLING_LABEL: Record<Dwelling, string> = { apt: '아파트', other: '빌라 · 원룸 · 주택' }
export const DWELLING_ORDER: Dwelling[] = ['apt', 'other']

const str = (v: unknown) => (typeof v === 'string' ? v : '')

export function normalizeHome(raw: unknown): HomeData {
  const r = (raw ?? {}) as Record<string, unknown>
  return {
    address: str(r.address),
    contract: CONTRACT_ORDER.includes(r.contract as Contract) ? (r.contract as Contract) : null,
    dwelling: DWELLING_ORDER.includes(r.dwelling as Dwelling) ? (r.dwelling as Dwelling) : null,
    moveDate: str(r.moveDate),
    expiry: str(r.expiry),
    landlord: str(r.landlord),
    mgmt: str(r.mgmt),
  }
}

/** 자가면 만기일 · 집주인 칸은 숨기고 값도 쓰지 않는다 */
export const showsLease = (h: HomeData) => h.contract !== 'own'

export function isEmptyHome(h: HomeData): boolean {
  return !h.address && !h.contract && !h.dwelling && !h.moveDate && !h.expiry && !h.landlord && !h.mgmt
}

/** 저장 직전: 자가면 만기일 · 집주인을 비운다 */
export function cleanHome(h: HomeData): HomeData {
  return showsLease(h) ? h : { ...h, expiry: '', landlord: '' }
}

export function loadHome(storage: Pick<Storage, 'getItem'> = localStorage): HomeData {
  try {
    const t = storage.getItem(HOME_KEY)
    return normalizeHome(t ? JSON.parse(t) : null)
  } catch {
    return EMPTY_HOME
  }
}

export function saveHome(h: HomeData, storage: Pick<Storage, 'setItem'> = localStorage) {
  try {
    storage.setItem(HOME_KEY, JSON.stringify(cleanHome(h)))
  } catch {
    /* 저장 불가면 이번 실행에서만 유지 */
  }
}
