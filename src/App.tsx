import { useEffect, useRef, useState } from 'react'
import { G, Glyph, Mark, TabIcon } from './icons'
import { SERVICES, hidden, load, move, save, toggle, visible, type ServiceId, type ServicesState } from './lib/services'
import { useSlidePill, type PillOpts } from './lib/pill'

type Tab = 'home' | ServiceId

// 하단 탭 알약: 직전 칸 번호를 들고 있어 탭 수가 바뀌어도 그 자리부터 미끄러진다
const tabMemo = { v: null as number | null }
const TAB_PILL: PillOpts = { wide: 1, tall: 0.78, edge: 6 }

// 오늘 할 일은 예시. 봄을 숨기면 그 봄의 줄도 같이 빠진다
const TODO: Record<ServiceId, { text: string; tag: string }> = {
  move: { text: '잔금 전날 확인 · D-29', tag: '이사' },
  fix: { text: '변기 물 계속 흐름 기록', tag: '고장' },
  shop: { text: '세제 단위 가격 비교', tag: '장보기' },
}

export function App() {
  const [state, setState] = useState<ServicesState>(() => load())
  const [tab, setTab] = useState<Tab>('home')
  const [editing, setEditing] = useState(false)
  const [visited, setVisited] = useState<ServiceId[]>([])
  const [pop, setPop] = useState<Tab | null>(null)

  const shown = visible(state)
  const solo = shown.length === 1 ? SERVICES[shown[0]] : null
  const tabs: Tab[] = ['home', ...shown]
  const cur: Tab = tabs.includes(tab) ? tab : 'home'

  useEffect(() => save(state), [state])
  useEffect(() => {
    document.body.dataset.service = cur
    if (cur !== 'home') setVisited((v) => (v.includes(cur) ? v : [...v, cur]))
  }, [cur])

  const navRef = useRef<HTMLElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  return (
    <div className="phone">
      <main className="home" hidden={cur !== 'home'} inert={editing}>
        <Home state={state} solo={solo} go={setTab} onEdit={() => setEditing(true)} />
      </main>

      {/* 서비스 화면은 한 번 열면 계속 살려 둔다(각 앱의 입력·스크롤 유지). 아래는 우리 탭 막대 자리로 비움 */}
      {ALL.map((id) =>
        visited.includes(id) && shown.includes(id) ? (
          <div className="stage" key={id} hidden={cur !== id}>
            <iframe title={SERVICES[id].name} src={SERVICES[id].url} allow="geolocation; clipboard-write" />
          </div>
        ) : null,
      )}

      <Nav key={tabs.length} navRef={navRef} pillRef={pillRef} tabs={tabs} cur={cur} pop={pop} onGo={(t) => { setTab(t); setPop(t) }} onMove={() => setPop(cur)} />

      {editing && <EditSheet state={state} onChange={setState} onClose={() => setEditing(false)} />}
    </div>
  )
}

const ALL: ServiceId[] = ['move', 'fix', 'shop']

function Nav({ navRef, pillRef, tabs, cur, pop, onGo, onMove }: { navRef: React.RefObject<HTMLElement | null>; pillRef: React.RefObject<HTMLSpanElement | null>; tabs: Tab[]; cur: Tab; pop: Tab | null; onGo: (t: Tab) => void; onMove: () => void }) {
  useSlidePill(navRef, pillRef, tabs.indexOf(cur), tabMemo, 'button', TAB_PILL, onMove)
  return (
    <nav ref={navRef} aria-label="하단 메뉴" style={{ ['--n' as string]: tabs.length }}>
      <span ref={pillRef} className="nav-pill" aria-hidden="true" />
      {tabs.map((t) => (
        <button key={t} className={(cur === t ? 'on' : '') + (cur === t && pop === t ? ' pop' : '')} aria-current={cur === t ? 'page' : undefined} onClick={() => onGo(t)}>
          <TabIcon name={t} on={cur === t} />
          <span>{t === 'home' ? '홈' : SERVICES[t].tab}</span>
        </button>
      ))}
    </nav>
  )
}

