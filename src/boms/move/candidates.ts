// 후보: 가격 확인에서 담은 집. 계산과 정리만 (저장은 store.ts)
import { cut } from '../../lib/text'
import { isPhase, type Phase } from './phase'
import type { HomeData } from '../../lib/home'
import { DEAL_ORDER, TYPE_ORDER, type Deal, type TypeKey } from './rent'

export interface Candidate {
  id: string
  /** 건물 이름 · 번지 (사용자가 적은 그대로) */
  name: string
  deal: Deal
  type: TypeKey
  dep: number
  /** 전세는 0 */
  rent: number
  /** 전용면적 ㎡, 모르면 0 */
  area: number
  /** 층 (적은 그대로, 비면 모름) */
  floor: string
  /** 담을 때 실거래 자료로 구한 중앙값 대비 %, 자료가 없었으면 null */
  vs: number | null
  memo: string
  /** 사진 번호들 (사진 본체는 기기 안 IndexedDB, photos.ts) */
  photos: string[]
  addedAt: string
  /** 지난 이사의 후보 (결정 22) */
  past: boolean
}

export const CAND_MAX = 30
/** 지난 후보는 최근 것부터 */
export const PAST_MAX = 100
export const MEMO_MAX = 300
export const PHOTO_MAX = 6
/** 나란히 비교에 올리는 후보 수 */
export const COMPARE_MAX = 3

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)

export function normalizeCandidates(raw: unknown): Candidate[] {
  if (!Array.isArray(raw)) return []
  const out: Candidate[] = []
  for (const r of raw as Record<string, unknown>[]) {
    if (!r || typeof r.id !== 'string' || typeof r.name !== 'string' || !r.name.trim()) continue
    out.push({
      id: r.id,
      name: r.name.trim(),
      deal: DEAL_ORDER.includes(r.deal as Deal) ? (r.deal as Deal) : 'jeonse',
      type: TYPE_ORDER.includes(r.type as TypeKey) ? (r.type as TypeKey) : 'apt',
      dep: num(r.dep),
      rent: num(r.rent),
      area: num(r.area),
      floor: typeof r.floor === 'string' ? cut(r.floor.trim(), 8) : '',
      vs: typeof r.vs === 'number' && Number.isFinite(r.vs) ? r.vs : null,
      memo: typeof r.memo === 'string' ? cut(r.memo, MEMO_MAX) : '',
      photos: Array.isArray(r.photos) ? (r.photos as unknown[]).filter((p): p is string => typeof p === 'string').slice(0, PHOTO_MAX) : [],
      addedAt: typeof r.addedAt === 'string' ? r.addedAt : '',
      past: r.past === true,
    })
  }
  // 지난 후보가 많아도 지금 후보가 밀려나지 않게 따로 센다
  const now = out.filter((c) => !c.past).slice(0, CAND_MAX)
  const past = out.filter((c) => c.past).slice(-PAST_MAX)
  return out.filter((c) => (c.past ? past : now).includes(c))
}

/** 같은 건물 · 같은 조건이면 새로 담지 않고 값을 고친다. 가득 차면 담지 못함(null) */
export function addCandidate(list: Candidate[], c: Candidate): Candidate[] | null {
  const same = list.findIndex((x) => !x.past && x.name === c.name && x.deal === c.deal && x.dep === c.dep && x.rent === c.rent && x.area === c.area)
  if (same >= 0) return list.map((x, i) => (i === same ? { ...x, vs: c.vs } : x))
  if (list.filter((x) => !x.past).length >= CAND_MAX) return null
  return [...list, c]
}

export const current = (list: Candidate[]) => list.filter((c) => !c.past)
export const pastOnes = (list: Candidate[]) => list.filter((c) => c.past)
/** 나란히 비교 대상: 지금 후보 중 최근에 담은 순 */
export const comparable = (list: Candidate[]) => current(list).slice(-COMPARE_MAX)

/** 비교에 올릴 후보 고르기: 두 곳 아래로는 빼지 못하고, 세 곳이 찼으면 먼저 고른 것을 내보냄 */
export function toggleCompare(ids: string[], id: string): string[] {
  if (ids.includes(id)) return ids.length > 2 ? ids.filter((x) => x !== id) : ids
  return [...ids, id].slice(-COMPARE_MAX)
}

/** 「보증금 5천 / 월 50만」 · 「전세 3억 2천」 */
export function priceText(c: Pick<Candidate, 'deal' | 'dep' | 'rent'>, won: (m: number) => string): string {
  return c.deal === 'jeonse' ? won(c.dep) : `${c.dep ? `${won(c.dep)} / ` : ''}월 ${c.rent.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만`
}

export interface ContractState {
  /** 이 집으로 계약을 누른 후보 */
  candidateId: string | null
  /** 계약을 누른 날 */
  at: string
  /** 계약 확인에서 체크한 것 */
  checks: Record<string, boolean>
  /** 「단계 바꾸기」로 고른 단계 */
  stage: Phase | null
}
export const EMPTY_CONTRACT: ContractState = { candidateId: null, at: '', checks: {}, stage: null }
export const isContracted = (c: ContractState) => c.candidateId != null

export function normalizeContract(raw: unknown, checks: (v: unknown) => Record<string, boolean>): ContractState {
  const r = (raw ?? {}) as Record<string, unknown>
  return {
    candidateId: typeof r.candidateId === 'string' ? r.candidateId : null,
    at: typeof r.at === 'string' ? r.at : '',
    checks: checks(r.checks),
    stage: isPhase(r.stage) ? r.stage : null,
  }
}

/**
 * 「이 집으로 계약」 시트에 미리 채울 우리 집 값. 저장된 주소는 덮지 않고, 비어 있으면 후보 이름을 넣는다.
 * 계약 유형은 후보의 거래와 어긋날 때만 맞추고, 이미 지난 이사일은 지난 이사의 것이라 비운다
 */
export function contractDraft(home: HomeData, c: Pick<Candidate, 'name' | 'deal'>, today: string): HomeData {
  const fits = c.deal === 'jeonse' ? home.contract === 'jeonse' : home.contract === 'monthly' || home.contract === 'half'
  return {
    ...home,
    address: home.address || c.name,
    contract: fits ? home.contract : c.deal === 'jeonse' ? 'jeonse' : 'monthly',
    moveDate: home.moveDate && home.moveDate < today ? '' : home.moveDate,
  }
}

/** 계약한 뒤의 저장값. 같은 집이면 체크를 남기고, 직접 고른 단계는 풀어 이사일로 다시 정해지게 한다 */
export const signContract = (cur: ContractState, id: string, today: string): ContractState =>
  cur.candidateId === id ? { ...cur, stage: null } : { candidateId: id, at: today, checks: {}, stage: null }

/** 이사 봄을 숨길 때: 후보는 「지난 이사」로 접고, 계약과 처리 기록은 비워 단계가 집 찾기부터 다시 시작 (결정 22) */
export const archiveMove = (list: Candidate[]): Candidate[] => list.map((c) => (c.past ? c : { ...c, past: true }))
