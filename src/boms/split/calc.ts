// 나누기 계산: 몫 나누기 · 가장 적은 송금 · 한 사람에게 모으기 · 차액 줄 · 이월 · 고정비 넣기. 화면 없이 순수 함수만 (테스트: calc.test.ts)

export const MAX_PEOPLE = 5
export const MIN_PEOPLE = 2

export interface Person {
  id: string
  name: string
  hidden?: boolean
  /** 받을 계좌 메모. 이 기기에만, 링크에는 담지 않는다 */
  memo?: string
}

export type DefaultMode = 'equal' | 'ratio'
export interface House {
  people: Person[]
  mode: DefaultMode
  /** 사람 id → 몫 비율(양의 정수). 비율일 때만 쓴다 */
  ratio: Record<string, number>
  created: string
}

export type SpendMode =
  | { kind: 'default' }
  | { kind: 'equal' }
  | { kind: 'ratio' }
  | { kind: 'direct'; amounts: Record<string, number> }
  | { kind: 'one'; id: string }
  | { kind: 'exclude'; ids: string[] }

export type Category = '장보기' | '생필품' | '배달' | '공과금' | '그 밖'
export const CATEGORIES: Category[] = ['장보기', '생필품', '배달', '공과금', '그 밖']
export type Origin = '직접' | '고정비' | '장보기' | '아끼기'

export interface Spend {
  id: string
  /** YYYY-MM */
  month: string
  /** YYYY-MM-DD */
  date: string
  what: string
  category: Category
  /** 원, 정수 */
  amount: number
  payer: string
  mode: SpendMode
  /** 저장할 때 계산해 둔 사람별 몫(합 = amount) */
  shares: Record<string, number>
  fixedId?: string
  origin: Origin
  at: string
  edited?: string
}

export type AmountMode = 'same' | 'var'
export type SaveKind = 'mgmt' | 'elec' | 'gas' | 'water'

export interface Fixed {
  id: string
  name: string
  amountMode: AmountMode
  /** 같음일 때 매달 금액, 다름일 때는 마지막으로 넣은 금액(안내용) 0 이면 없음 */
  amount: number
  payer: string
  /** 나가는 날 1~31. 0 = 말일 */
  day: number
  mode: SpendMode
  /** 시작 달 YYYY-MM */
  start: string
  /** 그만 낸 달(이 달부터 넣지 않음). 없으면 계속 */
  end?: string
  pair?: SaveKind
}

export interface Sent {
  from: string
  to: string
  amount: number
  at: string
}

export interface MonthRec {
  /** 넣은 고정비 id */
  inserted: string[]
  sent: Sent[]
  closedAt?: string
  /** 지난달에서 넘어온 남은 돈(사람 id → 원, 받을 돈 +, 보낼 돈 -) */
  carry?: Record<string, number>
}

export const emptyMonth = (): MonthRec => ({ inserted: [], sent: [] })

// ---------- 달 · 날짜 ----------

export const monthOf = (date: string) => date.slice(0, 7)

export function addMonth(m: string, d: number): string {
  const [y, mo] = m.split('-').map(Number)
  const t = y * 12 + (mo - 1) + d
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}

export function lastDay(m: string): number {
  const [y, mo] = m.split('-').map(Number)
  return new Date(y, mo, 0).getDate()
}

/** 고정비가 나가는 날(그 달에 없는 날이면 말일) */
export function dueDate(f: Pick<Fixed, 'day'>, m: string): string {
  const last = lastDay(m)
  const d = f.day <= 0 ? last : Math.min(f.day, last)
  return `${m}-${String(d).padStart(2, '0')}`
}

export const monthNum = (m: string) => Number(m.slice(5, 7))

// ---------- 몫 ----------

export const activePeople = (h: House): Person[] => h.people.filter((p) => !p.hidden)

/** 몫 비율이 쓸 만한가: 사람마다 1 이상 정수 */
export function ratioWeights(h: House): Record<string, number> {
  const w: Record<string, number> = {}
  for (const p of activePeople(h)) {
    const r = h.ratio[p.id]
    w[p.id] = Number.isFinite(r) && r > 0 ? Math.floor(r) : 1
  }
  return w
}

export function ratioTotal(h: House): number {
  return Object.values(ratioWeights(h)).reduce((a, b) => a + b, 0)
}

