// 이사 안 전환: 지금 단계 · 가격 확인 · 후보 · 이사 할 일 (계약 확인은 전환에 두지 않음)
import { navigate } from '../../router'

const TABS = [
  { t: '지금 단계', to: '/move' },
  { t: '가격 확인', to: '/move/price' },
  { t: '후보', to: '/move/candidates' },
  { t: '이사 할 일', to: '/move/todo' },
] as const

export type MoveTab = (typeof TABS)[number]['t']

/** dot = 이사 할 일 옆 작은 점(이사 주간) */
export function MoveTabs({ on, dot }: { on: MoveTab; dot?: boolean }) {
  return (
    <div className="chiprow">
      {TABS.map(({ t, to }) => (
        <button key={t} type="button" className={`pill${t === on ? ' on' : ''}`} onClick={() => t !== on && navigate(to)}>
          {t}
          {t === '이사 할 일' && dot && <span className="dt" />}
        </button>
      ))}
    </div>
  )
}
