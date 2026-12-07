import type { ReactNode } from 'react'

export const TABS = ['메인', '이사', '고장', '장보기', '관리']

export function Tabs({ on, tabs = TABS }: { on: string; tabs?: string[] }) {
  return (
    <nav className="sh-tabs" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }} aria-label="하단 탭">
      {tabs.map((t) => (
        <div key={t} className={`sh-tab${t === on ? ' on' : ''}`}>
          <i />
          <span>{t}</span>
        </div>
      ))}
    </nav>
  )
}

/** 390 폭 폰 틀. cut: 아래(또는 위)로 이어지는 화면 표시 */
export function Phone({ children, tab, tabs, cut, label }: { children: ReactNode; tab?: string; tabs?: string[]; cut?: 'bottom' | 'top' | 'both'; label?: string }) {
  return (
    <div className="sh-col">
      <p className="sh-label">{label ?? ''}</p>
      <div className={`sh-phone${tab ? ' has-tabs' : ''}`}>
        <div className="sh-body">{children}</div>
        {(cut === 'bottom' || cut === 'both') && <div className="sh-cut">아래로 이어짐</div>}
        {(cut === 'top' || cut === 'both') && <div className="sh-cut top">위 칸 이어짐</div>}
        {tab && <Tabs on={tab} tabs={tabs} />}
      </div>
    </div>
  )
}

export function Page({ children }: { children: ReactNode }) {
  return <div className="sh">{children}</div>
}

export function Head({ title, back, right }: { title: string; back?: boolean; right?: ReactNode }) {
  return (
    <header className={`sh-head${back ? ' sub' : ''}`}>
      {back && <span className="sh-btn sm">&lsaquo; 뒤로</span>}
      <h1>{title}</h1>
      {right}
    </header>
  )
}

export function Seg({ items, on }: { items: string[]; on: string }) {
  return (
    <div className="sh-seg" role="tablist">
      {items.map((t) => (
        <span key={t} role="tab" aria-selected={t === on} className={t === on ? 'on' : ''}>
          {t}
        </span>
      ))}
    </div>
  )
}

export function Ex() {
  return <em className="sh-ex">예시</em>
}
