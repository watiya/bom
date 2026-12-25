// 이사 할 일. 단독 앱 이사해봄 lib/tasks.ts 의 항목과 문구를 옮기고, 기한은 우리 집 이사일을 기준으로 셈한다.
// 법 · 기한은 바뀌니 「기관에서 확인」을 화면에 함께 둔다 (확인한 날 CHECKED)
import type { Contract } from '../../lib/home'
import { daysBetween } from '../../lib/services'

export const CHECKED = '2026-12-02'
/** 전월세 신고: 보증금 6천만원 또는 월세 30만원 초과, 계약한 날부터 30일 (국토교통부 보도자료, 확인 2026-12-25) */
export const REPORT_DAYS = 30

export interface Link {
  label: string
  url: string
}
export type TaskGroup = 'pre' | 'day' | 'post'
export const GROUPS: { id: TaskGroup; label: string }[] = [
  { id: 'pre', label: '이사 전' },
  { id: 'day', label: '이사 당일' },
  { id: 'post', label: '이사 뒤' },
]

export interface Task {
  id: string
  group: TaskGroup
  title: string
  /** 줄 아래 한 줄 */
  why: string
  /** 이사일에서 며칠 뒤(음수는 앞) */
  offset: number
  links?: Link[]
  /** 보증금이 있는 계약에만 필요한 일. 계약 유형이 자가면 뺌 */
  lease?: true
  /** 기한을 이사일이 아니라 계약한 날에서 세는 일(며칠 뒤) */
  fromSign?: number
}

const L = {
  iros: { label: '인터넷등기소', url: 'https://www.iros.go.kr' },
  rtms: { label: '부동산거래관리시스템', url: 'https://rtms.molit.go.kr' },
  gov24: { label: '정부24', url: 'https://www.gov.kr' },
}

export const TASKS: Task[] = [
  { id: 'report', group: 'pre', title: '전월세 신고', why: '보증금 6천만원 또는 월세 30만원을 넘는 계약은 계약한 날부터 30일 안에 신고. 늦으면 과태료. 일부 군 지역은 대상 아님', offset: 0, fromSign: REPORT_DAYS, links: [L.rtms], lease: true },
  { id: 'bill', group: 'pre', title: '관리비 · 공과금 정산', why: '나가는 집의 관리비와 공과금을 이사 날짜 기준으로 정산', offset: -3 },
  { id: 'reg3', group: 'day', title: '잔금 보내기 전 등기부 확인', why: '잔금을 보내기 바로 전에 한 번 더. 바뀐 게 있으면 보내지 않고 중개사와 상의', offset: 0, links: [L.iros] },
  { id: 'meter', group: 'day', title: '계량기 사진', why: '전기 · 수도 · 가스 계량기 숫자를 사진으로. 앞 세입자 요금과 나누는 기준', offset: 0 },
  { id: 'keys', group: 'day', title: '열쇠 · 현관 비밀번호 받기', why: '현관 · 우편함 · 공동현관 비밀번호까지', offset: 0 },
  { id: 'room', group: 'day', title: '집 상태 사진', why: '흠집 · 곰팡이 · 고장 난 곳을 짐 들이기 전에 사진으로. 나갈 때 원래 상태의 증거', offset: 0 },
  { id: 'gas', group: 'day', title: '도시가스 연결 신청', why: '지역 도시가스 회사에 전입 신청. 기사 방문 날짜 잡기', offset: 0 },
  { id: 'junip', group: 'post', title: '전입신고', why: '이사한 날부터 14일 안. 늦으면 과태료', offset: 14, links: [L.gov24] },
  { id: 'fixed', group: 'post', title: '확정일자', why: '보증금을 먼저 돌려받을 권리의 요건. 전입신고와 같은 날 받기 권장', offset: 0, links: [L.iros, L.gov24], lease: true },
  { id: 'addr', group: 'post', title: '주소 바꾸기', why: '은행 · 카드 · 보험 · 택배 앱 · 통신사 · 인터넷 주소', offset: 14 },
]

export const addDays = (d: string, n: number): string => {
  const t = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`
}

/** 「12.8」 꼴 */
export const shortDate = (d: string) => `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`

/** 「기한 12월 8일」. 계약한 날을 모르면 세는 법만 */
export const dueText = (i: Item) => (i.loose ? `계약한 날부터 ${i.task.fromSign}일 안` : `기한 ${shortDate(i.due)}`)

/** D-7 · D-day · D+3 */
export function dday(left: number): string {
  return left === 0 ? 'D-day' : left > 0 ? `D-${left}` : `D+${-left}`
}

/** 이사 주간 큰 제목: 이사일이 지나면 D+n 대신 지난 날로 */
export const weekTitle = (left: number) => (left > 0 ? `이사일까지 ${dday(left)}` : left === 0 ? '오늘 이사' : `이사한 지 ${-left}일`)

export interface Item {
  task: Task
  due: string
  /** 계약한 날을 몰라 due 를 이사일로 둔 일. 화면에는 날짜 대신 「계약한 날부터 30일 안」 */
  loose?: true
  /** 처리한 날, 안 했으면 null */
  done: string | null
}

/** 처리한 일 기록: 할 일 id → 처리한 날 */
export type DoneMap = Record<string, string>

export function itemsFor(moveDate: string, done: DoneMap, contract: Contract | null = null, signedAt = ''): Item[] {
  if (!moveDate) return []
  return TASKS.filter((t) => !(t.lease && contract === 'own')).map((task) => ({
    task,
    due: task.fromSign && signedAt ? addDays(signedAt, task.fromSign) : addDays(moveDate, task.offset),
    ...(task.fromSign && !signedAt ? { loose: true as const } : {}),
    done: done[task.id] ?? null,
  }))
}

export const byGroup = (items: Item[], g: TaskGroup) => items.filter((i) => i.task.group === g)
export const remaining = (items: Item[]) => items.filter((i) => !i.done)
export const byDue = (items: Item[]) => [...items].sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))

/** 오늘 줄에 올릴 일: 안 한 일 중 기한이 오늘부터 7일 안이거나 이미 지난 것(기한을 모르는 일은 뺌). due = 남은 날(음수 = 지남) */
export function nearItems(items: Item[], today: string, within = 7): { item: Item; due: number }[] {
  return remaining(items)
    .filter((item) => !item.loose)
    .map((item) => ({ item, due: daysBetween(today, item.due) }))
    .filter((x) => x.due <= within)
    .sort((a, b) => a.due - b.due)
}

export function normalizeDone(raw: unknown): DoneMap {
  const out: DoneMap = {}
  if (!raw || typeof raw !== 'object') return out
  for (const t of TASKS) {
    const v = (raw as Record<string, unknown>)[t.id]
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) out[t.id] = v
  }
  return out
}
