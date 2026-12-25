// 아끼기 계산: 비교 · 눈에 띄는 항목 · 12달 막대 · 누진 구간 위치 · 캐시백 기간 비교. 요금은 계산하지 않는다 (BOM-IA 3-3, 옮김 아 2 · 4)
import { KINDS, activeKinds, addMonths, billOf, monthNum, monthsEndingAt, yearNum, type Bill, type Kind, type Month, type Setup, type Unit } from './model'

// ---- 비교 ----
export interface Cmp {
  /** 이번 − 기준 (원 또는 사용량) */
  diff: number
  /** 크기만, 퍼센트 정수. 달라졌는데 반올림이 0 이면 1 */
  pct: number
  dir: 'up' | 'down' | 'same'
  base: number
}

export function cmp(cur: number, base: number | null | undefined): Cmp | null {
  if (base === null || base === undefined || base <= 0) return null
  const diff = cur - base
  if (diff === 0) return { diff, pct: 0, dir: 'same', base }
  return { diff, pct: Math.max(1, Math.round((Math.abs(diff) * 100) / base)), dir: diff > 0 ? 'up' : 'down', base }
}

export interface KindCompare {
  yoy: Cmp | null
  prev: Cmp | null
}

/** 그 달 금액이 있을 때만. 작년 같은 달과 지난달 */
export function kindCompare(bills: Bill[], kind: Kind, month: Month): KindCompare | null {
  const cur = billOf(bills, kind, month)
  if (!cur) return null
  return { yoy: cmp(cur.amount, billOf(bills, kind, addMonths(month, -12))?.amount), prev: cmp(cur.amount, billOf(bills, kind, addMonths(month, -1))?.amount) }
}

/** 비교가 없는 까닭이 「기준이 0원」이면 어느 쪽인지. 기록 자체가 없는 것과 구분한다 */
export function zeroBase(bills: Bill[], kind: Kind, month: Month): 'yoy' | 'prev' | null {
  if (billOf(bills, kind, addMonths(month, -12))?.amount === 0) return 'yoy'
  return billOf(bills, kind, addMonths(month, -1))?.amount === 0 ? 'prev' : null
}

// ---- 눈에 띄는 항목 ----
/** 작년 같은 달 +20%, 작년 기록 없으면 지난달 +30%, 차이 5천 원 미만은 안 띄움 [옮김 아 4] */
export const RISE_YOY_PCT = 20
export const RISE_PREV_PCT = 30
export const RISE_MIN_WON = 5000

export interface Riser {
  kind: Kind
  basis: 'yoy' | 'prev'
  pct: number
  diff: number
  base: number
}

/** 정수만으로 비교해 경계(딱 20%)가 부동소수로 흔들리지 않게 한다 */
export const isRise = (diff: number, base: number, pctMin: number): boolean => base > 0 && diff >= RISE_MIN_WON && diff * 100 >= base * pctMin

export function risers(bills: Bill[], kinds: Kind[], month: Month): Riser[] {
  const out: Riser[] = []
  for (const kind of kinds) {
    const c = kindCompare(bills, kind, month)
    if (!c) continue
    const basis: 'yoy' | 'prev' = c.yoy ? 'yoy' : 'prev'
    const x = c[basis]
    if (x && isRise(x.diff, x.base, basis === 'yoy' ? RISE_YOY_PCT : RISE_PREV_PCT)) out.push({ kind, basis, pct: x.pct, diff: x.diff, base: x.base })
  }
  // 비율이 큰 것부터(정수 교차곱), 같으면 차이가 큰 것
  return out.sort((a, b) => b.diff * a.base - a.diff * b.base || b.diff - a.diff)
}

// ---- 이번 달 합계 ----
export interface MonthSummary {
  total: number
  count: number
  of: number
  entered: Kind[]
}

export function monthSummary(bills: Bill[], kinds: Kind[], month: Month): MonthSummary {
  const entered = kinds.filter((k) => billOf(bills, k, month))
  return { total: entered.reduce((s, k) => s + (billOf(bills, k, month)?.amount ?? 0), 0), count: entered.length, of: kinds.length, entered }
}

/** 그 달 기록은 있는데 항목 구성에서 빠져 합계에 안 들어가는 것 */
export function hiddenBills(bills: Bill[], setup: Setup, month: Month): Bill[] {
  const on = activeKinds(setup)
  return KINDS.filter((k) => !on.includes(k)).flatMap((k) => billOf(bills, k, month) ?? [])
}

/** 지난달 합계와의 차이. 넣은 항목 모두 지난달 금액이 있어야 한다 */
export function totalDiffPrev(bills: Bill[], kinds: Kind[], month: Month): number | null {
  const { entered, total } = monthSummary(bills, kinds, month)
  if (!entered.length) return null
  let prev = 0
  for (const k of entered) {
    const p = billOf(bills, k, addMonths(month, -1))
    if (!p) return null
    prev += p.amount
  }
  return total - prev
}

