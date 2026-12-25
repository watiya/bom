// 버리기 순수 규칙: 검색 · 값 계산 · 합계 · 기한 · 저장값 정리. 화면과 저장소 없이 테스트한다
import { daysBetween, type DateStr } from '../../lib/services'
import { ITEMS, ROAD_TAG, itemById, type Item, type RoadKind } from './data'
import { SIDO_LIST, areaKey, norm, rowsFor, tableOnlyNames, type Area, type FeeTable } from './adapter'

/* ---------- 동네 ---------- */

export interface StoredArea extends Area {
  /** 고른 날 */
  at: DateStr
  /** 우리 집 주소에서 온 값을 그대로 골랐나 */
  fromHome: boolean
}

const SIDO_WORD = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|충청북도|충청남도|전라북도|전라남도|경상북도|경상남도|[가-힣]+(특별시|광역시|특별자치시|특별자치도|도))$/

/** 우리 집 주소 맨 앞의 시도와 시군구. 못 읽으면 null (예: 「서울 강남구 테헤란로 1」 -> 서울 · 강남구) */
export function areaFromAddress(address: string): Area | null {
  const t = address.trim().split(/\s+/)
  if (t.length < 2 || !SIDO_WORD.test(t[0]) || !/[가-힣]+(시|군|구)$/.test(t[1])) return null
  return { sido: t[0], sigungu: t[1] }
}

/** 동네 고르기 입력 -> 동네. 시군구 꼴이 아니면 null. 「수원시 영통구」는 수원시로 (수수료 · 안내가 시 단위) */
export function areaFromInput(sido: string, sigungu: string): Area | null {
  if (!SIDO_LIST.includes(sido)) return null
  if (sido === '세종') return { sido, sigungu: '세종시' }
  const t = sigungu.trim().split(/\s+/)[0]
  return /^[가-힣]+(시|군|구)$/.test(t) ? { sido, sigungu: t } : null
}

export const areaLabel = (a: Pick<Area, 'sido' | 'sigungu'>): string => `${a.sido} ${a.sigungu}`

export function normalizeArea(raw: unknown): StoredArea | null {
  const r = (raw ?? {}) as Record<string, unknown>
  const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  if (!s(r.sido) || !s(r.sigungu)) return null
  return { sido: s(r.sido), sigungu: s(r.sigungu), zone: s(r.zone) || undefined, at: /^\d{4}-\d{2}-\d{2}$/.test(s(r.at)) ? s(r.at) : '', fromHome: r.fromHome === true }
}

/* ---------- 찾기 ---------- */

/** 이름 또는 별칭에 입력이 들어 있는 물건. 이름이 같은 것, 이름이 입력으로 시작하는 것 순 */
export function searchItems(q: string, items: Item[] = ITEMS): Item[] {
  const n = norm(q)
  if (!n) return []
  const rank = (i: Item) => {
    const names = [i.name, ...i.aliases].map(norm)
    if (names.includes(n)) return 0
    if (names.some((x) => x.startsWith(n))) return 1
    if (names.some((x) => x.includes(n) || (x.length > 1 && n.includes(x)))) return 2
    return 3
  }
  return items
    .map((i, k) => ({ i, r: rank(i), k }))
    .filter((x) => x.r < 3)
    .sort((a, b) => a.r - b.r || a.k - b.k)
    .map((x) => x.i)
}

/** 이름이 아니라 별칭에 걸렸으면 그 별칭 (「LED」 -> 형광등 카드에 「LED 전구」 표시) */
export function matchedAlias(q: string, i: Pick<Item, 'name' | 'aliases'>): string | null {
  const n = norm(q)
  if (!n || norm(i.name).includes(n)) return null
  return i.aliases.find((a) => norm(a) === n) ?? i.aliases.find((a) => norm(a).includes(n)) ?? null
}
/** 이름이나 별칭이 입력과 똑같은 물건이 있나 */
export const exactHit = (q: string, items: Item[] = ITEMS): boolean => items.some((i) => itemNames(i).some((x) => norm(x) === norm(q)))

