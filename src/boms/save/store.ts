// 아끼기 기기 저장. 키: bom:save-<이름>:v1. 쓰면 notifyChange() 로 화면과 메인이 다시 읽는다 (백업은 bom: 키를 통째로 모은다)
import { todayStr } from '../../lib/services'
import { loadHome, normalizeHome } from '../../lib/home'
import { notifyChange, setHome, useStoreVersion } from '../../lib/store'
import { normalizeBills, normalizeSetup, normalizeTried, monthOf, type Bill, type Kind, type Month, type Setup } from './model'

const K = { setup: 'bom:save-setup:v1', bills: 'bom:save-bills:v1', tried: 'bom:save-tried:v1' }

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
    /* 저장 불가면 이번 실행에서만 유지 */
  }
  notifyChange()
}

export const nowMonth = (): Month => monthOf(todayStr())

export const loadSetup = (): Setup => normalizeSetup(read(K.setup), loadHome().dwelling, todayStr())
export const loadBills = (): Bill[] => normalizeBills(read(K.bills))
/** 「해 봄」 표시: 팁 id → 누른 달 */
export const loadTried = (): Record<string, Month> => normalizeTried(read(K.tried))

/** 쓴 기록이 하나라도 있나 */
export const hasBills = (): boolean => loadBills().length > 0

/** 항목 구성을 저장한다. 사는 집은 우리 집 값에도 같이 쓴다(다른 봄이 읽는다) */
export function saveSetup(s: Setup, dwelling: 'apt' | 'other' | null) {
  write(K.setup, s)
  const h = loadHome()
  if (h.dwelling !== dwelling) setHome({ ...normalizeHome(h), dwelling })
}

const sortBills = (l: Bill[]) => [...l].sort((a, b) => (a.month === b.month ? a.kind.localeCompare(b.kind) : a.month < b.month ? 1 : -1))

/** 같은 항목 · 달이 있으면 바꾸고, 없으면 더한다 */
export function upsertBill(b: Bill) {
  write(K.bills, sortBills([...loadBills().filter((x) => x.id !== b.id), b]))
}
/** 여러 달을 한 번에. drop 은 같이 지울 기록 id */
export function upsertMany(list: Bill[], drop: string[] = []) {
  const ids = new Set([...list.map((b) => b.id), ...drop])
  write(K.bills, sortBills([...loadBills().filter((x) => !ids.has(x.id)), ...list]))
}
export function removeBill(id: string) {
  write(K.bills, loadBills().filter((b) => b.id !== id))
}

export function setTried(tipId: string, month: Month | null) {
  const cur = loadTried()
  if (month) cur[tipId] = month
  else delete cur[tipId]
  write(K.tried, cur)
}

// ---- 보는 달 · 줄이기 화면 초점 (이 실행에서만) ----
let viewMonth: Month | null = null
let cutKind: Kind | null = null
export const getViewMonth = (): Month => viewMonth ?? nowMonth()
export function setViewMonth(m: Month | null) {
  viewMonth = m && m !== nowMonth() ? m : null
  notifyChange()
}
export const getCutKind = (): Kind | null => cutKind
export function setCutKind(k: Kind | null) {
  cutKind = k
}

export interface SaveState {
  setup: Setup
  bills: Bill[]
  tried: Record<string, Month>
  month: Month
  now: Month
}

/** 화면이 쓰는 값 한 묶음. 저장이 바뀌면 다시 읽는다 */
export function useSave(): SaveState {
  useStoreVersion()
  return { setup: loadSetup(), bills: loadBills(), tried: loadTried(), month: getViewMonth(), now: nowMonth() }
}

