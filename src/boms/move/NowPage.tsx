// MV-NOW: 지금 단계. 집 찾기 · 계약 앞 · 이사 주간 · 이사 뒤 다섯 상태
import { useState, type ReactNode } from 'react'
import { BomFrame, HomeSheet } from '../shared'
import { Link, navigate } from '../../router'
import { Btn, Done, Empty, Hero, Icon } from '../../ui'
import { keepAsIs, suggestHide } from '../../lib/services'
import { getServices, notifyChange, setServices, useServices } from '../../lib/store'
import { MoveTabs } from './MoveTabs'
import { HideSheet, StageSheet, TaskLine } from './Sheets'
import { useMove, type MoveState } from './state'
import { PHASES, phaseOf, type Phase } from './phase'
import { byDue, byGroup, dday, remaining, shortDate, weekTitle, type Item } from './tasks'
import { priceText } from './candidates'
import { money } from './rent'
import { PRICE_READY } from './adapter'
import { checkedCount, checksFor } from './contract'
import { saveDone, loadDone } from './store'

const HEAD: Record<Phase, [string, string?]> = {
  find: PRICE_READY ? ['집 보러 가기 전,', '같은 건물 실거래 확인'] : ['본 집마다', '가격 적고 비교'],
  before: ['계약 전에', '볼 것 확인'],
  week: ['이사 주간'],
  after: ['이사 끝,', '남은 일 확인'],
}

const ORDER = PHASES.map((p) => p.id)

function PhaseBar({ phase, manual, onOpen }: { phase: Phase; manual: boolean; onOpen: () => void }) {
  const at = ORDER.indexOf(phase)
  return (
    <button type="button" className="ph4" onClick={onOpen} aria-label={`지금 ${PHASES[at].label} 단계. 단계 바꾸기`}>
      {PHASES.map((p, i) => (
        <span key={p.id} className={`s${i === at ? ' on' : i < at ? ' past' : ''}`}>
          <i />
          {p.label}
        </span>
      ))}
      <span className="chg">{manual ? '직접 고른 단계 · ' : ''}단계 바꾸기 ›</span>
    </button>
  )
}

/** 다음 단계 미리 보기. 눌러 들어가면 무엇을 하면 열리는지 나온다 */
const Later = ({ rows }: { rows: [string, string, string][] }) => (
  <div className="tl later">
    {rows.map(([to, t1, t2]) => <NavRow key={to} to={to} t1={t1} t2={t2} />)}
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
  <Link to={to} className="fold">
    <span className="tx">
      {title}
      <span className="t2">{sub}</span>
    </span>
    <span className="go">›</span>
  </Link>
)

function doneItem(i: Item, today: string) {
  saveDone({ ...loadDone(), [i.task.id]: today })
  notifyChange()
}