function Home({ state, solo, go, onEdit }: { state: ServicesState; solo: (typeof SERVICES)[ServiceId] | null; go: (t: Tab) => void; onEdit: () => void }) {
  const shown = visible(state)
  return (
    <div className="scroll">
      <header className="top">
        <div className="brand">
          {solo ? <img className="mark-img" src={solo.logo} alt="" /> : <span className="mark"><Mark /></span>}
          <span>{solo ? solo.name : '봄'}</span>
        </div>
        <button className="chip-btn" onClick={onEdit}><Glyph d={G.edit} size={18} />편집</button>
      </header>

      <h1 className="h1"><span>집 구하고, 살고, 장 보고</span>우리 집 하나로</h1>

      <section className="card house" aria-label="우리 집 예시">
        <div className="row-between"><b>우리 집</b><span className="tag">예시</span></div>
        <div className="addr">마포구 아현동 · 전세</div>
        <div className="grid3">
          <div className="stat"><small>이사일</small><b>D-30</b></div>
          <div className="stat"><small>집주인</small><b>연락처</b></div>
          <div className="stat"><small>설비 위치</small><b>3곳</b></div>
        </div>
      </section>

      <section aria-label="오늘 할 일 예시">
        <div className="row-between sec"><h2>오늘 할 일</h2><span className="tag">예시</span></div>
        <div className="card list">
          {shown.map((id) => (
            <button key={id} className="row" onClick={() => go(id)}>
              <span className="dot" style={{ background: `var(--${id})` }} />
              <span className="grow">{TODO[id].text}</span>
              <small className="src">{TODO[id].tag}</small>
            </button>
          ))}
        </div>
      </section>

      <section aria-label="봄 목록">
        <h2 className="sec">{solo ? '남긴 봄' : '봄 모아 보기'}</h2>
        <div className="svc-list">
          {shown.map((id) => {
            const s = SERVICES[id]
            return (
              <button key={id} className="svc" style={{ ['--c' as string]: `var(--${id})` }} onClick={() => go(id)}>
                <span className="logo-tile"><img src={s.logo} alt="" /></span>
                <span className="grow"><b>{s.name}</b><span>{s.desc}</span></span>
                <Glyph d={G.chev} />
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function EditSheet({ state, onChange, onClose }: { state: ServicesState; onChange: (s: ServicesState) => void; onClose: () => void }) {
  const on = visible(state)
  const off = hidden(state)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeRef.current?.focus()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [onClose])
  const only = on.length === 1
  return (
    <div className="sheet-wrap">
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label="봄 편집">
        <div className="grab" aria-hidden="true" />
        <div className="row-between">
          <h2 className="sheet-h">봄 편집</h2>
          <button ref={closeRef} className="done" onClick={onClose}>완료</button>
        </div>
        <p className="hint">홈 카드와 하단 탭에 같이 반영. 최소 하나는 남김</p>
        <ul className="elist">
          {on.map((id, i) => (
            <li key={id} className="erow" style={{ ['--c' as string]: `var(--${id})` }}>
              <span className="logo-tile sm"><img src={SERVICES[id].logo} alt="" /></span>
              <span className="grow ename">{SERVICES[id].name}</span>
              <button className="sq" aria-label={`${SERVICES[id].name} 위로`} disabled={i === 0} onClick={() => onChange(move(state, id, -1))}><Glyph d={G.up} size={20} /></button>
              <button className="sq" aria-label={`${SERVICES[id].name} 아래로`} disabled={i === on.length - 1} onClick={() => onChange(move(state, id, 1))}><Glyph d={G.down} size={20} /></button>
              <button className="switch on" role="switch" aria-checked="true" aria-label={`${SERVICES[id].name} 끄기`} disabled={only} onClick={() => onChange(toggle(state, id))}><i /></button>
            </li>
          ))}
        </ul>
        {only && <p className="hint warn">마지막 하나는 끌 수 없음</p>}
        {off.length > 0 && (
          <>
            <h3 className="sub">숨긴 봄</h3>
            <ul className="elist">
              {off.map((id) => (
                <li key={id} className="erow off">
                  <span className="logo-tile sm"><img src={SERVICES[id].logo} alt="" /></span>
                  <span className="grow ename">{SERVICES[id].name}</span>
                  <button className="reopen" onClick={() => onChange(toggle(state, id))}>다시 켜기</button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
