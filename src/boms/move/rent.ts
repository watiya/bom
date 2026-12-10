// 전월세 실거래 계산 (단독 앱 이사해봄 lib/rent.ts 에서 순수 함수만 옮김). 자료 읽기는 adapter.ts 가 맡는다

export type TypeKey = 'apt' | 'villa' | 'offi' | 'house'
export type Deal = 'jeonse' | 'wolse'
export type Band = 'all' | 's' | 'm' | 'l'

export const TYPE_LABEL: Record<TypeKey, string> = { apt: '아파트', villa: '빌라', offi: '오피스텔', house: '주택' }
export const TYPE_ORDER: TypeKey[] = ['apt', 'villa', 'offi', 'house']
export const DEAL_LABEL: Record<Deal, string> = { jeonse: '전세', wolse: '월세' }
export const DEAL_ORDER: Deal[] = ['jeonse', 'wolse']

/** 면적대: 33㎡ 이하 · 33 초과 60 이하 · 60 초과 */
export const inBand = (a: number, b: Band) => b === 'all' || (b === 's' ? a <= 33 : b === 'm' ? a > 33 && a <= 60 : a > 60)
export const bandOf = (area: number): Band => (area <= 33 ? 's' : area <= 60 ? 'm' : 'l')

/** 만원 단위 금액을 「3억 2천」 꼴로 */
export function won(m: number | null | undefined): string {
  if (m == null) return '-'
  if (m >= 10000) {
    const e = Math.floor(m / 10000)
    const r = Math.round((m % 10000) / 1000)
    return r === 10 ? `${e + 1}억` : r ? `${e}억 ${r}천` : `${e}억`
  }
  return m >= 1000 ? `${Math.round(m / 1000)}천` : `${Math.round(m)}만`
}

export function median(a: number[]): number | null {
  if (!a.length) return null
  const s = [...a].sort((x, y) => x - y)
  const h = s.length >> 1
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2
}

export function quantile(a: number[], p: number): number | null {
  if (!a.length) return null
  const s = [...a].sort((x, y) => x - y)
  const i = (s.length - 1) * p
  const l = Math.floor(i)
  return s[l] + (s[Math.min(l + 1, s.length - 1)] - s[l]) * (i - l)
}

/** dongs[동][유형][달] = [전세 [보증금, 면적][], 월세 [월세, 면적][]] */
export interface Trend {
  months: string[]
  dongs: Record<string, Partial<Record<TypeKey, [number, number][][][]>>>
}

/** 달별 값 배열 (유형 · 거래 · 면적대 필터) */
export function series(trend: Trend, dong: string, type: TypeKey | 'all', deal: Deal, band: Band): number[][] {
  const T = trend.dongs[dong] ?? {}
  const keys = (type === 'all' ? Object.keys(T) : [type].filter((k) => k in T)) as TypeKey[]
  const k = deal === 'jeonse' ? 0 : 1
  return trend.months.map((_, i) =>
    keys
      .flatMap((t) => T[t]![i][k])
      .filter((x) => inBand(x[1], band))
      .map((x) => x[0]),
  )
}

/** 내 조건과 같은 동 · 유형 · 크기의 최근 3개월 거래 중 중앙값과 가운데 절반 범위 */
export function marketOf(trend: Trend, dong: string, type: TypeKey, deal: Deal, area: number) {
  const band = area > 0 ? bandOf(area) : 'all'
  const last3 = series(trend, dong, type, deal, band).slice(-3).flat()
  return { band, n: last3.length, med: median(last3), lo: quantile(last3, 0.25), hi: quantile(last3, 0.75) }
}
