// 자료 어댑터: 동네 + 물건 -> 대형폐기물 값 | 자료 없음, 동네 -> 배출 요일 | 자료 없음.
// 값 표와 배출 요일 표(공공데이터 15114146 · 15025450)는 아직 받지 않았다. tables.ts 가 비어 있는 동안 어댑터는 「자료 없음」으로 답하고 화면이 그 상태를 그린다.
// 표를 받으면 tables.ts 에 채우기만 하면 되고 화면 쪽은 그대로다.
import { DAY_TABLES, FEE_TABLES } from './tables'
import { REGION_URL } from './data'
import { LARGE_URLS } from './links'

export interface Area {
  sido: string
  sigungu: string
  /** 배출 요일 자료에 구역이 여럿일 때 고른 관리구역 */
  zone?: string
}

export interface FeeRow {
  name: string
  spec: string
  /** 원. 0 이면 무료 */
  fee: number
}
export interface FeeTable {
  asOf: string
  org: string
  rows: FeeRow[]
}
export interface DayRow {
  label: string
  when: string
}
export interface DayZone {
  name: string
  rows: DayRow[]
}
export interface DayTable {
  asOf: string
  dept?: string
  contact?: string
  zones: DayZone[]
}

export type Lookup<T> = { status: 'ok'; data: T } | { status: 'nodata' }

const SIDO: Record<string, string> = {
  서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 광주광역시: '광주', 대전광역시: '대전', 울산광역시: '울산', 세종특별자치시: '세종',
  경기도: '경기', 강원도: '강원', 강원특별자치도: '강원', 충청북도: '충북', 충청남도: '충남', 전라북도: '전북', 전북특별자치도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남', 제주특별자치도: '제주', 제주도: '제주',
  전남광주통합특별시: '전남광주',
}

/** 「서울특별시」 · 「서울시」 · 「서울」 이 같은 키가 되게 줄인다 */
export function sidoShort(s: string): string {
  const t = s.replace(/\s+/g, '')
  if (SIDO[t]) return SIDO[t]
  return t.replace(/시$/, '')
}

/** 자료를 찾을 때 쓰는 시도. 합쳐진 「전남광주」는 구면 광주, 시 · 군이면 전남으로 본다 */
export function sidoOf(a: Pick<Area, 'sido' | 'sigungu'>): string {
  const s = sidoShort(a.sido)
  return s === '전남광주' ? (/구$/.test(a.sigungu.trim()) ? '광주' : '전남') : s
}

// 지역별 안내 쪽의 시도 자리 표시(id). 2026-12-25 에 연 쪽에서 옮김
export const SIDO_LIST = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주']
/** 구청 안내로 가는 길: 누리집 지역별 안내. 동네를 알면 그 시도 자리로 바로 내려간다 */
export function regionUrl(area: Pick<Area, 'sido' | 'sigungu'> | null): string {
  const s = area ? sidoOf(area) : ''
  // 전남은 광주와 한 자리(city05)에 있고 city14 는 비어 있다
  const i = SIDO_LIST.indexOf(s === '전남' ? '광주' : s)
  return i < 0 ? REGION_URL : `${REGION_URL}#city${String(i + 1).padStart(2, '0')}`
}

/** 표를 찾는 키: 줄인 시도 + 공백 뺀 시군구 */
export const areaKey = (a: Pick<Area, 'sido' | 'sigungu'>): string => `${sidoOf(a)}|${a.sigungu.replace(/\s+/g, '')}`

/** 이름이 바뀐 구. 둘로 나뉜 인천 중구 · 서구는 어느 쪽인지 알 수 없어 넣지 않는다 */
const RENAMED: Record<string, string> = { '인천|동구': '인천|제물포구' }
/** 우리 구 공식 대형폐기물 안내. 모르면 null (화면은 누리집 지역별 안내로 보낸다) */
export function largeUrl(area: Pick<Area, 'sido' | 'sigungu'> | null): string | null {
  if (!area) return null
  const k = areaKey(area)
  return LARGE_URLS[RENAMED[k] ?? k] ?? null
}

export function feeLookup(area: Area | null, tables: Record<string, FeeTable> = FEE_TABLES): Lookup<FeeTable> {
  const t = area ? tables[areaKey(area)] : undefined
  return t && t.rows.length > 0 ? { status: 'ok', data: t } : { status: 'nodata' }
}

/** 수수료 표 · 요일 표를 하나라도 받았나. 하나도 없으면 「동네 고르면 값 표시」 같은 약속을 하지 않는다 */
export const hasFeeTables = () => Object.keys(FEE_TABLES).length > 0
export const hasDayTables = () => Object.keys(DAY_TABLES).length > 0

export function dayLookup(area: Area | null, tables: Record<string, DayTable> = DAY_TABLES): Lookup<DayTable> {
  const t = area ? tables[areaKey(area)] : undefined
  return t && t.zones.length > 0 ? { status: 'ok', data: t } : { status: 'nodata' }
}

const norm = (s: string) => s.replace(/[\s·.\-_()]/g, '').toLowerCase()
export { norm }

/** 우리 구 표에서 이 물건 이름(별칭 포함)에 걸리는 줄 */
export function rowsFor(table: FeeTable, names: string[]): FeeRow[] {
  const ns = names.map(norm).filter(Boolean)
  return table.rows.filter((r) => {
    const rn = norm(r.name)
    return ns.some((n) => rn.includes(n))
  })
}

/** 사전 물건 이름에 안 걸리는, 우리 구 표에만 있는 이름들 (이름만, 겹침 없이) */
export function tableOnlyNames(table: FeeTable, known: string[][]): string[] {
  const ks = known.flat().map(norm)
  const out: string[] = []
  for (const r of table.rows) {
    const rn = norm(r.name)
    if (ks.some((k) => rn.includes(k))) continue
    if (!out.some((o) => norm(o) === rn)) out.push(r.name)
  }
  return out
}
