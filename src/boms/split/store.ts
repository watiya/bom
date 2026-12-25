// 나누기 기기 저장 (BOM-IA 4-1). 키: bom:split-<이름>:v1. 쓰면 notifyChange() 로 화면과 메인이 다시 읽는다
import { todayStr } from '../../lib/services'
import { notifyChange } from '../../lib/store'
import {
  CATEGORIES, MAX_PEOPLE, balancesOf, carryOf, addMonth, emptyMonth, monthOf, resplit, sharesFor, spendFromFixed,
  type Fixed, type House, type MonthRec, type Person, type Sent, type Spend, type SpendMode,
} from './calc'

export const K = {
  house: 'bom:split-house:v1',
  spend: 'bom:split-spend:v1',
  fixed: 'bom:split-fixed:v1',
  month: 'bom:split-month:v1',
  me: 'bom:split-me:v1',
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
    /* 저장 불가면 이번 실행에서만 유지 */
  }
  notifyChange()
}

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const int = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : d)
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const numMap = (v: unknown): Record<string, number> => Object.fromEntries(Object.entries(obj(v)).filter(([, n]) => typeof n === 'number' && Number.isFinite(n)).map(([k, n]) => [k, Math.round(n as number)]))

export function normalizeMode(v: unknown): SpendMode {
  const r = obj(v)
  switch (r.kind) {
    case 'equal':
    case 'ratio':
      return { kind: r.kind }
    case 'direct':
      return { kind: 'direct', amounts: numMap(r.amounts) }
    case 'one':
      return { kind: 'one', id: str(r.id) }
    case 'exclude':
      return { kind: 'exclude', ids: Array.isArray(r.ids) ? r.ids.filter((x): x is string => typeof x === 'string') : [] }
    default:
      return { kind: 'default' }
  }
}

/** 숨긴 사람까지 합쳐 적어 둘 수 있는 사람 수. 넘으면 읽을 때 잘리므로 화면에서도 여기까지만 더한다 */
export const MAX_ALL = MAX_PEOPLE + 4

export function normalizeHouse(raw: unknown): House | null {
  const r = obj(raw)
  if (!Array.isArray(r.people)) return null
  const seen = new Set<string>()
  const people: Person[] = []
  for (const p of r.people) {
    const o = obj(p)
    const id = str(o.id)
    const name = str(o.name).trim()
    if (!id || !name || seen.has(id) || people.length >= MAX_ALL) continue
    seen.add(id)
    people.push({ id, name, ...(o.hidden === true ? { hidden: true } : {}), ...(str(o.memo) ? { memo: str(o.memo) } : {}) })
  }
  if (!people.length) return null
  return { people, mode: r.mode === 'ratio' ? 'ratio' : 'equal', ratio: numMap(r.ratio), created: str(r.created) }
}

const CAT = new Set<string>(CATEGORIES)

export function normalizeSpends(raw: unknown): Spend[] {
  if (!Array.isArray(raw)) return []
  const out: Spend[] = []
  for (const x of raw) {
    const o = obj(x)
    const id = str(o.id)
    const date = str(o.date)
    const amount = int(o.amount, -1)
    if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(date) || amount < 0 || !str(o.payer)) continue
    const origin = ['직접', '고정비', '장보기', '아끼기'].includes(str(o.origin)) ? (str(o.origin) as Spend['origin']) : '직접'
    out.push({
      id, month: monthOf(date), date, what: str(o.what), category: CAT.has(str(o.category)) ? (str(o.category) as Spend['category']) : '그 밖',
      amount, payer: str(o.payer), mode: normalizeMode(o.mode), shares: numMap(o.shares), ...(str(o.fixedId) ? { fixedId: str(o.fixedId) } : {}), origin, at: str(o.at), ...(str(o.edited) ? { edited: str(o.edited) } : {}),
    })
  }
  return out
}

export function normalizeFixed(raw: unknown): Fixed[] {
  if (!Array.isArray(raw)) return []
  const out: Fixed[] = []
  for (const x of raw) {
    const o = obj(x)
    const id = str(o.id)
    const name = str(o.name).trim()
    if (!id || !name || !str(o.payer)) continue
    const pair = ['mgmt', 'elec', 'gas', 'water'].includes(str(o.pair)) ? (str(o.pair) as Fixed['pair']) : undefined
    out.push({
      id, name, amountMode: o.amountMode === 'var' ? 'var' : 'same', amount: Math.max(0, int(o.amount)), payer: str(o.payer), day: Math.min(31, Math.max(0, int(o.day, 1))),
      mode: normalizeMode(o.mode), start: /^\d{4}-\d{2}$/.test(str(o.start)) ? str(o.start) : monthOf(todayStr()), ...(/^\d{4}-\d{2}$/.test(str(o.end)) ? { end: str(o.end) } : {}), ...(pair ? { pair } : {}),
    })
  }
  return out
}