function weightsFor(mode: SpendMode, h: House): Record<string, number> {
  const act = activePeople(h)
  const equal = () => Object.fromEntries(act.map((p) => [p.id, 1]))
  switch (mode.kind) {
    case 'default':
      return h.mode === 'ratio' ? ratioWeights(h) : equal()
    case 'equal':
      return equal()
    case 'ratio':
      return ratioWeights(h)
    case 'one':
      return { [mode.id]: 1 }
    case 'exclude': {
      const rest = act.filter((p) => !mode.ids.includes(p.id))
      return Object.fromEntries((rest.length ? rest : act).map((p) => [p.id, 1]))
    }
    case 'direct':
      return {}
  }
}

/** 직접 금액에서 남는 돈(+) 또는 넘는 돈(-). 0 이어야 저장할 수 있다 */
export function directRest(amount: number, amounts: Record<string, number>): number {
  return amount - Object.values(amounts).reduce((a, b) => a + (b || 0), 0)
}

/**
 * 사람별 몫. 원 단위 나머지는 낸 사람 몫에 붙인다(끝수는 낸 사람 몫에, 결정 6).
 * 낸 사람이 나누는 사람이 아니면 가장 앞(몫이 큰) 사람에게 붙인다.
 */
export function sharesFor(amount: number, payer: string, mode: SpendMode, h: House): Record<string, number> {
  if (mode.kind === 'direct') return { ...mode.amounts }
  const w = weightsFor(mode, h)
  const ids = Object.keys(w)
  const total = ids.reduce((a, id) => a + w[id], 0)
  if (!ids.length || total <= 0 || amount <= 0) return Object.fromEntries(ids.map((id) => [id, 0]))
  const out: Record<string, number> = {}
  let used = 0
  for (const id of ids) {
    out[id] = Math.floor((amount * w[id]) / total)
    used += out[id]
  }
  const rest = amount - used
  if (rest > 0) {
    const to = ids.includes(payer) ? payer : ids.reduce((a, b) => (w[b] > w[a] ? b : a), ids[0])
    out[to] += rest
  }
  return out
}

const participants = (s: Pick<Spend, 'shares' | 'mode'>): string[] => [...Object.keys(s.shares), ...(s.mode.kind === 'exclude' ? s.mode.ids : [])]
const only = (h: House, keep: (p: Person) => boolean): House => ({ ...h, people: h.people.map(({ hidden: _h, ...p }) => (void _h, keep(p) ? p : { ...p, hidden: true })) })

/** 이미 적은 돈을 고칠 때 고를 수 있는 사람: 지금 사람 + 그때 나눈 사람 · 낸 사람(나중에 숨겼어도) */
export function editHouse(h: House, prev: Spend): House {
  const was = new Set([...participants(prev), prev.payer])
  const act = new Set(activePeople(h).map((p) => p.id))
  return only(h, (p) => act.has(p.id) || was.has(p.id))
}

/**
 * 저장된 몫에서 그때의 비율을 되찾는다. 원 단위 나머지까지 똑같이 나오는 가장 작은 정수 비율을 쓰고,
 * 없으면(옛 기록을 손본 경우 등) 저장된 몫 자체를 비율로 쓴다.
 */
function pastRatio(prev: Spend, h: House): Record<string, number> {
  const ids = Object.keys(prev.shares)
  for (let t = ids.length; t <= 300; t++) {
    const w = Object.fromEntries(ids.map((id) => [id, Math.round((prev.shares[id] * t) / prev.amount)]))
    if (ids.some((id) => w[id] < 1)) continue
    const s = sharesFor(prev.amount, prev.payer, { kind: 'ratio' }, { ...h, ratio: w })
    if (ids.every((id) => s[id] === prev.shares[id])) return w
  }
  return prev.shares
}

/** 집 설정을 따르는 돈(기본 · 비율)인데 적은 뒤에 집의 비율이 바뀌었나 */
export function ratioMoved(prev: Spend, h: House): boolean {
  if (prev.mode.kind !== 'default' && prev.mode.kind !== 'ratio') return false
  const was = new Set(participants(prev))
  const now = sharesFor(prev.amount, prev.payer, prev.mode, only(h, (p) => was.has(p.id)))
  return Object.keys(prev.shares).some((id) => now[id] !== prev.shares[id])
}

/**
 * 이미 적은 돈을 고칠 때의 몫. 돈에 관한 값이 그대로면 저장해 둔 몫을 그대로 쓴다.
 * 나누는 법이 그대로면 그때 나눈 사람끼리 다시 나눈다(나중에 숨긴 사람 몫이 사라지거나 나중에 온 사람이 끼어들지 않게).
 * 집의 비율을 그 뒤에 바꿨어도 그때 비율로 나눈다.
 */
