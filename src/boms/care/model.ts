// 관리 봄의 모델과 계산. 화면 없이 순수 함수로만 둔다 (테스트: model.test.ts). BOM-IA 4-1 `bom:care-items:v1`
import { daysBetween, type DateStr } from '../../lib/services'
export type { DateStr }
import type { HomeData } from '../../lib/home'

export type Unit = 'week' | 'month' | 'year'
export interface Cycle {
  n: number
  unit: Unit
}
export type Lead = 0 | 3 | 7 | 14
export const LEADS: Lead[] = [0, 3, 7, 14]
export const LEAD_LABEL: Record<Lead, string> = { 0: '당일', 3: '3일 전', 7: '1주 전', 14: '2주 전' }
export const UNIT_LABEL: Record<Unit, string> = { week: '주', month: '개월', year: '년' }

export interface UndoMark {
  /** 처리한 날. 오늘이 아니면 되돌림 표시는 없는 것으로 본다 */
  date: DateStr
  /** 처리 전 마지막으로 한 날 · 한 번짜리 날짜 · 미루기 */
  last: DateStr
  due?: DateStr
  snoozeUntil?: DateStr
  /** 처리 전 다음 때(오늘 줄에 흐리게 남길 때 쓴다) */
  was: DateStr
  logId: string
}

export interface Item {
  version: 1
  id: string
  /** 기본 목록에서 왔으면 그 id, 직접 넣은 일은 없음 */
  preset?: string
  name: string
  /** null = 한 번짜리(due) 또는 주기 비어 있음 */
  cycle: Cycle | null
  /** 마지막으로 한 날. 빈 문자열 = 모름(오늘 바로 챙김) */
  last: DateStr
  /** 한 번짜리 날짜 */
  due?: DateStr
  lead: Lead
  /** 쓰는 철(1~12). 그 달이 아니면 다가오는 일에 안 보임 */
  months?: number[]
  /** 기준 달(보일러 10월). 다음 때를 이 달 1일에 가장 가까운 날로 맞춘다 */
  baseMonth?: number
  rental?: boolean
  maker?: string
  model?: string
  note?: string
  hasPhoto: boolean
  on: boolean
  snoozeUntil?: DateStr
  undo?: UndoMark
}

export interface LogEntry {
  id: string
  date: DateStr
  itemId: string
  title: string
  method: 'self' | 'pro'
  /** 원, 0 = 안 적음 */
  cost: number
  vendor: string
  memo: string
}

// ---- 날짜 ----

const p2 = (n: number) => String(n).padStart(2, '0')
const ymd = (y: number, m: number, d: number): DateStr => `${y}-${p2(m)}-${p2(d)}`
const parts = (d: DateStr) => ({ y: +d.slice(0, 4), m: +d.slice(5, 7), d: +d.slice(8, 10) })
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()

export function addDays(d: DateStr, n: number): DateStr {
  const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n))
  return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
}

/** 달 더하기. 31일에서 한 달 뒤가 없는 달이면 그 달 마지막 날로 */
export function addMonths(d: DateStr, n: number): DateStr {
  const { y, m, d: day } = parts(d)
  const t = y * 12 + (m - 1) + n
  const ny = Math.floor(t / 12)
  const nm = (t % 12) + 1
  return ymd(ny, nm, Math.min(day, lastDay(ny, nm)))
}

export function addCycle(d: DateStr, c: Cycle): DateStr {
  if (c.unit === 'week') return addDays(d, 7 * c.n)
  return addMonths(d, c.unit === 'month' ? c.n : 12 * c.n)
}

export const endOfMonth = (d: DateStr): DateStr => ymd(+d.slice(0, 4), +d.slice(5, 7), lastDay(+d.slice(0, 4), +d.slice(5, 7)))
export const monthOf = (d: DateStr) => +d.slice(5, 7)

