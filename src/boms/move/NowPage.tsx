// MV-NOW: 지금 단계. 집 찾기 · 계약 앞 · 이사 주간 · 이사 뒤 다섯 상태
import { useState, type ReactNode } from 'react'
import { BomFrame, HomeSheet } from '../shared'
import { Link, navigate } from '../../router'
import { Btn, Card, Done, Empty, Hero, Icon } from '../../ui'
import { keepAsIs, suggestHide } from '../../lib/services'
import { getServices, notifyChange, setServices, useServices } from '../../lib/store'
import { MoveTabs } from './MoveTabs'
import { HideSheet, StageSheet } from './Sheets'
import { useMove, type MoveState } from './state'
import { PHASES, phaseOf, type Phase } from './phase'
import { byGroup, dday, remaining, shortDate, type Item } from './tasks'
import { priceText } from './candidates'
import { won } from './rent'
import { saveDone, loadDone } from './store'

const HEAD: Record<Phase, [string, string?]> = {
  find: ['집 보러 가기 전,', '같은 건물 실거래 확인'],
  before: ['계약 전에', '볼 것 확인'],
  week: ['이사 주간'],
  after: ['이사 끝,', '남은 일 확인'],
}

const ORDER = PHASES.map((p) => p.id)

function PhaseBar({ phase, onOpen }: { phase: Phase; onOpen: () => void }) {
  const at = ORDER.indexOf(phase)
  return (
    <button type="button" className="ph4" onClick={onOpen} aria-label="단계 바꾸기">
      {PHASES.map((p, i) => (
        <span key={p.id} className={`s${i === at ? ' on' : i < at ? ' past' : ''}`}>
          <i />
          {p.label}
        </span>
      ))}
    </button>
  )
}

const Later = ({ rows }: { rows: [string, string][] }) => (
  <div className="tl later">
    {rows.map(([t, s]) => (
      <div key={t} className="tr">
        <div className="tx">
          <div className="t1">{t}</div>
          <div className="t2">{s}</div>
        </div>
        <span className="go">›</span>
      </div>
    ))}
  </div>
)

const NavRow = ({ to, t1, t2 }: { to: string; t1: string; t2: string }) => (
  <Link to={to} className="tr nav">
    <div className="tx">
      <div className="t1">{t1}</div>
      <div className="t2">{t2}</div>
    </div>
    <span className="go">›</span>
  </Link>
)

const Sec = ({ children, to, more }: { children: ReactNode; to?: string; more?: string }) => (
  <div className="sec">
    <h2>{children}</h2>
    {to && <Link to={to}>{more}</Link>}
  </div>
)

const Fold = ({ title, sub, to }: { title: string; sub: string; to: string }) => (
  <button type="button" className="fold" onClick={() => navigate(to)}>
    <span className="tx">
      {title}
      <div className="t2">{sub}</div>
    </span>
    <span className="go">›</span>
  </button>
)

function doneItem(i: Item, today: string) {
  saveDone({ ...loadDone(), [i.task.id]: today })
  notifyChange()
}

function TaskRows({ items, today, limit, children }: { items: Item[]; today: string; limit: number; children?: ReactNode }) {
  return (
    <div className="tl">
      {items.slice(0, limit).map((i) => (
        <div key={i.task.id} className="tr" onClick={() => navigate('/move/todo')} style={{ cursor: 'pointer' }}>
          <div className="tx">
            <div className="t1">{i.task.title}</div>
            <div className="t2">{i.done ? `${shortDate(i.done)} 처리` : `기한 ${shortDate(i.due)}`}</div>
          </div>
          {i.done ? (
            <Done />
          ) : (
            <button type="button" className="act" onClick={(e) => { e.stopPropagation(); doneItem(i, today) }}>
              했음
            </button>
          )}
        </div>
      ))}
      {children}
    </div>
  )
}

function NoMoveDate({ onOpen }: { onOpen: () => void }) {
  return <Empty line title="이사일 넣기" sub="우리 집에 이사일을 넣으면 이 단계가 열림" action={<Btn sm onClick={onOpen}>이사일 넣기</Btn>} />
}