export function resplit(next: Pick<Spend, 'amount' | 'payer' | 'mode'>, prev: Spend, h: House): Record<string, number> {
  const sameMode = JSON.stringify(next.mode) === JSON.stringify(prev.mode)
  if (sameMode && next.amount === prev.amount && next.payer === prev.payer) return { ...prev.shares }
  const kept = next.mode.kind === prev.mode.kind && prev.mode.kind !== 'one' && prev.mode.kind !== 'direct'
  const was = new Set(participants(prev))
  if (!kept) return sharesFor(next.amount, next.payer, next.mode, editHouse(h, prev))
  const then = only(h, (p) => was.has(p.id))
  if (ratioMoved(prev, h)) return sharesFor(next.amount, next.payer, { kind: 'ratio' }, { ...then, ratio: pastRatio(prev, then) })
  return sharesFor(next.amount, next.payer, next.mode, then)
}

/** 쓴 돈 한 건을 저장해도 되나: 금액이 양의 정수, 낸 사람이 있고, 직접 금액이면 합이 맞음 */
export function spendProblem(amount: number, payer: string, mode: SpendMode): string | null {
  if (!Number.isInteger(amount) || amount <= 0) return '금액 필요'
  if (!payer) return '낸 사람 필요'
  if (mode.kind === 'direct' && directRest(amount, mode.amounts) !== 0) return '합 불일치'
  if (mode.kind === 'one' && !mode.id) return '사람 필요'
  return null
}

// ---------- 잔액 ----------

export type Balances = Record<string, number>

/** 사람별 잔액 = 낸 돈 - 몫 (+ 지난달에서 넘어온 돈). 받을 돈 +, 보낼 돈 - */
export function balancesOf(spends: Spend[], carry?: Record<string, number>): Balances {
  const b: Balances = {}
  const add = (id: string, n: number) => void (b[id] = (b[id] ?? 0) + n)
  for (const s of spends) {
    add(s.payer, s.amount)
    for (const [id, n] of Object.entries(s.shares)) add(id, -n)
  }
  for (const [id, n] of Object.entries(carry ?? {})) add(id, n)
  return b
}

export interface PersonRow {
  id: string
  paid: number
  share: number
  carry: number
  diff: number
}

export function personRows(ids: string[], spends: Spend[], carry?: Record<string, number>): PersonRow[] {
  return ids.map((id) => {
    const paid = spends.reduce((a, s) => a + (s.payer === id ? s.amount : 0), 0)
    const share = spends.reduce((a, s) => a + (s.shares[id] ?? 0), 0)
    const c = carry?.[id] ?? 0
    return { id, paid, share, carry: c, diff: paid - share + c }
  })
}

/** 그 달 표에 나올 사람: 지금 사람 + 숨겼어도 그 달 기록(낸 돈 · 몫 · 이월 · 보냄)이 있는 사람 */
export function peopleInMonth(h: House, spends: Spend[], rec: Pick<MonthRec, 'carry' | 'sent'>): string[] {
  const has = (id: string) => spends.some((s) => s.payer === id || (s.shares[id] ?? 0) !== 0) || (rec.carry?.[id] ?? 0) !== 0 || rec.sent.some((t) => t.from === id || t.to === id)
  return h.people.filter((p) => !p.hidden || has(p.id)).map((p) => p.id)
}

// ---------- 송금 줄 ----------

export interface Transfer {
  from: string
  to: string
  amount: number
}

const cmpTransfer = (a: Transfer, b: Transfer) => b.amount - a.amount || (a.from < b.from ? -1 : a.from > b.from ? 1 : a.to < b.to ? -1 : 1)

/** 한 묶음(합 0, 더는 쪼갤 수 없음) 안에서 큰 금액끼리 먼저 짝지음 */
function pairGroup(group: { id: string; v: number }[]): Transfer[] {
  const rest = group.map((g) => ({ ...g }))
  const out: Transfer[] = []
  for (;;) {
    const pay = rest.filter((r) => r.v < 0).sort((a, b) => a.v - b.v || (a.id < b.id ? -1 : 1))[0]
    const get = rest.filter((r) => r.v > 0).sort((a, b) => b.v - a.v || (a.id < b.id ? -1 : 1))[0]
    if (!pay || !get) break
    const n = Math.min(-pay.v, get.v)
    out.push({ from: pay.id, to: get.id, amount: n })
    pay.v += n
    get.v -= n
  }
  return out
}

/**
 * 가장 적은 송금 횟수. 잔액이 0 이 아닌 사람 수 - (합이 0 인 서로소 부분집합을 가장 많이 나눈 수).
 * 사람은 많아야 5명이라 부분집합 32개를 전부 본다(정확한 답).
 */
