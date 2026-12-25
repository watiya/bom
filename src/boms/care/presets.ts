// 관리 기본 목록 8개(코드 안 정적 자료). 주기 · 출처 · 확인일은 chaenggyeobom/RESEARCH.md 1절, IA 4절 표 그대로 (BOM-IA 4-2)
// 근거가 없는 칸은 null 로 비운다. 숫자를 지어내지 않는다
import type { Cycle, Item, Lead } from './model'

export type PresetKind = 'check' | 'clean' | 'replace' | 'visit'
export const KIND_LABEL: Record<PresetKind, string> = { check: '점검', clean: '청소', replace: '교체', visit: '기사 방문 점검' }

export const CHECKED = '2026-12-09'

export interface Source {
  label: string
  url: string
  /** 있으면 그 제조사를 골랐을 때만 보임 */
  makers?: string[]
}

export interface Preset {
  id: string
  name: string
  kind: PresetKind
  /** 줄 이름표에 쓰는 종류 글자(기본은 KIND_LABEL) */
  kindLabel?: string
  /** 기록에 남는 제목 */
  doneTitle: string
  /** CR-ADD 줄 설명 */
  pickMeta: string
  /** 제조사별 주기. 키는 maker · 도시가스는 cook | heat. null = 근거 없음 */
  cycles: Record<string, Cycle | null>
  /** 처음 고르는 키 */
  def: string
  /** 제조사 고르기가 있으면 보일 키(순서대로) */
  makers?: string[]
  months?: number[]
  baseMonth?: number
  /** 기기 표시등이 1차 기준인 것 */
  indicator?: boolean
  /** 렌털 켜기가 있는 것 */
  rentalOk?: boolean
  sources: Source[]
  /** 출처 줄 아래 덧붙이는 한 줄 */
  note?: string
  /** 근거가 없어 주기를 비워 둔 경우의 안내 */
  noCycleNote?: string
}

export const MAKER_LABEL: Record<string, string> = { lg: 'LG', samsung: '삼성', etc: '그 밖' }

const mo = (n: number): Cycle => ({ n, unit: 'month' })
const wk = (n: number): Cycle => ({ n, unit: 'week' })

