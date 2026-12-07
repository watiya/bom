import type { ReactNode } from 'react'

export const TABS = ['메인', '이사', '고장', '장보기', '관리']

export function Tabs({ on, tabs = TABS }: { on: string; tabs?: string[] }) {
  return (
    <nav className="sp-tabs" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }} aria-label="하단 탭">
      {tabs.map((t) => (
        <div key={t} className={`sp-tab${t === on ? ' on' : ''}`}>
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
    <div className="sp-col">
      <p className="sp-label">{label ?? ''}</p>
      <div className={`sp-phone${tab ? ' has-tabs' : ''}`}>
        <div className="sp-body">{children}</div>
        {(cut === 'bottom' || cut === 'both') && <div className="sp-cut">아래로 이어짐</div>}
        {(cut === 'top' || cut === 'both') && <div className="sp-cut top">위 칸 이어짐</div>}
        {tab && <Tabs on={tab} tabs={tabs} />}
      </div>
    </div>
  )
}

export function Page({ children }: { children: ReactNode }) {
  return <div className="sp">{children}</div>
}

export function Head({ title, back, right }: { title: string; back?: boolean; right?: ReactNode }) {
  return (
    <header className={`sp-head${back ? ' sub' : ''}`}>
      {back && <span className="sp-btn sm">&lsaquo; 뒤로</span>}
      <h1>{title}</h1>
      {right}
    </header>
  )
}

export function Seg({ items, on }: { items: string[]; on: string }) {
  return (
    <div className="sp-seg" role="tablist">
      {items.map((t) => (
        <span key={t} role="tab" aria-selected={t === on} className={t === on ? 'on' : ''}>
          {t}
        </span>
      ))}
    </div>
  )
}

export function Ex() {
  return <em className="sp-ex">예시</em>
}
