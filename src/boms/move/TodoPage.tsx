// MV-TD: 이사 할 일. 이사일 기준 이사 전 · 당일 · 뒤
import { useState } from 'react'
import { BomFrame, HomeSheet, OffEntry } from '../shared'
import { Link } from '../../router'
import { Act, Btn, Done, Empty, Hero, Src } from '../../ui'
import { notifyChange, useServices } from '../../lib/store'
import { MoveTabs } from './MoveTabs'
import { TaskLine, TaskSheet } from './Sheets'
import { useMove } from './state'
import { byDue, byGroup, dday, GROUPS, remaining, shortDate, type Item } from './tasks'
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
  const left = remaining(m.items).length
  const discardOn = !s.off.includes('discard')
  return (
    <BomFrame bom="move" title="이사">
      <MoveTabs on="이사 할 일" />
      {m.phase === 'find' ? (
        <Empty
          line
          title={m.contracted ? '집 찾기 단계로 둔 상태' : '계약 뒤에 열림'}
          sub={m.contracted ? '지금 단계에서 단계를 바꾸면 열림' : `계약할 집${m.home.moveDate ? '을' : '과 이사일을'} 정하면 이사일에 맞춘 할 일이 열림`}
          action={
            m.contracted ? (
              <Btn sm to="/move">지금 단계</Btn>
            ) : (
              <>
                <div>{m.cands.length ? <Btn sm to="/move/candidates">후보 보기</Btn> : <Btn sm to="/move/price">가격 확인</Btn>}</div>
                <p className="alt">다른 곳에서 이미 계약했으면 지금 단계에서 「단계 바꾸기」</p>
              </>
            )
          }
        />
      ) : m.left == null ? (
        <Empty
          line
          title="이사일 정하기"
          sub="우리 집에 이사일을 넣으면 날짜에 맞춘 할 일이 열림"
          action={<Btn sm onClick={() => setHome(true)}>이사일 넣기</Btn>}
        />
      ) : (
        <>
          <Hero kicker={`이사일 ${shortDate(m.home.moveDate)}`} title={dday(m.left)} sub={left ? `남은 할 일 ${left}개` : '할 일 모두 처리'} action={<Btn onClick={() => setHome(true)}>이사일 바꾸기</Btn>} />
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
                {byDue(byGroup(m.items, g.id)).map((i) => (
                  <div key={i.task.id} className={`tr${i.done ? ' fin' : ''}`}>
                    <TaskLine i={i} today={m.today} onOpen={() => setOpen(i.task.id)} />
                    {i.done ? <Done /> : <Act onClick={() => setDone(i, true)}>했음</Act>}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <Src>푸시 알림 없음. 기한이 7일 안이면 메인 「오늘 챙길 일」에 표시. 기한은 기관에서 확인</Src>
        </>
      )}
      {sel && <TaskSheet item={sel} onDone={() => { setDone(sel, true); setOpen(null) }} onUndo={() => { setDone(sel, false); setOpen(null) }} onClose={() => setOpen(null)} />}
      {home && <HomeSheet fields="lease" title={m.home.moveDate ? '이사일 바꾸기' : '이사일 넣기'} note="이사 할 일의 기한을 세는 값" onClose={() => setHome(false)} />}
    </BomFrame>
  )
}
