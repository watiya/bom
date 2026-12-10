// 아끼기 화면 공통 조각: 달 고르기, 하위 탭, 비교 글, 막대, 다른 봄으로 가기
import type { CSSProperties, ReactNode } from 'react'
import { navigate } from '../../router'
import { Pills } from '../../ui'
import { SERVICES, enable, type ServiceId } from '../../lib/services'
import { getServices, setServices } from '../../lib/store'
import { type Bars, type Cmp, type KindCompare } from './calc'
import { addMonths, monthChip, monthNum, type Month } from './model'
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

/** 「▲ n% 작년 · ▼ n% 지난달」. 없으면 null */
export function CmpText({ c }: { c: KindCompare | null }) {
  if (!c || (!c.yoy && !c.prev)) return null
  const parts: [Cmp, string][] = []
  if (c.yoy) parts.push([c.yoy, '작년'])
  if (c.prev) parts.push([c.prev, '지난달'])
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

/** 막대 한 줄 아래 달 숫자 */
const monthNos = (months: Month[], nowIdx: number) => (
  <div className="ml">
    {months.map((m, i) => (
      <span key={m} className={i === nowIdx ? 'now' : undefined}>
        {monthNum(m)}
      </span>
    ))}
  </div>
)

/** 12달 막대 하나(한 항목). 마지막 칸이 보는 달, 점선은 작년 같은 달 */
export function BarChart({ months, bars, topRight }: { months: Month[]; bars: Bars; topRight: string }) {
  const last = months.length - 1
  return (
    <div className="chart">
      <div className="top">
        <span>최근 12달</span>
        <span>{topRight}</span>
      </div>
      <div className="bars">
        {bars.heights.map((h, i) => (
          <div key={months[i]} className={`b${i === last ? ' now' : ''}`}>
            <i style={{ ['--h' as string]: `${h}%` } as CSSProperties} />
            {i === last && bars.refPct !== null && <em style={{ ['--y' as string]: `${bars.refPct}%` } as CSSProperties} />}
          </div>
        ))}
      </div>
      {monthNos(months, last)}
      <div className="lg">
        <span>
          <b className="pt" />
          이번 달
        </span>
        {bars.refPct !== null && (
          <span>
            <b className="da" />
            작년 같은 달
          </span>
        )}
      </div>
    </div>
  )
}
