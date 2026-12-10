// 봄 부품. 시안 _kit/kit.js 의 마크업을 그대로 React 로 옮김 (클래스는 ui.css)
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { Link, navigate } from '../router'
import { useSlidePill, type PillOpts } from '../lib/pill'
import { SERVICES, type ServiceId } from '../lib/services'
import { Icon } from './Icon'

/** 봄 색 점 · 아이콘용 CSS 변수 */
export const dotVar = (id: ServiceId): CSSProperties => ({ ['--c' as string]: `var(--c-${SERVICES[id].short})` })
export const inkVar = (id: ServiceId) => `var(--ink-${SERVICES[id].short})`

export const Dot = ({ bom, off }: { bom: ServiceId; off?: boolean }) => <i className={`dot${off ? ' off' : ''}`} style={dotVar(bom)} />

/** 값이 아직 없는 자리. 지어낸 값 대신 점선 밑줄 */
export const Ph = ({ children = '값 자리' }: { children?: ReactNode }) => <span className="ph">{children}</span>

function Face() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#171717" />
      <ellipse cx="11.2" cy="14" rx="2" ry="2.5" fill="#fff" />
      <ellipse cx="20.8" cy="14" rx="2" ry="2.5" fill="#fff" />
      <path d="M12.5 19.6q3.5 3.2 7 0" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

/** 메인 머리줄: 로고 + 「우리 집」. 우리 집 입구는 메인에만 */
export function Header() {
  return (
    <header className="hd">
      <div className="logo" role="img" aria-label="봄">
        <Face />
        <span>봄</span>
      </div>
      <Link to="/home" className="home">
        <Icon name="home" />
        우리 집
      </Link>
    </header>
  )
}

/** 봄 화면 머리줄: 왼쪽 「‹ 메인」 또는 「‹ 뒤로」, 가운데 이름, 오른쪽 칩 · 단추 */
export function SubHeader({ back = '메인', backTo, title, icon, right }: { back?: '메인' | '뒤로'; backTo?: string; title: string; icon?: ServiceId; right?: ReactNode }) {
  const to = backTo ?? (back === '메인' ? '/' : null)
  return (
    <header className="hd sub">
      {to ? (
        <Link to={to} className="hb">
          <Icon name="back" />
          {back}
        </Link>
      ) : (
        <button type="button" className="hb" onClick={() => (window.history.length > 1 ? window.history.back() : navigate('/'))}>
          <Icon name="back" />
          {back}
        </button>
      )}
      <div className="ttl">
        {icon && <Icon name={SERVICES[icon].short} />}
        {title}
      </div>
      <div className="hr">{right}</div>
    </header>
  )
}

const TAB_PILL: PillOpts = { wide: 1, edge: 6 }
const tabMemo = { v: null as number | null }

/** 하단 탭: 메인 + 켠 봄 앞 4개. active = 'main' | 봄 | null(탭 밖, 알약 없음). stat 은 편집 미리보기 */
export function Tab({ keys, active, preview }: { keys: ServiceId[]; active: 'main' | ServiceId | null; preview?: boolean }) {
  const nav = useRef<HTMLElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const idx = active === 'main' ? 0 : active ? keys.indexOf(active) + 1 || -1 : -1
  useSlidePill(nav, pill, preview ? -1 : idx, tabMemo, 'a', TAB_PILL)
  const cell = (key: string, on: boolean, to: string, icon: 'main' | ServiceId, label: string, main?: boolean) => (
    <Link key={key} to={to} className={`t${on ? ' on' : ''}${main && on ? ' mn' : ''}`}>
      <Icon name={icon === 'main' ? 'main' : SERVICES[icon].short} />
      <span>{label}</span>
    </Link>
  )
  return (
    <nav ref={nav} className={`tab${preview ? ' static' : ''}`} aria-label={preview ? '아래 탭 미리보기' : '하단 탭'}>
      {!preview && idx >= 0 && <span ref={pill} className={`tab-pill${active === 'main' ? ' mn' : ''}`} aria-hidden="true" />}
      {cell('main', active === 'main', '/', 'main', '메인', true)}
      {keys.map((k) => cell(k, active === k, SERVICES[k].path, k, SERVICES[k].tab))}
    </nav>
  )
}