export function normalizeMonths(raw: unknown): Record<string, MonthRec> {
  const out: Record<string, MonthRec> = {}
  for (const [m, v] of Object.entries(obj(raw))) {
    if (!/^\d{4}-\d{2}$/.test(m)) continue
    const o = obj(v)
    const sent: Sent[] = (Array.isArray(o.sent) ? o.sent : []).flatMap((s) => {
      const q = obj(s)
      return str(q.from) && str(q.to) && int(q.amount) > 0 ? [{ from: str(q.from), to: str(q.to), amount: int(q.amount), at: str(q.at) }] : []
    })
    out[m] = {
      inserted: Array.isArray(o.inserted) ? o.inserted.filter((x): x is string => typeof x === 'string') : [],
      sent,
      ...(str(o.closedAt) ? { closedAt: str(o.closedAt) } : {}),
      ...(Object.keys(obj(o.carry)).length ? { carry: numMap(o.carry) } : {}),
    }
  }
  return out
}

export const loadHouse = (): House | null => normalizeHouse(read(K.house))
export const saveHouse = (h: House) => write(K.house, h)
export const loadSpends = (): Spend[] => normalizeSpends(read(K.spend))
export const saveSpends = (l: Spend[]) => write(K.spend, l)
export const loadFixed = (): Fixed[] => normalizeFixed(read(K.fixed))
export const saveFixed = (l: Fixed[]) => write(K.fixed, l)
export const loadMonths = (): Record<string, MonthRec> => normalizeMonths(read(K.month))
export const saveMonths = (m: Record<string, MonthRec>) => write(K.month, m)
export const loadMe = (): string => str(read(K.me))
export const saveMe = (name: string) => write(K.me, name)

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
export const personId = (people: Person[]) => {
  let n = people.length + 1
  while (people.some((p) => p.id === `p${n}`)) n++
  return `p${n}`
}

// ---------- 보는 달 (화면 사이에서 이어짐, 저장하지 않음) ----------

let viewMonth = ''
export const getViewMonth = () => viewMonth || monthOf(todayStr())
export const setViewMonth = (m: string) => {
  viewMonth = m
  notifyChange()
}

// ---------- 한 달 모아 보기 ----------

export interface MonthView {
  month: string
  rec: MonthRec
  closed: boolean
  spends: Spend[]
}

export function monthView(month: string, spends = loadSpends(), months = loadMonths()): MonthView {
  const rec = months[month] ?? emptyMonth()
  return { month, rec, closed: !!rec.closedAt, spends: spends.filter((s) => s.month === month).sort((a, b) => (a.date === b.date ? (a.at < b.at ? 1 : -1) : a.date < b.date ? 1 : -1)) }
}

export const monthBalances = (v: MonthView) => balancesOf(v.spends, v.rec.carry)

// ---------- 쓰기 ----------

export function putSpend(s: Spend) {
  const all = loadSpends()
  const i = all.findIndex((x) => x.id === s.id)
  saveSpends(i >= 0 ? all.map((x) => (x.id === s.id ? s : x)) : [...all, s])
}

export function removeSpend(id: string) {
  const all = loadSpends()
  const s = all.find((x) => x.id === id)
  saveSpends(all.filter((x) => x.id !== id))
  // 고정비로 들어간 줄을 지우면 그 달 「넣음」도 풀어 다시 넣을 수 있게 한다
  if (s?.fixedId) {
    const ms = loadMonths()
    const rec = ms[s.month]
    if (rec) saveMonths({ ...ms, [s.month]: { ...rec, inserted: rec.inserted.filter((x) => x !== s.fixedId) } })
  }
}

