import type { ReactNode } from 'react'
import './wf.css'

// 봄 와이어 공용 부품. mn · ed · mv · ho · st 폴더가 함께 쓴다(다른 에이전트 폴더와는 나누지 않음)
export const TAB_ALL = ['메인', '이사', '고장', '장보기', '관리']

export function Ex() {
  return <em className="wf-ex">예시</em>
}

export function Wire({ code, id, state, label, tabs, on, children }: { code: string; id: string; state: string; label: string; tabs?: string[]; on?: string; children: ReactNode }) {
  return (
    <div className="wf">
      <div className="wf-cap">
        <b>{code}</b>
        <code>{id}-{state}</code>
        <p>{label}</p>
      </div>
      <div className="wf-phone">
        <div className="wf-scroll">{children}</div>
        {tabs && <Tabs names={tabs} on={on ?? ''} />}
      </div>
    </div>
  )
}

export function Tabs({ names, on }: { names: string[]; on: string }) {
  return (
    <nav className="wf-tabs" style={{ gridTemplateColumns: `repeat(${names.length}, 1fr)` }} aria-label="하단 탭">
      {names.map((n) => (
        <div key={n} className={`wf-tab${n === on ? ' on' : ''}`}>
          <span className="wf-ico" aria-hidden />
          <span>{n}</span>
        </div>
      ))}
    </nav>
  )
}

export function Head({ title, left, right }: { title: string; left?: ReactNode; right?: ReactNode }) {
  return (
    <header className="wf-reg wf-head">
      {left}
      <b className="wf-title">{title}</b>
      <span className="wf-sp" />
      {right}
    </header>
  )
}

export function Btn({ children, strong, small, grow, dim }: { children: ReactNode; strong?: boolean; small?: boolean; grow?: boolean; dim?: boolean }) {
  return <span className={`wf-btn${strong ? ' strong' : ''}${small ? ' small' : ''}${grow ? ' grow' : ''}${dim ? ' dim' : ''}`}>{children}</span>
}

export function Line({ a, b, dim, strike }: { a: ReactNode; b?: ReactNode; dim?: boolean; strike?: boolean }) {
  return (
    <div className={`wf-line${dim ? ' dim' : ''}${strike ? ' strike' : ''}`}>
      <span>{a}</span>
      {b && <span className="wf-r">{b}</span>}
    </div>
  )
}

export function Reg({ children, dashed, className = '' }: { children: ReactNode; dashed?: boolean; className?: string }) {
  return <section className={`wf-reg${dashed ? ' dashed' : ''} ${className}`}>{children}</section>
}

export function Cap({ children }: { children: ReactNode }) {
  return <p className="wf-capt">{children}</p>
}

export function Chip({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return <span className={`wf-chip${dark ? ' dark' : ''}`}>{children}</span>
}

export function Toggle({ on, locked }: { on?: boolean; locked?: boolean }) {
  return (
    <span className={`wf-tg${on ? ' on' : ''}${locked ? ' locked' : ''}`} role="switch" aria-checked={!!on} aria-disabled={locked}>
      <u />
    </span>
  )
}

/** 입구 줄: 제목 + 설명 + 오른쪽 값 */
export function Entry({ title, sub, right, main, dim, tag }: { title: string; sub?: ReactNode; right?: ReactNode; main?: boolean; dim?: boolean; tag?: string }) {
  return (
    <div className={`wf-ent${main ? ' main' : ''}${dim ? ' dim' : ''}`}>
      <span>
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </span>
      {tag ? <span className="wf-tag">{tag}</span> : <span className="wf-go">{right} &rsaquo;</span>}
    </div>
  )
}

/** 이사 안 전환 */
export const MV_SEG = ['지금 단계', '가격 확인', '후보', '이사 할 일']
export function Seg({ on }: { on?: string }) {
  return (
    <div className="wf-reg wf-seg" role="tablist">
      {MV_SEG.map((s) => (
        <span key={s} role="tab" aria-selected={s === on} className={s === on ? 'on' : ''}>
          {s}
        </span>
      ))}
    </div>
  )
}