/** 봄 안 하위 탭(칩 줄). 고른 칩은 잉크 채움 */
export function Pills({ items, on, onPick }: { items: string[]; on: string; onPick?: (t: string) => void }) {
  return (
    <div className="chiprow">
      {items.map((t) => (
        <button key={t} type="button" className={`pill${t === on ? ' on' : ''}`} onClick={() => onPick?.(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}

export function Search({ placeholder, value, onChange }: { placeholder: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <label className="search">
      <Icon name="search" />
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange?.(e.target.value)} />
    </label>
  )
}

/** 목록 카드. art 는 그림 자리(점선) */
export function Card({ title, sub, art, to, onClick }: { title: ReactNode; sub?: ReactNode; art?: boolean; to?: string; onClick?: () => void }) {
  const inner = (
    <>
      {art && <div className="art" />}
      <div className="tx">
        <div className="t1">{title}</div>
        {sub && <div className="t2">{sub}</div>}
      </div>
      <span className="go">›</span>
    </>
  )
  return to ? (
    <Link to={to} className="card">
      {inner}
    </Link>
  ) : (
    <div className="card" onClick={onClick} role={onClick ? 'button' : undefined}>
      {inner}
    </div>
  )
}

/** 큰 강조 카드: 그 봄 채움색, 안쪽 흰 알약 단추 */
export function Hero({ kicker, title, sub, action }: { kicker?: string; title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="hero">
      {kicker && <div className="k">{kicker}</div>}
      <div className="t">{title}</div>
      {sub && <div className="s">{sub}</div>}
      {action}
    </div>
  )
}

/** 오늘 줄 한 줄. late 면 남은 때를 굵게, done 이면 끝에 「했음」 */
export function TodayRow({ bom, title, when, late, onDone, to }: { bom: ServiceId; title: ReactNode; when: string; late?: boolean; onDone?: () => void; to?: string }) {
  return (
    <div className="tr" onClick={to ? () => navigate(to) : undefined} style={to ? { cursor: 'pointer' } : undefined}>
      <Dot bom={bom} />
      <div className="tx">
        <div className="t1">{title}</div>
        <div className="t2">
          {SERVICES[bom].name} · {late ? <b>{when}</b> : when}
        </div>
      </div>
      {onDone ? (
        <button
          type="button"
          className="act"
          onClick={(e) => {
            e.stopPropagation()
            onDone()
          }}
        >
          했음
        </button>
      ) : (
        <span className="go">›</span>
      )}
    </div>
  )
}

/** 카드 안 줄 묶음 (none 이면 한 줄 안내) */
export const TodayList = ({ children, none }: { children?: ReactNode; none?: string }) => (none ? <div className="tl none">{none}</div> : <div className="tl">{children}</div>)

/** 메인 블록 한 칸: 봄 점 · 이름 + 안쪽(값 한두 줄) + 「전체 보기 ›」. 누르면 그 봄 첫 칸 */
export function Block({ bom, children, onOpen }: { bom: ServiceId; children?: ReactNode; onOpen?: () => void }) {
  return (
    <div
      className="blk"
      role="link"
      tabIndex={0}
      onClick={onOpen ?? (() => navigate(SERVICES[bom].path))}
      onKeyDown={(e) => e.key === 'Enter' && (onOpen ?? (() => navigate(SERVICES[bom].path)))()}
    >
      <div>
        <div className="n">
          <Dot bom={bom} />
          {SERVICES[bom].name}
        </div>
        {children}
      </div>
      <div className="f">전체 보기 ›</div>
    </div>
  )
}

export const Grid = ({ children, used }: { children: ReactNode; used?: boolean }) => <div className={`grid${used ? ' used' : ''}`}>{children}</div>

/** 아래에서 올라오는 시트. 바깥을 누르면 닫힘. closeLabel 이 null 이면 머리 오른쪽 단추 없음 */
export function Sheet({ title, children, foot, closeLabel = '닫기', onClose }: { title: string; children?: ReactNode; foot?: ReactNode; closeLabel?: string | null; onClose: () => void }) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="sheet" role="dialog" aria-label={title}>
        <div className="grab" />
        <div className="sheet-h">
          <h2>{title}</h2>
          {closeLabel && (
            <button type="button" className="btn sm" onClick={onClose}>
              {closeLabel}
            </button>
          )}
        </div>
        {children}
        {foot && <div className="foot">{foot}</div>}
      </section>
    </>
  )
}

/** 가운데 알림창 (확인 한 번) */
export function Dialog({ title, text, children, onClose }: { title: string; text: string; children: ReactNode; onClose: () => void }) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="dlg" role="alertdialog" aria-label={title}>
        <div className="t1">{title}</div>
        <p className="t2">{text}</p>
        <div className="foot">{children}</div>
      </section>
    </>
  )
}

/** 빈 상태. line 이면 점선 */
export function Empty({ title, sub, line, action }: { title: ReactNode; sub?: ReactNode; line?: boolean; action?: ReactNode }) {
  return (
    <div className={`empty${line ? ' line' : ''}`}>
      <div className="t1">{title}</div>
      {sub && <div className="t2">{sub}</div>}
      {action}
    </div>
  )
}

/** 출처 · 기준일 한 줄 */
export const Src = ({ children }: { children: ReactNode }) => <p className="src">{children}</p>

type BtnKind = 'pri' | 'ink' | 'line' | 'danger'
/** 단추. kind 없음 = 보조 흰 알약, pri = 그 봄 강조색, ink = 잉크 */
export function Btn({ kind, sm, block, dis, children, onClick, to, type = 'button' }: { kind?: BtnKind; sm?: boolean; block?: boolean; dis?: boolean; children: ReactNode; onClick?: () => void; to?: string; type?: 'button' | 'submit' }) {
  const cls = `btn${kind ? ' ' + kind : ''}${sm ? ' sm' : ''}${block ? ' block' : ''}${dis ? ' dis' : ''}`
  if (to && !dis)
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    )
  return (
    <button type={type} className={cls} disabled={dis} onClick={onClick}>
      {children}
    </button>
  )
}

