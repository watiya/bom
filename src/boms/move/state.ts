// 이사 화면이 같이 읽는 값: 우리 집 · 계약 · 후보 · 처리한 일 → 단계와 할 일
import { daysBetween, todayStr } from '../../lib/services'
import { loadHome, type HomeData } from '../../lib/home'
import { useStoreVersion } from '../../lib/store'
import { current, isContracted, type Candidate, type ContractState } from './candidates'
import { phaseOf, type Phase } from './phase'
import { itemsFor, type Item } from './tasks'
import { loadCandidates, loadContract, loadDone } from './store'

export interface MoveState {
  today: string
  home: HomeData
  contract: ContractState
  contracted: boolean
  all: Candidate[]
  cands: Candidate[]
  /** 계약한 후보 */
  picked: Candidate | null
  phase: Phase
  items: Item[]
  /** 이사 할 일 화면이 열려 있나: 이사일이 있고 집 찾기 단계가 아님 */
  todoOpen: boolean
  /** 계약 확인이 열려 있나: 계약했거나, 다른 곳에서 고른 집이라 단계를 직접 앞으로 옮김 */
  checkOpen: boolean
  /** 이사일까지 남은 날(없으면 null) */
  left: number | null
}

export function readMove(): MoveState {
  const today = todayStr()
  const home = loadHome()
  const contract = loadContract()
  const all = loadCandidates()
  const contracted = isContracted(contract)
  const phase = phaseOf({ contracted, moveDate: home.moveDate, today, manual: contract.stage })
  const items = itemsFor(home.moveDate, loadDone(), home.contract, contract.at)
  return {
    today,
    home,
    contract,
    contracted,
    all,
    cands: current(all),
    picked: all.find((c) => c.id === contract.candidateId) ?? null,
    phase,
    items,
    todoOpen: !!home.moveDate && phase !== 'find',
    checkOpen: contracted || phase !== 'find',
    left: home.moveDate ? daysBetween(today, home.moveDate) : null,
  }
}

/** 저장이 바뀔 때마다 다시 읽는다 */
export function useMove(): MoveState {
  useStoreVersion()
  return readMove()
}
