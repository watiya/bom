// SL-SE 정산: 이번 달 송금 줄 · 사람별 · 합계 · 함께 보기 · 마감 (BOM-IA 3-3, 5-x)
import { useState } from 'react'
import { Act, Btn, Empty, Icon, Src } from '../../ui'
import { navigate } from '../../router'
import { BomFrame } from '../shared'
import { fixedPending, personRows, settle, totalsOf, type PlanMode, type Transfer } from './calc'
import type { LinkData } from './link'
import { closeMonth, markSent, monthBalances, reopenMonth, unmarkSent } from './store'
import { ClosedTags, LineList, LineRow, MonthBar, PeopleList, PplRow, Sec, Seg, TotalsCard, monthLabel, useNeedHouse, useSplit } from './parts'
import { PaySheet, ShareSheet, SpendSheet, linkDataOf } from './Sheets'

type Sheet = null | { t: 'spend' } | { t: 'share'; data: LinkData } | { t: 'pay'; line: Transfer; sent: boolean }

export default function Se() {
  const { house, month, spends, fixed, view, nameOf, thisMonth } = useSplit()
  const [sheet, setSheet] = useState<Sheet>(null)
  const [plan, setPlan] = useState<PlanMode>('min')
  const none = useNeedHouse(house)
  if (none || !house) return null
  const meId = house.people[0]?.id
  const label = month === thisMonth ? '이번 달' : monthLabel(month)
  const bal = monthBalances(view)
  const st = settle(bal, view.rec.sent, plan)
  const rows = personRows(
    house.people.filter((p) => !p.hidden || view.spends.some((s) => s.payer === p.id || (s.shares[p.id] ?? 0) > 0) || (view.rec.carry?.[p.id] ?? 0) !== 0).map((p) => p.id),
    view.spends,
    view.rec.carry,
  )
  const empty = view.spends.length === 0 && Object.keys(bal).length === 0
  const marks = view.rec.sent.length > 0
  const pending = view.closed ? [] : fixedPending(fixed, month, view.rec)
  const open = (l: Transfer, sent: boolean) => setSheet({ t: 'pay', line: l, sent })
  const lineTotal = st.changed ? st.diff.length : st.lines.length
  const payMemo = sheet?.t === 'pay' ? house.people.find((p) => p.id === sheet.line.to)?.memo : undefined
  const share = (
    <button type="button" className="btn block" style={{ marginTop: 14 }} onClick={() => setSheet({ t: 'share', data: linkDataOf(month, house, view.spends, view.rec.carry, bal) })}>
      <Icon name="file" />
      함께 보기
    </button>
  )

  return (
    <BomFrame bom="split" right={<MonthBar month={month} onAdd={view.closed ? undefined : () => setSheet({ t: 'spend' })} />}>
      <Seg on="정산" />
      {view.closed && <ClosedTags />}
      {empty ? (
        <>
          <Empty
            title={`${label} 기록 없음`}
            sub="쓴 돈이나 고정비를 넣으면 송금 줄이 생김"
            action={
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                <Btn kind="pri" sm onClick={() => setSheet({ t: 'spend' })}>
                  쓴 돈 적기
                </Btn>
                <Btn sm to="/split/fix">
                  고정비 넣기
                </Btn>
              </div>
            }
          />
          <PplRow house={house} />
        </>
      ) : (
        <>
          {st.done && !view.closed && (
            <div style={{ marginTop: 2 }}>
              <span className="done">
                <Icon name="check" />
                {label} 정산 끝
              </span>
            </div>
          )}
          {st.changed && !view.closed && (
            <div className="callout" style={{ margin: '2px 0 0' }}>
              <b>보낸 뒤 바뀐 금액 있음</b>
              <br />
              쓴 돈이 바뀌어 차액 줄을 새로 만듦
            </div>
          )}
          {st.changed ? (
            <>
              <Sec title="차액 줄" sm={`줄 ${st.diff.length}`} />
              {st.diff.length > 0 && (
                <LineList>
                  {st.diff.map((l, i) => (
                    <LineRow key={i} line={{ ...l, sent: false }} nameOf={nameOf} meId={meId} tag="차액" plain={view.closed} onOpen={view.closed ? undefined : () => open(l, false)} />
                  ))}
                </LineList>
              )}
              <div className="grp">
                보낸 줄 <i>{st.sentLines.length}</i>
              </div>
              <LineList>
                {st.sentLines.map((l, i) => (
                  <LineRow key={i} line={l} nameOf={nameOf} meId={meId} onOpen={view.closed ? undefined : () => open(l, true)} />
                ))}
              </LineList>
            </>
          ) : (
            <>
              <Sec title={`${label} 송금`} sm={marks ? `${st.lines.filter((l) => l.sent).length} / ${st.lines.length} 보냄` : `줄 ${lineTotal}`} />
              {!marks && !view.closed && st.lines.length > 0 && (
                <div className="mode">
                  <button type="button" className={`pill${plan === 'min' ? ' on' : ''}`} onClick={() => setPlan('min')}>
                    가장 적은 송금
                  </button>
                  <button type="button" className={`pill${plan === 'collect' ? ' on' : ''}`} onClick={() => setPlan('collect')}>
                    한 사람에게 모으기
                  </button>
                </div>
              )}
              {st.lines.length ? (
                <LineList>
                  {st.lines.map((l, i) => (
                    <LineRow key={i} line={l} nameOf={nameOf} meId={meId} plain={view.closed && !l.sent} onOpen={view.closed && !l.sent ? undefined : () => open(l, l.sent)} />
                  ))}
                </LineList>
              ) : (
                <Empty title="이번 달 보낼 돈 없음" sub="모두 몫만큼 냄" />
              )}
              {!marks && st.lines.length > 0 && <Src>{plan === 'min' ? '가장 적은 횟수 · 큰 금액끼리 먼저' : '받을 돈이 가장 큰 사람에게 모음'}</Src>}
              {marks && !st.done && st.open > 0 && !view.closed && <Src>남은 줄 {st.open === 1 ? '하나' : `${st.open}개`}</Src>}
            </>
          )}
          {pending.length > 0 && (
            <div className="sug" style={{ margin: '12px 0 0' }}>
              <div className="tx">
                {label} 고정비 {pending.length}개 넣기 전<small>{pending.map((f) => f.name).join(' · ')}, 넣으면 송금 줄이 바뀜</small>
              </div>
              <Act onClick={() => navigate('/split/fix')}>넣기</Act>
            </div>
          )}
          {st.done && !view.closed && (
            <>
              <Btn kind="pri" block onClick={() => closeMonth(month)}>
                {label} 마감
              </Btn>
              <Src>마감하면 지난달로 넘어가고 고치기 막힘</Src>
            </>
          )}
          <Sec title="사람별" />
          <PeopleList rows={rows} nameOf={nameOf} meId={meId} to={(id) => `/split/ex?who=${id}`} />
          <Sec title={`${label} 합계`} />
          <TotalsCard t={totalsOf(view.spends)} />
          {!view.closed && share}
          {!view.closed && !st.done && (
            <>
              <Btn kind="line" block onClick={() => closeMonth(month)}>
                {label} 마감
              </Btn>
              {marks && <Src>다 안 보낸 채 마감하면 남은 돈은 다음 달 첫 잔액으로</Src>}
            </>
          )}
          {view.closed && (
            <>
              <Btn kind="line" block onClick={() => reopenMonth(month)}>
                마감 풀기
              </Btn>
              <Src>풀면 고칠 수 있고 보냄 표시는 그대로 남음</Src>
            </>
          )}
          <PplRow house={house} />
        </>
      )}
      {sheet?.t === 'spend' && <SpendSheet house={house} spends={spends} onClose={() => setSheet(null)} />}
      {sheet?.t === 'share' && <ShareSheet data={sheet.data} house={house} onClose={() => setSheet(null)} />}
      {sheet?.t === 'pay' && (
        <PaySheet
          line={sheet.line}
          nameOf={nameOf}
          memo={payMemo}
          sent={sheet.sent}
          canMark={!view.closed}
          onMark={() => markSent(month, sheet.line.from, sheet.line.to, sheet.line.amount)}
          onUnmark={() => unmarkSent(month, sheet.line.from, sheet.line.to, sheet.line.amount)}
          onClose={() => setSheet(null)}
        />
      )}
    </BomFrame>
  )
}
