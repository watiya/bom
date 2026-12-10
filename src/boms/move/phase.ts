// 이사 단계 판정 (BOM-IA 결정 8): 계약 전 = 집 찾기, 계약했고 이사일이 7일 넘게 남음 = 계약 앞,
// 이사일 앞뒤 7일 = 이사 주간, 그 뒤 = 이사 뒤. 계약을 했는데 이사일이 없으면 계약 앞
import { daysBetween } from '../../lib/services'

export type Phase = 'find' | 'before' | 'week' | 'after'
export const PHASES: { id: Phase; label: string }[] = [
  { id: 'find', label: '집 찾기' },
  { id: 'before', label: '계약 앞' },
  { id: 'week', label: '이사 주간' },
  { id: 'after', label: '이사 뒤' },
]
export const PHASE_IDS = PHASES.map((p) => p.id)
/** 이사일 앞뒤 며칠을 이사 주간으로 보나 */
export const WEEK_DAYS = 7

export interface PhaseInput {
  /** 이 집으로 계약을 눌렀나 */
  contracted: boolean
  /** YYYY-MM-DD, 없으면 빈 문자열 */
  moveDate: string
  today: string
  /** 「단계 바꾸기」로 직접 고른 단계 */
  manual: Phase | null
}

export function phaseOf({ contracted, moveDate, today, manual }: PhaseInput): Phase {
  if (manual) return manual
  if (!contracted) return 'find'
  if (!moveDate) return 'before'
  const left = daysBetween(today, moveDate)
  if (left > WEEK_DAYS) return 'before'
  if (left >= -WEEK_DAYS) return 'week'
  return 'after'
}

export const isPhase = (v: unknown): v is Phase => PHASE_IDS.includes(v as Phase)
