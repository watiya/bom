// 나누기 화면이 같이 쓰는 조각: 머리줄 오른쪽(달 · 적기) · 구분 칩 · 송금 줄 · 사람별 · 합계 · 한 달 모아 보기
import { enc } from '../../lib/text'
import { Fragment, useEffect, type KeyboardEvent, type ReactNode } from 'react'
import { navigate } from '../../router'
import { Icon, Pills } from '../../ui'
import { todayStr } from '../../lib/services'
import { useStoreVersion } from '../../lib/store'
import { addMonth, fmt, monthOf, signed, won, type House, type Line, type PersonRow, type Totals, type Transfer } from './calc'
import { getViewMonth, loadFixed, loadHouse, loadMonths, loadSpends, monthView, setViewMonth, type MonthView } from './store'
import './split.css'

/** 올해가 아니면 연도를 붙인다 */
export const monthLabel = (m: string) => `${m.slice(0, 4) === todayStr().slice(0, 4) ? '' : `${m.slice(2, 4)}년 `}${Number(m.slice(5, 7))}월`
export const dateLabel = (d: string) => `${monthLabel(d)} ${Number(d.slice(8, 10))}일`

/** 줄 전체를 누르게 할 때: 손가락 · 키보드(Enter · 스페이스) 모두 */
export const press = (fn: () => void, role: 'button' | 'link' = 'button') => ({
  role,
  tabIndex: 0,
  onClick: fn,
  onKeyDown: (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault()
    fn()
  },
})

/** 저장값 한 번 읽기. 저장이 바뀌면 다시 읽는다 */
export function useSplit() {
  useStoreVersion()
  const house = loadHouse()
  const month = getViewMonth()
  const spends = loadSpends()
  const fixed = loadFixed()
  const months = loadMonths()
  const view: MonthView = monthView(month, spends, months)
  const nameOf = (id: string) => house?.people.find((p) => p.id === id)?.name ?? '?'
  return { house, month, spends, fixed, months, view, nameOf, thisMonth: monthOf(todayStr()) }
}

/** 이름 첫 글자 동그라미 */
export const Who = ({ name, me }: { name: string; me?: boolean }) => <span className={`who${me ? ' me' : ''}`}>{[...name][0] ?? '?'}</span>

export const Sec = ({ title, sm }: { title: string; sm?: string }) => (
  <div className="sec">
    <h2>{title}</h2>
    {sm && <span className="sm">{sm}</span>}
  </div>
)

/** 「낸 돈 40,000 · 몫 20,000」. 좁은 화면에서 이름과 숫자가 갈라지지 않게 덩어리째 줄을 바꾼다 */
export function Dots({ items }: { items: (string | false)[] }) {
  const on = items.filter((x): x is string => !!x)
  return on.map((x, i) => (
    <Fragment key={x}>
      <span className="nb">{i < on.length - 1 ? `${x} ·` : x}</span>{' '}
    </Fragment>
  ))
}

export function MonthBar({ month, onAdd }: { month: string; onAdd?: () => void }) {
  return (
    <>
      <span className="pill sm mchip">
        <button type="button" aria-label="이전 달" onClick={() => setViewMonth(addMonth(month, -1))}>
          ‹
        </button>
        {monthLabel(month)}
        <button type="button" aria-label="다음 달" onClick={() => setViewMonth(addMonth(month, 1))}>
          ›
        </button>
      </span>
      {onAdd && (
        <button type="button" className="btn sm pri round" aria-label="쓴 돈 적기" onClick={onAdd}>
          <Icon name="plus" />
        </button>
      )}
    </>
  )
}

const SEG = ['정산', '쓴 돈', '고정비']
const SEG_PATH: Record<string, string> = { 정산: '/split', '쓴 돈': '/split/ex', 고정비: '/split/fix' }
export const Seg = ({ on }: { on: string }) => <Pills items={SEG} on={on} onPick={(t) => navigate(SEG_PATH[t])} />

