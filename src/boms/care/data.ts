// 관리 저장(`bom:care-items:v1` · `bom:care-log:v1`)과 저장을 바꾸는 순수 함수들. 화면은 store.ts 의 훅만 부른다
import { LEADS, addDays, effectiveDue, type Cycle, type DateStr, type Item, type LogEntry, type Unit } from './model'
import { PRESETS, defaultLead, presetCycle, presetOf, type Preset } from './presets'

export const ITEMS_KEY = 'bom:care-items:v1'
export const LOG_KEY = 'bom:care-log:v1'

const str = (v: unknown) => (typeof v === 'string' ? v : '')
/** 달력에 있는 날만(2026-02-30 같은 값은 버림) */
export const isDate = (v: unknown): v is DateStr => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v
export const CYCLE_MAX = 999
export const NAME_MAX = 40
const UNITS: Unit[] = ['week', 'month', 'year']

export function normalizeCycle(raw: unknown): Cycle | null {
  const r = (raw ?? {}) as { n?: unknown; unit?: unknown }
  if (typeof r.n !== 'number' || !Number.isFinite(r.n) || r.n < 1 || r.n > CYCLE_MAX || !UNITS.includes(r.unit as Unit)) return null
  return { n: Math.floor(r.n), unit: r.unit as Unit }
}

export function normalizeItem(raw: unknown): Item | null {
  const r = (raw ?? {}) as Record<string, unknown>
  if (typeof r.id !== 'string' || !r.id || typeof r.name !== 'string' || !r.name) return null
  const u = (r.undo ?? null) as Record<string, unknown> | null
  const months = Array.isArray(r.months) ? r.months.filter((m): m is number => Number.isInteger(m) && m >= 1 && m <= 12) : []
  const it: Item = {
    version: 1,
    id: r.id,
    name: r.name,
    cycle: normalizeCycle(r.cycle),
    last: isDate(r.last) ? r.last : '',
    lead: LEADS.includes(r.lead as never) ? (r.lead as Item['lead']) : 0,
    hasPhoto: r.hasPhoto === true,
    on: r.on !== false,
  }
  if (typeof r.preset === 'string' && presetOf(r.preset)) it.preset = r.preset
  if (isDate(r.due)) it.due = r.due
  if (months.length) it.months = months
  if (Number.isInteger(r.baseMonth) && (r.baseMonth as number) >= 1 && (r.baseMonth as number) <= 12) it.baseMonth = r.baseMonth as number
  if (r.rental === true) it.rental = true
  if (str(r.maker)) it.maker = str(r.maker)
  if (str(r.model)) it.model = str(r.model)
  if (str(r.note)) it.note = str(r.note)
  if (isDate(r.snoozeUntil)) it.snoozeUntil = r.snoozeUntil
  if (u && isDate(u.date) && isDate(u.was) && typeof u.logId === 'string') {
    it.undo = { date: u.date, was: u.was, logId: u.logId, last: isDate(u.last) ? u.last : '', due: isDate(u.due) ? u.due : undefined, snoozeUntil: isDate(u.snoozeUntil) ? u.snoozeUntil : undefined }
  }
  return it
}

export const normalizeItems = (raw: unknown): Item[] => (Array.isArray(raw) ? raw.map(normalizeItem).filter((x): x is Item => !!x) : [])

export function normalizeLog(raw: unknown): LogEntry[] {
  if (!Array.isArray(raw)) return []
  const out: LogEntry[] = []
  for (const x of raw) {
    const r = (x ?? {}) as Record<string, unknown>
    if (typeof r.id !== 'string' || !isDate(r.date) || typeof r.itemId !== 'string') continue
    out.push({ id: r.id, date: r.date, itemId: r.itemId, title: str(r.title), method: r.method === 'pro' ? 'pro' : 'self', cost: typeof r.cost === 'number' && r.cost > 0 ? Math.round(r.cost) : 0, vendor: str(r.vendor), memo: str(r.memo) })
  }
  return out
}

type Rd = Pick<Storage, 'getItem'>
type Wr = Pick<Storage, 'setItem'>

function read(key: string, storage: Rd): unknown {
  try {
    const t = storage.getItem(key)
    return t ? JSON.parse(t) : null
  } catch {
    return null
  }
}
function write(key: string, v: unknown, storage: Wr) {
  try {
    storage.setItem(key, JSON.stringify(v))
  } catch {
    /* 저장 불가면 이번 실행에서만 유지 */
  }
}

export const loadItems = (s: Rd = localStorage): Item[] => normalizeItems(read(ITEMS_KEY, s))
export const saveItems = (v: Item[], s: Wr = localStorage) => write(ITEMS_KEY, v, s)
export const loadLog = (s: Rd = localStorage): LogEntry[] => normalizeLog(read(LOG_KEY, s))
export const saveLog = (v: LogEntry[], s: Wr = localStorage) => write(LOG_KEY, v, s)