/** 작은 윤곽 알약(했음 · 숨기기 같은 줄 안 단추). q = 흐린 보조 */
export const Act = ({ children, onClick, q, fill }: { children: ReactNode; onClick?: () => void; q?: boolean; fill?: boolean }) => (
  <button type="button" className={`act${q ? ' q' : ''}${fill ? ' fill' : ''}`} onClick={onClick}>
    {children}
  </button>
)

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="field">
    <label>{label}</label>
    {children}
  </div>
)

/** 입력칸 (시안 .inp 모양). type 은 text · date · tel · number */
export function Input({ value, onChange, placeholder, type = 'text', label }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string; label: string }) {
  return <input className="inp val" aria-label={label} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
}

/** 고르기 칩 묶음 (계약 유형 같은). 다시 누르면 비움 */
export function Opts<T extends string>({ items, on, onPick }: { items: { id: T; label: string }[]; on: T | null; onPick: (id: T | null) => void }) {
  return (
    <div className="opts">
      {items.map((o) => (
        <button key={o.id} type="button" className={`pill${o.id === on ? ' on' : ''}`} onClick={() => onPick(o.id === on ? null : o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ on, lock, onChange, label }: { on: boolean; lock?: boolean; onChange?: (next: boolean) => void; label: string }) {
  return <button type="button" className={`tog${on ? ' on' : ''}${lock ? ' lock' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => !lock && onChange?.(!on)} />
}

/** 「✓ 했음」 옅은 면 */
export const Done = () => (
  <span className="done">
    <Icon name="check" />
    했음
  </span>
)

/** 안내 상자(흰 카드). soft 는 그 봄 옅은 면 */
export const Callout = ({ children, soft, style }: { children: ReactNode; soft?: boolean; style?: CSSProperties }) => (
  <div className={`callout${soft ? ' soft' : ''}`} style={style}>
    {children}
  </div>
)

/** 화면 한 장의 틀(폭 390). accent 가 있으면 body 에 data-service 를 달아 그 봄 강조색으로 바꾼다. 하단 탭이 없는 화면은 noTab */
export function Screen({ accent, noTab, children }: { accent?: ServiceId; noTab?: boolean; children: ReactNode }) {
  useLayoutEffect(() => {
    if (accent) document.body.dataset.service = accent
    else delete document.body.dataset.service
    return () => void delete document.body.dataset.service
  }, [accent])
  return <div className={`app${noTab ? ' no-tab' : ''}`}>{children}</div>
}
