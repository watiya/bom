// 봄 부품. 시안 _kit/kit.js 의 마크업을 그대로 React 로 옮김 (클래스는 ui.css)
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { Link, catchBack, goBack, navigate } from '../router'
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

/** 로고 글자 「봄」. 구글 글꼴(Jua, OFL)을 받지 않도록 골라봄 워드마크(design/logo/v3/wordmark-jua.svg)의 「봄」 윤곽만 옮김 */
const Word = () => (
  <svg className="word" height="25" width="22.6" viewBox="157.5 -79.5 75 83" aria-hidden="true">
    <path fill="currentColor" d="M223.6 -41.1L223.6 -41.1Q225.3 -41 227.05 -40.6Q228.8 -40.2 230.2 -39.1L230.2 -39.1Q231.6 -38 231.6 -36L231.6 -36Q231.6 -35 231.25 -33.8Q230.9 -32.6 230.3 -32.1L230.3 -32.1Q229.5 -31.3 228.25 -30.95Q227 -30.6 225.8 -30.45Q224.6 -30.3 223.75 -30.3Q222.9 -30.3 222.8 -30.3L222.8 -30.3L169.5 -30.2Q167.2 -30.1 164.75 -30.2Q162.3 -30.3 160.6 -31.7L160.6 -31.7Q158.3 -33.4 158.3 -35.6L158.3 -35.6Q158.3 -37 159.25 -38.45Q160.2 -39.9 161.8 -40.4L161.8 -40.4Q163.9 -41.1 166.1 -41.05Q168.3 -41 170.6 -41.1L170.6 -41.1Q173 -41.2 174.75 -41.2Q176.5 -41.2 178.15 -41.2Q179.8 -41.2 181.6 -41.15Q183.4 -41.1 185.9 -41.1L185.9 -41.1L185.9 -45.9Q185.1 -45.8 184.25 -45.8Q183.4 -45.8 182.6 -45.8L182.6 -45.8Q177.8 -45.9 173.1 -45.8L173.1 -45.8Q171 -45.8 168.85 -46.1Q166.7 -46.4 165 -47.7L165 -47.7Q163.9 -48.6 163.25 -49.95Q162.6 -51.3 162.3 -52.65Q162 -54 161.9 -55Q161.8 -56 161.8 -56.1L161.8 -56.1L161.8 -72.1Q161.8 -74 162.75 -75.85Q163.7 -77.7 165.9 -78L165.9 -78Q166.9 -78.1 168.1 -77.95Q169.3 -77.8 170.35 -77.35Q171.4 -76.9 172.15 -76.05Q172.9 -75.2 173.1 -74L173.1 -74Q173.3 -73.1 173.15 -71.95Q173 -70.8 173.4 -69.9L173.4 -69.9Q173.6 -69.4 174.4 -69.45Q175.2 -69.5 175.7 -69.4L175.7 -69.4Q178 -69.2 180.35 -69.35Q182.7 -69.5 185.1 -69.5L185.1 -69.5L212.7 -69.5Q213.6 -69.5 214.1 -69.4L214.1 -69.4Q215.2 -69.3 215.7 -69.4Q216.2 -69.5 217.2 -69.7L217.2 -69.7Q217.4 -70.5 217.4 -71.3Q217.4 -72.1 217.4 -72.9L217.4 -72.9Q217.5 -74.7 218.2 -76.15Q218.9 -77.6 220.7 -78L220.7 -78Q224.2 -78.7 226.3 -77.5Q228.4 -76.3 228.3 -72.7L228.3 -72.7Q228.2 -68.2 228.35 -62.9Q228.5 -57.6 228.1 -53L228.1 -53Q227.9 -51.6 227.5 -50.7Q227.1 -49.8 226.3 -48.6L226.3 -48.6Q225.5 -47.5 224.2 -46.95Q222.9 -46.4 221.4 -46.2Q219.9 -46 218.4 -46Q216.9 -46 215.7 -46L215.7 -46Q214.1 -45.9 212.95 -45.9Q211.8 -45.9 210.8 -45.9Q209.8 -45.9 208.65 -45.95Q207.5 -46 205.9 -46L205.9 -46Q204.2 -46 202.8 -45.95Q201.4 -45.9 200 -45.9L200 -45.9Q200.1 -44.8 200.1 -43.5Q200.1 -42.2 200.1 -41.1L200.1 -41.1Q202.9 -41.1 206.1 -41.15Q209.3 -41.2 212.5 -41.2Q215.7 -41.2 218.6 -41.2Q221.5 -41.2 223.6 -41.1M163.3 1.8L163.3 1.8Q163.2 1.8 163 1.6L163 1.6Q162 0.8 161.65 -0.6Q161.3 -2 161.3 -3.1L161.3 -3.1Q161.2 -4.9 161.05 -6.7Q160.9 -8.5 160.9 -10.2L160.9 -10.2Q160.9 -12.8 160.9 -14.9Q160.9 -17 161.4 -19.5L161.4 -19.5Q161.7 -21.1 162.4 -22.05Q163.1 -23 164.6 -23.6L164.6 -23.6Q167.4 -24.7 170.2 -24.7L170.2 -24.7L217.3 -24.7Q219.2 -24.6 221.2 -24.4Q223.2 -24.2 225 -23.4L225 -23.4Q227 -22.6 227.65 -21.15Q228.3 -19.7 228.5 -17.7L228.5 -17.7Q228.6 -16 228.65 -13.8Q228.7 -11.6 228.6 -9.35Q228.5 -7.1 228.3 -4.9Q228.1 -2.7 227.6 -0.9L227.6 -0.9Q227.3 0.2 226.9 1.05Q226.5 1.9 225.3 2.3L225.3 2.3Q224.2 2.7 223.05 2.8Q221.9 2.9 220.8 2.9L220.8 2.9L168.7 2.7Q167.4 2.6 165.9 2.6Q164.4 2.6 163.3 1.8M172.8 -9.6L172.8 -9.6Q172.8 -9.1 172.85 -8.6Q172.9 -8.1 173.2 -7.9L173.2 -7.9Q173.4 -7.7 173.85 -7.65Q174.3 -7.6 174.8 -7.6L174.8 -7.6Q175.3 -7.6 176 -7.7L176 -7.7L207.3 -7.7Q208.7 -7.6 210 -7.5L210 -7.5Q211.1 -7.4 212.3 -7.4Q213.5 -7.4 214.5 -7.6L214.5 -7.6Q215.5 -7.7 215.7 -8.2Q215.9 -8.7 216 -9.6L216 -9.6Q216.1 -10.4 216.1 -11.45Q216.1 -12.5 215.5 -13.3L215.5 -13.3Q214.8 -14.1 213.55 -14.15Q212.3 -14.2 211.3 -14.1L211.3 -14.1L183.5 -14.1Q181.3 -14.3 179.2 -14.25Q177.1 -14.2 174.9 -14.1L174.9 -14.1Q174.1 -14.1 173.65 -14.05Q173.2 -14 173 -13.1L173 -13.1Q172.8 -12.4 172.8 -11.75Q172.8 -11.1 172.8 -10.5L172.8 -10.5Q172.9 -10.3 172.85 -10.1Q172.8 -9.9 172.8 -9.6M173.4 -56.7L173.4 -56.7Q173.6 -55.8 174.35 -55.45Q175.1 -55.1 176.05 -55Q177 -54.9 178 -54.95Q179 -55 179.6 -55L179.6 -55Q182.4 -55 185.15 -54.95Q187.9 -54.9 190.6 -54.9L190.6 -54.9Q192.5 -54.9 193.9 -54.9Q195.3 -54.9 196.65 -54.9Q198 -54.9 199.45 -54.95Q200.9 -55 202.8 -55L202.8 -55Q203.8 -55.1 204.8 -55.05Q205.8 -55 206.9 -55L206.9 -55Q207.7 -55 208.45 -55.1Q209.2 -55.2 210 -55.1L210 -55.1Q210.8 -54.9 211.65 -54.95Q212.5 -55 213.3 -55L213.3 -55Q213.8 -54.9 214.5 -54.85Q215.2 -54.8 215.8 -54.85Q216.4 -54.9 216.8 -55.3Q217.2 -55.7 217.2 -56.5L217.2 -56.5Q217.2 -57.3 217.3 -57.9Q217.4 -58.5 216.8 -59.2L216.8 -59.2Q216 -60 215.1 -60.1Q214.2 -60.2 213.2 -60.1L213.2 -60.1L198.2 -60.1Q197.9 -60.1 195.6 -60.1Q193.3 -60.1 190.6 -60.15Q187.9 -60.2 185.6 -60.2Q183.3 -60.2 183 -60.2L183 -60.2Q182.1 -60.2 180.4 -60.35Q178.7 -60.5 177.1 -60.4Q175.5 -60.3 174.35 -59.7Q173.2 -59.1 173.2 -57.6L173.2 -57.6Q173.2 -57.1 173.25 -57.05Q173.3 -57 173.4 -56.7" />
  </svg>
)