export function minTransfers(bal: Balances): Transfer[] {
  const people = Object.entries(bal)
    .filter(([, v]) => v !== 0)
    .map(([id, v]) => ({ id, v }))
    .sort((a, b) => (a.id < b.id ? -1 : 1))
  const n = people.length
  if (n < 2) return []
  const full = (1 << n) - 1
  const sum = new Array<number>(full + 1).fill(0)
  for (let m = 1; m <= full; m++) {
    const low = 31 - Math.clz32(m & -m)
    sum[m] = sum[m & (m - 1)] + people[low].v
  }
  // dp[m] = m 을 한 사람씩 빼며 만든 순서에서 합이 0 이 된 접두 수의 최댓값
  const dp = new Array<number>(full + 1).fill(-1)
  const par = new Array<number>(full + 1).fill(0)
  dp[0] = 0
  for (let m = 1; m <= full; m++) {
    for (let i = 0; i < n; i++) {
      if (!(m & (1 << i))) continue
      const prev = m ^ (1 << i)
      const val = dp[prev] + (sum[m] === 0 ? 1 : 0)
      if (val > dp[m]) {
        dp[m] = val
        par[m] = i
      }
    }
  }
  // 되짚어 합이 0 인 접두마다 묶음을 끊는다
  const order: number[] = []
  for (let m = full; m; m ^= 1 << par[m]) order.push(par[m])
  order.reverse()
  const out: Transfer[] = []
  let cur: { id: string; v: number }[] = []
  let acc = 0
  for (const i of order) {
    cur.push(people[i])
    acc += people[i].v
    if (acc === 0) {
      out.push(...pairGroup(cur))
      cur = []
    }
  }
  return out.sort(cmpTransfer)
}

/** 한 사람에게 모으기: 모으는 사람은 받을 돈이 가장 큰 사람. 보낼 사람은 전부 그 사람에게, 나머지 받을 사람은 그 사람에게서 받음 */
export function collectTransfers(bal: Balances, collector?: string): Transfer[] {
  const list = Object.entries(bal).filter(([, v]) => v !== 0)
  if (list.length < 2) return []
  const top = collector && bal[collector] !== undefined ? collector : [...list].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0]
  const out: Transfer[] = []
  for (const [id, v] of list) {
    if (id === top) continue
    out.push(v < 0 ? { from: id, to: top, amount: -v } : { from: top, to: id, amount: v })
  }
  return out.sort(cmpTransfer)
}

export type PlanMode = 'min' | 'collect'
/** 두 방식의 송금 줄이 같은가(두 명이면 늘 같다). 같으면 고를 것이 없다 */
export const samePlans = (bal: Balances): boolean => JSON.stringify(minTransfers(bal)) === JSON.stringify(collectTransfers(bal))
export const planOf = (bal: Balances, mode: PlanMode): Transfer[] => (mode === 'collect' ? collectTransfers(bal) : minTransfers(bal))

/** 보냄 표시를 반영한 남은 잔액 */
export function remainingAfter(bal: Balances, sent: Pick<Sent, 'from' | 'to' | 'amount'>[]): Balances {
  const r: Balances = { ...bal }
  for (const s of sent) {
    r[s.from] = (r[s.from] ?? 0) + s.amount
    r[s.to] = (r[s.to] ?? 0) - s.amount
  }
  for (const k of Object.keys(r)) if (r[k] === 0) delete r[k]
  return r
}

export interface Line extends Transfer {
  sent: boolean
}

export interface Settlement {
  /** 지금 보여 줄 송금 줄(차액이 없을 때) */
  lines: Line[]
  /** 보낸 뒤 금액이 바뀌어 새로 만든 차액 줄 */
  diff: Transfer[]
  /** 차액이 있을 때 이미 보낸 줄 */
  sentLines: Line[]
  remaining: Balances
  /** 보낸 표시와 지금 계산이 어긋남 */
  changed: boolean
  /** 보낼 돈이 하나도 안 남고, 보낸 표시가 한 번 이상 있음 */
  done: boolean
  /** 아직 안 보낸 줄 수 */
  open: number
}

/**
 * 송금 줄 만들기. 보냄 표시가 지금 계산과 모두 맞으면 안 보낸 줄만 남기고,
 * 하나라도 어긋나면(보낸 뒤 쓴 돈이 바뀜) 보낸 줄은 그대로 두고 남은 잔액으로 차액 줄을 새로 만든다.
 */
