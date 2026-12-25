// 고친 기록 저장 · 계산 (`bom:fix-log:v1`). 사진은 photos.ts (기기 안 IndexedDB)
export const LOG_KEY = 'bom:fix-log:v1'

export type Method = 'self' | 'pro'
export type Payer = 'me' | 'landlord' | 'split'

export const METHOD_LABEL: Record<Method, string> = { self: '직접 고침', pro: '업체 부름' }
export const PAYER_LABEL: Record<Payer, string> = { me: '나', landlord: '집주인', split: '나눔' }

export interface LogEntry {
  id: string
  date: string // YYYY-MM-DD
  symptomId?: string
  title: string
  method: Method
  cost: number // 원
  payer: Payer
  vendor: string
  phone: string
  memo: string
  hasPhoto: boolean
}

export type LogInput = Omit<LogEntry, 'id'>

export function newId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

export function sortLog(list: LogEntry[]): LogEntry[] {
  return [...list].sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1))
}

export function addEntry(list: LogEntry[], input: LogInput, id = newId()): LogEntry[] {
  return sortLog([...list, { ...input, id }])
}

export function updateEntry(list: LogEntry[], id: string, input: LogInput): LogEntry[] {
  return sortLog(list.map((e) => (e.id === id ? { ...input, id } : e)))
}

export function removeEntry(list: LogEntry[], id: string): LogEntry[] {
  return list.filter((e) => e.id !== id)
}

/** 한 해 수리비를 낸 사람별로. 나눔은 내 몫을 알 수 없어 따로 둔다 */
export function yearSummary(list: LogEntry[], year: number): Record<Payer, number> & { count: number } {
  const all = list.filter((e) => e.date.startsWith(`${year}-`))
  const by = (p: Payer) => all.reduce((s, e) => s + (e.payer === p ? e.cost || 0 : 0), 0)
  return { me: by('me'), landlord: by('landlord'), split: by('split'), count: all.length }
}

const METHODS = Object.keys(METHOD_LABEL)
const PAYERS = Object.keys(PAYER_LABEL)

function isEntry(v: unknown): v is LogEntry {
  const e = v as LogEntry
  return !!e && typeof e.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(String(e.date)) && typeof e.title === 'string' && typeof e.cost === 'number'
}

/** 빠진 칸은 기본값으로 채운다 */
function fill(e: LogEntry): LogEntry {
  const s = (v: unknown) => (typeof v === 'string' ? v : '')
  return {
    id: e.id,
    date: e.date,
    symptomId: typeof e.symptomId === 'string' ? e.symptomId : undefined,
    title: e.title,
    method: METHODS.includes(e.method) ? e.method : 'self',
    cost: Number.isFinite(e.cost) && e.cost > 0 ? Math.round(e.cost) : 0,
    payer: PAYERS.includes(e.payer) ? e.payer : 'me',
    vendor: s(e.vendor),
    phone: s(e.phone),
    memo: s(e.memo),
    hasPhoto: e.hasPhoto === true,
  }
}

type Reader = Pick<Storage, 'getItem'>
type Writer = Pick<Storage, 'setItem'>

export function loadLog(store: Reader = localStorage): LogEntry[] {
  try {
    const raw = store.getItem(LOG_KEY)
    if (!raw) return []
    const data = JSON.parse(raw)
    return Array.isArray(data) ? sortLog(data.filter(isEntry).map(fill)) : []
  } catch {
    return []
  }
}

export function saveLog(list: LogEntry[], store: Writer = localStorage) {
  try {
    store.setItem(LOG_KEY, JSON.stringify(list))
  } catch {
    /* 저장 불가면 이번 실행에서만 유지 */
  }
}

// 엑셀에서 한글이 깨지지 않게 BOM. 수식으로 읽히는 첫 글자는 작은따옴표로 막음
function cell(v: string | number): string {
  let s = String(v)
  if (/^[=+\-@]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(list: LogEntry[]): string {
  const head = ['날짜', '증상', '방법', '비용(원)', '낸 사람', '업체', '전화', '메모']
  const rows = sortLog(list).map((e) => [e.date, e.title, METHOD_LABEL[e.method], e.cost, PAYER_LABEL[e.payer], e.vendor, e.phone, e.memo])
  return '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

/** `?new=<증상id>` 에서 증상 id 꺼내기 */
export function parseNewParam(search: string): string | null {
  const v = new URLSearchParams(search).get('new')
  return v || null
}