/** 메인 머리줄: 로고 + 「우리 집」. 우리 집 입구는 메인에만 */
export function Header() {
  return (
    <header className="hd">
      <div className="logo" role="img" aria-label="봄">
        <Face />
        <Word />
      </div>
      <Link to="/home" className="home">
        <Icon name="home" />
        우리 집
      </Link>
    </header>
  )
}

/** 봄 화면 머리줄: 왼쪽 「‹ 메인」 또는 「‹ 뒤로」, 가운데 이름, 오른쪽 칩 · 단추 */
export function SubHeader({ back = '메인', backTo, title, icon, right }: { back?: string; backTo?: string; title: string; icon?: ServiceId; right?: ReactNode }) {
  const to = backTo ?? (back === '메인' ? '/' : null)
  return (
    <header className="hd sub">
      {to ? (
        <Link to={to} className="hb">
          <Icon name="back" />
          {back}
        </Link>
      ) : (
        <button type="button" className="hb" onClick={() => goBack()}>
          <Icon name="back" />
          {back}
        </button>
      )}
      <div className="ttl">
        {icon && <Icon name={SERVICES[icon].short} />}
        <span title={title}>{title}</span>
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
  const cell = (key: string, on: boolean, to: string, icon: 'main' | ServiceId, label: string, main?: boolean) => {
    const cls = `t${on ? ' on' : ''}${main && on ? ' mn' : ''}`
    const inner = (
      <>
        <Icon name={icon === 'main' ? 'main' : SERVICES[icon].short} />
        <span>{label}</span>
      </>
    )
    // 미리보기는 그림일 뿐이라 누르지 않는다 (편집 초안을 두고 나가지 않게)
    return preview ? (
      <span key={key} className={cls}>
        {inner}
      </span>
    ) : (
      <Link key={key} to={to} className={cls} current={on}>
        {inner}
      </Link>
    )
  }
  return (
    <nav ref={nav} className={`tab${preview ? ' static' : ''}`} role={preview ? 'group' : undefined} aria-label={preview ? '아래 탭 미리보기' : '하단 탭'}>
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
        <button key={t} type="button" className={`pill${t === on ? ' on' : ''}`} aria-pressed={t === on} onClick={() => onPick?.(t)}>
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

/** 단추가 아닌 줄을 키보드로도 누르게: Enter(단추 역할이면 스페이스도). 안쪽 단추에서 올라온 키는 무시 */
export const pressKey = (run: () => void, space = false) => (e: KeyboardEvent) => {
  if (e.target !== e.currentTarget || !(e.key === 'Enter' || (space && e.key === ' '))) return
  e.preventDefault()
  run()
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
    <div className="card" onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={onClick && pressKey(onClick, true)}>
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
      <div className="tx" role={to ? 'link' : undefined} tabIndex={to ? 0 : undefined} onKeyDown={to ? pressKey(() => navigate(to)) : undefined}>
        <div className="t1">{title}</div>
        <div className="t2">
          {SERVICES[bom].name} · {late ? <b>{when}</b> : when}
        </div>
      </div>
      {onDone ? (
        <button
          type="button"
          className="act"
          aria-label={typeof title === 'string' ? `${title} 했음` : undefined}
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
  const open = onOpen ?? (() => navigate(SERVICES[bom].path))
  return (
    <div className="blk" role="link" tabIndex={0} onClick={open} onKeyDown={pressKey(open)}>
      <div>
        <div className="n">
          <Dot bom={bom} />
          {SERVICES[bom].name}
        </div>
        {children}
      </div>
      <div className="f">
        <span>전체 보기 </span>›
      </div>
    </div>
  )
}

export const Grid = ({ children, used }: { children: ReactNode; used?: boolean }) => <div className={`grid${used ? ' used' : ''}`}>{children}</div>

// 열린 시트 · 알림창 더미. Esc 와 Tab 가두기는 맨 위 것만 받는다
const layers: symbol[] = []

/** 떠 있는 판 공통: 열리면 초점을 안으로, Esc · 휴대폰 뒤로 가기로 닫기, Tab 은 판 안에서만, 뒤 화면 스크롤 잠금, 닫히면 초점을 연 자리로 */
function useLayer(onClose: () => void) {
  const box = useRef<HTMLElement>(null)
  const close = useRef(onClose)
  useEffect(() => void (close.current = onClose))
  useEffect(() => {
    const me = Symbol()
    const opener = document.activeElement as HTMLElement | null
    const root = document.documentElement
    layers.push(me)
    const free = catchBack(() => close.current())
    root.classList.add('locked')
    if (!box.current?.contains(opener)) box.current?.focus({ preventScroll: true })
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (layers.at(-1) !== me || e.isComposing) return
      if (e.key === 'Escape') return close.current()
      if (e.key !== 'Tab' || !box.current) return
      const all = [...box.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex="0"]')].filter((x) => x.offsetParent)
      const now = document.activeElement
      const out = !box.current.contains(now) || now === box.current
      const edge = e.shiftKey ? all[0] : all.at(-1)
      if (!all.length || (!out && now !== edge) || (out && !e.shiftKey)) {
        if (!all.length) e.preventDefault()
        return
      }
      e.preventDefault()
      ;(e.shiftKey ? all.at(-1) : all[0])?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      layers.splice(layers.indexOf(me), 1)
      free()
      if (!layers.length) root.classList.remove('locked')
      if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true })
    }
  }, [])
  return box
}

/** 연 뒤 값이 바뀌었나. 시트의 dirty 에 넘긴다 */
export function useChanged(...values: unknown[]): boolean {
  const now = JSON.stringify(values)
  const [first] = useState(now)
  return now !== first
}

/** 쓴 내용이 있는데 닫으려 할 때 한 번 묻기 */
export const AskLeave = ({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) => (
  <Dialog title="저장하지 않고 닫기" text="쓴 내용이 사라짐" onClose={onStay}>
    <Btn onClick={onStay}>계속 쓰기</Btn>
    <Btn kind="ink" onClick={onLeave}>
      닫기
    </Btn>
  </Dialog>
)

/** 아래에서 올라오는 시트. 머리와 아래 단추는 고정, 가운데만 스크롤. 바깥을 누르면 닫힘. closeLabel 이 null 이면 머리 오른쪽 단추 없음. dirty 면 닫기 전에 한 번 묻는다 */
export function Sheet({ title, children, foot, closeLabel = '닫기', dirty, onClose }: { title: string; children?: ReactNode; foot?: ReactNode; closeLabel?: string | null; dirty?: boolean; onClose: () => void }) {
  const [ask, setAsk] = useState(false)
  const close = () => (dirty ? setAsk(true) : onClose())
  const box = useLayer(close)
  return (
    <>
      <div className="scrim" onClick={close} />
      <section ref={box} tabIndex={-1} className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="grab" />
        <div className="sheet-h">
          <h2>{title}</h2>
          {closeLabel && (
            <button type="button" className="btn sm" onClick={close}>
              {closeLabel}
            </button>
          )}
        </div>
        <div className="sheet-b">{children}</div>
        {foot && <div className="foot">{foot}</div>}
      </section>
      {ask && <AskLeave onStay={() => setAsk(false)} onLeave={onClose} />}
    </>
  )
}

/** 가운데 알림창 (확인 한 번) */
export function Dialog({ title, text, children, onClose }: { title: string; text: string; children: ReactNode; onClose: () => void }) {
  const box = useLayer(onClose)
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section ref={box} tabIndex={-1} className="dlg" role="alertdialog" aria-modal="true" aria-label={title}>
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

/** 입력칸 (시안 .inp 모양). type 은 text · date · tel · number. max 는 날짜 · 숫자의 끝값, maxLength 는 글자 수 */
export function Input({ value, onChange, placeholder, type = 'text', label, max, maxLength }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string; label: string; max?: string | number; maxLength?: number }) {
  return <input className="inp val" aria-label={label} type={type} value={value} placeholder={placeholder} max={max} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
}

/** 고르기 칩 묶음 (계약 유형 같은). 다시 누르면 비움 */
export function Opts<T extends string>({ items, on, onPick }: { items: { id: T; label: string }[]; on: T | null; onPick: (id: T | null) => void }) {
  return (
    <div className="opts">
      {items.map((o) => (
        <button key={o.id} type="button" className={`pill${o.id === on ? ' on' : ''}`} aria-pressed={o.id === on} onClick={() => onPick(o.id === on ? null : o.id)}>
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
