// 이사 안 전환: 지금 단계 · 가격 확인 · 후보 · 이사 할 일 (계약 확인은 전환에 두지 않음)
import { useLayoutEffect, useRef } from 'react'
import { navigate } from '../../router'
import { useMove } from './state'

const TABS = [
  { t: '지금 단계', to: '/move' },
  { t: '가격 확인', to: '/move/price' },
  { t: '후보', to: '/move/candidates' },
  { t: '이사 할 일', to: '/move/todo' },
] as const

export type MoveTab = (typeof TABS)[number]['t']

/** 이사 주간이면 이사 할 일 옆에 작은 점 */
export function MoveTabs({ on }: { on: MoveTab }) {
  const dot = useMove().phase === 'week'
  const row = useRef<HTMLDivElement>(null)
  // 좁은 화면에서 고른 칩이 오른쪽 밖에 있으면 보이는 데까지 민다
  useLayoutEffect(() => {
    const el = row.current
    const sel = el?.querySelector<HTMLElement>('.on')
    if (el && sel) el.scrollLeft = Math.max(0, sel.offsetLeft + sel.offsetWidth + 16 - el.clientWidth)
  }, [on])
  return (
    <div className="chiprow" ref={row}>
      {TABS.map(({ t, to }) => (
        <button key={t} type="button" className={`pill${t === on ? ' on' : ''}`} aria-current={t === on ? 'page' : undefined} onClick={() => window.location.pathname !== to && navigate(to)}>
          {t}
          {t === '이사 할 일' && dot && <span className="dt" />}
        </button>
      ))}
    </div>
  )
}
