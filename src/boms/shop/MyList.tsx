// SP-LIST 내 목록: sp-list-empty · sp-list
import { BomFrame } from '../shared'
import { Btn, Callout, Empty } from '../../ui'
import { navigate } from '../../router'
import { useServices } from '../../lib/store'
import { todayStr } from '../../lib/services'
import { useList, writeList } from './data'
import { dateLabel, daysLeft, markBought, nextDate } from './list'
import { TabSwitch } from './TabSwitch'
import './shop.css'

export default function List() {
  const list = useList()
  const s = useServices()
  const today = todayStr()
  const splitOn = !s.off.includes('split')

  return (
    <BomFrame bom="shop">
      <TabSwitch on="내 목록" />
      {list.length === 0 ? (
        <div style={{ marginTop: 6 }}>
          <Empty title="담은 품목 없음" sub="비교에서 담으면 다시 살 때가 보임" action={<Btn kind="pri" to="/shop">비교로 가기</Btn>} />
        </div>
      ) : (
        <>
          <div className="sec" style={{ marginTop: 6 }}>
            <h2>자주 사는 품목 {list.length}</h2>
          </div>
          {list.map((x) => {
            const left = daysLeft(x, today)
            const next = nextDate(x)
            return (
              <div className="it" key={x.id}>
                <div className="top" role="link" tabIndex={0} onClick={() => navigate(`/shop?c=${x.categoryId}`)}>
                  <div className="tx">
                    <div className="t1">{x.name}</div>
                    <div className="t2">{x.lastBought ? `마지막 산 날 ${dateLabel(x.lastBought)}` : '마지막 산 날 없음'}</div>
                    {x.cycleWeeks && (
                      <div className="tags">
                        {next && left !== null && <span className={`tag${left < 0 ? ' late' : ''}`}>다시 살 때 {left < 0 ? '지남' : left === 0 ? '오늘' : dateLabel(next)}</span>}
                        <span className="tag">주기 {x.cycleWeeks}주</span>
                      </div>
                    )}
                  </div>
                  <span className="go">›</span>
                </div>
                <div className="bt">
                  <button type="button" className="act" onClick={() => navigate(`/shop?c=${x.categoryId}`)}>
                    다시 비교
                  </button>
                  <button type="button" className="act" onClick={() => writeList(list.map((y) => (y.id === x.id ? markBought(y, today) : y)))}>
                    샀음
                  </button>
                  {splitOn && (
                    <button type="button" className="act" onClick={() => navigate(`/split/ex?add=${encodeURIComponent(x.name)}`)}>
                      산 값 적기
                    </button>
                  )}
                </div>
              </div>
            )
          })}
          <Callout style={{ marginTop: 12 }}>다시 살 때는 관리 · 다가오는 일의 소모품 줄에도 보임</Callout>
        </>
      )}
    </BomFrame>
  )
}