/** 송금 줄 한 줄. 보냈으면 「✓ 보냄」, 아니면 「보냄 표시」, 내가 받을 줄은 「받음」으로(next 면 채운 알약: 지금 할 일). plain 은 읽기만 */
export function LineRow({ line, nameOf, meId, plain, next, onOpen }: { line: Transfer & { sent?: boolean }; nameOf: (id: string) => string; meId?: string; plain?: boolean; next?: boolean; onOpen?: () => void }) {
  const mine = line.to === meId
  return (
    <div className="tr ln" {...(onOpen ? press(onOpen) : {})} style={onOpen ? { cursor: 'pointer' } : undefined}>
      <Who name={nameOf(line.from)} me={line.from === meId} />
      <span className="ar">→</span>
      <Who name={nameOf(line.to)} me={line.to === meId} />
      <div className="tx">
        <div className="t1 amt">{fmt(line.amount)}원</div>
        <div className="t2">
          {nameOf(line.from)} → {nameOf(line.to)}
        </div>
      </div>
      {line.sent ? (
        <span className="done">
          <Icon name="check" />
          {mine ? '받음' : '보냄'}
        </span>
      ) : plain ? null : (
        <span className={`act${next ? ' go-now' : ''}`}>{mine ? '받음 표시' : '보냄 표시'}</span>
      )}
    </div>
  )
}

export const LineList = ({ children }: { children: ReactNode }) => <div className="tl">{children}</div>

export function PeopleList({ rows, nameOf, meId, to, plainDiff }: { rows: PersonRow[]; nameOf: (id: string) => string; meId?: string; to?: (id: string) => string; plainDiff?: boolean }) {
  return (
    <div className="tl">
      {rows.map((r) => (
        <div key={r.id} className="tr" {...(to ? press(() => navigate(to(r.id)), 'link') : {})} style={to ? { cursor: 'pointer' } : undefined}>
          <Who name={nameOf(r.id)} me={r.id === meId} />
          <div className="tx">
            <div className="t1">
              {nameOf(r.id)}
              {r.id === meId && <span className="tag pt">나</span>}
            </div>
            <div className="t2">
              <Dots items={[`낸 돈 ${fmt(r.paid)}`, `몫 ${fmt(r.share)}`, r.carry !== 0 && !plainDiff && `이월 ${signed(r.carry)}`]} />
            </div>
          </div>
          <div className={`df${r.diff > 0 ? ' pos' : ''}`}>
            <b>{signed(r.diff)}</b>
            <small>{r.diff > 0 ? '받을 돈' : r.diff < 0 ? '보낼 돈' : '정산 끝'}</small>
          </div>
          {to && <span className="go">›</span>}
        </div>
      ))}
    </div>
  )
}

export function TotalsCard({ t }: { t: Totals }) {
  return (
    <div className="tl">
      <div className="lr">
        <div className="tx">
          <div className="t1">전체</div>
          <div className="t2">
            <Dots items={[`고정비 ${won(t.fixed)}`, `쓴 돈 ${won(t.spent)}`]} />
          </div>
        </div>
        <b className="amt">{won(t.all)}</b>
      </div>
    </div>
  )
}

export const AddButton = ({ onClick, children = '적기' }: { onClick: () => void; children?: ReactNode }) => (
  <button type="button" className="btn pri block" style={{ marginTop: 16 }} onClick={onClick}>
    {children}
  </button>
)

export const ClosedTags = () => (
  <div style={{ margin: '2px 0 10px', display: 'flex', gap: 6 }}>
    <span className="tag pt">마감</span>
    <span className="tag">고치기 · 지우기 막힘</span>
  </div>
)

/** 사람 · 나누는 법 입구 줄 */
export function PplRow({ house }: { house: House }) {
  const n = house.people.filter((p) => !p.hidden).length
  return (
    <div className="tl" style={{ marginTop: 14 }}>
      <a
        className="lr"
        href="/split/ppl"
        onClick={(e) => {
          e.preventDefault()
          navigate('/split/ppl')
        }}
      >
        <div className="tx">
          <div className="t1">사람 · 나누는 법</div>
          <div className="t2">
            {n}명 · {house.mode === 'ratio' ? '비율' : '똑같이'}
          </div>
        </div>
        <span className="go">›</span>
      </a>
    </div>
  )
}

/** 처음(같이 사는 사람이 없음)이면 사람 정하기로 보낸다 */
export function useNeedHouse(house: House | null): boolean {
  useEffect(() => {
    if (house) return
    // 장보기에서 넘어온 이름(?add=)은 사람을 정한 뒤에도 이어지게 들고 간다
    const add = new URLSearchParams(window.location.search).get('add')
    navigate(`/split/ppl${add ? `?add=${enc(add)}` : ''}`, true)
  }, [house])
  return !house
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}

export const lineKey = (l: Line | Transfer, i: number) => `${l.from}>${l.to}>${l.amount}>${i}`
