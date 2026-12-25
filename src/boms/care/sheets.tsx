// 관리 시트: SH-DONE 했음 · CR-DT 다음 때 상세
import { useState } from 'react'
import { Act, Btn, Dialog, Field, Input, Opts, Sheet, Src, useChanged } from '../../ui'
import { navigate } from '../../router'
import { SERVICES, enable, todayStr } from '../../lib/services'
import { getServices, setServices, useServices } from '../../lib/store'
import { careActions } from './store'
import { isDate } from './data'
import { fmtDate, cycleLabel, nextDue, LEAD_LABEL, won, type Item, type LogEntry } from './model'
import { presetOf } from './presets'

const methods = [
  { id: 'self' as const, label: '직접 함' },
  { id: 'pro' as const, label: '업체' },
]

/** SH-DONE: 했음. 날짜(오늘) · 누가 했나 · 비용 · 메모 */
export function DoneSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const today = todayStr()
  const [date, setDate] = useState(today)
  const [method, setMethod] = useState<'self' | 'pro'>('self')
  const [vendor, setVendor] = useState('')
  const [cost, setCost] = useState('')
  const [memo, setMemo] = useState('')
  const bad = !isDate(date) ? '날짜를 넣어야 저장됨' : date > today ? '오늘까지의 날짜만 넣을 수 있음' : ''
  const base = { date }
  const dirty = useChanged(date, method, vendor, cost, memo)
  const next = bad ? null : nextDue({ ...item, last: date, due: undefined, snoozeUntil: undefined }, today)
  const save = (full: boolean) => {
    careActions.done(item.id, { ...base, method: full ? method : 'self', cost: full ? Number(cost) || 0 : 0, vendor: full ? vendor : '', memo: full ? memo : '' })
    onClose()
  }
  return (
    <Sheet
      title={`${item.name} 했음`}
      dirty={dirty}
      onClose={onClose}
      foot={
        <>
          <Btn dis={!!bad} onClick={() => save(false)}>날짜만 저장</Btn>
          <Btn kind="pri" dis={!!bad} onClick={() => save(true)}>
            저장
          </Btn>
        </>
      }
    >
      <Field label="날짜">
        <Input type="date" label="날짜" value={date} onChange={setDate} />
        {bad && <p className="src warn">{bad}</p>}
      </Field>
      <Field label="누가 했나">
        <Opts items={methods} on={method} onPick={(v) => v && setMethod(v)} />
      </Field>
      {method === 'pro' && (
        <Field label="업체명 · 선택">
          <Input label="업체명" value={vendor} onChange={setVendor} placeholder="업체명" />
        </Field>
      )}
      <Field label="비용 · 선택">
        <div className="num">
          <input className="inp val" inputMode="numeric" aria-label="비용" value={cost && Number(cost).toLocaleString('ko-KR')} onChange={(e) => setCost(e.target.value.replace(/[^\d]/g, '').slice(0, 9))} placeholder="0" />
          <span className="u">원</span>
        </div>
      </Field>
      <Field label="메모 · 선택">
        <Input label="메모" value={memo} onChange={setMemo} placeholder="메모" />
      </Field>
      {!bad && <Src>{next ? `저장하면 다음 때는 ${fmtDate(next, today)}` : item.cycle || item.preset ? '주기가 없어 기록만 남음' : '한 번만 할 일이라 저장하면 끝남'}</Src>}
    </Sheet>
  )
}

const Line = ({ t, v }: { t: string; v: string }) => (
  <div className="lr">
    <div className="tx">
      <div className="t1">{t}</div>
    </div>
    <span className="v">{v}</span>
  </div>
)

/** CR-DT: 다음 때 상세 시트. 물건 줄이면 미루기 · 물건 보기 */
export function ItemSheet({ item, date, tag, canSnooze, onClose }: { item: Item; date: string; tag: string; /** 다음 때가 1주 안이거나 지난 줄만 미룰 수 있음 */ canSnooze: boolean; onClose: () => void }) {
  const today = todayStr()
  const p = presetOf(item.preset)
  return (
    <Sheet
      title={item.name}
      onClose={onClose}
      foot={
        <>
          {canSnooze && (
            <Btn
              onClick={() => {
                careActions.snooze(item.id)
                onClose()
              }}
            >
              미루기 · 1주
            </Btn>
          )}
          <Btn kind="pri" onClick={() => navigate(`/care/items/${item.id}`)}>
            물건 보기
          </Btn>
        </>
      }
    >
      {tag && (
        <div className="tags" style={{ margin: '0 0 12px' }}>
          <span className="tag">{tag}</span>
        </div>
      )}
      <div className="tl">
        <Line t="다음 때" v={fmtDate(date, today)} />
        <Line t="주기" v={cycleLabel(item.cycle)} />
        <Line t="미리 알려 줄 때" v={LEAD_LABEL[item.lead]} />
      </div>
      {p?.note && <Src>{p.note}</Src>}
    </Sheet>
  )
}

/** CR-DT 만기 줄: 만기일 · 우리 집 고치기 · 이사 봄이 꺼져 있으면 다시 켜기 제안 */
export function LeaseSheet({ title, expiry, alert, onClose }: { title: string; expiry: string; /** 알림이 시작되는 날 */ alert: string; onClose: () => void }) {
  const s = useServices()
  const today = todayStr()
  const moveOff = s.off.includes('move')
  return (
    <Sheet
      title={title}
      onClose={onClose}
      foot={
        <Btn block onClick={() => navigate('/home')}>
          우리 집 고치기
        </Btn>
      }
    >
      <div className="tl">
        <Line t="만기일" v={fmtDate(expiry, today)} />
        <Line t={title} v={fmtDate(alert, today)} />
      </div>
      {moveOff && (
        <div className="sug" style={{ marginTop: 12 }}>
          <div className="tx">
            {SERVICES.move.name} 봄 다시 켜기<small>꺼 둔 봄 · 켜면 켠 봄 맨 아래에 붙음</small>
          </div>
          <Act onClick={() => setServices(enable(getServices(), 'move'))}>켜기</Act>
        </div>
      )}
    </Sheet>
  )
}

/** 지난 기록 한 줄: 내용 보기 · 지우기. back 이면 오늘 한 처리라 지우면 다음 때도 돌아옴 */
export function LogSheet({ entry, back, onClose }: { entry: LogEntry; back: boolean; onClose: () => void }) {
  const today = todayStr()
  const [ask, setAsk] = useState(false)
  if (ask)
    return (
      <Dialog title="기록 지우기" text={back ? '오늘 한 일이라 다음 때도 하기 전으로 돌아감' : '기록만 지워지고 다음 때는 그대로임'} onClose={() => setAsk(false)}>
        <Btn onClick={() => setAsk(false)}>취소</Btn>
        <Btn
          kind="danger"
          onClick={() => {
            careActions.removeLog(entry.id)
            onClose()
          }}
        >
          지우기
        </Btn>
      </Dialog>
    )
  return (
    <Sheet
      title={entry.title}
      onClose={onClose}
      foot={
        <Btn kind="danger" onClick={() => setAsk(true)}>
          기록 지우기
        </Btn>
      }
    >
      <div className="tl">
        <Line t="날짜" v={fmtDate(entry.date, today)} />
        <Line t="누가 했나" v={entry.method === 'pro' ? entry.vendor || '업체' : '직접 함'} />
        <Line t="비용" v={entry.cost ? won(entry.cost) : '안 적음'} />
        <Line t="메모" v={entry.memo || '안 적음'} />
      </div>
    </Sheet>
  )
}