function TaskRows({ items, today, limit, children }: { items: Item[]; today: string; limit: number; children?: ReactNode }) {
  return (
    <div className="tl">
      {items.slice(0, limit).map((i) => (
        <div key={i.task.id} className="tr">
          <TaskLine i={i} today={today} onOpen={() => navigate('/move/todo')} />
          {i.done ? (
            <Done />
          ) : (
            <button type="button" className="act" aria-label={`${i.task.title} 했음`} onClick={() => doneItem(i, today)}>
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
  return <Empty line title="이사일 넣기" sub="우리 집에 이사일을 넣으면 날짜에 맞춘 할 일이 열림" action={<Btn sm onClick={onOpen}>이사일 넣기</Btn>} />
}

function Body({ m, openHome }: { m: MoveState; openHome: () => void }) {
  const n = m.cands.length
  const name = (m.contracted && m.picked?.name) || m.home.address
  const list = checksFor(m.home.contract)
  const checked = `${checkedCount(m.contract.checks, list)}/${list.length} 확인`
  const seen = n ? `담은 후보 ${n}곳` : '담은 후보 없음'
  const moveShort = m.home.moveDate ? shortDate(m.home.moveDate) : ''
  const left = byDue(remaining(m.items))
  if (m.phase === 'find')
    return (
      <>
        {n === 0 ? (
          <>
            <Hero kicker="부동산 앱에서 본 집" title="매물 가격 확인" sub={PRICE_READY ? '건물 검색 후 보증금 · 월세 입력' : '보증금 · 월세를 적고 후보에 담기'} action={<Btn to="/move/price">가격 확인부터 <Icon name="chev" /></Btn>} />
            <Sec>후보 0</Sec>
            <Empty line title="가격 확인 뒤 후보에 담기" />
          </>
        ) : (
          <>
            <div className="tl">
              <NavRow to="/move/price" t1="가격 확인" t2={PRICE_READY ? '건물 검색 · 실거래 비교' : '본 집 가격 적고 담기'} />
              <NavRow to="/move/candidates" t1="후보" t2={n > 1 ? `담은 집 ${n}곳 · 나란히 비교` : '담은 집 1곳 · 눌러서 계약'} />
            </div>
          </>
        )}
        <div className="stage">다음 단계</div>
        <Later rows={[['/move/contract', '계약 확인', m.contracted ? checked : '계약할 집을 고르면 열림'], ['/move/todo', '이사 할 일', '계약할 집과 이사일을 정하면 열림']]} />
        {n > 0 && (
          <>
            <Sec to="/move/candidates" more="후보 전체 ›">담은 후보</Sec>
            <div className="tl">
              {m.cands.slice(-3).reverse().map((c) => (
                <NavRow key={c.id} to="/move/candidates" t1={c.name} t2={`${c.deal === 'jeonse' ? '전세 ' : ''}${priceText(c, money)}`} />
              ))}
            </div>
          </>
        )}
      </>
    )
  if (m.phase === 'before')
    return (
      <>
        <Hero kicker={name ? `계약한 집 ${name}` : '계약할 집'} title="계약 확인" sub={`${m.home.contract === 'own' ? '등기부 · 건축물대장' : '등기부 · 특약 · 보증보험'} · ${checked}`} action={<Btn to="/move/contract">계약 확인 열기 <Icon name="chev" /></Btn>} />
        <div className="stage">다음 단계</div>
        {m.left != null ? (
          <div className="tl">
            <NavRow to="/move/todo" t1="이사 할 일" t2={`이사일 ${moveShort} · ${dday(m.left)}`} />
          </div>
        ) : (
          <NoMoveDate onOpen={openHome} />
        )}
        <Fold title="후보" sub={seen} to="/move/candidates" />
      </>
    )
  if (m.phase === 'week')
    return (
      <>
        {m.left == null ? (
          <NoMoveDate onOpen={openHome} />
        ) : (
          <TaskRows items={left} today={m.today} limit={2}>
            <NavRow to="/move/todo" t1="이사 할 일 전체" t2={left.length ? `남은 일 ${left.length}개` : '모두 처리'} />
          </TaskRows>
        )}
        <Fold title="계약 확인" sub={(m.left ?? 0) >= 0 ? `잔금 전 등기부 다시 보기 · ${checked}` : checked} to="/move/contract" />
        <Fold title="후보" sub={name ? `계약한 집 ${name}` : seen} to="/move/candidates" />
      </>
    )
  const post = byDue(remaining(byGroup(m.items, 'post')))
  return (
    <>
      {m.home.moveDate ? (
        <TaskRows items={post} today={m.today} limit={3}>
          <NavRow to="/move/todo" t1="이사 할 일 전체" t2={left.length ? `남은 일 ${left.length}개` : '모두 처리'} />
        </TaskRows>
      ) : (
        <NoMoveDate onOpen={openHome} />
      )}
      <Fold title="계약 확인" sub={checked} to="/move/contract" />
      <Fold title="후보" sub={name ? `계약한 집 ${name}` : seen} to="/move/candidates" />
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
      <MoveTabs on="지금 단계" />
      <h1>
        <span>{HEAD[m.phase][0]}</span>
        {m.phase === 'after' && m.home.moveDate && !remaining(m.items).length ? '할 일 모두 처리' : (HEAD[m.phase][1] ?? (m.left != null ? weekTitle(m.left) : '이사일 넣기'))}
      </h1>
      <PhaseBar phase={m.phase} manual={m.contract.stage != null} onOpen={() => setSheet('stage')} />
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
      {sheet === 'home' && <HomeSheet fields="lease" title="이사일 넣기" note="이사 할 일의 기한을 세는 값" onClose={() => setSheet(null)} />}
    </BomFrame>
  )
}