/** 이 달에 아직 안 넣은 첫 항목(고정 순서, 빈 칸 건너뛰기). 모두 넣었으면 null */
export const nextEmpty = (bills: Bill[], kinds: Kind[], month: Month, after?: Kind): Kind | null => {
  const from = after ? kinds.indexOf(after) + 1 : 0
  return [...kinds.slice(from), ...kinds.slice(0, from)].find((k) => !billOf(bills, k, month)) ?? null
}

/** 한 항목이 기록된 달 수 */
export const monthCount = (bills: Bill[], kind: Kind): number => bills.filter((b) => b.kind === kind).length
/** 어떤 항목이든 기록된 서로 다른 달 수 */
export const distinctMonths = (bills: Bill[], kinds: Kind[]): number => new Set(bills.filter((b) => kinds.includes(b.kind)).map((b) => b.month)).size

// ---- 12달 막대 ----
export interface Bars {
  /** 막대 높이 % (없는 달 0) */
  heights: number[]
  /** 기준(작년 같은 달) 점선 높이 %. 기준이 없으면 null */
  refPct: number | null
  max: number
}

/** 막대 높이는 가장 큰 값(기준 값 포함)을 100% 로 둔다. 0 보다 크면 최소 4% 는 보인다 */
export function scaleBars(values: (number | null)[], ref?: number | null): Bars {
  const nums = values.map((v) => v ?? 0)
  const max = Math.max(0, ...nums, ref ?? 0)
  const h = (v: number) => (max <= 0 || v <= 0 ? 0 : Math.max(4, (v / max) * 100))
  return { heights: nums.map(h), refPct: ref === null || ref === undefined ? null : h(ref), max }
}

export function kindSeries(bills: Bill[], kind: Kind, end: Month): (number | null)[] {
  return monthsEndingAt(end).map((m) => billOf(bills, kind, m)?.amount ?? null)
}

export interface StackMonth {
  month: Month
  parts: Partial<Record<Kind, number>>
  total: number
  /** 넣은 항목 수. 0 이면 빈 달(0원을 넣은 달과 다르다) */
  count: number
}

export function stackSeries(bills: Bill[], kinds: Kind[], end: Month): StackMonth[] {
  return monthsEndingAt(end).map((month) => {
    const parts: Partial<Record<Kind, number>> = {}
    let total = 0
    let count = 0
    for (const k of kinds) {
      const b = billOf(bills, k, month)
      if (b) {
        parts[k] = b.amount
        total += b.amount
        count++
      }
    }
    return { month, parts, total, count }
  })
}

/** 첫 기록 달부터만 남긴다. 기록이 적을 때 막대가 오른쪽 끝에 몰리지 않게. 기록이 없으면 빈 배열 */
export function fromFirst<T extends { count: number }>(series: T[]): T[] {
  const i = series.findIndex((s) => s.count > 0)
  return i < 0 ? [] : series.slice(i)
}

/** 눈금: 0 위로 두 칸에서 네 칸, 1 · 2 · 2.5 · 5 단위. 마지막 눈금이 가장 큰 값 이상 */
export function ticks(max: number): number[] {
  if (max <= 0) return []
  const unit = 10 ** Math.floor(Math.log10(max))
  const step = Math.max(1, [0.25, 0.5, 1, 2, 2.5].map((x) => x * unit).find((x) => Math.ceil(max / x) <= 4) ?? unit * 5)
  return Array.from({ length: Math.max(2, Math.ceil(max / step)) }, (_, i) => Math.round(step * (i + 1)))
}

export interface TrendSummary {
  sum: number
  /** 기록 있는 달 평균. 기록이 없으면 0 */
  avg: number
  /** 가장 많이 낸 달(같으면 가장 최근) */
  maxMonth: Month | null
  months: number
}

export function trendSummary(series: StackMonth[]): TrendSummary {
  const has = series.filter((s) => s.count > 0)
  const sum = has.reduce((a, s) => a + s.total, 0)
  let maxMonth: Month | null = null
  let best = 0
  for (const s of has) if (s.total > 0 && s.total >= best) ((best = s.total), (maxMonth = s.month))
  return { sum, avg: has.length ? Math.round(sum / has.length) : 0, maxMonth, months: has.length }
}

// ---- 작년 같은 달 표 ----
export interface YoyRow {
  month: Month
  cur: number
  prev: number
  cmp: Cmp
}

/** 최근 12달 중 올해 · 작년 둘 다 있고, 넣은 항목 구성이 같은 달만. 최근 달부터 */
export function yoyRows(bills: Bill[], kinds: Kind[], end: Month): YoyRow[] {
  const rows: YoyRow[] = []
  for (const month of monthsEndingAt(end).reverse()) {
    const a = monthSummary(bills, kinds, month)
    const b = monthSummary(bills, kinds, addMonths(month, -12))
    if (!a.count || a.entered.join() !== b.entered.join()) continue
    const c = cmp(a.total, b.total)
    if (c) rows.push({ month, cur: a.total, prev: b.total, cmp: c })
  }
  return rows
}

