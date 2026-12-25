// SV-CUT 줄이기: 오른 항목의 줄이는 법, 받을 수 있는 돈, 바깥 도움. 절감액은 출처 있는 자료만
import { Fragment } from 'react'
import { navigate } from '../../router'
import { Act, Callout, Icon } from '../../ui'
import { BomFrame } from '../shared'
import { monthSummary, risers, seasonChange } from './calc'
import { OUTSIDE, REBATES, isWinter, rebateOld, seasonTips, tipsOf, type Tip } from './data'
import { KIND_LABEL, activeKinds, monthNum, type Kind } from './model'
import { Ext, PastHint, SubTabs, baseWord, dotPoint, goBom, isBomOn } from './parts'
import { useSave, setTried, getCutKind } from './store'

/** 출처 줄. 좁은 화면에서 날짜 가운데가 끊기지 않게 토막마다 묶는다 */
const srcLine = (s: string) => s.split(' · ').map((x, i) => (
  <Fragment key={x}>
    {i > 0 && ' · '}
    <span className="nb">{x}</span>
  </Fragment>
))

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
        <p className="src">{srcLine(tip.src)}</p>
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
  const groups: { kind: Kind; note?: string }[] = rise.map((r) => ({ kind: r.kind, note: `${baseWord(r.basis, month, now)}보다 ${r.pct}% 높음` }))
  if (focus && kinds.includes(focus) && !groups.some((g) => g.kind === focus)) groups.unshift({ kind: focus })
  const gasCut = kinds.includes('gas') ? seasonChange(bills, 'gas', now) : null
  const none = monthSummary(bills, kinds, month).count === 0 ? '넣은 금액 없음' : '많이 오른 항목 없음'
  const tips = isWinter(monthNum(now)) ? seasonTips(kinds) : []
  const rebates = REBATES.filter((r) => kinds.includes(r.id))
  const isTried = (id: string) => tried[id] === now

  return (
    <BomFrame bom="save">
      <div className="sv">
        <SubTabs on={2} />
        <PastHint month={month} now={now} what="기준" />
        {groups.length === 0 &&
          (tips.length > 0 ? (
            <>
              <Callout style={{ marginTop: 0 }}>
                {none}, {monthNum(now)}월 계절 팁
              </Callout>
              <div className="pad" />
              {tips.map((t) => (
                <TipCard key={t.id} tip={t} tried={isTried(t.id)} month={now} />
              ))}
            </>
          ) : (
            <Callout style={{ marginTop: 0 }}>{none}</Callout>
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
            <div className="tl pad">
              {g.kind === 'water' && g.note && isBomOn('fix') && (
                <a className="lr" href="/fix" onClick={(e) => (e.preventDefault(), goBom('fix', '/fix'))}>
                  <div className="tx">
                    <div className="t1">누수 의심이면 고장에서 찾기</div>
                  </div>
                  <span className="go">›</span>
                </a>
              )}
              <a className="lr" href={`/save/${g.kind}`} onClick={(e) => (e.preventDefault(), navigate(`/save/${g.kind}`))}>
                <div className="tx">
                  <div className="t1">{KIND_LABEL[g.kind]} 기록 보기</div>
                </div>
                <span className="go">›</span>
              </a>
            </div>
          </Fragment>
        ))}
        {rebates.length > 0 && <h2 className="sv-h2">받을 수 있는 돈</h2>}
        {rebates.map((r) => (
          <Fragment key={r.id}>
            <div className="tip">
              <div className="t1">{r.title}</div>
              <div className="t2">{r.rule}</div>
              <div className="t2">{rebateOld(r, now) ? '지난 기준, 새 공고 확인' : r.more}</div>
              <div className="ft">
                <p className="src">{srcLine(r.src)}</p>
                <Ext href={r.url} className="act">
                  안내 ↗
                </Ext>
              </div>
            </div>
            {r.id === 'gas' && (
              <div className="tl pad">
                <div className="tr wrap">
                  <div className="tx">
                    {gasCut ? (
                      <>
                        <div className="t1">
                          내 기록, 작년 같은 기간{gasCut.cmp.dir === 'same' ? '과' : '보다'} {gasCut.cmp.dir === 'same' ? '같음' : `${gasCut.cmp.pct}% ${gasCut.cmp.dir === 'down' ? '적음' : '많음'}`}
                        </div>
                        <div className="t2">12~3월 가스 사용량 기준{gasCut.partial ? ` · 지금까지 ${gasCut.months}달치` : ''}</div>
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
        <h2 className="sv-h2">바깥 도움</h2>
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
