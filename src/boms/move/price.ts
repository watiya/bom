// 가격 확인: 같은 건물 실거래 안에서 내 가격이 어디쯤인지. 판정하지 않고 위치와 건수만 낸다 (단독 앱 PriceCheck 의 계산을 옮김)
import { median, type Deal } from './rent'

/** 이 건수 미만이면 위치 비율과 중앙값을 보이지 않는다 */
export const ENOUGH = 5
/** 면적 비교 폭(㎡) */
export const AREA_GAP = 5
/** 월세는 보증금이 비슷한(±30%) 거래끼리 비교하고, 그 수가 이 건수에 못 미치면 전부 */
export const DEP_BAND = 0.3
export const DEP_MIN = 3

export interface DealRow {
  /** YYYYMM */
  ym: string
  day: number
  dep: number
  /** 전세는 0 */
  rent: number
  area: number
  floor: number | null
}

export interface Mine {
  deal: Deal
  dep: number
  rent: number
  /** 0 이면 면적 구분 없음 */
  area: number
}

export interface Compare {
  /** 비교에 쓴 거래 */
  rows: DealRow[]
  n: number
  enough: boolean
  depFiltered: boolean
  lower: number
  equal: number
  higher: number
  /** 내 가격보다 싼 거래의 비율(같은 값은 절반). 건수가 모자라면 null */
  posPct: number | null
  med: number | null
  /** 중앙값 대비 %. 건수가 모자라면 null */
  vsMed: number | null
  lo: number | null
  hi: number | null
}

const kindOk = (r: DealRow, deal: Deal) => (deal === 'jeonse' ? !r.rent : r.rent > 0)
export const priceOf = (r: DealRow, deal: Deal) => (deal === 'jeonse' ? r.dep : r.rent)
/** 내가 넣은 값 중 비교 기준이 되는 값 */
export const mineOf = (m: Mine) => (m.deal === 'jeonse' ? m.dep : m.rent)

export function compareBuilding(all: DealRow[], mine: Mine): Compare {
  const near0 = all.filter((r) => kindOk(r, mine.deal) && (!mine.area || Math.abs(r.area - mine.area) <= AREA_GAP))
  const sim = (r: DealRow) => mine.dep > 0 && r.dep >= mine.dep * (1 - DEP_BAND) && r.dep <= mine.dep * (1 + DEP_BAND)
  const depFiltered = mine.deal === 'wolse' && near0.filter(sim).length >= DEP_MIN
  const rows = depFiltered ? near0.filter(sim) : near0
  const vals = rows.map((r) => priceOf(r, mine.deal))
  const v = mineOf(mine)
  const lower = vals.filter((x) => x < v).length
  const equal = vals.filter((x) => x === v).length
  const n = vals.length
  const enough = n >= ENOUGH
  const med = enough ? median(vals) : null
  return {
    rows,
    n,
    enough,
    depFiltered,
    lower,
    equal,
    higher: n - lower - equal,
    posPct: enough ? Math.round(((lower + equal / 2) / n) * 100) : null,
    med,
    vsMed: med ? ((v - med) / med) * 100 : null,
    lo: enough ? Math.min(...vals) : null,
    hi: enough ? Math.max(...vals) : null,
  }
}

/** 「+5%」 「-3%」 「0%」 (반올림해서 0 이면 부호 없음) */
export const signed = (v: number) => (Math.round(v) === 0 ? '0%' : `${v > 0 ? '+' : '-'}${Math.abs(Math.round(v))}%`)

/** 가격 위치 막대: 내 가격 표시 위치(%)와 실거래 범위의 시작과 폭(%). 내 가격이 범위 밖이어도 막대 안에 들어오게 눈금을 넓힌다 */
export function barPos(lo: number, hi: number, mine: number): { rng: [number, number]; me: number } {
  const a = Math.min(lo, mine)
  const b = Math.max(hi, mine)
  const span = b - a || 1
  const pad = span * 0.12
  const from = a - pad
  const to = b + pad
  const P = (x: number) => ((x - from) / (to - from)) * 100
  return { rng: [P(lo), Math.max(1.5, P(hi) - P(lo))], me: P(mine) }
}
