// 오늘 줄: 켠 봄들의 재료를 모아 늦음 먼저 정렬하고 3줄과 묶음으로 나눈다 (BOM-IA 3-1, 결정 35 · 36)
import type { TodayItem } from '../boms/types'
import type { ServiceId } from './services'

export const TODAY_LIMIT = 3
/** 오늘 줄에 오르는 기한 (날짜가 지났거나 이 날수 안) */
export const TODAY_WINDOW = 7

/** 켠 봄 것만, 7일 안인 것만. 미리 볼 때를 따로 고른 일(ahead)은 그 날수 안 */
export function collectToday(items: TodayItem[], enabled: ServiceId[]): TodayItem[] {
  return sortToday(items.filter((i) => enabled.includes(i.bom) && i.due <= (i.ahead ?? TODAY_WINDOW)))
}

/** 늦음 먼저(더 늦은 것부터), 그다음 날짜 가까운 순. 같으면 들어온 순서 */
export function sortToday(items: TodayItem[]): TodayItem[] {
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => a.item.due - b.item.due || a.i - b.i)
    .map((x) => x.item)
}

/** 「3일 지남」 · 「오늘」 · 「D-2」 */
export function whenLabel(i: Pick<TodayItem, 'due' | 'when'>): string {
  if (i.when) return i.when
  if (i.due < 0) return `${-i.due}일 지남`
  if (i.due === 0) return '오늘'
  return `D-${i.due}`
}

export interface TodayGroups {
  late: TodayItem[]
  today: TodayItem[]
  week: TodayItem[]
  /** 8일 넘게 남은 일(관리에서 「2주 전」을 고른 것) */
  next: TodayItem[]
}

/** SH-TODAY 묶음 */
export function groupToday(items: TodayItem[]): TodayGroups {
  return {
    late: items.filter((i) => i.due < 0),
    today: items.filter((i) => i.due === 0),
    week: items.filter((i) => i.due > 0 && i.due <= TODAY_WINDOW),
    next: items.filter((i) => i.due > TODAY_WINDOW),
  }
}
