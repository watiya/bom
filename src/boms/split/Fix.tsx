// SL-FIX 고정비: 매달 나가는 돈 · 이번 달 넣기 · 아끼기 금액 쓰기
import { useState } from 'react'
import { Act, Btn, Empty, Icon } from '../../ui'
import { BomFrame } from '../shared'
import { fixedActive, fixedMonthlySum, fixedProblem, fixedState, won, type Fixed } from './calc'
import { savingsAmount } from './adapter'
import { insertFixed } from './store'
import { ClosedTags, MonthBar, Seg, monthLabel, press, useNeedHouse, useSplit } from './parts'
import { FixedSheet, QUICK_FIXED, SpendSheet } from './Sheets'

type Sheet = null | { t: 'fixed'; fixed?: Fixed; name?: string } | { t: 'amount'; fixed: Fixed } | { t: 'spend' }

const chips = (onPick: (q: string) => void) => (
  <>
    <div className="lead">빠른 추가</div>
    <div className="chips">
      {QUICK_FIXED.map((q) => (
        <button key={q} type="button" className="pill" onClick={() => onPick(q)}>
          {q}
        </button>
      ))}
    </div>
  </>
)

export default function Fix() {
  const { house, month, spends, fixed, view, nameOf } = useSplit()
  const [sheet, setSheet] = useState<Sheet>(null)
  const none = useNeedHouse(house)
  if (none || !house) return null
  const list = fixed.filter((f) => fixedActive(f, month))
  const later = fixed.filter((f) => f.start > month && (!f.end || f.end > f.start))
  const varN = list.filter((f) => f.amountMode === 'var').length
  const addNew = (name?: string) => setSheet({ t: 'fixed', name })
  return (
    <BomFrame bom="split" right={<MonthBar month={month} onAdd={view.closed ? undefined : () => setSheet({ t: 'spend' })} />}>
      <Seg on="고정비" />
      {view.closed && <ClosedTags />}
      {list.length === 0 ? (
        <>
          <Empty
            title="매달 나가는 돈 없음"
            sub="월세나 관리비를 넣으면 달마다 쓴 돈으로 들어감"
            action={
              <Btn kind="pri" sm onClick={() => addNew()}>
                고정비 추가
              </Btn>
            }
          />
          {chips(addNew)}
        </>
      ) : (
        <>
          <div className="hint" style={{ margin: '2px 0 10px' }}>
            <span>
              매달 {list.length}개{varN > 0 ? ` · 금액 매달 다름 ${varN}개` : ''}
            </span>
            <b>매달 합계 {won(fixedMonthlySum(list, month))}</b>
          </div>
          <div className="tl">
            {list.map((f) => {
              const stt = fixedState(f, view.rec)
              const got = spends.find((s) => s.month === month && s.fixedId === f.id)
              const wrong = stt === 'done' ? null : fixedProblem(f, house)
              const sv = !wrong && f.amountMode === 'var' && stt === 'need' ? savingsAmount(f.pair, month) : { status: 'none' as const }
              return (
                <div key={f.id} className="fxr" style={{ cursor: 'pointer' }} {...press(() => setSheet({ t: 'fixed', fixed: f }))}>
                  <div className="top">
                    <div className="t1">{f.name}</div>
                    {f.amountMode === 'same' || got ? (
                      <b className="amt" style={{ fontSize: 16 }}>
                        {won(got ? got.amount : f.amount)}
                      </b>
                    ) : (
                      <b className="amt" style={{ fontSize: 16, color: 'var(--mute)', fontWeight: 600 }}>
                        매달 입력
                      </b>
                    )}
                  </div>
                  <div className="t2">
                    낸 사람 {nameOf(f.payer)} · {f.day === 0 ? '매달 말일' : `매달 ${f.day}일`}
                  </div>
                  <div className="st">
                    {stt === 'done' ? (
                      <span className="done">
                        <Icon name="check" />
                        넣음
                      </span>
                    ) : wrong ? (
                      <>
                        <span className="tag">{wrong}</span>
                        <span className="act">고치기</span>
                      </>
                    ) : stt === 'need' ? (
                      <>
                        <span className="tag">금액 필요</span>
                        {!view.closed && (
                          <span onClick={(e) => e.stopPropagation()}>
                            <Act onClick={() => setSheet({ t: 'amount', fixed: f })}>{monthLabel(month)} 금액 넣기</Act>
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="tag pt">넣기 전</span>
                        {!view.closed && (
                          <span onClick={(e) => e.stopPropagation()}>
                            <Act onClick={() => insertFixed(f, month, f.amount, house)}>넣기</Act>
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  {sv.status === 'ok' && !view.closed && (
                    <div className="svrow" onClick={(e) => e.stopPropagation()}>
                      <span>아끼기 금액 {won(sv.amount)}</span>
                      <Act onClick={() => insertFixed(f, month, sv.amount, house)}>쓰기</Act>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <button type="button" className="btn pri block" style={{ marginTop: 14 }} onClick={() => addNew()}>
            <Icon name="plus" />
            고정비 추가
          </button>
          {chips(addNew)}
        </>
      )}
      {later.length > 0 && (
        <>
          <div className="lead">나중에 시작</div>
          <div className="tl">
            {later.map((f) => (
              <div key={f.id} className="lr" style={{ cursor: 'pointer' }} {...press(() => setSheet({ t: 'fixed', fixed: f }))}>
                <div className="tx">
                  <div className="t1">{f.name}</div>
                  <div className="t2">{monthLabel(f.start)}부터</div>
                </div>
                <span className="go">›</span>
              </div>
            ))}
          </div>
        </>
      )}
      {sheet?.t === 'fixed' && <FixedSheet house={house} fixed={sheet.fixed} name={sheet.name} onClose={() => setSheet(null)} />}
      {sheet?.t === 'amount' && <SpendSheet house={house} spends={spends} fixed={sheet.fixed} onClose={() => setSheet(null)} />}
      {sheet?.t === 'spend' && <SpendSheet house={house} spends={spends} onClose={() => setSheet(null)} />}
    </BomFrame>
  )
}
