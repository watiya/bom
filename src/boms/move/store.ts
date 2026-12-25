// 이사 기기 저장. 키 bom:move-<이름>:v1, 쓰면 notifyChange() 로 화면과 메인이 다시 읽는다
import { notifyChange, useStoreVersion } from '../../lib/store'
import { normalizeChecks } from './contract'
import type { HomeData } from '../../lib/home'
import { todayStr } from '../../lib/services'
import { archiveMove, EMPTY_CONTRACT, normalizeContract, signContract, type Candidate, type ContractState, normalizeCandidates } from './candidates'
import { normalizeDone, type DoneMap } from './tasks'
import { DEAL_ORDER, TYPE_ORDER, type Deal, type TypeKey } from './rent'

export const KEYS = {
  prices: 'bom:move-prices:v1',
  candidates: 'bom:move-candidates:v1',
  contract: 'bom:move-contract:v1',
  todo: 'bom:move-todo:v1',
}

function read(key: string): unknown {
  try {
    const t = localStorage.getItem(key)
    return t ? JSON.parse(t) : null
  } catch {
    return null
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v))
  } catch {
    /* 저장할 수 없으면 이번 실행에서만 유지 */
  }
  notifyChange()
}

/** 가격 확인에 마지막으로 넣은 값(돌아와도 이어서) */
export interface PriceDraft {
  place: string
  deal: Deal
  type: TypeKey
  dep: string
  rent: string
  area: string
}
export const EMPTY_DRAFT: PriceDraft = { place: '', deal: 'jeonse', type: 'apt', dep: '', rent: '', area: '' }

export function normalizeDraft(raw: unknown): PriceDraft {
  const r = (raw ?? {}) as Record<string, unknown>
  const s = (v: unknown) => (typeof v === 'string' ? v : '')
  return {
    place: s(r.place),
    deal: DEAL_ORDER.includes(r.deal as Deal) ? (r.deal as Deal) : 'jeonse',
    type: TYPE_ORDER.includes(r.type as TypeKey) ? (r.type as TypeKey) : 'apt',
    dep: s(r.dep),
    rent: s(r.rent),
    area: s(r.area),
  }
}

export const loadDraft = (): PriceDraft => normalizeDraft(read(KEYS.prices))
export const saveDraft = (d: PriceDraft) => write(KEYS.prices, d)

export const loadCandidates = (): Candidate[] => normalizeCandidates(read(KEYS.candidates))
export const saveCandidates = (l: Candidate[]) => write(KEYS.candidates, l)

export const loadContract = (): ContractState => normalizeContract(read(KEYS.contract) ?? EMPTY_CONTRACT, normalizeChecks)
export const saveContract = (c: ContractState) => write(KEYS.contract, c)

export const loadDone = (): DoneMap => normalizeDone(read(KEYS.todo))
export const saveDone = (d: DoneMap) => write(KEYS.todo, d)

export function useCandidates(): Candidate[] {
  useStoreVersion()
  return loadCandidates()
}
export function useContract(): ContractState {
  useStoreVersion()
  return loadContract()
}
export function useDone(): DoneMap {
  useStoreVersion()
  return loadDone()
}

/** 「이 집으로 계약」 뒤 우리 집을 저장했을 때. was 는 저장 전 우리 집: 이사일이 이미 지났으면 새 이사라 처리한 일도 새로 센다 */
export function finishContract(id: string, was: HomeData) {
  if (was.moveDate && was.moveDate < todayStr()) saveDone({})
  else if (loadContract().candidateId !== id) {
    // 다른 집으로 다시 계약하면 전월세 신고도 새로 해야 한다
    const { report: _, ...rest } = loadDone()
    saveDone(rest)
  }
  saveContract(signContract(loadContract(), id, todayStr()))
}
/** 계약 취소: 집 찾기로 돌아감. 우리 집 값과 후보는 그대로 */
export const undoContract = () => saveContract(EMPTY_CONTRACT)

/** 이사 봄을 숨기며 한 이사를 접는다 (결정 22) */
export function archiveCurrentMove() {
  localStorage.setItem(KEYS.candidates, JSON.stringify(archiveMove(loadCandidates())))
  localStorage.setItem(KEYS.contract, JSON.stringify(EMPTY_CONTRACT))
  localStorage.setItem(KEYS.todo, JSON.stringify({}))
  notifyChange()
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
