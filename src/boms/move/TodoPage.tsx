// MV-TD: 이사 할 일. 이사일 기준 이사 전 · 당일 · 뒤
import { useState } from 'react'
import { BomFrame, HomeSheet, OffEntry } from '../shared'
import { Link } from '../../router'
import { Act, Btn, Done, Empty, Hero, Src } from '../../ui'
import { notifyChange, useServices } from '../../lib/store'
import { MoveTabs } from './MoveTabs'
import { TaskSheet } from './Sheets'
import { useMove } from './state'
import { byGroup, dday, GROUPS, remaining, shortDate, type Item } from './tasks'
import { loadDone, saveDone } from './store'

export default function TodoPage() {
  const m = useMove()
  const s = useServices()
  const [open, setOpen] = useState<string | null>(null)
  const [home, setHome] = useState(false)
  const setDone = (i: Item, on: boolean) => {
    const cur = { ...loadDone() }
    if (on) cur[i.task.id] = m.today
    else delete cur[i.task.id]
    saveDone(cur)
    notifyChange()
  }
  const sel = m.items.find((i) => i.task.id === open) ?? null
  const discardOn = !s.off.includes('discard')
  return (
    <BomFrame bom="move" title="이사">
      <MoveTabs on="이사 할 일" dot={m.phase === 'week'} />
      {!m.todoOpen || m.left == null ? (
        <Empty
          line
          title={m.home.moveDate ? '계약 뒤에 열림' : '이사일 넣기'}
          sub={m.home.moveDate ? '계약할 집을 고르면 이사 할 일이 열림' : '우리 집에 이사일을 넣으면 이사 할 일이 열림'}
          action={m.home.moveDate ? <Btn sm to="/move/candidates">후보 보기</Btn> : <Btn sm onClick={() => setHome(true)}>이사일 넣기</Btn>}
        />
      ) : (
        <>
          <Hero kicker={`이사일 ${shortDate(m.home.moveDate)}`} title={dday(m.left)} sub={`남은 할 일 ${remaining(m.items).length}개`} />
          {GROUPS.map((g) => (
            <div key={g.id}>
              <div className="stage">{g.label}</div>
              <div className="tl">
                {g.id === 'pre' && (
                  discardOn ? (
                    <Link to="/discard/list" className="tr nav">
                      <div className="tx">
                        <div className="t1">버릴 물건 정리</div>
                        <div className="t2">버리기 봄 · 기한 이사일</div>
                      </div>
                      <span className="go">›</span>
                    </Link>
                  ) : (
                    <div className="tr">
                      <OffEntry bom="discard" to="/discard/list">버릴 물건 정리</OffEntry>
                    </div>
                  )
                )}
                {byGroup(m.items, g.id).map((i) => (
                  <div key={i.task.id} className={`tr hit${i.done ? ' fin' : ''}`} onClick={() => setOpen(i.task.id)}>
                    <div className="tx">
                      <div className="t1">{i.task.title}</div>
                      <div className="t2">
                        {i.done ? `${shortDate(i.done)} 처리` : i.due < m.today ? <b>기한 {shortDate(i.due)} 지남</b> : `기한 ${shortDate(i.due)}`}
                      </div>
                    </div>
                    {i.done ? <Done /> : <Act onClick={() => setDone(i, true)}>했음</Act>}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <Src>알림은 메인 이사 블록 표시만. 기한은 기관에서 확인</Src>
        </>
      )}
      {sel && <TaskSheet item={sel} onDone={() => { setDone(sel, true); setOpen(null) }} onUndo={() => { setDone(sel, false); setOpen(null) }} onClose={() => setOpen(null)} />}
      {home && <HomeSheet fields="lease" onClose={() => setHome(false)} />}
    </BomFrame>
  )
}