function Body({ m, openHome }: { m: MoveState; openHome: () => void }) {
  const n = m.cands.length
  const name = m.picked?.name ?? m.home.address
  const moveShort = m.home.moveDate ? shortDate(m.home.moveDate) : ''
  const left = remaining(m.items)
  if (m.phase === 'find')
    return (
      <>
        {n === 0 ? (
          <>
            <Hero kicker="부동산 앱에서 본 집" title="매물 가격 확인" sub="건물 검색 후 보증금 · 월세 입력" action={<Btn to="/move/price">가격 확인부터 <Icon name="chev" /></Btn>} />
            <Sec>후보 0</Sec>
            <Empty line title="가격 확인 뒤 후보에 담기" />
          </>
        ) : (
          <>
            <div className="tl">
              <NavRow to="/move/price" t1="가격 확인" t2="건물 검색 · 실거래 비교" />
              <NavRow to="/move/candidates" t1="후보" t2={`담은 집 ${n}곳 · 나란히 비교`} />
            </div>
          </>
        )}
        <div className="stage">다음 단계</div>
        <Later rows={[['계약 확인', '계약 앞 단계에서 열림'], ['이사 할 일', '이사일 정해진 뒤 열림']]} />
        {n > 0 && (
          <>
            <Sec to="/move/candidates" more="후보 전체 ›">담은 후보</Sec>
            <div className="tl">
              {m.cands.slice(-3).reverse().map((c) => (
                <NavRow key={c.id} to="/move/candidates" t1={c.name} t2={priceText(c, won)} />
              ))}
            </div>
          </>
        )}
      </>
    )
  if (m.phase === 'before')
    return (
      <>
        <Hero kicker={`계약한 집 ${name}`} title="계약 확인" sub="등기부 · 특약 · 보증보험 볼 것" action={<Btn to="/move/contract">계약 확인 열기 <Icon name="chev" /></Btn>} />
        <div className="stage">다음 단계</div>
        <Later rows={[['이사 할 일', m.home.moveDate ? `이사일 ${moveShort} 앞뒤 일주일 전부터 열림` : '이사일 정해진 뒤 열림']]} />
        {!m.home.moveDate && <div style={{ marginTop: 10 }}><NoMoveDate onOpen={openHome} /></div>}
        <Fold title="집 찾기 단계" sub={`가격 확인 · 후보 ${n}곳`} to="/move/candidates" />
      </>
    )
  if (m.phase === 'week')
    return (
      <>
        {m.left == null ? (
          <>
            <NoMoveDate onOpen={openHome} />
          </>
        ) : (
          <>
            <TaskRows items={left} today={m.today} limit={2}>
              <NavRow to="/move/todo" t1="이사 할 일 전체" t2={`남은 일 ${left.length}개`} />
            </TaskRows>
          </>
        )}
        <div style={{ marginTop: 12 }}><Card art title="계약 확인" sub="잔금 전 등기부 다시 보기" to="/move/contract" /></div>
        <Fold title="가격 확인 · 후보" sub={`계약한 집 ${name} 1곳`} to="/move/candidates" />
      </>
    )
  const post = byGroup(m.items, 'post')
  return (
    <>
      {m.home.moveDate ? <TaskRows items={post} today={m.today} limit={3} /> : <NoMoveDate onOpen={openHome} />}
      <Fold title="지난 단계" sub="가격 확인 · 후보 · 계약 확인" to="/move/candidates" />
    </>
  )
}

export default function NowPage() {
  const m = useMove()
  const s = useServices()
  const [sheet, setSheet] = useState<'stage' | 'hide' | 'home' | null>(null)
  const auto = phaseOf({ contracted: m.contracted, moveDate: m.home.moveDate, today: m.today, manual: null })
  const hide = m.phase === 'after' && suggestHide(s, m.today, m.home.moveDate) === 'move'
  return (
    <BomFrame bom="move" title="이사">
      <MoveTabs on="지금 단계" dot={m.phase === 'week'} />
      <h1>
        <span>{HEAD[m.phase][0]}</span>
        {HEAD[m.phase][1] ?? (m.left != null ? `이사일까지 ${dday(m.left)}` : '이사일 넣기')}
      </h1>
      <PhaseBar phase={m.phase} onOpen={() => setSheet('stage')} />
      {hide && (
        <div className="sug">
          <div className="tx">
            이사 봄 숨기기
            <small>이사일 지남 · 숨겨도 다시 켤 수 있음</small>
          </div>
          <button type="button" className="btn sm ink" onClick={() => setSheet('hide')}>숨기기</button>
          <button type="button" className="btn sm line" onClick={() => setServices(keepAsIs(getServices(), 'move', m.today))}>그대로</button>
        </div>
      )}
      <Body m={m} openHome={() => setSheet('home')} />
      {sheet === 'stage' && <StageSheet m={m} auto={auto} onClose={() => setSheet(null)} />}
      {sheet === 'hide' && <HideSheet today={m.today} onClose={() => setSheet(null)} />}
      {sheet === 'home' && <HomeSheet fields="lease" onClose={() => setSheet(null)} />}
    </BomFrame>
  )
}
