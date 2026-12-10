// SV-IT 항목 하나: 12달 흐름, 사용량, 전기 누진 위치, 달별 기록
import { navigate } from '../../router'
import { Btn, Empty, Src } from '../../ui'
import { BomFrame } from '../shared'
import { kindCompare, kindSeries, monthCount, scaleBars, seasonOf, tierPos, usageNote } from './calc'
import { OUTSIDE, TARIFF_META } from './data'
import { INCLUDED_LABEL, KIND_LABEL, addMonths, billOf, monthLabel, monthsEndingAt, tierShown, won, type Kind } from './model'
import { BarChart, Ext, MonthNav } from './parts'
import { useSheets } from './Sheets'
import { setCutKind, useSave } from './store'

const USAGE_WORD = { up: '늘어남', down: '줄어듦' } as const

export function It({ kind }: { kind: Kind }) {
  const st = useSave()
  const sh = useSheets(st.now)
  const { month, now, bills, setup } = st
  const cur = billOf(bills, kind, month)
  const c = kindCompare(bills, kind, month)
  const base = c?.yoy ?? c?.prev ?? null
  const thin = monthCount(bills, kind) < 2
  const rows = bills.filter((b) => b.kind === kind).slice(0, 12)
  const un = usageNote(bills, kind, month)
  const months = monthsEndingAt(month)
  const series = kindSeries(bills, kind, month)
  const bars = scaleBars(series, billOf(bills, kind, addMonths(month, -12))?.amount ?? null)
  const kwh = kind === 'elec' && cur?.usage !== undefined && tierShown(setup) ? cur.usage : null
  const stage = kwh !== null ? tierPos(kwh, seasonOf(month)).stage : 0
  const hasUsage = rows.some((b) => b.usage !== undefined)
  const edit = (m: string) => sh.entry({ kind, month: m, edit: true })

  const concl = cur
    ? base
      ? `${c?.yoy ? '작년 같은 달' : '지난달'}보다 ${base.pct}% ${base.dir === 'up' ? '높음' : base.dir === 'down' ? '낮음' : '같음'}`.replace(/ 0% 같음$/, ' 같음')
      : '비교할 지난 기록 없음'
    : '금액 넣으면 비교 표시'
  const usageUnit = cur?.unit ?? ''
  const usageBase = un ? (un.basis === 'yoy' ? billOf(bills, kind, addMonths(month, -12)) : billOf(bills, kind, addMonths(month, -1))) : undefined

  return (
    <BomFrame bom="save" back="뒤로" title={KIND_LABEL[kind]} right={<MonthNav month={month} now={now} />}>
      <div className="sv">
        <h1 className="cl">
          {month === now ? '이번 달' : `${month.slice(5).replace(/^0/, '')}월`} {cur ? won(cur.amount) : '빈 칸'}
          <span>{concl}</span>
        </h1>
        {!cur && (
          <Btn sm onClick={() => sh.entry({ kind, month })}>
            금액 넣기
          </Btn>
        )}
        {thin ? (
          <Empty
            line
            title="기록 쌓이면 흐름 표시"
            sub="두 달 이상 넣으면 막대 표시"
            action={
              <Btn sm onClick={() => sh.past(kind)}>
                지난 달 몰아 넣기
              </Btn>
            }
          />
        ) : (
          <BarChart months={months} bars={bars} topRight={won(bars.max)} />
        )}
        {!thin && cur && un && usageBase && (
          <div className="tl pad">
            <div className="tr">
              <div className="tx">
                <div className="t1">{un.kind === 'similar-price' ? '사용량 비슷, 요금 단가 변동 가능' : un.kind === 'similar' ? '사용량 비슷' : `사용량 ${un.cmp.pct}% ${USAGE_WORD[un.kind]}`}</div>
                <div className="t2">
                  이번 달 {cur.usage?.toLocaleString('ko-KR')} {usageUnit} · {un.basis === 'yoy' ? '작년 같은 달' : '지난달'} {usageBase.usage?.toLocaleString('ko-KR')} {usageUnit}
                </div>
              </div>
            </div>
          </div>
        )}
        {cur && cur.usage === undefined && setup && kind !== 'mgmt' && (
          <a className="lr pad" style={{ background: '#fff', borderRadius: 16, boxShadow: 'var(--sh-card)' }} href="/save" onClick={(e) => (e.preventDefault(), edit(month))}>
            <div className="tx">
              <div className="t1">사용량 넣기</div>
              <div className="t2">사용량을 넣으면 단위 비교</div>
            </div>
            <span className="go">›</span>
          </a>
        )}
        {kwh !== null && (
          <div className="tl pad">
            <div className="tr wrap">
              <div className="tx">
                <div className="t1">
                  이번 달 {kwh.toLocaleString('ko-KR')} kWh, {seasonOf(month) === 'summer' ? '하계' : '기타 계절'} {stage}단계
                </div>
                <div className="t2">한전 고지서를 따로 받는 집 기준</div>
              </div>
              <button type="button" className="act" onClick={() => sh.tier({ month, kwh })}>
                누진 구간 보기
              </button>
            </div>
          </div>
        )}
        {kind === 'mgmt' && (
          <div className="tl pad">
            {setup.included.length > 0 && (
              <div className="tr wrap">
                <div className="tx">
                  <div className="t1">관리비 안에 든 것</div>
                  <div className="tags">
                    {setup.included.map((i) => (
                      <span key={i} className="tag">
                        {INCLUDED_LABEL[i]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <Ext href={OUTSIDE.find((o) => o.id === 'kapt')?.url ?? ''} className="tr nav">
              <div className="tx">
                <div className="t1">우리 단지 관리비 비교는 K-apt</div>
                <div className="t2">누리집으로 이동</div>
              </div>
              <span className="go">↗</span>
            </Ext>
          </div>
        )}
        {kind === 'water' && (
          <div className="tl pad">
            <Ext href={OUTSIDE.find((o) => o.id === 'water')?.url ?? ''} className="tr nav">
              <div className="tx">
                <div className="t1">수도 요금표</div>
                <div className="t2">K-water, 참고 수치 없음</div>
              </div>
              <span className="go">↗</span>
            </Ext>
          </div>
        )}
        <div className="tl pad">
          {rows.map((b) => (
            <a key={b.id} className="lr" href="/save" onClick={(e) => (e.preventDefault(), edit(b.month))}>
              <div className="tx">
                <div className="t1">{monthLabel(b.month)}</div>
                <div className="t2">{kind === 'mgmt' ? (b.memo ?? '메모 없음') : b.usage !== undefined ? `사용량 ${b.usage.toLocaleString('ko-KR')} ${b.unit ?? ''}` : (b.memo ?? '사용량 없음')}</div>
              </div>
              <span className="amt">{won(b.amount)}</span>
              <span className="go">›</span>
            </a>
          ))}
          {rows.length === 0 && (
            <div className="tr">
              <div className="tx">
                <div className="t1">넣은 기록 없음</div>
              </div>
            </div>
          )}
        </div>
        <Btn
          kind="pri"
          block
          onClick={() => {
            setCutKind(kind)
            navigate('/save/cut')
          }}
        >
          줄이는 법
        </Btn>
        <Src>{kwh !== null ? `한전 요금표 시행일 ${TARIFF_META.effective} · 확인 ${TARIFF_META.checked}` : hasUsage ? '금액 · 사용량은 직접 넣은 값' : '금액은 직접 넣은 값 · 쓴 달 기준'}</Src>
      </div>
      {sh.node}
    </BomFrame>
  )
}
