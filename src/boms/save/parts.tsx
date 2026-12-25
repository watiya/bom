// 아끼기 화면 공통 조각: 달 고르기, 하위 탭, 비교 글, 막대, 다른 봄으로 가기
import { useState, type CSSProperties, type ReactNode } from 'react'
import { navigate } from '../../router'
import { Pills } from '../../ui'
import { SERVICES, enable, type ServiceId } from '../../lib/services'
import { getServices, setServices } from '../../lib/store'
import { kindCompare, zeroBase, type Cmp } from './calc'
import { addMonths, monthChip, monthLabel, type Bill, type Kind, type Month } from './model'
import { setCutKind, setViewMonth } from './store'

export const dotPoint = { ['--c' as string]: 'var(--point)' } as CSSProperties

/** 머리줄 오른쪽 「‹ 12월 ›」. 이번 달보다 뒤로는 못 간다 */
export function MonthNav({ month, now }: { month: Month; now: Month }) {
  return (
    <span className="btn sm sv-mo">
      <button type="button" aria-label="이전 달" onClick={() => setViewMonth(addMonths(month, -1))}>
        ‹
      </button>
      {monthChip(month, now)}
      <button type="button" aria-label="다음 달" disabled={month >= now} onClick={() => setViewMonth(addMonths(month, 1))}>
        ›
      </button>
    </span>
  )
}

const TABS = ['이번 달', '흐름', '줄이기']
const TAB_PATH = ['/save', '/save/trend', '/save/cut']
export const SubTabs = ({ on }: { on: 0 | 1 | 2 }) => <Pills items={TABS} on={TABS[on]} onPick={(t) => (t === '줄이기' && setCutKind(null), navigate(TAB_PATH[TABS.indexOf(t)]))} />

/** 꺼진 봄이면 켜고 간다 (켠 봄 맨 아래로) */
export function goBom(bom: ServiceId, to: string, state: object = {}) {
  if (getServices().off.includes(bom)) setServices(enable(getServices(), bom))
  navigate(to, false, state)
}
export const isBomOn = (bom: ServiceId): boolean => !getServices().off.includes(bom)
export const bomName = (bom: ServiceId): string => SERVICES[bom].name

/** 바깥 누리집 링크. 새 창으로 */
export const Ext = ({ href, className, children }: { href: string; className?: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer noopener" className={className}>
    {children}
  </a>
)

// ---- 비교 글 ----
const arrow = (c: Cmp) => (c.dir === 'up' ? '▲' : c.dir === 'down' ? '▼' : '=')
const piece = (c: Cmp, what: string) => (c.dir === 'same' ? `${what} 같음` : `${arrow(c)} ${c.pct}% ${what}`)

/** 기준 달 이름. 이번 달을 볼 때만 「지난달」이라 하고, 지난 달을 볼 때는 달을 그대로 적는다 */
export function baseWord(basis: 'yoy' | 'prev', month: Month, now: Month): string {
  if (month === now) return basis === 'yoy' ? '작년 같은 달' : '지난달'
  return monthChip(addMonths(month, basis === 'yoy' ? -12 : -1), month)
}

/** 「▲ n% 작년 · ▼ n% 지난달」. 기준이 0원이거나 기록이 없으면 그 까닭 */
export function CmpText({ bills, kind, month, now }: { bills: Bill[]; kind: Kind; month: Month; now: Month }) {
  const c = kindCompare(bills, kind, month)
  const parts: [Cmp, string][] = []
  if (c?.yoy) parts.push([c.yoy, month === now ? '작년' : baseWord('yoy', month, now)])
  if (c?.prev) parts.push([c.prev, baseWord('prev', month, now)])
  if (!parts.length) {
    const z = zeroBase(bills, kind, month)
    return <>{z ? `${baseWord(z, month, now)} 0원` : '비교할 지난 기록 없음'}</>
  }
  return (
    <>
      {parts.map(([x, w], i) => (
        <span key={w}>
          {i > 0 && ' · '}
          {i === 0 ? <b>{piece(x, w)}</b> : piece(x, w)}
        </span>
      ))}
    </>
  )
}

/** 합계 지난달 대비 한 줄 조각 */
export const diffWord = (d: number): string => (d > 0 ? '높음' : d < 0 ? '낮음' : '같음')

/** 긴 줄 묶음: 처음 n 개만 보이고 나머지는 눌러서 */
export function More<T>({ list, n, row }: { list: T[]; n: number; row: (x: T) => ReactNode }) {
  const [all, setAll] = useState(false)
  return (
    <>
      {(all ? list : list.slice(0, n)).map(row)}
      {!all && list.length > n && (
        <button type="button" className="sv-more" onClick={() => setAll(true)}>
          {list.length - n}달 더 보기
        </button>
      )}
    </>
  )
}

/** 지난 달을 보는 중이면 알리고 돌아갈 길을 준다 */
export const PastHint = ({ month, now, what }: { month: Month; now: Month; what: string }) =>
  month === now ? null : (
    <div className="hint">
      <span>
        {monthLabel(month)} {what}
      </span>
      <button type="button" className="act" onClick={() => setViewMonth(null)}>
        이번 달로
      </button>
    </div>
  )
