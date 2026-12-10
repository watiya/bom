// SV-CUT 줄이기: 오른 항목의 줄이는 법, 받을 수 있는 돈, 바깥 도움. 절감액은 출처 있는 자료만
import { Fragment } from 'react'
import { Act, Callout, Icon } from '../../ui'
import { BomFrame } from '../shared'
import { risers, seasonChange } from './calc'
import { OUTSIDE, REBATES, REBATE_NOTE, REBATE_URL, isWinter, seasonTips, tipsOf, type Tip } from './data'
import { KIND_LABEL, activeKinds, monthNum, type Kind } from './model'
import { Ext, SubTabs, dotPoint, goBom } from './parts'
import { useSave, setTried, getCutKind } from './store'

function TipCard({ tip, tried, month }: { tip: Tip; tried: boolean; month: string }) {
  const act = tip.care ? (
    <Act fill onClick={() => goBom('care', '/care/add', { from: 'save', pick: tip.care })}>
      챙기기
    </Act>
  ) : tried ? (
    <button type="button" className="done" onClick={() => setTried(tip.id, null)}>
      <Icon name="check" />해 봄
    </button>
  ) : (
    <Act onClick={() => setTried(tip.id, month)}>해 봄</Act>
  )
  return (
    <div className="tip">
      <div className="t1">{tip.title}</div>
      {(tip.saving || tip.detail) && <div className="t2">{tip.saving ?? tip.detail}</div>}
      <div className="ft">
        <p className="src">{tip.src}</p>
        {act}
      </div>
      {tried && <p className="note tight" style={{ marginLeft: 0 }}>다음 달 금액 옆에 표시, 효과 단정 안 함</p>}
    </div>
  )
}

export function Cut() {
  const st = useSave()
  const { bills, setup, month, now, tried } = st
  const kinds = activeKinds(setup)
  const rise = risers(bills, kinds, month)
  const focus = getCutKind()
  const groups: { kind: Kind; note?: string }[] = rise.map((r) => ({ kind: r.kind, note: `${r.basis === 'yoy' ? '작년 같은 달' : '지난달'} ${r.pct}% 높음` }))
  if (focus && kinds.includes(focus) && !groups.some((g) => g.kind === focus)) groups.unshift({ kind: focus })
  const gasCut = kinds.includes('gas') ? seasonChange(bills, 'gas', now) : null
  const isTried = (id: string) => tried[id] === now

  return (
    <BomFrame bom="save">
      <div className="sv">
        <SubTabs on={2} />
        {groups.length === 0 &&
          (isWinter(monthNum(now)) ? (
            <>
              <Callout style={{ marginTop: 0 }}>오른 항목 없음, {monthNum(now)}월 계절 팁</Callout>
              <div className="pad" />
              {seasonTips().map((t) => (
                <TipCard key={t.id} tip={t} tried={isTried(t.id)} month={now} />
              ))}
            </>
          ) : (
            <Callout style={{ marginTop: 0 }}>오른 항목 없음</Callout>
          ))}
        {groups.map((g) => (
          <Fragment key={g.kind}>
            <div className="grp">
              <i className="dot" style={{ ...dotPoint, marginRight: 2 }} />
              {KIND_LABEL[g.kind]} {g.note ? '많이 오름' : '줄이는 법'} {g.note && <i>{g.note}</i>}
            </div>
            {tipsOf(g.kind).length > 0 ? (
              tipsOf(g.kind).map((t) => <TipCard key={t.id} tip={t} tried={isTried(t.id)} month={now} />)
            ) : (
              <div className="tl">
                <div className="tr">
                  <div className="tx">
                    <div className="t1">출처 있는 줄이는 법 없음</div>
                    <div className="t2">아래 바깥 도움에서 찾기</div>
                  </div>
                </div>
              </div>
            )}
          </Fragment>
        ))}
        <h2 style={{ margin: '20px 0 8px' }}>받을 수 있는 돈</h2>
        {REBATES.filter((r) => kinds.includes(r.id)).map((r) => (
          <Fragment key={r.id}>
            <div className="tip">
              <div className="t1">{r.title}</div>
              <div className="t2">{r.rule}</div>
              <div className="ft">
                <p className="src">{r.src}</p>
                <Ext href={REBATE_URL} className="act">
                  안내 ↗
                </Ext>
              </div>
            </div>
            {r.id === 'gas' && (
              <div className="tl pad">
                <div className="tr">
                  <div className="tx">
                    <div className="t1">{REBATE_NOTE}</div>
                  </div>
                </div>
                <div className="tr wrap">
                  <div className="tx">
                    {gasCut ? (
                      <>
                        <div className="t1">
                          내 기록으로 작년 같은 기간보다 {gasCut.cmp.dir === 'same' ? '같음' : `${gasCut.cmp.pct}% ${gasCut.cmp.dir === 'down' ? '적음' : '많음'}`}
                        </div>
                        <div className="t2">12~3월 가스 사용량 기준{gasCut.partial ? ` · ${gasCut.months}달 지남` : ''}</div>
                      </>
                    ) : (
                      <>
                        <div className="t1">사용량을 넣으면 작년 같은 기간과 비교</div>
                        <div className="t2">12~3월 가스 사용량 기준</div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
            <div className="pad" />
          </Fragment>
        ))}
        <h2 style={{ margin: '16px 0 8px' }}>바깥 도움</h2>
        <div className="tl">
          {OUTSIDE.map((o) => (
            <Ext key={o.id} href={o.url} className="lr">
              <div className="tx">
                <div className="t1">{o.title}</div>
                <div className="t2">{o.sub}</div>
              </div>
              <span className="go">↗</span>
            </Ext>
          ))}
        </div>
      </div>
    </BomFrame>
  )
}