/** 우리 구 표에만 있는 이름 중 입력과 겹치는 것 */
export function searchTable(q: string, table: FeeTable | null, items: Item[] = ITEMS): string[] {
  const n = norm(q)
  if (!n || !table) return []
  return tableOnlyNames(table, items.map((i) => [i.name, ...i.aliases])).filter((name) => norm(name).includes(n))
}

export const itemNames = (i: Pick<Item, 'name' | 'aliases'>) => [i.name, ...i.aliases]

/* ---------- 버릴 목록 ---------- */

export interface Done {
  report?: boolean
  reserve?: boolean
  out?: boolean
}
export interface Line {
  id: string
  /** 사전 물건 id. 우리 구 표에만 있는 이름이면 빈 문자열 */
  itemId: string
  name: string
  road: RoadKind
  /** 고른 규격. 비면 아직 안 고름 */
  spec: string
  qty: number
  /** 담은 때 동네 키 (없으면 빈 문자열) */
  area: string
  done: Done
  from: 'direct' | 'move' | 'fix'
  added: DateStr
  /** 값이 마지막으로 확인된 단가와 그때 동네. 표가 바뀌어 달라졌는지 알려 준다 */
  seen?: { area: string; fee: number }
}

const ROADS: RoadKind[] = ['free', 'large', 'rec', 'bag', 'box', 'other']

export function normalizeLines(raw: unknown): Line[] {
  if (!Array.isArray(raw)) return []
  const out: Line[] = []
  for (const v of raw) {
    const r = (v ?? {}) as Record<string, unknown>
    if (typeof r.id !== 'string' || typeof r.name !== 'string' || !r.name || !ROADS.includes(r.road as RoadKind)) continue
    const d = (r.done ?? {}) as Record<string, unknown>
    const seen = r.seen as { area?: unknown; fee?: unknown } | undefined
    out.push({
      id: r.id,
      itemId: typeof r.itemId === 'string' ? r.itemId : '',
      name: r.name,
      road: r.road as RoadKind,
      spec: typeof r.spec === 'string' ? r.spec : '',
      qty: Number.isInteger(r.qty) && (r.qty as number) > 0 ? (r.qty as number) : 1,
      area: typeof r.area === 'string' ? r.area : '',
      done: { report: d.report === true, reserve: d.reserve === true, out: d.out === true },
      from: r.from === 'move' || r.from === 'fix' ? r.from : 'direct',
      added: typeof r.added === 'string' ? r.added : '',
      seen: seen && typeof seen.area === 'string' && typeof seen.fee === 'number' ? { area: seen.area, fee: seen.fee } : undefined,
    })
  }
  return out
}

export function normalizeRecent(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === 'string' && x !== ''))].slice(0, RECENT_MAX) : []
}
export const RECENT_MAX = 6
export const pushRecent = (list: string[], id: string): string[] => [id, ...list.filter((x) => x !== id)].slice(0, RECENT_MAX)

/** 줄 한 줄에서 누를 수 있는 처리 칸 (무료는 예약, 대형폐기물은 신고, 모두 내놓음) */
export type ActKey = 'report' | 'reserve' | 'out'
export const ACT_LABEL: Record<ActKey, string> = { report: '신고', reserve: '예약', out: '내놓음' }
/** 처리 단추 글. 누르면 신고가 되는 줄 알지 않게, 한 일을 적는 말로 */
export const MARK_LABEL: Record<ActKey, string> = { report: '신고함', reserve: '예약함', out: '내놓음' }
export function actsFor(road: RoadKind): ActKey[] {
  return road === 'free' ? ['reserve', 'out'] : road === 'large' ? ['report', 'out'] : ['out']
}
export const isFinished = (l: Pick<Line, 'road' | 'done'>): boolean => actsFor(l.road).every((a) => l.done[a])

/** 이 줄 물건이 우리 구 표에서 걸리는 이름들 */
export const lineNames = (l: Pick<Line, 'itemId' | 'name'>): string[] => {
  const it = itemById(l.itemId)
  return it ? itemNames(it) : [l.name]
}

