// 아끼기가 적어 둔 달 금액 읽기 (SL-FIX 「아끼기 금액 n원 쓰기」). 아끼기 쪽 저장(bom:save-bills:v1)을 읽기만 한다
// 입력: 짝 항목 · 달. 결과: 금액 또는 「자료 없음」 한 가지 길
import type { SaveKind } from './calc'

export const BILLS_KEY = 'bom:save-bills:v1'
export const PAIR_LABEL: Record<SaveKind, string> = { mgmt: '관리비', elec: '전기', gas: '가스', water: '수도' }
export const PAIR_ORDER: SaveKind[] = ['mgmt', 'elec', 'gas', 'water']

export type SavingsAmount = { status: 'ok'; amount: number } | { status: 'none' }

export function savingsAmount(kind: SaveKind | undefined, month: string, storage: Pick<Storage, 'getItem'> = localStorage): SavingsAmount {
  if (!kind) return { status: 'none' }
  try {
    const raw = storage.getItem(BILLS_KEY)
    const list: unknown = raw ? JSON.parse(raw) : null
    if (!Array.isArray(list)) return { status: 'none' }
    for (const b of list) {
      const o = (b ?? {}) as Record<string, unknown>
      if (o.kind === kind && o.month === month && typeof o.amount === 'number' && Number.isFinite(o.amount) && o.amount > 0) return { status: 'ok', amount: Math.round(o.amount) }
    }
  } catch {
    /* 읽을 수 없으면 자료 없음 */
  }
  return { status: 'none' }
}
