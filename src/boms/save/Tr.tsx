// SV-TR 흐름: 12달 합계 · 평균 · 많이 낸 달, 항목별 쌓은 막대, 작년 같은 달 표
import { useState } from 'react'
import { navigate } from '../../router'
import { Act, Btn, Empty, Src } from '../../ui'
import { BomFrame } from '../shared'
import { fromFirst, monthCount, seasonLess, stackSeries, trendSummary, yoyRows } from './calc'
import { Chart, type Col } from './Chart'
import { KIND_LABEL, activeKinds, monthLabel, monthNum, won, yearNum, type Kind } from './model'
import { More, SubTabs } from './parts'
import { useSheets } from './Sheets'
import { setCutKind, useSave } from './store'

export function Tr() {
  const st = useSave()
  const sh = useSheets(st.now)
  const { bills, setup, now } = st
  const all = activeKinds(setup)
  const [pick, setPick] = useState<Kind | null>(null)
  const one = pick && all.includes(pick) ? pick : null
  const kinds = one ? [one] : all
  const series = fromFirst(stackSeries(bills, kinds, now))
  const sum = trendSummary(series)
  const rows = yoyRows(bills, kinds, now)
  const cols: Col[] = series.map((s) => ({ month: s.month, total: s.count ? s.total : null, segs: kinds.map((k) => ({ cls: `k-${k}`, v: s.parts[k] ?? 0 })) }))
  const partOf = (m: string, k: Kind) => series.find((s) => s.month === m)?.parts[k]
  const past = (
    <Btn kind="pri" onClick={() => sh.past(one ?? undefined)}>
      지난 달 몰아 넣기
    </Btn>
  )

  return (
    <BomFrame bom="save">
      <div className="sv">
        <SubTabs on={1} />
        {!all.some((k) => monthCount(bills, k)) ? (
          <Empty title="비교할 기록 없음" sub="지난 고지서 몇 달치를 넣으면 흐름 표시" action={past} />
        ) : (
          <>
            <div className="kv">
              <div>
                <small>{sum.months === 12 ? '12달 합계' : `기록 ${sum.months}달 합계`}</small>
                <b>{won(sum.sum)}</b>
              </div>
              <div>
                <small>한 달 평균</small>
                <b>{won(sum.avg)}</b>
              </div>
              <div>
                <small>가장 많이 낸 달</small>
                <b>{sum.maxMonth ? `${yearNum(sum.maxMonth) === yearNum(now) ? '' : '작년 '}${monthNum(sum.maxMonth)}월` : '없음'}</b>
              </div>
            </div>
            <div className="chiprow sv-kinds">
              <button type="button" className={`pill sm${one === null ? ' on' : ''}`} aria-pressed={one === null} onClick={() => setPick(null)}>
                전체
              </button>
              {all.map((k) => (
                <button key={k} type="button" className={`pill sm${one === k ? ' on' : ''}`} aria-pressed={one === k} onClick={() => setPick(k)}>
                  {KIND_LABEL[k]}
                </button>
              ))}
            </div>
            <Chart
              key={one ?? 'all'}
              cols={cols}
              title={one ? `${KIND_LABEL[one]} 달별 금액` : '달별 합계'}
              now={now}
              read={(c) => (
                <>
                  <div className="rh">
                    <b>{monthLabel(c.month)}</b>
                    <b>{c.total === null ? '빈 달' : won(c.total)}</b>
                  </div>
                  {!one &&
                    kinds.map((k) => {
                      const v = partOf(c.month, k)
                      return (
                        <div key={k} className="rr">
                          <i className={`k-${k}`} />
                          <span>{KIND_LABEL[k]}</span>
                          <span>{v === undefined ? '빈 칸' : won(v)}</span>
                        </div>
                      )
                    })}
                </>
              )}
            />
            {one && (
              <div className="tl pad">
                <a className="lr" href={`/save/${one}`} onClick={(e) => (e.preventDefault(), navigate(`/save/${one}`))}>
                  <div className="tx">
                    <div className="t1">{KIND_LABEL[one]} 기록 보기</div>
                  </div>
                  <span className="go">›</span>
                </a>
              </div>
            )}
            {sum.months < 2 && (
              <div className="pad">
                <Empty line title="한 달 더 넣으면 비교 시작" sub="지난 고지서 금액만 있어도 됨" action={past} />
              </div>
            )}
            {rows.length > 0 && (
              <>
                <h2 className="sv-h2">작년 같은 달 비교</h2>
                <div className="tl">
                  <div className="yr h">
                    <span>달</span>
                    <span>금액(원)</span>
                    <span>1년 전(원)</span>
                    <span>차이</span>
                  </div>
                  <More
                    list={rows}
                    n={6}
                    row={(r) => (
                      <div key={r.month} className="yr">
                        <b>
                          {monthNum(r.month)}월{yearNum(r.month) !== yearNum(now) && <small>{yearNum(r.month)}년</small>}
                        </b>
                        <span>{r.cur.toLocaleString('ko-KR')}</span>
                        <span>{r.prev.toLocaleString('ko-KR')}</span>
                        <b>{r.cmp.dir === 'same' ? '같음' : `${r.cmp.dir === 'up' ? '▲' : '▼'} ${r.cmp.pct}%`}</b>
                      </div>
                    )}
                  />
                </div>
                {kinds.some((k) => k === 'gas' || k === 'elec') && seasonLess(rows, now) && (
                  <div className="tl pad">
                    <div className="tr wrap">
                      <div className="tx">
                        <div className="t1">12~3월 금액, 한 해 전보다 적음</div>
                        <div className="t2">사용량도 줄었으면 캐시백 대상일 수 있음</div>
                      </div>
                      <Act
                        onClick={() => {
                          setCutKind(null)
                          navigate('/save/cut')
                        }}
                      >
                        캐시백 보기
                      </Act>
                    </div>
                  </div>
                )}
              </>
            )}
            <Src>{rows.length > 0 ? '작년 기록 있는 달만 비교 · 넣은 항목만 합산' : '금액은 직접 넣은 값 · 넣은 항목만 합산'}</Src>
          </>
        )}
      </div>
      {sh.node}
    </BomFrame>
  )
}