/** 고정비를 그 달 쓴 돈으로 넣는다 */
export function insertFixed(f: Fixed, month: string, amount: number, house: House, over?: { date?: string; payer?: string }) {
  // 같은 달에 두 번 들어가지 않게
  if (loadMonths()[month]?.inserted.includes(f.id)) return
  const sp = spendFromFixed({ ...f, payer: over?.payer ?? f.payer }, month, amount, house, newId(), todayStr())
  if (over?.date) sp.date = over.date
  saveSpends([...loadSpends(), sp])
  const ms = loadMonths()
  const rec = ms[month] ?? emptyMonth()
  saveMonths({ ...ms, [month]: { ...rec, inserted: [...rec.inserted.filter((x) => x !== f.id), f.id] } })
  // 다름 고정비는 마지막 금액을 안내로 남긴다
  if (f.amountMode === 'var' && f.amount !== amount) saveFixed(loadFixed().map((x) => (x.id === f.id ? { ...x, amount } : x)))
}

export function markSent(month: string, from: string, to: string, amount: number) {
  const ms = loadMonths()
  const rec = ms[month] ?? emptyMonth()
  saveMonths({ ...ms, [month]: { ...rec, sent: [...rec.sent, { from, to, amount, at: new Date().toISOString() }] } })
}

export function unmarkSent(month: string, from: string, to: string, amount: number) {
  const ms = loadMonths()
  const rec = ms[month]
  if (!rec) return
  const i = rec.sent.findIndex((s) => s.from === from && s.to === to && s.amount === amount)
  if (i < 0) return
  saveMonths({ ...ms, [month]: { ...rec, sent: rec.sent.filter((_, k) => k !== i) } })
}

type Months = Record<string, MonthRec>

/** 그 달 이월을 갈아 끼운다(남은 돈이 없으면 이월 자리를 지운다) */
function withCarry(ms: Months, month: string, carry: Record<string, number>): Months {
  const { carry: old, ...rest } = ms[month] ?? emptyMonth()
  if (!old && !Object.keys(carry).length) return ms
  return { ...ms, [month]: Object.keys(carry).length ? { ...rest, carry } : rest }
}

/** month 부터 마감이 이어진 달을 따라가며 다음 달 이월을 다시 셈한다. 가운데 달을 풀었다 닫아도 뒤 달 이월이 옛값으로 남지 않는다 */
function carryOn(ms: Months, month: string): Months {
  const spends = loadSpends()
  let out = ms
  for (let m = month; out[m]?.closedAt; m = addMonth(m, 1)) {
    const v = monthView(m, spends, out)
    out = withCarry(out, addMonth(m, 1), carryOf(monthBalances(v), v.rec.sent))
  }
  return out
}

/** 마감: 안 보낸 돈은 다음 달 첫 잔액으로 넘긴다 */
export function closeMonth(month: string) {
  const ms = loadMonths()
  saveMonths(carryOn({ ...ms, [month]: { ...(ms[month] ?? emptyMonth()), closedAt: todayStr() } }, month))
}

/** 마감 풀기: 보냄 표시는 그대로, 다음 달로 넘긴 돈은 거둔다 */
export function reopenMonth(month: string) {
  const ms = loadMonths()
  const rec = ms[month]
  if (!rec) return
  const { closedAt: _c, ...rest } = rec
  void _c
  const next = addMonth(month, 1)
  saveMonths(carryOn(withCarry({ ...ms, [month]: rest }, next, {}), next))
}

/** 이 사람이 남긴 기록이 있나. 있으면 지우지 않고 숨기기만 한다 */
export function personUsed(id: string): boolean {
  const inMode = (m: SpendMode) => (m.kind === 'one' && m.id === id) || (m.kind === 'exclude' && m.ids.includes(id)) || (m.kind === 'direct' && !!m.amounts[id])
  return (
    loadSpends().some((s) => s.payer === id || id in s.shares || inMode(s.mode)) ||
    loadFixed().some((f) => f.payer === id || inMode(f.mode)) ||
    Object.values(loadMonths()).some((r) => id in (r.carry ?? {}) || r.sent.some((t) => t.from === id || t.to === id))
  )
}

/** 사람 몫을 바꾸는 쓴 돈 저장(몫을 새로 계산해 붙인다). 고치는 중이면 prev 로 그때 나눈 사람을 지킨다 */
export function buildSpend(base: Omit<Spend, 'shares' | 'month'>, house: House, prev?: Spend): Spend {
  return { ...base, month: monthOf(base.date), shares: prev ? resplit(base, prev, house) : sharesFor(base.amount, base.payer, base.mode, house) }
}
