// 우리 집 설비 (`bom:fix-equipment:v1`): 수도 밸브 · 차단기 · 보일러 위치와 보일러 제조사 · 모델. 사진은 photos.ts
// 관리실 번호는 우리 집(bom:home:v1)에 있다 (결정 10)
export const EQUIP_KEY = 'bom:fix-equipment:v1'

export const SPOTS = [
  { id: 'water', label: '수도 밸브' },
  { id: 'breaker', label: '차단기' },
  { id: 'boiler', label: '보일러' },
] as const
export type SpotId = (typeof SPOTS)[number]['id']

export interface Spot {
  /** 위치 메모 */
  note: string
  /** 보일러만 */
  maker: string
  model: string
  hasPhoto: boolean
}
export type Equipment = Record<SpotId, Spot>

export const emptySpot = (): Spot => ({ note: '', maker: '', model: '', hasPhoto: false })
export const emptyEquipment = (): Equipment => ({ water: emptySpot(), breaker: emptySpot(), boiler: emptySpot() })

const str = (v: unknown) => (typeof v === 'string' ? v : '')

export function normalizeEquipment(raw: unknown): Equipment {
  const r = (raw ?? {}) as Record<string, Record<string, unknown> | undefined>
  const out = emptyEquipment()
  for (const { id } of SPOTS) {
    const o = r[id] ?? {}
    out[id] = { note: str(o.note), maker: id === 'boiler' ? str(o.maker) : '', model: id === 'boiler' ? str(o.model) : '', hasPhoto: o.hasPhoto === true }
  }
  return out
}

/** 한 자리에 쓴 것이 하나라도 있나 */
export const spotFilled = (s: Spot): boolean => !!(s.note.trim() || s.maker.trim() || s.model.trim() || s.hasPhoto)
export const equipmentUsed = (e: Equipment): boolean => SPOTS.some(({ id }) => spotFilled(e[id]))

export function loadEquipment(store: Pick<Storage, 'getItem'> = localStorage): Equipment {
  try {
    const t = store.getItem(EQUIP_KEY)
    return normalizeEquipment(t ? JSON.parse(t) : null)
  } catch {
    return emptyEquipment()
  }
}

export function saveEquipment(e: Equipment, store: Pick<Storage, 'setItem'> = localStorage) {
  try {
    store.setItem(EQUIP_KEY, JSON.stringify(e))
  } catch {
    /* 저장 불가면 이번 실행에서만 유지 */
  }
}

/** 줄 아래 글: 위치 메모, 보일러면 제조사 · 모델, 비면 안내 */
export function spotSub(id: SpotId, s: Spot): string {
  if (!spotFilled(s)) return id === 'boiler' ? '위치 · 제조사 · 모델 · 사진 없음' : '위치 · 사진 없음'
  const maker = [s.maker.trim(), s.model.trim()].filter(Boolean).join(' · ')
  return [s.note.trim(), id === 'boiler' ? maker : ''].filter(Boolean).join('\n') || '사진만 있음'
}