/** 「12월 3일」, 올해가 아니면 「2027년 1월 3일」 */
export function fmtDate(d: DateStr, today: DateStr): string {
  const { y, m, d: day } = parts(d)
  return `${y === +today.slice(0, 4) ? '' : `${y}년 `}${m}월 ${day}일`
}

export function cycleLabel(c: Cycle | null): string {
  return c ? `${c.n}${UNIT_LABEL[c.unit]}마다` : '주기 없음'
}

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

// ---- 다음 때 ----

/** 기준 달 1일 중 d 에 가장 가까운 날(앞뒤 같으면 앞) */
export function nearestBase(d: DateStr, month: number): DateStr {
  const y = +d.slice(0, 4)
  let best = ymd(y, month, 1)
  for (const yy of [y - 1, y + 1]) {
    const c = ymd(yy, month, 1)
    if (Math.abs(daysBetween(d, c)) < Math.abs(daysBetween(d, best))) best = c
  }
  return best
}

/** 쓰는 철 밖이면 다음 철의 첫날로 */
export function intoSeason(d: DateStr, months: number[]): DateStr {
  if (!months.length || months.includes(monthOf(d))) return d
  const { y, m } = parts(d)
  for (let i = 1; i <= 12; i++) {
    const t = y * 12 + (m - 1) + i
    const nm = (t % 12) + 1
    if (months.includes(nm)) return ymd(Math.floor(t / 12), nm, 1)
  }
  return d
}

/** 미루기까지 반영하기 전의 다음 때. 주기도 날짜도 없으면 null */
export function nextDue(it: Item, today: DateStr): DateStr | null {
  if (!it.cycle) return it.due ?? null
  if (!it.last) return today
  let d = addCycle(it.last, it.cycle)
  if (it.baseMonth) d = nearestBase(d, it.baseMonth)
  if (it.months?.length) d = intoSeason(d, it.months)
  return d
}

/** 오늘 목록에 올릴 물건인가: 켜 둔 것, 다음 때가 있는 것, 미루기가 끝난 것, 쓰는 철인 것 */
export function isListed(it: Item, today: DateStr): boolean {
  if (!it.on || nextDue(it, today) === null) return false
  if (it.snoozeUntil && it.snoozeUntil > today) return false
  if (it.months?.length && !it.months.includes(monthOf(today))) return false
  return true
}

/** 미루기까지 반영한 다음 때 */
export function effectiveDue(it: Item, today: DateStr): DateStr | null {
  const d = nextDue(it, today)
  if (d === null) return null
  return it.snoozeUntil && it.snoozeUntil > d ? it.snoozeUntil : d
}

export type Bucket = 'late' | 'week' | 'month' | 'later'
export const BUCKET_LABEL: Record<Bucket, string> = { late: '늦음', week: '이번 주', month: '이번 달', later: '나중' }
export const BUCKET_ORDER: Bucket[] = ['late', 'week', 'month', 'later']

/** days = 오늘에서 다음 때까지 남은 날(음수 = 지남) */
export function bucketOf(days: number, date: DateStr, today: DateStr): Bucket {
  if (days < 0) return 'late'
  if (days <= 7) return 'week'
  return date <= endOfMonth(today) ? 'month' : 'later'
}

/** 「3일 지남」 · 「오늘」 · 「12일 남음」 · 6개월 넘으면 「n개월 남음」 */
export function leftLabel(days: number): string {
  if (days < 0) return `${-days}일 지남`
  if (days === 0) return '오늘'
  if (days >= 60) return `${Math.floor(days / 30)}개월 남음`
  return `${days}일 남음`
}

// ---- 계약 만기 줄 ----

export const LEASE_WINDOW = 7
export const LEASE_STEPS = [
  { key: 'lease6', months: 6 },
  { key: 'lease2', months: 2 },
] as const
export type LeaseKey = (typeof LEASE_STEPS)[number]['key']

export interface LeaseRow {
  key: LeaseKey
  title: string
  expiry: DateStr
  /** 알림이 시작되는 날 */
  alert: DateStr
  /** 알림 날까지 남은 날. 이미 지났어도(7일 안) 0 으로 둔다 */
  days: number
}

