// SL-SE 정산: 이번 달 송금 줄 · 사람별 · 합계 · 함께 보기 · 마감 (BOM-IA 3-3, 5-x)
import { useState } from 'react'
import { Btn, Dialog, Empty, Icon, Src } from '../../ui'
import { navigate } from '../../router'
import { BomFrame } from '../shared'
import { activePeople, addMonth, fixedPending, peopleInMonth, personRows, samePlans, settle, totalsOf, won, type PlanMode, type Transfer } from './calc'
import { linkDataOf, type LinkData } from './link'
import { closeMonth, markSent, monthBalances, monthView, reopenMonth, setViewMonth, unmarkSent } from './store'
import { ClosedTags, LineList, LineRow, MonthBar, PeopleList, PplRow, Sec, Seg, TotalsCard, monthLabel, press, useNeedHouse, useSplit } from './parts'
import { PaySheet, ShareSheet, SpendSheet } from './Sheets'

type Sheet = null | { t: 'spend' } | { t: 'share'; data: LinkData; ids: string[] } | { t: 'pay'; line: Transfer; sent: boolean } | { t: 'close' }

export default function Se() {
  const { house, month, spends, fixed, months, view, nameOf, thisMonth } = useSplit()
  const [sheet, setSheet] = useState<Sheet>(null)
  const [plan, setPlan] = useState<PlanMode>('min')
  const none = useNeedHouse(house)
  if (none || !house) return null
  const meId = house.people[0]?.id
  const label = month === thisMonth ? '이번 달' : monthLabel(month)
  const bal = monthBalances(view)
  const st = settle(bal, view.rec.sent, plan)
  const rows = personRows(peopleInMonth(house, view.spends, view.rec), view.spends, view.rec.carry)
  const empty = view.spends.length === 0 && Object.keys(bal).length === 0 && view.rec.sent.length === 0
  const solo = activePeople(house).length < 2
  const marks = view.rec.sent.length > 0
  const pending = view.closed ? [] : fixedPending(fixed, month, view.rec)
  // 마감 안 한 지난달에 안 보낸 줄이 남아 있으면 알려 준다(달이 바뀌면 화면이 새 달로 넘어가 묻히기 쉬움)
  const before = monthView(addMonth(month, -1), spends, months)
  const left = before.closed ? 0 : settle(monthBalances(before), before.rec.sent).open
  const open = (l: Transfer, sent: boolean) => setSheet({ t: 'pay', line: l, sent })
  const payMemo = sheet?.t === 'pay' ? house.people.find((p) => p.id === sheet.line.to)?.memo : undefined
  // 채운 단추는 한 번에 하나: 고정비 넣기 → 첫 안 보낸 줄 → 마감
  const nextLine = pending.length || view.closed ? -1 : (st.changed ? st.diff.map((l) => ({ ...l, sent: false })) : st.lines).findIndex((l) => !l.sent)
  const same = samePlans(bal)
  const remain = Object.values(st.remaining).reduce((a, n) => a + Math.max(0, n), 0)
  const close = () => (remain > 0 || pending.length > 0 ? setSheet({ t: 'close' }) : closeMonth(month))
  const share = (
    <button type="button" className="btn block" style={{ marginTop: 12 }} onClick={() => setSheet({ t: 'share', ...linkDataOf(month, house, view.spends, view.rec, st.changed ? [...st.diff, ...st.sentLines] : st.lines) })}>
      <Icon name="file" />
      함께 보기
    </button>
  )
  const todoFixed = pending.length > 0 && (
    <div className="sug" style={{ margin: '12px 0 0' }}>
      <div className="tx">
        {label} 고정비 {pending.length}개 넣기 전<small>{pending.map((f) => f.name).join(' · ')}, 넣으면 송금 줄이 바뀜</small>
      </div>
      <button type="button" className="act go-now" onClick={() => navigate('/split/fix')}>
        넣기
      </button>
    </div>
  )
  const lastLeft = left > 0 && (
    <div className="tl" style={{ margin: '2px 0 12px' }}>
      <div className="lr" style={{ cursor: 'pointer' }} {...press(() => setViewMonth(before.month))}>
        <div className="tx">
          <div className="t1">
            {monthLabel(before.month)} 남은 송금 {left}건
          </div>
          <div className="t2">아직 마감 안 함</div>
        </div>
        <span className="go">›</span>
      </div>
    </div>
  )

  return (
    <BomFrame bom="split" right={<MonthBar month={month} onAdd={view.closed ? undefined : () => setSheet({ t: 'spend' })} />}>
      <Seg on="정산" />
      {view.closed && <ClosedTags />}
      {lastLeft}
      {solo && empty ? (
        <>
          <Empty
            title="같이 나눌 사람 없음"
            sub="사람을 더하면 송금 줄이 생김. 더하기 전에 적은 돈은 혼자 쓴 돈으로 남음"
            action={
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                <Btn kind="pri" sm to="/split/ppl">
                  사람 추가
                </Btn>
                <Btn sm onClick={() => setSheet({ t: 'spend' })}>
                  쓴 돈 적기
                </Btn>
              </div>
            }
          />
          {todoFixed}
        </>
      ) : empty ? (
        <>
          <Empty
            title={`${label} 기록 없음`}
            sub="쓴 돈이나 고정비를 넣으면 송금 줄이 생김"
            action={
              view.closed ? (
                <Btn sm onClick={() => reopenMonth(month)}>
                  마감 풀기
                </Btn>
              ) : (
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                  <Btn kind={pending.length ? undefined : 'pri'} sm onClick={() => setSheet({ t: 'spend' })}>
                    쓴 돈 적기
                  </Btn>
                  {!pending.length && (
                    <Btn sm to="/split/fix">
                      고정비 넣기
                    </Btn>
                  )}
                </div>
              )
            }
          />
          {todoFixed}
          <PplRow house={house} />
        </>
      ) : (
        <>
          {st.done && !view.closed && (
            <div style={{ marginTop: 2 }}>
              <span className="done">
                <Icon name="check" />
                {pending.length ? `보낼 줄 모두 보냄 · 고정비 ${pending.length}개 남음` : `${label} 정산 끝`}
              </span>
            </div>
          )}
          {st.changed && st.diff.length > 0 && !view.closed && (
            <div className="callout" style={{ margin: '2px 0 0' }}>
              <b>보낸 뒤 바뀐 금액 있음</b>
              <br />
              쓴 돈이 바뀌어 차액 줄을 새로 만듦
            </div>
          )}
          {st.changed ? (
            <>
              {st.diff.length > 0 && <Sec title="차액 줄" sm={`${st.diff.length}건`} />}
              {st.diff.length > 0 && (
                <LineList>
                  {st.diff.map((l, i) => (
                    <LineRow key={i} line={{ ...l, sent: false }} nameOf={nameOf} meId={meId} next={i === nextLine} plain={view.closed} onOpen={view.closed ? undefined : () => open(l, false)} />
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
              <Sec title={`${label} 송금`} sm={marks ? `${st.lines.filter((l) => l.sent).length} / ${st.lines.length} 보냄` : st.lines.length ? `${st.lines.length}건` : undefined} />
              {!marks && !view.closed && !same && (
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
                    <LineRow key={i} line={l} nameOf={nameOf} meId={meId} next={i === nextLine} plain={view.closed && !l.sent} onOpen={view.closed && !l.sent ? undefined : () => open(l, l.sent)} />
                  ))}
                </LineList>
              ) : (
                <Empty title={`${label} 보낼 돈 없음`} sub={solo ? '지금은 혼자. 사람을 더하면 그 뒤에 적는 돈부터 나눔' : '모두 몫만큼 냄'} action={solo && !view.closed ? <Btn sm kind={pending.length ? undefined : 'pri'} to="/split/ppl">사람 추가</Btn> : undefined} />
              )}
              {!marks && !same && !view.closed && <Src>{plan === 'min' ? '가장 적은 횟수 · 큰 금액끼리 먼저' : '받을 돈이 가장 큰 사람에게 모음'}</Src>}
              {marks && !st.done && st.open > 0 && !view.closed && <Src>남은 줄 {st.open === 1 ? '하나' : `${st.open}개`}</Src>}
            </>
          )}
          {todoFixed}
          {st.done && !view.closed && !pending.length && (
            <>
              <button type="button" className="btn pri block" style={{ marginTop: 12 }} onClick={close}>
                {label} 마감
              </button>
              <Src>마감하면 고치기 막힘. 나중에 풀 수 있음</Src>
            </>
          )}
          {(st.lines.length > 0 || st.changed) && share}
          <Sec title="사람별" />
          <PeopleList rows={rows} nameOf={nameOf} meId={meId} to={(id) => `/split/ex?who=${id}`} />
          <Sec title={`${label} 합계`} />
          <TotalsCard t={totalsOf(view.spends)} />
          {view.closed && (
            <>
              <button type="button" className="btn block" style={{ marginTop: 14 }} onClick={() => reopenMonth(month)}>
                마감 풀기
              </button>
              <Src>풀면 고칠 수 있고 보냄 표시는 그대로 남음</Src>
            </>
          )}
          <PplRow house={house} />
          {!view.closed && !(st.done && !pending.length) && (
            <button type="button" className="linkbtn" onClick={close}>
              {label} 마감
            </button>
          )}
        </>
      )}
      {sheet?.t === 'spend' && <SpendSheet house={house} spends={spends} onClose={() => setSheet(null)} />}
      {sheet?.t === 'share' && <ShareSheet data={sheet.data} ids={sheet.ids} house={house} onClose={() => setSheet(null)} />}
      {sheet?.t === 'close' && (
        <Dialog
          title={`${label} 마감`}
          text={[pending.length ? `안 넣은 고정비 ${pending.length}개는 빠짐.` : '', remain ? `남은 ${won(remain)}은 다음 달로 넘어감.` : ''].filter(Boolean).join(' ')}
          onClose={() => setSheet(null)}
        >
          <Btn onClick={() => setSheet(null)}>취소</Btn>
          <Btn
            kind="ink"
            onClick={() => {
              closeMonth(month)
              setSheet(null)
            }}
          >
            마감
          </Btn>
        </Dialog>
      )}
      {sheet?.t === 'pay' && (
        <PaySheet
          mine={sheet.line.to === meId}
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
