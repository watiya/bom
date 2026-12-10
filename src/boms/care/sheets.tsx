// 관리 시트: SH-DONE 했음 · CR-DT 다음 때 상세
import { useState } from 'react'
import { Act, Btn, Field, Input, Opts, Sheet, Src } from '../../ui'
import { navigate } from '../../router'
import { SERVICES, enable, todayStr } from '../../lib/services'
import { getServices, setServices, useServices } from '../../lib/store'
import { careActions } from './store'
import { fmtDate, cycleLabel, LEAD_LABEL, type Item } from './model'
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
  const base = { date: date || today }
  const save = (full: boolean) => {
    careActions.done(item.id, { ...base, method: full ? method : 'self', cost: full ? Number(cost) || 0 : 0, vendor: full ? vendor : '', memo: full ? memo : '' })
    onClose()
  }
  return (
    <Sheet
      title={`${item.name} 했음`}
      onClose={onClose}
      foot={
        <>
          <Btn onClick={() => save(false)}>날짜만 저장</Btn>
          <Btn kind="pri" onClick={() => save(true)}>
            저장
          </Btn>
        </>
      }
    >
      <Field label="날짜">
        <Input type="date" label="날짜" value={date} onChange={setDate} />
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
          <input className="inp val" inputMode="numeric" aria-label="비용" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^\d]/g, ''))} placeholder="0" />
          <span className="u">원</span>
        </div>
      </Field>
      <Field label="메모 · 선택">
        <Input label="메모" value={memo} onChange={setMemo} placeholder="메모" />
      </Field>
      <Src>저장 시 다음 때 = 이 날짜 + 주기, 지난 기록에 한 줄</Src>
    </Sheet>
  )
}

const Line = ({ t, v, go }: { t: string; v: string; go?: boolean }) => (
  <div className="lr">
    <div className="tx">
      <div className="t1">{t}</div>
    </div>
    <span className="v">{v}</span>
    {go && <span className="go">›</span>}
  </div>
)

/** CR-DT: 다음 때 상세 시트. 물건 줄이면 미루기 · 물건 보기 */
export function ItemSheet({ item, date, tag, onClose }: { item: Item; date: string; tag: string; onClose: () => void }) {
  const today = todayStr()
  const p = presetOf(item.preset)
  return (
    <Sheet
      title={item.name}
      onClose={onClose}
      foot={
        <>
          <Btn
            onClick={() => {
              careActions.snooze(item.id)
              onClose()
            }}
          >
            미루기 · 1주
          </Btn>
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
        <Line t="미리 볼 때" v={LEAD_LABEL[item.lead]} />
      </div>
      {p?.note && <Src>{p.note}</Src>}
    </Sheet>
  )
}

/** CR-DT 만기 줄: 만기일 · 우리 집 고치기 · 이사 봄이 꺼져 있으면 다시 켜기 제안 */
export function LeaseSheet({ title, expiry, onClose }: { title: string; expiry: string; onClose: () => void }) {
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
        <div className="lr" role="link" onClick={() => navigate('/home')} style={{ cursor: 'pointer' }}>
          <div className="tx">
            <div className="t1">우리 집 고치기</div>
          </div>
          <span className="go">›</span>
        </div>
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
