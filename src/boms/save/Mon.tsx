// SV-MON 이번 달: 쓴 달 합계, 항목별 금액 · 비교, 눈에 띄는 오름
import { navigate } from '../../router'
import { Act, Btn, Hero, Src } from '../../ui'
import { BomFrame } from '../shared'
import { kindCompare, monthSummary, risers, totalDiffPrev } from './calc'
import { tipsOf } from './data'
import { CONTRACT_LABEL, KIND_LABEL, activeKinds, addMonths, billOf, monthLabel, won, type Kind } from './model'
import { CmpText, MonthNav, SubTabs, bomName, dotPoint, diffWord, goBom, isBomOn } from './parts'
import { useSheets, type Sheets } from './Sheets'
import { setCutKind, setViewMonth, useSave } from './store'

/** 나누기 고정비에 짝(pair)이 이 항목이거나 이름이 같은 줄이 있나 */
function splitHas(kind: Kind): boolean {
  if (!isBomOn('split')) return false
  try {
    const raw = JSON.parse(localStorage.getItem('bom:split-fixed:v1') ?? 'null')
    return Array.isArray(raw) && raw.some((r) => r && typeof r === 'object' && ((r as { pair?: unknown }).pair === kind || (r as { name?: unknown }).name === KIND_LABEL[kind]))
  } catch {
    return false
  }
}

export function Mon() {
  const st = useSave()
  const sh = useSheets(st.now)
  const { month, now, bills, setup } = st
  const kinds = activeKinds(setup)
  const sum = monthSummary(bills, kinds, month)
  const isNow = month === now
  const rise = risers(bills, kinds, month)[0]
  const diff = totalDiffPrev(bills, kinds, month)
  const hasCmp = kinds.some((k) => {
    const c = kindCompare(bills, k, month)
    return c && (c.yoy || c.prev)
  })
  const splitKind = kinds.find((k) => billOf(bills, k, month) && splitHas(k))

  const heroSub =
    sum.count < sum.of ? `넣은 항목만 합계 · 넣은 항목 ${sum.count}/${sum.of}` : `넣은 항목 ${sum.count}/${sum.of} · ${diff === null ? '비교할 지난 기록 없음' : diff === 0 ? '지난달과 같음' : `지난달보다 ${won(Math.abs(diff))} ${diffWord(diff)}`}`
  const contractText = kinds.includes('elec') ? `, 전기 계약 ${CONTRACT_LABEL[setup.contract]}` : ''

  return (
    <BomFrame bom="save" right={<MonthNav month={month} now={now} />}>
      <div className="sv">
        <SubTabs on={0} />
        {!isNow && (
          <div className="hint">
            <span>지난 달 보는 중</span>
            <Act onClick={() => setViewMonth(null)}>이번 달로</Act>
          </div>
        )}
        {sum.count === 0 ? (
          <Hero kicker={monthLabel(month)} title={isNow ? '이번 달 금액 넣기' : `${month.slice(5).replace(/^0/, '')}월 금액 넣기`} sub="고지서 온 달 아님, 쓴 달 기준" action={<Btn onClick={() => sh.entry({ month })}>금액 넣기</Btn>} />
        ) : (
          <Hero kicker={`${monthLabel(month)} 합계`} title={won(sum.total)} sub={heroSub} />
        )}
        {rise && (
          <div className="pad">
            <div className="tl">
              <div className="tr wrap">
                <i className="dot" style={dotPoint} />
                <div className="tx">
                  <div className="t1">
                    {KIND_LABEL[rise.kind]} {rise.basis === 'yoy' ? '작년 같은 달보다' : '지난달보다'} {rise.pct}% 높음
                  </div>
                  <div className="t2">기준 넘게 오른 항목</div>
                </div>
                <Act
                  onClick={() => {
                    setCutKind(rise.kind)
                    navigate('/save/cut')
                  }}
                >
                  줄이는 법
                </Act>
              </div>
            </div>
          </div>
        )}
        <div className="tl pad">
          {kinds.map((k) => {
            const b = billOf(bills, k, month)
            const c = kindCompare(bills, k, month)
            const tried = tipsOf(k).find((t) => st.tried[t.id] === addMonths(month, -1))
            return b ? (
              <a key={k} className="tr nav" href={`/save/${k}`} onClick={(e) => (e.preventDefault(), navigate(`/save/${k}`))}>
                <div className="tx">
                  <div className="t1">{KIND_LABEL[k]}</div>
                  <div className="t2">{c && (c.yoy || c.prev) ? <CmpText c={c} /> : '비교 표시 없음'}</div>
                  {tried && <div className="t2">지난달 해 봄: {tried.title}</div>}
                </div>
                <span className="amt">{won(b.amount)}</span>
                <span className="go">›</span>
              </a>
            ) : (
              <a key={k} className="tr nav" href="/save" onClick={(e) => (e.preventDefault(), sh.entry({ kind: k, month }))}>
                <div className="tx">
                  <div className="t1">{KIND_LABEL[k]}</div>
                  <div className="t2">아직 빈 칸</div>
                </div>
                <span className="act">금액 넣기</span>
              </a>
            )
          })}
        </div>
        {sum.count > 0 && sum.count < sum.of && (
          <>
            <Btn kind="pri" block onClick={() => sh.entry({ month })}>
              금액 넣기
            </Btn>
            <p className="note tight">다음 빈 항목부터 차례로, 빈 칸은 건너뛰기</p>
          </>
        )}
        {sum.count > 0 && !hasCmp && (
          <div className="tl pad">
            <a className="tr nav" href="/save" onClick={(e) => (e.preventDefault(), sh.past())}>
              <div className="tx">
                <div className="t1">지난 고지서 몇 달 넣으면 비교 시작</div>
              </div>
              <span className="act">몰아 넣기</span>
            </a>
          </div>
        )}
        {splitKind && (
          <a className="lr pad" style={{ background: '#fff', borderRadius: 16, boxShadow: 'var(--sh-card)' }} href="/split/fixed" onClick={(e) => (e.preventDefault(), goBom('split', '/split/fixed'))}>
            <div className="tx">
              <div className="t1">{bomName('split')} 고정비로</div>
              <div className="t2">{KIND_LABEL[splitKind]} 이번 달 금액 넣기</div>
            </div>
            <span className="go">›</span>
          </a>
        )}
        <SetupRow kinds={kinds} contractText={contractText} sh={sh} />
        <Src>금액은 직접 넣은 값 · 쓴 달 기준</Src>
      </div>
      {sh.node}
    </BomFrame>
  )
}

function SetupRow({ kinds, contractText, sh }: { kinds: Kind[]; contractText: string; sh: Sheets }) {
  return (
    <div className="tl pad">
      <a className="lr" href="/save" onClick={(e) => (e.preventDefault(), sh.setup())}>
        <div className="tx">
          <div className="t1">항목 구성</div>
          <div className="t2">
            {kinds.map((k) => KIND_LABEL[k]).join(' · ')}
            {contractText}
          </div>
        </div>
        <span className="go">›</span>
      </a>
    </div>
  )
}