/** 만기일에서 알림 날을 셈한다 */
export const leaseAlerts = (expiry: DateStr) => LEASE_STEPS.map((s) => ({ key: s.key, title: `계약 만기 ${s.months}개월 전`, expiry, alert: addMonths(expiry, -s.months) }))

/** 우리 집 만기일에서 그때그때 셈한다(저장하지 않음). 자가이거나 만기일이 없거나 이미 지났으면 없음 */
export function leaseRows(home: Pick<HomeData, 'expiry' | 'contract'>, today: DateStr): LeaseRow[] {
  if (!home.expiry || home.contract === 'own' || home.expiry < today) return []
  const out: LeaseRow[] = []
  for (const a of leaseAlerts(home.expiry)) {
    const left = daysBetween(today, a.alert)
    if (left >= -LEASE_WINDOW) out.push({ ...a, days: Math.max(0, left) })
  }
  return out
}

// ---- 다가오는 일 줄 ----

export interface CareRow {
  key: string
  kind: 'item' | 'lease'
  itemId?: string
  title: string
  /** 줄에 붙는 이름표 (종류 · 우리 집) */
  tag: string
  date: DateStr
  days: number
  bucket: Bucket
  lead: number
  /** 오늘 처리한 줄(흐림 · 취소선) */
  done?: boolean
  /** 다음 때(처리한 줄에 보임) */
  next?: DateStr
}

export function buildRows(items: Item[], home: Pick<HomeData, 'expiry' | 'contract'>, today: DateStr, tagOf: (it: Item) => string): CareRow[] {
  const rows: CareRow[] = []
  for (const it of items) {
    const marked = it.undo && it.undo.date === today
    if (marked && it.on) {
      const days = daysBetween(today, it.undo!.was)
      rows.push({ key: it.id, kind: 'item', itemId: it.id, title: it.name, tag: tagOf(it), date: it.undo!.was, days, bucket: bucketOf(days, it.undo!.was, today), lead: it.lead, done: true, next: effectiveDue(it, today) ?? undefined })
      continue
    }
    if (!isListed(it, today)) continue
    const date = effectiveDue(it, today)!
    const days = daysBetween(today, date)
    rows.push({ key: it.id, kind: 'item', itemId: it.id, title: it.name, tag: tagOf(it), date, days, bucket: bucketOf(days, date, today), lead: it.lead })
  }
  for (const l of leaseRows(home, today)) rows.push({ key: l.key, kind: 'lease', title: l.title, tag: '우리 집', date: l.alert, days: l.days, bucket: bucketOf(l.days, l.alert, today), lead: LEASE_WINDOW })
  return rows.sort((a, b) => a.days - b.days || a.title.localeCompare(b.title, 'ko'))
}

export function groupRows(rows: CareRow[]): { bucket: Bucket; rows: CareRow[] }[] {
  return BUCKET_ORDER.map((bucket) => ({ bucket, rows: rows.filter((r) => r.bucket === bucket) })).filter((g) => g.rows.length)
}

/** 메인 블록 건수: 늦은 일 n · 다가오는 일 n(이번 주 + 이번 달). 오늘 처리한 줄은 세지 않는다 */
export function counts(rows: CareRow[]): { late: number; upcoming: number } {
  const live = rows.filter((r) => !r.done && r.kind === 'item')
  return { late: live.filter((r) => r.bucket === 'late').length, upcoming: live.filter((r) => r.bucket === 'week' || r.bucket === 'month').length }
}

/** 오늘 줄에 올릴 것: 늦은 일 전부, 아니면 미리 볼 때(lead) 안에 든 일. 처리한 줄은 뺀다 */
export function todayRows(rows: CareRow[]): CareRow[] {
  return rows.filter((r) => !r.done && r.days <= Math.min(r.lead, 7))
}