/** 가장 최근 12~3월 시즌의 합이 한 해 전보다 적은가 (표 아래 캐시백 안내 한 줄의 조건). 지난 시즌 달은 섞지 않는다 */
export const seasonLess = (rows: YoyRow[], now: Month): boolean => {
  const season = seasonMonths(now)
  const s = rows.filter((r) => season.includes(r.month))
  return s.length > 0 && s.reduce((a, r) => a + r.cur, 0) < s.reduce((a, r) => a + r.prev, 0)
}

// ---- 사용량 ----
export const USAGE_SIMILAR_PCT = 5

export interface UsageNote {
  kind: 'similar-price' | 'up' | 'down' | 'similar'
  cmp: Cmp
  basis: 'yoy' | 'prev'
}

/** 같은 단위끼리만. 작년 같은 달이 있으면 그것, 없으면 지난달 */
export function usageNote(bills: Bill[], kind: Kind, month: Month): UsageNote | null {
  const cur = billOf(bills, kind, month)
  if (!cur || cur.usage === undefined) return null
  const c = kindCompare(bills, kind, month)
  for (const basis of ['yoy', 'prev'] as const) {
    const b = billOf(bills, kind, addMonths(month, basis === 'yoy' ? -12 : -1))
    if (!b || b.usage === undefined || b.unit !== cur.unit) continue
    const u = cmp(cur.usage, b.usage)
    if (!u) continue
    const similar = Math.abs(u.diff) * 100 < u.base * USAGE_SIMILAR_PCT
    if (similar) return { kind: c?.[basis]?.dir === 'up' ? 'similar-price' : 'similar', cmp: u, basis }
    return { kind: u.dir === 'up' ? 'up' : 'down', cmp: u, basis }
  }
  return null
}

// ---- 전기 누진 구간 (구간 위치만, 요금 계산 아님) ----
export type Season = 'summer' | 'base'
export const seasonOf = (month: Month): Season => (monthNum(month) === 7 || monthNum(month) === 8 ? 'summer' : 'base')
export const TIER_CUTS: Record<Season, [number, number]> = { base: [200, 400], summer: [300, 450] }
/** 띠 길이: 1 · 2단계 경계 + 3단계 칸(2단계와 같은 폭). 두 계절 모두 600 */
export const TIER_SPAN = 600

export interface TierPos {
  stage: 1 | 2 | 3
  /** 다음 단계에 닿기까지 더 쓰는 kWh. 3단계면 null */
  toNext: number | null
  /** 띠 위 점 위치 % */
  pin: number
}

export function tierPos(kwh: number, season: Season): TierPos {
  const [c1, c2] = TIER_CUTS[season]
  const stage = kwh <= c1 ? 1 : kwh <= c2 ? 2 : 3
  const cut = stage === 1 ? c1 : c2
  return { stage, toNext: stage === 3 ? null : Math.floor(cut - kwh) + 1, pin: Math.min(100, Math.max(0, (kwh / TIER_SPAN) * 100)) }
}

// ---- 캐시백: 12~3월 사용량을 작년 같은 기간과 ----
export interface SeasonChange {
  cur: number
  prev: number
  unit: Unit
  cmp: Cmp
  /** 비교한 달 수 */
  months: number
  /** 시즌이 아직 끝나지 않음 */
  partial: boolean
}

/** 가장 최근 12~3월 시즌의 달들. 시즌 중이면 지금 달까지, 아니면 지난 시즌 전체 */
export function seasonMonths(month: Month): Month[] {
  const m = monthNum(month)
  const startYear = m === 12 ? yearNum(month) : yearNum(month) - 1
  const start = `${startYear}-12`
  const last = m === 12 || m <= 3 ? month : `${startYear + 1}-03`
  const out: Month[] = []
  for (let c = start; c <= last; c = addMonths(c, 1)) out.push(c)
  return out
}

/** 그 시즌의 모든 달에 사용량(같은 단위)이 올해 · 작년 둘 다 있어야 한다. 아니면 null */
export function seasonChange(bills: Bill[], kind: Kind, month: Month): SeasonChange | null {
  const ms = seasonMonths(month)
  let cur = 0
  let prev = 0
  let unit: Unit | undefined
  for (const m of ms) {
    const a = billOf(bills, kind, m)
    const b = billOf(bills, kind, addMonths(m, -12))
    if (!a || !b || a.usage === undefined || b.usage === undefined || !a.unit || a.unit !== b.unit || (unit && unit !== a.unit)) return null
    unit = a.unit
    cur += a.usage
    prev += b.usage
  }
  const c = cmp(cur, prev)
  if (!c || !unit) return null
  const m = monthNum(month)
  return { cur, prev, unit, cmp: c, months: ms.length, partial: m === 12 || m <= 2 }
}

export const ALL_KINDS = KINDS
