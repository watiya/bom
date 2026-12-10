// 아끼기: 개체 모양 · 달 계산 · 저장값 읽기. 화면 없이 순수 함수로만 둔다 (테스트: calc.test.ts)

export type Kind = 'mgmt' | 'elec' | 'gas' | 'water'
/** 화면 어디서나 이 순서(관리비 · 전기 · 가스 · 수도) [옮김 아 12] */
export const KINDS: Kind[] = ['mgmt', 'elec', 'gas', 'water']
export const KIND_LABEL: Record<Kind, string> = { mgmt: '관리비', elec: '전기', gas: '가스', water: '수도' }
export const isKind = (v: unknown): v is Kind => typeof v === 'string' && (KINDS as string[]).includes(v)

export type Unit = 'kWh' | '㎥' | 'MJ'
/** 항목마다 고를 수 있는 사용량 단위. 관리비는 사용량 칸이 없다 */
export const UNITS: Record<Kind, Unit[]> = { mgmt: [], elec: ['kWh'], gas: ['㎥', 'MJ'], water: ['㎥'] }

/** 달 YYYY-MM (쓴 달 기준) */
export type Month = string

export interface Bill {
  /** `<항목>:<달>`. 한 항목 · 한 달에 줄 하나 */
  id: string
  kind: Kind
  month: Month
  /** 원, 정수 */
  amount: number
  usage?: number
  unit?: Unit
  memo?: string
  from: 'direct' | 'bulk'
  /** 넣은 날 */
  at: string
  edited?: string
}

export type Included = 'elec' | 'water' | 'heat' | 'hot'
export const INCLUDED_LABEL: Record<Included, string> = { elec: '전기', water: '수도', heat: '난방', hot: '급탕' }
export const INCLUDED_ORDER: Included[] = ['elec', 'water', 'heat', 'hot']
export type Contract = 'low' | 'high' | 'unknown'
export const CONTRACT_LABEL: Record<Contract, string> = { low: '저압', high: '고압', unknown: '모름' }

export interface Setup {
  /** 켠 항목 */
  on: Kind[]
  /** 관리비 안에 든 것(아파트만). 든 전기 · 수도는 따로 받지 않는다 [옮김 아 3] */
  included: Included[]
  contract: Contract
  created: string
}

export type Dwelling = 'apt' | 'other' | null

/** 저장한 구성이 없을 때: 아파트면 관리비도, 그 밖이면 전기 · 가스 · 수도 */
export function defaultSetup(dwelling: Dwelling, today = ''): Setup {
  return { on: dwelling === 'apt' ? [...KINDS] : KINDS.filter((k) => k !== 'mgmt'), included: [], contract: 'low', created: today }
}

/** 화면에 줄을 그리는 항목: 켠 것 중 관리비에 든 전기 · 수도는 뺀다 */
export function activeKinds(setup: Setup): Kind[] {
  const hide: Kind[] = setup.on.includes('mgmt') ? (setup.included.filter((i) => i === 'elec' || i === 'water') as Kind[]) : []
  return KINDS.filter((k) => setup.on.includes(k) && !hide.includes(k))
}

/** 누진 칸을 보이나: 전기를 따로 받는 집이고 계약을 모르지 않을 때 [옮김 아 3] */
export const tierShown = (setup: Setup): boolean => activeKinds(setup).includes('elec') && setup.contract !== 'unknown'

const isMonth = (v: unknown): v is Month => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v)

export function normalizeSetup(raw: unknown, dwelling: Dwelling, today = ''): Setup {
  const d = defaultSetup(dwelling, today)
  if (!raw || typeof raw !== 'object') return d
  const r = raw as Record<string, unknown>
  const on = Array.isArray(r.on) ? KINDS.filter((k) => (r.on as unknown[]).includes(k)) : d.on
  const included = Array.isArray(r.included) ? INCLUDED_ORDER.filter((k) => (r.included as unknown[]).includes(k)) : []
  const contract: Contract = r.contract === 'high' || r.contract === 'unknown' ? r.contract : 'low'
  const s: Setup = { on, included, contract, created: typeof r.created === 'string' ? r.created : today }
  return activeKinds(s).length ? s : d
}

export function normalizeBills(raw: unknown): Bill[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: Bill[] = []
  for (const x of raw) {
    if (!x || typeof x !== 'object') continue
    const r = x as Record<string, unknown>
    if (!isKind(r.kind) || !isMonth(r.month) || typeof r.amount !== 'number' || !Number.isFinite(r.amount) || r.amount < 0) continue
    const id = `${r.kind}:${r.month}`
    if (seen.has(id)) continue
    seen.add(id)
    const unit = (UNITS[r.kind] as string[]).includes(r.unit as string) ? (r.unit as Unit) : undefined
    const usage = typeof r.usage === 'number' && Number.isFinite(r.usage) && r.usage >= 0 && unit ? r.usage : undefined
    out.push({
      id,
      kind: r.kind,
      month: r.month,
      amount: Math.round(r.amount),
      usage,
      unit: usage === undefined ? undefined : unit,
      memo: typeof r.memo === 'string' && r.memo ? r.memo : undefined,
      from: r.from === 'bulk' ? 'bulk' : 'direct',
      at: typeof r.at === 'string' ? r.at : '',
      edited: typeof r.edited === 'string' ? r.edited : undefined,
    })
  }
  return out
}

/** 해 본 팁: 팁 id → 처음 해 본 달 */
export function normalizeTried(raw: unknown): Record<string, Month> {
  const out: Record<string, Month> = {}
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) for (const [k, v] of Object.entries(raw)) if (isMonth(v)) out[k] = v
  return out
}

// ---- 달 ----
const pad = (n: number) => String(n).padStart(2, '0')
export const monthNum = (m: Month): number => +m.slice(5, 7)
export const yearNum = (m: Month): number => +m.slice(0, 4)
export const monthOf = (date: string): Month => date.slice(0, 7)

export function addMonths(m: Month, n: number): Month {
  const t = yearNum(m) * 12 + (monthNum(m) - 1) + n
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`
}

/** 「2026년 12월」 */
export const monthLabel = (m: Month): string => `${yearNum(m)}년 ${monthNum(m)}월`
/** 머리 달 칩: 같은 해면 「12월」, 다른 해면 「2025년 12월」 */
export const monthChip = (m: Month, now: Month): string => (yearNum(m) === yearNum(now) ? `${monthNum(m)}월` : monthLabel(m))

/** 끝 달까지 count 달, 오래된 달부터 */
export function monthsEndingAt(end: Month, count = 12): Month[] {
  return Array.from({ length: count }, (_, i) => addMonths(end, i - (count - 1)))
}

export const billOf = (bills: Bill[], kind: Kind, month: Month): Bill | undefined => bills.find((b) => b.kind === kind && b.month === month)

export const won = (n: number): string => `${Math.round(n).toLocaleString('ko-KR')}원`