export const PRESETS: Preset[] = [
  {
    id: 'citygas',
    name: '도시가스 안전점검',
    kind: 'visit',
    doneTitle: '도시가스 안전점검',
    pickMeta: '기사 방문 점검 · 지역 도시가스사 기준',
    cycles: { cook: mo(12), heat: mo(6) },
    def: 'heat',
    sources: [
      { label: '서울도시가스 안전점검 안내', url: 'https://www.seoulgas.co.kr/mobile/customer/checkSafety' },
      { label: '대성청정에너지 FAQ', url: 'https://www.daesungcleanenergy.co.kr/service/faq?tab=106' },
    ],
    note: '도시가스사가 방문해서 하는 점검 · 지역 도시가스사마다 다를 수 있음',
  },
  {
    id: 'boiler',
    name: '보일러 점검',
    kind: 'check',
    doneTitle: '보일러 점검',
    pickMeta: '점검 · 1년마다, 난방 전',
    cycles: { etc: mo(12) },
    def: 'etc',
    baseMonth: 10,
    sources: [{ label: '행정안전부 정책브리핑(2017-11-23)', url: 'https://www.korea.kr/briefing/policyBriefingView.do?newsId=148845160' }],
    note: '난방 시작 전 점검 · 1년 1회는 언론 보도 기준, 공식 기준 확인 전',
  },
  {
    id: 'ac',
    name: '에어컨 먼지 필터',
    kind: 'clean',
    doneTitle: '에어컨 먼지 필터 청소',
    pickMeta: '청소 · 제조사별 주기',
    cycles: { lg: wk(2), samsung: wk(4), etc: wk(2) },
    def: 'etc',
    makers: ['lg', 'samsung', 'etc'],
    months: [6, 7, 8, 9],
    indicator: true,
    sources: [
      { label: 'LG전자 안내', url: 'https://www.lge.co.kr/story/user-guide/air-conditioner-filter-maintenance', makers: ['lg', 'etc'] },
      { label: '삼성전자서비스 안내', url: 'https://www.samsungsvc.co.kr/solution/964245', makers: ['samsung'] },
    ],
  },
  {
    id: 'purifier',
    name: '공기청정기 필터',
    kind: 'replace',
    doneTitle: '공기청정기 필터 교체',
    pickMeta: '교체 · 제조사별 주기',
    cycles: { lg: mo(12), samsung: mo(12), etc: mo(12) },
    def: 'etc',
    makers: ['lg', 'samsung', 'etc'],
    indicator: true,
    rentalOk: true,
    sources: [
      { label: 'LG전자 안내', url: 'https://www.lge.co.kr/support/solutions-20150135546132', makers: ['lg', 'etc'] },
      { label: '삼성전자서비스 안내', url: 'https://www.samsungsvc.co.kr/solution/37614', makers: ['samsung'] },
    ],
    note: '삼성은 교체 표시등이 켜지면, 보통 약 1년',
  },
  {
    id: 'water',
    name: '정수기 필터',
    kind: 'replace',
    doneTitle: '정수기 필터 교체',
    pickMeta: '교체 · 제조사별 주기',
    cycles: { lg: mo(6), samsung: mo(12), etc: null },
    def: 'lg',
    makers: ['lg', 'samsung', 'etc'],
    indicator: true,
    rentalOk: true,
    sources: [
      { label: 'LG전자 안내(오브제 A1 필터 기준)', url: 'https://www.lge.co.kr/support/solutions-20152425982680', makers: ['lg'] },
      { label: '삼성전자서비스 안내', url: 'https://www.samsungsvc.co.kr/solution/1589042', makers: ['samsung'] },
    ],
    noCycleNote: '공식 주기를 확인하지 못해 비워 둠',
  },
  {
    id: 'extinguisher',
    name: '소화기',
    kind: 'check',
    kindLabel: '확인',
    doneTitle: '소화기 확인',
    pickMeta: '확인 · 1개월마다',
    cycles: { etc: mo(1) },
    def: 'etc',
    sources: [
      { label: '소방청(2019-10-22)', url: 'https://www.korea.kr/news/cardnewsView.do?newsId=148865819' },
      { label: '소방방재청(2010-06-01)', url: 'https://m.korea.kr/briefing/pressReleaseView.do?newsId=155528298' },
    ],
    note: '압력계 녹색 · 용기 변형 · 안전핀 확인 · 교체는 제조연월 + 10년',
  },
  {
    id: 'alarm',
    name: '화재경보기',
    kind: 'check',
    kindLabel: '확인',
    doneTitle: '화재경보기 작동 확인',
    pickMeta: '확인 · 1개월마다',
    cycles: { etc: mo(1) },
    def: 'etc',
    sources: [
      { label: '소방방재청(2010-06-01)', url: 'https://m.korea.kr/briefing/pressReleaseView.do?newsId=155528298' },
      { label: '경기도 소식지(2025-03)', url: 'https://www.gg.go.kr/myggd/vol189/3_3.php' },
    ],
    note: '건전지 수명 약 10년 안내만 있어 교환 주기는 넣지 않음',
  },
  {
    id: 'washer',
    name: '세탁기 통세척',
    kind: 'clean',
    doneTitle: '세탁기 통세척',
    pickMeta: '청소 · 한 달마다',
    cycles: { lg: mo(1), etc: mo(1) },
    def: 'etc',
    makers: ['lg', 'etc'],
    indicator: true,
    sources: [{ label: 'LG전자 안내', url: 'https://www.lge.co.kr/support/solutions-1430888637954', makers: ['lg', 'etc'] }],
    note: '제조사 기준 세탁 30회, 앱은 세탁 횟수를 몰라 한 달로 보임',
  },
]

export const presetOf = (id?: string): Preset | undefined => PRESETS.find((p) => p.id === id)

/** 종류별 미리 볼 때 기본값: 필터 · 청소는 당일, 점검 · 교체는 1주 전 (챙 4) */
export const defaultLead = (k: PresetKind): Lead => (k === 'clean' ? 0 : 7)

export const kindLabelOf = (p: Preset) => p.kindLabel ?? KIND_LABEL[p.kind]

/** 물건 줄 이름표: 기본 목록에서 왔으면 종류, 직접 넣은 일은 없음 (결정 33) */
export const tagOf = (it: Pick<Item, 'preset'>): string => {
  const p = presetOf(it.preset)
  return p ? kindLabelOf(p) : ''
}

/** 고른 제조사의 주기 */
export const presetCycle = (p: Preset, key: string): Cycle | null => (key in p.cycles ? p.cycles[key] : p.cycles[p.def])
