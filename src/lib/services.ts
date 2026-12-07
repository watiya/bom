// 봄 셋의 정의와 「남길 봄」 저장 로직. 화면 없이 순수 함수로만 둔다 (테스트: services.test.ts)

export type ServiceId = 'move' | 'fix' | 'shop'

export interface Service {
  id: ServiceId
  name: string
  /** 하단 탭 라벨 */
  tab: string
  desc: string
  url: string
  logo: string
}

export const SERVICES: Record<ServiceId, Service> = {
  move: { id: 'move', name: '이사해봄', tab: '이사', desc: '전월세 가격 확인, 이사 준비', url: 'https://isahaebom.brainchild.studio/?embed=1', logo: '/logos/isahaebom.svg' },
  fix: { id: 'fix', name: '고쳐봄', tab: '고장', desc: '집 고장 응급 대처', url: 'https://gochyeobom.brainchild.studio/?embed=1', logo: '/logos/gochyeobom.svg' },
  shop: { id: 'shop', name: '골라봄', tab: '장보기', desc: '생필품 단위 가격 비교', url: 'https://golabom.brainchild.studio/?embed=1', logo: '/logos/golabom.svg' },
}

export const ALL_IDS: ServiceId[] = ['move', 'fix', 'shop']
export const STORAGE_KEY = 'bom:services:v1'

/** order 는 셋 전부의 순서, off 는 숨긴 봄 */
export interface ServicesState {
  order: ServiceId[]
  off: ServiceId[]
}

export const DEFAULT_STATE: ServicesState = { order: [...ALL_IDS], off: [] }

const isId = (v: unknown): v is ServiceId => typeof v === 'string' && (ALL_IDS as string[]).includes(v)

/** 저장값이 깨졌거나 비어 있어도 항상 셋이 한 번씩 들어 있고 최소 하나는 켜진 상태로 만든다 */
export function normalize(raw: unknown): ServicesState {
  const r = (raw ?? {}) as { order?: unknown; off?: unknown }
  const seen = new Set<ServiceId>()
  const order: ServiceId[] = []
  for (const v of Array.isArray(r.order) ? r.order : []) if (isId(v) && !seen.has(v)) (seen.add(v), order.push(v))
  for (const id of ALL_IDS) if (!seen.has(id)) order.push(id)
  const off = [...new Set((Array.isArray(r.off) ? r.off : []).filter(isId))]
  if (off.length >= order.length) return { order, off: off.slice(1) }
  return { order, off }
}

export const visible = (s: ServicesState): ServiceId[] => s.order.filter((id) => !s.off.includes(id))
export const hidden = (s: ServicesState): ServiceId[] => s.order.filter((id) => s.off.includes(id))

/** 켜기/끄기. 마지막 하나를 끄는 요청은 그대로 돌려 준다 */
export function toggle(s: ServicesState, id: ServiceId): ServicesState {
  if (s.off.includes(id)) return { ...s, off: s.off.filter((x) => x !== id) }
  if (visible(s).length <= 1) return s
  return { ...s, off: [...s.off, id] }
}

/** 보이는 봄 사이에서 한 칸 위(-1)·아래(+1). 숨긴 봄은 건너뛴다 */
export function move(s: ServicesState, id: ServiceId, dir: -1 | 1): ServicesState {
  const vis = visible(s)
  const i = vis.indexOf(id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= vis.length) return s
  const a = s.order.indexOf(id)
  const b = s.order.indexOf(vis[j])
  const order = [...s.order]
  ;[order[a], order[b]] = [order[b], order[a]]
  return { ...s, order }
}

export function load(storage: Pick<Storage, 'getItem'> = localStorage): ServicesState {
  try {
    const t = storage.getItem(STORAGE_KEY)
    return normalize(t ? JSON.parse(t) : null)
  } catch {
    return DEFAULT_STATE
  }
}

export function save(s: ServicesState, storage: Pick<Storage, 'setItem'> = localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch {
    /* 저장 불가(사생활 보호 모드 등)면 이번 실행에서만 유지 */
  }
}
