// 봄 일곱의 정의와 「켠 봄 · 순서 · 숨기기 제안」 저장 로직. 화면 없이 순수 함수로만 둔다 (테스트: services.test.ts)

/** 서비스 이름. index.html 제목과 로고 윤곽(ui/parts.tsx)은 따로 바꿔야 함 */
export const APP_NAME = '살아봄'

export type ServiceId = 'move' | 'fix' | 'shop' | 'care' | 'discard' | 'save' | 'split'
/** 시안 kit 의 짧은 키. 아이콘과 강조색 변수 이름에 쓴다 */
export type ShortKey = 'mv' | 'fx' | 'sp' | 'cr' | 'ds' | 'sv' | 'sl'

export interface Service {
  id: ServiceId
  /** 메인 블록 · 봄 머리 이름. 탭 라벨과 같다 */
  name: string
  /** 하단 탭 라벨 (이름과 같게) */
  tab: string
  short: ShortKey
  /** 봄 편집 줄 설명 */
  desc: string
  /** 첫 화면 주소. 봄 안 화면은 이 주소 아래 */
  path: string
}

export const SERVICES: Record<ServiceId, Service> = {
  move: { id: 'move', name: '이사', tab: '이사', short: 'mv', desc: '가격 확인 · 후보 · 이사 할 일', path: '/move' },
  fix: { id: 'fix', name: '고장', tab: '고장', short: 'fx', desc: '증상 찾기 · 누가 내나', path: '/fix' },
  shop: { id: 'shop', name: '장보기', tab: '장보기', short: 'sp', desc: '가격 비교 · 내 목록', path: '/shop' },
  care: { id: 'care', name: '관리', tab: '관리', short: 'cr', desc: '다가오는 일 · 우리 집 물건', path: '/care' },
  discard: { id: 'discard', name: '버리기', tab: '버리기', short: 'ds', desc: '버리는 법 · 버릴 목록', path: '/discard' },
  save: { id: 'save', name: '아끼기', tab: '아끼기', short: 'sv', desc: '이번 달 · 흐름 · 줄이기', path: '/save' },
  split: { id: 'split', name: '나누기', tab: '나누기', short: 'sl', desc: '정산 · 쓴 돈 · 고정비', path: '/split' },
}

export const ALL_IDS: ServiceId[] = ['move', 'fix', 'shop', 'care', 'discard', 'save', 'split']
export const STORAGE_KEY = 'bom:services:v1'
/** 하단 탭에 들어가는 봄 수 (메인 칸은 따로) */
export const TAB_COUNT = 4
/** 숨기기 제안: 이 날수 동안 안 쓴 봄, 「그대로」 뒤에 다시 묻지 않는 날수 */
export const IDLE_DAYS = 30

/** YYYY-MM-DD */
export type DateStr = string

/**
 * order 는 일곱 전부의 순서(앞 4개 켠 봄이 탭), off 는 숨긴 봄.
 * created 는 처음 저장한 날(안 쓴 날수의 기준), lastOpen 은 봄마다 마지막으로 연 날, keep 은 숨기기 제안에 「그대로」를 고른 날
 */
export interface ServicesState {
  order: ServiceId[]
  off: ServiceId[]
  created?: DateStr
  lastOpen: Partial<Record<ServiceId, DateStr>>
  keep: Partial<Record<ServiceId, DateStr>>
}

export const DEFAULT_STATE: ServicesState = { order: [...ALL_IDS], off: [], lastOpen: {}, keep: {} }

const isId = (v: unknown): v is ServiceId => typeof v === 'string' && (ALL_IDS as string[]).includes(v)
const isDate = (v: unknown): v is DateStr => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

function dateMap(raw: unknown): Partial<Record<ServiceId, DateStr>> {
  const out: Partial<Record<ServiceId, DateStr>> = {}
  if (raw && typeof raw === 'object') for (const id of ALL_IDS) if (isDate((raw as Record<string, unknown>)[id])) out[id] = (raw as Record<string, string>)[id]
  return out
}

/**
 * 저장값이 깨졌거나 비어 있어도 항상 일곱이 한 번씩 들어 있고 최소 하나는 켜진 상태로 만든다.
 * 옛 저장값(봄 셋 order · off 만 있는 모양)도 그대로 읽는다: 빠진 봄은 뒤에 채우고 켜 둔다
 */
