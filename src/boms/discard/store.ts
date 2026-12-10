// 버리기 기기 저장 (BOM-IA 4-1). 키: bom:discard-<이름>:v1. 쓰면 notifyChange() 로 화면과 메인이 다시 읽는다
import { todayStr } from '../../lib/services'
import { loadHome } from '../../lib/home'
import { notifyChange } from '../../lib/store'
import { areaFromAddress, effectiveDue, lineValue, normalizeArea, normalizeDue, normalizeLines, normalizeRecent, pushRecent, summarize, type DueState, type Line, type StoredArea } from './logic'
import { feeLookup, type Area } from './adapter'

const K = { area: 'bom:discard-area:v1', list: 'bom:discard-list:v1', due: 'bom:discard-due:v1', recent: 'bom:discard-recent:v1' }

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

export const loadStoredArea = (): StoredArea | null => normalizeArea(read(K.area))
/** 고른 동네, 없으면 우리 집 주소의 시군구(처음 값) */
export function currentArea(): Area | null {
  return loadStoredArea() ?? areaFromAddress(loadHome().address)
}
export const homeArea = (): Area | null => areaFromAddress(loadHome().address)
export const saveArea = (a: Area, fromHome: boolean) => write(K.area, { ...a, at: todayStr(), fromHome })

export const loadLines = (): Line[] => normalizeLines(read(K.list))
export const saveLines = (l: Line[]) => write(K.list, l)
/** 줄 하나를 고쳐 쓴다 */
export function updateLine(id: string, patch: (l: Line) => Line) {
  const all = loadLines()
  saveLines(all.map((l) => (l.id === id ? patch(l) : l)))
}

export const loadDue = (): DueState => normalizeDue(read(K.due))
export const saveDue = (d: DueState) => write(K.due, d)
export const currentDue = () => effectiveDue(loadDue(), loadHome().moveDate)

export const loadRecent = (): string[] => normalizeRecent(read(K.recent))
export function touchRecent(id: string) {
  const cur = loadRecent()
  if (cur[0] === id) return
  write(K.recent, pushRecent(cur, id))
}

export const newId = () => Math.random().toString(36).slice(2, 10)

/** 지금 저장값으로 계산한 버릴 목록 (값은 열 때마다 표로 다시 계산한다) */
export function snapshot() {
  const area = currentArea()
  const lk = feeLookup(area)
  const table = lk.status === 'ok' ? lk.data : null
  const lines = loadLines()
  const vals = lines.map((l) => lineValue(l, area, table))
  return { area, lk, table, lines, vals, sum: summarize(lines, vals), due: currentDue() }
}
