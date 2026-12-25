// SP-LIST 내 목록: sp-list-empty · sp-list
import { enc } from '../../lib/text'
import { useState } from 'react'
import { BomFrame, OffEntry } from '../shared'
import { Btn, Callout, Empty, Icon } from '../../ui'
import { Link, navigate } from '../../router'
import { useServices } from '../../lib/store'
import { todayStr } from '../../lib/services'
import { categories } from './catalog'
import { useList, writeList } from './data'
import { byDue, dateLabel, daysLeft, dueText, markBought, nextDate, type ListItem } from './list'
import { CycleSheet } from './CycleSheet'
import { TabSwitch } from './TabSwitch'
import { Art } from './Tiles'
import './shop.css'

export default function List() {
  const list = useList()
  const s = useServices()
  const today = todayStr()
  const splitOn = !s.off.includes('split')
  // 가까운 순서는 화면을 열 때 한 번만 정한다. 「샀음」을 누른 줄이 손 밑에서 달아나지 않게
  const [order] = useState(() => byDue(list, today).map((x) => x.id))
  const at = (x: ListItem) => (order.includes(x.id) ? order.indexOf(x.id) : -1)
  const [undo, setUndo] = useState<Record<string, ListItem>>({})
  const [edit, setEdit] = useState<ListItem | null>(null)

  const bought = (x: ListItem) => {
    setUndo({ ...undo, [x.id]: x })
    writeList(list.map((y) => (y.id === x.id ? markBought(y, today) : y)))
  }
  const back = (x: ListItem) => {
    const { [x.id]: old, ...rest } = undo
    setUndo(rest)
    writeList(list.map((y) => (y.id === x.id ? { ...y, lastBought: old.lastBought } : y)))
  }

  return (
    <BomFrame bom="shop">
      <TabSwitch on="내 목록" />
      {list.length === 0 ? (
        <div style={{ marginTop: 6 }}>
          <Empty title="담은 품목 없음" sub="비교에서 품목을 담고 주기를 정하면 다시 살 때 표시" action={<Btn kind="pri" to="/shop">비교로 가기</Btn>} />
        </div>
      ) : (
        <>
          <div className="sec" style={{ marginTop: 6 }}>
            <h2>자주 사는 품목 {list.length}</h2>
          </div>
          {[...list].sort((a, b) => at(a) - at(b)).map((x) => {
            const left = daysLeft(x, today)
            const next = nextDate(x)
            return (
              <div className="it" key={x.id}>
                <div className="top">
                  <Link to={`/shop?c=${x.categoryId}`} className="to">
                    {categories.some((c) => c.id === x.categoryId) && <Art id={x.categoryId} size={52} />}
                    <div className="tx">
                      <div className="t1">{x.name}</div>
                      <div className="t2">{x.lastBought ? `마지막 산 날 ${dateLabel(x.lastBought)}` : '마지막 산 날 없음'}</div>
                    </div>
                  </Link>
                  <button type="button" className="act q" aria-label={`${x.name} 주기 고치기`} onClick={() => setEdit(x)}>
                    고치기
                  </button>
                </div>
                <div className="tags">
                  {next && left !== null && <span className={`tag${left < 0 ? ' late' : left <= 7 ? ' pt' : ''}`}>다시 살 때 {dueText(next, today)}</span>}
                  <span className="tag">{x.cycleWeeks ? `주기 ${x.cycleWeeks}주` : '주기 없음'}</span>
                  {x.cycleWeeks && !next && <span className="tag">샀음을 누르면 셈 시작</span>}
                </div>
                <div className="bt">
                  <button type="button" className="act" onClick={() => navigate(`/shop?c=${x.categoryId}`)}>
                    다시 비교
                  </button>
                  {undo[x.id] ? (
                    <button type="button" className="act on" aria-label={`${x.name} 샀음 되돌리기`} onClick={() => back(x)}>
                      <Icon name="check" />
                      되돌리기
                    </button>
                  ) : (
                    <button type="button" className="act" aria-label={`${x.name} 샀음`} onClick={() => bought(x)}>
                      샀음
                    </button>
                  )}
                  {splitOn && (
                    <button type="button" className="act" aria-label={`${x.name} 산 값 적기`} onClick={() => navigate(`/split/ex?add=${enc(x.name)}`)}>
                      산 값 적기
                    </button>
                  )}
                </div>
              </div>
            )
          })}
          <Callout style={{ marginTop: 12 }}>
            주기를 정한 품목은 다시 살 때 7일 전부터 메인 「오늘 챙길 일」에 표시
            {!splitOn && (
              <div className="off-w">
                <OffEntry bom="split" to="/split/ex">산 값 적기</OffEntry>
              </div>
            )}
          </Callout>
        </>
      )}
      {edit && <CycleSheet category={{ id: edit.categoryId, name: edit.name }} onClose={() => setEdit(null)} />}
    </BomFrame>
  )
}