export type LineValue =
  | { kind: 'free' }
  | { kind: 'tag'; tag: string }
  | { kind: 'amount'; each: number; total: number; spec: string }
  | { kind: 'unknown'; reason: 'noarea' | 'nodata' | 'nospec' }

/** 직접 적은 물건인데 버리는 길을 아직 모름 */
export const isUnsure = (l: Pick<Line, 'itemId' | 'road'>): boolean => l.itemId === '' && l.road === 'other'
export const roadTag = (l: Pick<Line, 'itemId' | 'road'>): string => (isUnsure(l) ? '확인 전' : ROAD_TAG[l.road])

/** 줄의 값. 값은 저장하지 않고 지금 표로 계산한다 (대형폐기물만 값이 있다) */
export function lineValue(line: Line, area: Area | null, table: FeeTable | null): LineValue {
  if (line.road === 'free') return { kind: 'free' }
  if (line.road !== 'large') return { kind: 'tag', tag: roadTag(line) }
  if (!area) return { kind: 'unknown', reason: 'noarea' }
  if (!table) return { kind: 'unknown', reason: 'nodata' }
  const rows = rowsFor(table, lineNames(line))
  const row = line.spec ? rows.find((r) => r.spec === line.spec) : rows.length === 1 ? rows[0] : undefined
  if (!row) return rows.length ? { kind: 'unknown', reason: 'nospec' } : { kind: 'unknown', reason: 'nodata' }
  return { kind: 'amount', each: row.fee, total: row.fee * line.qty, spec: row.spec }
}

/** 표가 바뀌어 단가가 달라졌나 (같은 동네에서 본 값과 비교) */
export function changedFrom(line: Line, v: LineValue, area: Area | null): number | null {
  if (v.kind !== 'amount' || !line.seen || !area || line.seen.area !== areaKey(area)) return null
  return line.seen.fee !== v.each ? line.seen.fee : null
}

export interface Summary {
  /** 물건 수(개수 합) */
  count: number
  /** 값을 아는 대형폐기물 합계(원) */
  total: number
  /** 값을 아는 대형폐기물 줄이 있나 */
  hasTotal: boolean
  /** 값 모르는 대형폐기물 개수 */
  unknown: number
  free: number
}

export function summarize(lines: Line[], vals: LineValue[]): Summary {
  const s: Summary = { count: 0, total: 0, hasTotal: false, unknown: 0, free: 0 }
  lines.forEach((l, i) => {
    s.count += l.qty
    const v = vals[i]
    if (v.kind === 'free') s.free += l.qty
    else if (v.kind === 'amount') ((s.total += v.total), (s.hasTotal = true))
    else if (v.kind === 'unknown') s.unknown += l.qty
  })
  return s
}

export const won = (n: number): string => `${n.toLocaleString('ko-KR')}원`
export const sumText = (s: Summary): string => (s.hasTotal ? won(s.total) : '확인 필요')

export const QTY_MAX = 99
/** 개수 칸 글자를 1~99 정수로 */
export const clampQty = (v: string | number): number => Math.min(QTY_MAX, Math.max(1, Math.floor(Number(v)) || 1))
export const NAME_MAX = 30

/** 담기: 같은 물건 · 같은 규격은 개수를 합친다. 이미 신고했거나 내놓은 줄에는 섞지 않는다 */
export function addLine(lines: Line[], add: Line): Line[] {
  const fresh = (l: Line) => !l.done.report && !l.done.reserve && !l.done.out
  const i = lines.findIndex((l) => l.name === add.name && l.road === add.road && l.spec === add.spec && l.itemId === add.itemId && fresh(l))
  if (i < 0) return [...lines, add]
  return lines.map((l, k) => (k === i ? { ...l, qty: clampQty(l.qty + add.qty) } : l))
}

/** 뺀 줄을 있던 자리에 되돌린다 */
export function restoreLines(lines: Line[], gone: { at: number; line: Line }[]): Line[] {
  const out = [...lines]
  for (const g of [...gone].sort((a, b) => a.at - b.at)) if (!out.some((l) => l.id === g.line.id)) out.splice(g.at, 0, g.line)
  return out
}

