// 내 목록: 담은 품목 · 마지막 산 날 · 다시 살 주기(없을 수 있음). 저장 키 bom:shop-list:v1 (BOM-IA 4절)
import { daysBetween, type DateStr } from '../../lib/services'

export interface ListItem {
  id: string
  /** 품목 id (catalog.ts) */
  categoryId: string
  name: string
  lastBought?: DateStr
  /** 다시 살 주기(주). 없으면 날짜를 세지 않는다 */
  cycleWeeks?: number
  /** 정한 주기가 되면 메인 오늘 줄과 장보기 블록에 표시 */
  onMain: boolean
}

export const LIST_KEY = 'bom:shop-list:v1'
export const LIST_MAX = 30
/** 주기 칩. 이 밖의 값은 「직접 입력」 */
export const CYCLE_CHIPS = [2, 4, 6, 8] as const
export const CYCLE_MAX = 52

type Store = Pick<Storage, 'getItem' | 'setItem'>

const defaultStore = (): Store | null => {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

const isDate = (v: unknown): v is DateStr => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isWeeks = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= CYCLE_MAX

export function loadList(store: Store | null = defaultStore()): ListItem[] {
  try {
    const raw = store?.getItem(LIST_KEY)
    const data: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(data)) return []
    return data
      .filter((x) => !!x && typeof x.id === 'string' && typeof x.categoryId === 'string' && typeof x.name === 'string')
      .map((x) => ({
        id: x.id,
        categoryId: x.categoryId,
        name: x.name,
        lastBought: isDate(x.lastBought) ? x.lastBought : undefined,
        cycleWeeks: isWeeks(x.cycleWeeks) ? x.cycleWeeks : undefined,
        onMain: x.onMain !== false,
      }))
  } catch {
    return []
  }
}

export function saveList(list: ListItem[], store: Store | null = defaultStore()): void {
  try {
    store?.setItem(LIST_KEY, JSON.stringify(list))
  } catch {
    // 저장 공간이 막혀 있으면 이번 화면에서만 유지
  }
}

/** 주기 입력값(주). 1 이상 52 이하의 정수만 */
export function parseWeeks(s: string): number | null {
  const t = s.trim()
  if (!/^\d+$/.test(t)) return null
  const n = Number(t)
  return isWeeks(n) ? n : null
}

/** 같은 품목이면 고치고, 없으면 맨 앞에 담는다 */
export function upsertItem(list: ListItem[], item: ListItem): ListItem[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? { ...x, ...item, lastBought: item.lastBought ?? x.lastBought } : x)) : [item, ...list].slice(0, LIST_MAX)
}

export const removeItem = (list: ListItem[], id: string) => list.filter((x) => x.id !== id)

export function addDays(d: DateStr, n: number): DateStr {
  const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n))
  const p = (v: number) => String(v).padStart(2, '0')
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`
}

/** 다시 살 날. 마지막 산 날이나 주기가 없으면 null */
export function nextDate(item: ListItem): DateStr | null {
  if (!item.lastBought || !item.cycleWeeks) return null
  return addDays(item.lastBought, item.cycleWeeks * 7)
}

/** 오늘 기준 남은 날(음수 = 지남). 날짜를 못 세면 null */
export function daysLeft(item: ListItem, today: DateStr): number | null {
  const n = nextDate(item)
  return n ? daysBetween(today, n) : null
}

/** 「샀음」: 마지막 산 날을 오늘로, 다음 날짜는 주기대로 다시 센다 */
export const markBought = (item: ListItem, today: DateStr): ListItem => ({ ...item, lastBought: today })

/** 메인 오늘 줄 재료: 메인에 표시를 켠 것 중 7일 안(지난 것 포함) */
export function rebuyDue(list: ListItem[], today: DateStr, windowDays = 7): { item: ListItem; due: number }[] {
  return list
    .filter((x) => x.onMain)
    .map((item) => ({ item, due: daysLeft(item, today) }))
    .filter((x): x is { item: ListItem; due: number } => x.due !== null && x.due <= windowDays)
    .sort((a, b) => a.due - b.due)
}

/** 「12월 3일」 */
export const dateLabel = (d: DateStr) => `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`
