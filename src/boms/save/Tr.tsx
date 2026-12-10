// SV-TR 흐름: 12달 합계 · 평균 · 많이 낸 달, 항목별 쌓은 막대, 작년 같은 달 표
import { useState, type CSSProperties } from 'react'
import { navigate } from '../../router'
import { Act, Btn, Empty, Src } from '../../ui'
import { BomFrame } from '../shared'
import { distinctMonths, stackSeries, trendSummary, yoyRows } from './calc'
import { KIND_LABEL, activeKinds, monthNum, won, type Kind } from './model'
import { SubTabs } from './parts'
import { useSheets } from './Sheets'
import { setCutKind, useSave } from './store'

/** 쌓는 순서: 위에서부터 가스 · 전기 · 수도 · 관리비 */
const STACK: Kind[] = ['gas', 'elec', 'water', 'mgmt']
const CLS: Record<Kind, string> = { gas: 's3', elec: 's2', water: 's1', mgmt: 's4' }
const LEG: Record<Kind, string> = { gas: 'd3', elec: 'd2', water: '', mgmt: 'd4' }

export function Tr() {
  const st = useSave()
  const sh = useSheets(st.now)
  const { bills, setup, now } = st
  const all = activeKinds(setup)
  const [pick, setPick] = useState<Kind | null>(null)
  const kinds = pick && all.includes(pick) ? [pick] : all
  const series = stackSeries(bills, kinds, now)
  const sum = trendSummary(series)
  const maxTotal = Math.max(0, ...series.map((s) => s.total))
  const rows = yoyRows(bills, kinds, now).slice(0, 6)
  const seg = (v: number) => (maxTotal <= 0 ? 0 : Math.max(2, (v / maxTotal) * 100))

  return (
    <BomFrame bom="save">
      <div className="sv">
        <SubTabs on={1} />
        {distinctMonths(bills, all) < 2 ? (
          <Empty
            title="비교할 기록 없음"
            sub="지난 고지서 몇 달치를 넣으면 흐름 표시"
            action={
              <Btn kind="pri" onClick={() => sh.past()}>
                지난 달 몰아 넣기
              </Btn>
            }
          />
        ) : (
          <>
            <div className="kv">
              <div>
                <small>12달 합계</small>
                <b>{won(sum.sum)}</b>
              </div>
              <div>
                <small>한 달 평균</small>
                <b>{won(sum.avg)}</b>
              </div>
              <div>
                <small>가장 많이 낸 달</small>
                <b>{sum.maxMonth ? `${monthNum(sum.maxMonth)}월` : '없음'}</b>
              </div>
            </div>
            <div className="chiprow pad" style={{ marginBottom: 6 }}>
              <button type="button" className={`pill sm${pick === null ? ' on' : ''}`} onClick={() => setPick(null)}>
                전체
              </button>
              {all.map((k) => (
                <button key={k} type="button" className={`pill sm${pick === k ? ' on' : ''}`} onClick={() => (pick === k ? navigate(`/save/${k}`) : setPick(k))}>
                  {KIND_LABEL[k]}
                </button>
              ))}
            </div>
            <div className="chart">
              <div className="top">
                <span>달별 합계</span>
                <span>{won(maxTotal)}</span>
              </div>
              <div className="bars">
                {series.map((s) => (
                  <div key={s.month} className={`b${s.month === sum.maxMonth ? ' max' : ''}`} style={{ justifyContent: 'flex-end' }}>
                    {STACK.filter((k) => s.parts[k] !== undefined).map((k) => (
                      <u key={k} className={CLS[k]} style={{ ['--v' as string]: `${seg(s.parts[k] ?? 0)}%` } as CSSProperties} />
                    ))}
                  </div>
                ))}
              </div>
              <div className="ml">
                {series.map((s, i) => (
                  <span key={s.month} className={i === series.length - 1 ? 'now' : undefined}>
                    {monthNum(s.month)}
                  </span>
                ))}
              </div>
              <div className="lg">
                {STACK.filter((k) => kinds.includes(k)).map((k) => (
                  <span key={k}>
                    <b className={LEG[k]} />
                    {KIND_LABEL[k]}
                  </span>
                ))}
                <span>
                  <b className="mx" />
                  가장 많이 낸 달
                </span>
              </div>
            </div>
            {rows.length > 0 && (
              <>
                <h2 style={{ margin: '20px 0 8px' }}>작년 같은 달 비교</h2>
                <div className="tl pad">
                  <div className="yr h">
                    <span>달</span>
                    <span>올해</span>
                    <span>작년</span>
                    <span>차이</span>
                  </div>
                  {rows.map((r) => (
                    <div key={r.month} className="yr">
                      <b>{monthNum(r.month)}월</b>
                      <span>{won(r.cur)}</span>
                      <span>{won(r.prev)}</span>
                      <b>{r.cmp.dir === 'same' ? '같음' : `${r.cmp.dir === 'up' ? '▲' : '▼'} ${r.cmp.pct}%`}</b>
                    </div>
                  ))}
                </div>
                <div className="tl pad">
                  <div className="tr wrap">
                    <div className="tx">
                      <div className="t1">작년 같은 기간보다 적으면 캐시백 대상</div>
                      <div className="t2">12~3월 사용량 기준</div>
                    </div>
                    <Act
                      onClick={() => {
                        setCutKind(null)
                        navigate('/save/cut')
                      }}
                    >
                      줄이기
                    </Act>
                  </div>
                </div>
              </>
            )}
            <Src>{rows.length > 0 ? '작년 기록 있는 달만 표시 · 넣은 항목만 합산' : '금액은 직접 넣은 값 · 넣은 항목만 합산'}</Src>
          </>
        )}
      </div>
      {sh.node}
    </BomFrame>
  )
}