/** 남은 처리 수 (「신고 2 · 내놓음 3」) */
export function leftText(lines: Line[]): string {
  return (['reserve', 'report', 'out'] as ActKey[])
    .map((a) => ({ a, n: lines.filter((l) => actsFor(l.road).includes(a) && !l.done[a]).length }))
    .filter((x) => x.n > 0)
    .map((x) => `${ACT_LABEL[x.a]} ${x.n}`)
    .join(' · ')
}

export const lineGroup = (r: RoadKind): 'free' | 'large' | 'etc' => (r === 'free' ? 'free' : r === 'large' ? 'large' : 'etc')

export function newLine(p: { itemId: string; name: string; road: RoadKind; spec: string; qty: number; area: Area | null; fee?: number; today: DateStr; id: string }): Line {
  return {
    id: p.id,
    itemId: p.itemId,
    name: p.name,
    road: p.road,
    spec: p.spec,
    qty: p.qty,
    area: p.area ? areaKey(p.area) : '',
    done: {},
    from: 'direct',
    added: p.today,
    seen: p.area && p.fee !== undefined ? { area: areaKey(p.area), fee: p.fee } : undefined,
  }
}

/** 담을 때 고를 수 있는 길. 직접 적은 물건은 전부, 사전 물건은 안내에 적은 길(지금 줄의 길 포함) */
export function itemRoads(itemId: string, now?: RoadKind): RoadKind[] {
  const it = itemById(itemId)
  const list: RoadKind[] = it ? it.roads.map((r) => r.kind) : ['other', 'large', 'free', 'box', 'rec', 'bag']
  return [...new Set(now ? [...list, now] : list)]
}

/* ---------- 기한 ---------- */

export interface DueState {
  /** 기한 날짜(직접 정한 것) */
  date: DateStr
  /** 우리 집 이사일을 따르나. 직접 바꾸면 끊긴다. 저장이 없으면 따른다 */
  follow: boolean
}

export function normalizeDue(raw: unknown): DueState {
  const r = (raw ?? {}) as Record<string, unknown>
  return { date: typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : '', follow: r.follow !== false }
}

/** 지금 쓰는 기한. 이사일을 따르면 이사일, 아니면 직접 정한 날 */
export function effectiveDue(d: DueState, moveDate: string): DateStr | null {
  const v = d.follow ? moveDate : d.date
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null
}

/** 기한까지 남은 날 (지났으면 음수) */
export const dueDays = (due: DateStr, today: DateStr): number => daysBetween(today, due)

export const dueText = (d: number, follow: boolean): string => {
  const w = follow ? '이사' : '기한'
  return d > 0 ? `${w} D-${d}` : d === 0 ? `${w} 오늘` : `${w} ${-d}일 지남`
}

/* ---------- 글로 복사 ---------- */

/** 물건 · 규격 · 값 · 합계 · 기준일만 (처리 표시 · 동네 이름은 넣지 않음) */
export function listText(lines: Line[], vals: LineValue[], sum: Summary, asOf?: string): string {
  const rows = lines.map((l, i) => {
    const v = vals[i]
    const val = v.kind === 'free' ? '무료' : v.kind === 'amount' ? won(v.total) : v.kind === 'tag' ? v.tag : '수수료 확인 필요'
    const spec = v.kind === 'amount' ? v.spec : l.spec
    return [l.name, spec, `${l.qty}개`, val].filter(Boolean).join(' · ')
  })
  const skip = sum.hasTotal && sum.unknown > 0 ? `, 확인 필요 ${sum.unknown}개 제외` : ''
  const total = sum.hasTotal || sum.unknown > 0 ? `수수료 합계 ${sumText(sum)} (운반비 별도${skip})` : ''
  const foot = [total, asOf ? `기준일 ${asOf}` : ''].filter(Boolean)
  return [...rows, ...foot].join('\n')
}

