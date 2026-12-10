// SL-EX 쓴 돈: 이번 달 쓴 돈 목록 · 사람 걸러 보기 · 고치기 · 밀어서 지우기
import { useEffect, useRef, useState } from 'react'
import { Btn, Dialog, Empty, Src } from '../../ui'
import { BomFrame } from '../shared'
import { removeSpend, reopenMonth } from './store'
import { fmt, won, type Category, type Spend } from './calc'
import { AddButton, ClosedTags, MonthBar, Seg, dateLabel, monthLabel, useNeedHouse, useSplit } from './parts'
import { SpendSheet, type Prefill } from './Sheets'

type Sheet = null | { t: 'new'; prefill?: Prefill } | { t: 'edit'; spend: Spend }

/** 주소 ?add=이름 으로 들어오면(장보기에서 「산 값 적기」) 이름과 분류가 채워진 시트를 바로 연다 */
function useIncoming(): Prefill | null {
  const ref = useRef<Prefill | null>(null)
  if (ref.current === null) {
    const q = new URLSearchParams(window.location.search)
    const what = q.get('add')
    if (what) ref.current = { what, category: '생필품' as Category, origin: '장보기' }
  }
  return ref.current
}

function SwipeRow({ onTap, onSwipe, disabled, children }: { onTap: () => void; onSwipe: () => void; disabled: boolean; children: React.ReactNode }) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const moved = useRef(false)
  return (
    <div
      className="tr"
      role={disabled ? undefined : 'button'}
      style={{ cursor: disabled ? 'default' : 'pointer', touchAction: 'pan-y' }}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY }
        moved.current = false
      }}
      onPointerUp={(e) => {
        const s = start.current
        start.current = null
        if (!s || disabled) return
        const dx = e.clientX - s.x
        const dy = e.clientY - s.y
        if (dx < -60 && Math.abs(dy) < 30) {
          moved.current = true
          onSwipe()
        }
      }}
      onClick={() => {
        if (disabled || moved.current) return
        onTap()
      }}
    >
      {children}
    </div>
  )
}

export default function Ex() {
  const { house, month, spends, view, nameOf, thisMonth } = useSplit()
  const incoming = useIncoming()
  const [sheet, setSheet] = useState<Sheet>(incoming ? { t: 'new', prefill: incoming } : null)
  const [who, setWho] = useState(() => new URLSearchParams(window.location.search).get('who') ?? '')
  const [del, setDel] = useState<Spend | null>(null)
  const none = useNeedHouse(house)
  useEffect(() => {
    // 한 번 쓴 주소 꼬리표는 걷어 새로고침해도 시트가 다시 열리지 않게 한다
    if (incoming && house) window.history.replaceState({}, '', '/split/ex')
  }, [incoming, house])
  if (none || !house) return null
  const label = month === thisMonth ? '이번 달' : monthLabel(month)
  const list = who ? view.spends.filter((s) => s.payer === who) : view.spends
  const sum = list.reduce((a, s) => a + s.amount, 0)
  const groups: [string, Spend[]][] = []
  for (const s of list) {
    const g = groups.find((x) => x[0] === s.date)
    if (g) g[1].push(s)
    else groups.push([s.date, [s]])
  }
  const chips = ['', ...house.people.filter((p) => !p.hidden || view.spends.some((s) => s.payer === p.id)).map((p) => p.id)]
  return (
    <BomFrame bom="split" right={<MonthBar month={month} onAdd={view.closed ? undefined : () => setSheet({ t: 'new' })} />}>
      <Seg on="쓴 돈" />
      {view.closed && <ClosedTags />}
      {view.spends.length === 0 ? (
        <Empty
          title={`${label} 쓴 돈 없음`}
          sub="장 본 돈이나 배달 값을 적으면 정산 줄이 바뀜"
          action={
            view.closed ? undefined : (
              <Btn kind="pri" sm onClick={() => setSheet({ t: 'new' })}>
                적기
              </Btn>
            )
          }
        />
      ) : (
        <>
          <div className="hint" style={{ margin: '2px 0 10px' }}>
            <span>
              {who ? `${nameOf(who)} ` : `${label} `}
              {list.length}건
            </span>
            <b>합계 {won(sum)}</b>
          </div>
          <div className="chiprow" style={{ marginBottom: 6 }}>
            {chips.map((id) => (
              <button key={id || 'all'} type="button" className={`pill sm${id === who ? ' on' : ''}`} onClick={() => setWho(id)}>
                {id ? nameOf(id) : '전체'}
              </button>
            ))}
          </div>
          {groups.map(([date, rows]) => (
            <div key={date}>
              <div className="grp">{dateLabel(date)}</div>
              <div className="tl">
                {rows.map((s) => (
                  <SwipeRow key={s.id} disabled={view.closed} onTap={() => setSheet({ t: 'edit', spend: s })} onSwipe={() => setDel(s)}>
                    <div className="tx">
                      <div className="t1">
                        {s.what}
                        {s.fixedId ? <span className="tag pt">고정비</span> : s.origin === '장보기' ? <span className="tag pt">장보기</span> : null}
                      </div>
                      <div className="t2">
                        낸 사람 <b>{nameOf(s.payer)}</b>
                      </div>
                    </div>
                    <b className="amt" style={{ fontSize: 16 }}>
                      {fmt(s.amount)}원
                    </b>
                    {!view.closed && <span className="go">›</span>}
                  </SwipeRow>
                ))}
              </div>
            </div>
          ))}
          {!view.closed && <AddButton onClick={() => setSheet({ t: 'new' })} />}
          {!view.closed && <Src>줄 누르면 고치기 · 밀어서 지우기</Src>}
          {view.closed && (
            <Btn kind="line" block onClick={() => reopenMonth(month)}>
              마감 풀기
            </Btn>
          )}
        </>
      )}
      {sheet && <SpendSheet house={house} spends={spends} edit={sheet.t === 'edit' ? sheet.spend : undefined} prefill={sheet.t === 'new' ? sheet.prefill : undefined} onClose={() => setSheet(null)} />}
      {del && (
        <Dialog title="쓴 돈 지우기" text={`${del.what} ${won(del.amount)}`} onClose={() => setDel(null)}>
          <Btn onClick={() => setDel(null)}>닫기</Btn>
          <Btn
            kind="ink"
            onClick={() => {
              removeSpend(del.id)
              setDel(null)
            }}
          >
            지우기
          </Btn>
        </Dialog>
      )}
    </BomFrame>
  )
}