let seq = 0
export const newId = () => `${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

// ---- 물건 만들기 ----

export interface PickInput {
  presetId: string
  /** 도시가스 「난방도 가스로」 */
  heat?: boolean
  /** 추가하면서 넣은 마지막으로 한 날. 없거나 앞날이면 「모르면 오늘부터」 를 따름 */
  last?: DateStr
}

/** 기본 목록에서 고른 것들을 더한다. knowsLast = false(「모르면 오늘부터」 끔)면 마지막 날을 모름으로 두어 오늘 바로 챙기게 한다 */
export function addPicks(items: Item[], picks: PickInput[], today: DateStr, startToday: boolean, mk: () => string = newId): Item[] {
  const out = [...items]
  for (const pk of picks) {
    const p = presetOf(pk.presetId)
    if (!p || out.some((i) => i.preset === p.id)) continue
    const it = fromPreset(p, pk.heat, today, startToday, mk())
    out.push(pk.last && isDate(pk.last) && pk.last <= today ? { ...it, last: pk.last } : it)
  }
  return out
}

export function fromPreset(p: Preset, heat: boolean | undefined, today: DateStr, startToday: boolean, id: string): Item {
  const key = p.id === 'citygas' ? (heat === false ? 'cook' : 'heat') : p.def
  const it: Item = { version: 1, id, preset: p.id, name: p.name, cycle: presetCycle(p, key), last: startToday ? today : '', lead: defaultLead(p.kind), hasPhoto: false, on: true }
  if (p.makers) it.maker = p.def
  if (p.months) it.months = [...p.months]
  if (p.baseMonth) it.baseMonth = p.baseMonth
  return it
}

export interface CustomInput {
  name: string
  cycle: Cycle | null
  /** 주기가 있으면 마지막으로 한 날(없으면 오늘부터), 없으면 한 번짜리 날짜 */
  date: DateStr
  lead: Item['lead']
}

export function addCustom(items: Item[], c: CustomInput, today: DateStr, id: string = newId()): Item[] {
  const name = c.name.trim()
  if (!name) return items
  const it: Item = { version: 1, id, name, cycle: c.cycle, last: c.cycle ? c.date || today : '', lead: c.lead, hasPhoto: false, on: true }
  if (!c.cycle) it.due = c.date || today
  return [...items, it]
}

// ---- 했음 · 되돌림 · 미루기 ----

export interface DoneInput {
  date: DateStr
  method: 'self' | 'pro'
  cost: number
  vendor: string
  memo: string
}

/** 「했음」: 마지막으로 한 날을 바꾸고(다음 때 = 이 날짜 + 주기), 지난 기록에 한 줄. 한 번짜리는 끝남 */
export function markDone(items: Item[], log: LogEntry[], id: string, d: DoneInput, today: DateStr, logId: string = newId()): { items: Item[]; log: LogEntry[] } {
  const it = items.find((x) => x.id === id)
  if (!it) return { items, log }
  const was = effectiveDue(it, today) ?? today
  const p = presetOf(it.preset)
  const title = it.rental ? '관리 기사 방문' : p ? p.doneTitle : it.name
  const entry: LogEntry = { id: logId, date: d.date, itemId: id, title, method: d.method, cost: Math.max(0, Math.round(d.cost || 0)), vendor: d.method === 'pro' ? d.vendor.trim() : '', memo: d.memo.trim() }
  const next: Item = { ...it, last: d.date, snoozeUntil: undefined, undo: { date: today, was, logId, last: it.last, due: it.due, snoozeUntil: it.snoozeUntil } }
  next.due = undefined
  return { items: items.map((x) => (x.id === id ? next : x)), log: [entry, ...log] }
}

/** 오늘 처리한 줄을 다시 눌러 되돌림. 오늘 한 처리만 되돌린다 */
export function undoDone(items: Item[], log: LogEntry[], id: string, today: DateStr): { items: Item[]; log: LogEntry[] } {
  const it = items.find((x) => x.id === id)
  const u = it?.undo
  if (!it || !u || u.date !== today) return { items, log }
  const back: Item = { ...it, last: u.last, due: u.due, snoozeUntil: u.snoozeUntil, undo: undefined }
  return { items: items.map((x) => (x.id === id ? back : x)), log: log.filter((l) => l.id !== u.logId) }
}

export const SNOOZE_DAYS = 7
export function snooze(items: Item[], id: string, today: DateStr): Item[] {
  return items.map((x) => (x.id === id ? { ...x, snoozeUntil: addDays(today, SNOOZE_DAYS) } : x))
}

export const patchItem = (items: Item[], id: string, patch: Partial<Item>): Item[] => items.map((x) => (x.id === id ? { ...x, ...patch } : x))

/** 물건을 지워도 그 물건의 지난 기록은 남긴다(비용 합계가 줄지 않게) */
export const removeItem = (items: Item[], id: string): Item[] => items.filter((x) => x.id !== id)

/** 기록 한 줄 지우기. 오늘 한 처리의 기록이면 되돌리기와 같다(다음 때도 돌아옴), 지난 기록이면 기록만 지운다 */
export function removeLog(items: Item[], log: LogEntry[], logId: string, today: DateStr): { items: Item[]; log: LogEntry[] } {
  const it = items.find((x) => x.undo?.logId === logId && x.undo.date === today)
  return it ? undoDone(items, log, it.id, today) : { items, log: log.filter((l) => l.id !== logId) }
}

/** 아직 안 넣은 기본 목록 */
export const hasPresetLeft = (items: Item[]): Preset[] => PRESETS.filter((p) => !items.some((i) => i.preset === p.id))