export function settle(bal: Balances, sent: Sent[], mode: PlanMode = 'min'): Settlement {
  const remaining = remainingAfter(bal, sent)
  const rest = Object.keys(remaining).length === 0
  // 보낸 표시가 있으면 어느 방식으로 계산했는지 알 수 없으니 두 방식 중 맞는 쪽을 쓴다
  const tryPlan = (m: PlanMode) => {
    const plan = planOf(bal, m)
    const used = new Array<boolean>(plan.length).fill(false)
    let hit = 0
    for (const s of sent) {
      const i = plan.findIndex((p, k) => !used[k] && p.from === s.from && p.to === s.to && p.amount === s.amount)
      if (i >= 0) {
        used[i] = true
        hit++
      }
    }
    return { plan, used, hit }
  }
  const a = tryPlan(mode)
  const b = mode === 'min' ? tryPlan('collect') : tryPlan('min')
  const best = b.hit > a.hit ? b : a
  const matchedAll = best.hit === sent.length
  if (matchedAll) {
    const lines: Line[] = best.plan.map((p, k) => ({ ...p, sent: best.used[k] }))
    return { lines, diff: [], sentLines: [], remaining, changed: false, done: sent.length > 0 && rest, open: lines.filter((l) => !l.sent).length }
  }
  const sentLines: Line[] = sent.map((s) => ({ from: s.from, to: s.to, amount: s.amount, sent: true }))
  const diff = minTransfers(remaining)
  return { lines: [], diff, sentLines, remaining, changed: true, done: rest, open: diff.length }
}

/** 마감할 때 다음 달로 넘기는 돈 = 남은 잔액 */
export const carryOf = (bal: Balances, sent: Sent[]): Record<string, number> => remainingAfter(bal, sent)

// ---------- 고정비 ----------

export type FixedState = 'done' | 'need' | 'todo'

export function fixedActive(f: Fixed, m: string): boolean {
  return f.start <= m && (!f.end || m < f.end)
}

export function fixedState(f: Fixed, rec: MonthRec | undefined): FixedState {
  if (rec?.inserted.includes(f.id)) return 'done'
  return f.amountMode === 'var' ? 'need' : 'todo'
}

/** 고정비를 그대로 넣으면 안 되는 까닭. 숨긴 사람이 끼었거나 직접 금액 합이 어긋나면 먼저 고쳐야 한다 */
export function fixedProblem(f: Fixed, h: House): string | null {
  const act = new Set(activePeople(h).map((p) => p.id))
  if (!act.has(f.payer)) return '낸 사람 숨김'
  if (f.mode.kind === 'one' && !act.has(f.mode.id)) return '몫 낼 사람 숨김'
  if (f.mode.kind === 'direct') {
    if (Object.entries(f.mode.amounts).some(([id, n]) => n !== 0 && !act.has(id))) return '몫 낼 사람 숨김'
    if (f.amountMode === 'var' || directRest(f.amount, f.mode.amounts) !== 0) return '몫 합 안 맞음'
  }
  return null
}

/** 이번 달 아직 안 넣은 고정비 */
export const fixedPending = (list: Fixed[], m: string, rec: MonthRec | undefined): Fixed[] => list.filter((f) => fixedActive(f, m) && fixedState(f, rec) !== 'done')

/** 매달 합계(같은 금액인 것만) */
export const fixedMonthlySum = (list: Fixed[], m: string): number => list.filter((f) => fixedActive(f, m) && f.amountMode === 'same').reduce((a, f) => a + f.amount, 0)

export function spendFromFixed(f: Fixed, m: string, amount: number, h: House, id: string, at: string): Spend {
  return {
    id,
    month: m,
    date: dueDate(f, m),
    what: f.name,
    category: '공과금',
    amount,
    payer: f.payer,
    mode: f.mode,
    shares: sharesFor(amount, f.payer, f.mode, h),
    fixedId: f.id,
    origin: '고정비',
    at,
  }
}

// ---------- 합계 ----------

export interface Totals {
  fixed: number
  spent: number
  all: number
}

export function totalsOf(spends: Spend[]): Totals {
  const fixed = spends.filter((s) => s.fixedId).reduce((a, s) => a + s.amount, 0)
  const all = spends.reduce((a, s) => a + s.amount, 0)
  return { fixed, spent: all - fixed, all }
}

export const fmt = (n: number) => n.toLocaleString('en-US')
export const won = (n: number) => `${fmt(n)}원`
export const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '-' : '') + fmt(Math.abs(n))

/** 달 마지막 날까지 남은 날(오늘 = 0) */
export function daysToMonthEnd(today: string): number {
  const m = monthOf(today)
  return lastDay(m) - Number(today.slice(8, 10))
}