export function normalize(raw: unknown): ServicesState {
  const r = (raw ?? {}) as { order?: unknown; off?: unknown; created?: unknown; lastOpen?: unknown; keep?: unknown }
  const seen = new Set<ServiceId>()
  const order: ServiceId[] = []
  for (const v of Array.isArray(r.order) ? r.order : []) if (isId(v) && !seen.has(v)) (seen.add(v), order.push(v))
  for (const id of ALL_IDS) if (!seen.has(id)) order.push(id)
  let off = [...new Set((Array.isArray(r.off) ? r.off : []).filter(isId))]
  if (off.length >= order.length) off = off.slice(1)
  return { order, off, created: isDate(r.created) ? r.created : undefined, lastOpen: dateMap(r.lastOpen), keep: dateMap(r.keep) }
}

export const visible = (s: ServicesState): ServiceId[] => s.order.filter((id) => !s.off.includes(id))
export const hidden = (s: ServicesState): ServiceId[] => s.order.filter((id) => s.off.includes(id))
/** 하단 탭: 켠 봄 앞 4개 (메인 칸은 따로) */
export const tabIds = (s: ServicesState): ServiceId[] => visible(s).slice(0, TAB_COUNT)

/** 켜기: 켠 봄 맨 아래로 간다 (결정 19). 이미 켜져 있으면 그대로 */
export function enable(s: ServicesState, id: ServiceId): ServicesState {
  if (!s.off.includes(id)) return s
  return { ...s, off: s.off.filter((x) => x !== id), order: [...s.order.filter((x) => x !== id), id] }
}

/** 끄기. 마지막 하나를 끄는 요청은 그대로 돌려 준다 */
export function disable(s: ServicesState, id: ServiceId): ServicesState {
  if (s.off.includes(id) || visible(s).length <= 1) return s
  return { ...s, off: [...s.off, id] }
}

export const toggle = (s: ServicesState, id: ServiceId): ServicesState => (s.off.includes(id) ? enable(s, id) : disable(s, id))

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

/** 봄을 열었다고 적는다 (같은 날 여러 번이면 그대로) */
export function touch(s: ServicesState, id: ServiceId, today: DateStr): ServicesState {
  if (s.lastOpen[id] === today) return s
  return { ...s, created: s.created ?? today, lastOpen: { ...s.lastOpen, [id]: today } }
}

/** 숨기기 제안에서 「그대로」 */
export const keepAsIs = (s: ServicesState, id: ServiceId, today: DateStr): ServicesState => ({ ...s, keep: { ...s.keep, [id]: today } })

/** a 에서 b 까지 날수 (b 가 뒤면 양수) */
export function daysBetween(a: DateStr, b: DateStr): number {
  const t = (d: DateStr) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))
  return Math.round((t(b) - t(a)) / 86400000)
}

export function todayStr(d = new Date()): DateStr {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/**
 * 메인 맨 위 숨기기 제안: 켠 봄 중 한 번에 하나.
 * 30일 안 쓴 봄, 또는 이사일이 지난 이사 봄. 「그대로」 뒤 30일은 묻지 않고, 안 쓴 지 가장 오래된 봄부터.
 * 켠 봄이 하나뿐이면 제안하지 않는다. 안 쓴 날수의 기준은 마지막으로 연 날, 없으면 처음 저장한 날(처음 저장 전이면 제안 없음)
 */
export function suggestHide(s: ServicesState, today: DateStr, moveDate?: DateStr | null): ServiceId | null {
  const vis = visible(s)
  if (vis.length <= 1) return null
  let best: { id: ServiceId; idle: number } | null = null
  for (const id of vis) {
    const kept = s.keep[id]
    if (kept && daysBetween(kept, today) < IDLE_DAYS) continue
    const base = s.lastOpen[id] ?? s.created
    const idle = base ? daysBetween(base, today) : 0
    const moved = id === 'move' && !!moveDate && daysBetween(moveDate, today) > 0
    if (idle < IDLE_DAYS && !moved) continue
    if (!best || idle > best.idle) best = { id, idle }
  }
  return best?.id ?? null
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
