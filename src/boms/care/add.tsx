// CR-ADD 추가: 목록에서 고르기 · 직접
import { cut } from '../../lib/text'
import { Fragment, useState } from 'react'
import { BomFrame } from '../shared'
import { Btn, Empty, Field, Input, Toggle } from '../../ui'
import { finish, useLeaveGuard } from '../../router'
import { todayStr } from '../../lib/services'
import { NAME_MAX, fromPreset, isDate } from './data'
import { addCycle, fmtDate, LEADS, LEAD_LABEL, nextDue, UNIT_LABEL, type Lead, type Unit } from './model'
import { PRESETS, presetOf, type Preset } from './presets'
import { careActions, useItems } from './store'
import { Chk } from './parts'
import './care.css'

export function Add() {
  const items = useItems()
  const q = new URLSearchParams(window.location.search)
  // 봄 사이 입구: 아끼기는 state {from:'save', pick}, 고장은 ?from=fix&title=
  const pre = q.get('pick') ?? (window.history.state as { pick?: string } | null)?.pick ?? null
  const fixTitle = q.get('from') === 'fix' ? (q.get('title') ?? '') : ''
  const [tab, setTab] = useState<'pick' | 'custom'>(fixTitle ? 'custom' : 'pick')
  const [sel, setSel] = useState<string[]>(() => (pre && presetOf(pre) && !items.some((i) => i.preset === pre) ? [pre] : []))
  const [heat, setHeat] = useState(true)
  const [startToday, setStartToday] = useState(true)
  const [last, setLast] = useState<Record<string, string>>({})
  const today = todayStr()
  const have = (p: Preset) => items.some((i) => i.preset === p.id)
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const n = sel.length
  const future = sel.some((id) => (last[id] ?? '') > today)
  const save = () => {
    careActions.addPicks(
      sel.map((presetId) => ({ presetId, heat, last: last[presetId] || undefined })),
      startToday,
    )
    finish('/care')
  }
  return (
    <BomFrame bom="care" title="추가" back="뒤로" noTab>
      <div className="chiprow">
        {(
          [
            ['pick', '목록에서 고르기'],
            ['custom', '직접'],
          ] as const
        ).map(([id, t]) => (
          <button key={id} type="button" className={`pill${tab === id ? ' on' : ''}`} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'pick' ? (
        <>
          <div className="tl">
            {PRESETS.map((p) => {
              const added = have(p)
              const on = added || sel.includes(p.id)
              return (
                <Fragment key={p.id}>
                  <button type="button" className={`tr pickrow${added ? ' dim' : ''}`} role="checkbox" aria-checked={on} disabled={added} onClick={() => toggle(p.id)}>
                    <span className="tx">
                      <span className="t1">{p.name}</span>
                      <span className="t2">{added ? '이미 우리 집 물건에 있음' : p.pickMeta}</span>
                    </span>
                    <Chk on={on} />
                  </button>
                  {p.id === 'citygas' && sel.includes(p.id) && !added && (
                    <div className="subq">
                      <div className="q">난방도 가스로</div>
                      <div className="opts">
                        <button type="button" className={`pill sm${!heat ? ' on' : ''}`} aria-pressed={!heat} onClick={() => setHeat(false)}>
                          취사만 · 12개월
                        </button>
                        <button type="button" className={`pill sm${heat ? ' on' : ''}`} aria-pressed={heat} onClick={() => setHeat(true)}>
                          난방도 가스 · 6개월
                        </button>
                      </div>
                      <p className="src" style={{ margin: '8px 0 0' }}>
                        지역 도시가스사마다 다를 수 있음
                      </p>
                    </div>
                  )}
                  {sel.includes(p.id) && !added && <LastDay preset={p} heat={heat} value={last[p.id] ?? ''} today={today} onChange={(v) => setLast((l) => ({ ...l, [p.id]: v }))} />}
                </Fragment>
              )
            })}
          </div>
          {PRESETS.every(have) ? (
            <div className="after">
              <Empty title="기본 목록은 모두 넣음" sub="다른 물건은 직접 넣을 수 있음" action={<Btn kind="pri" onClick={() => setTab('custom')}>직접 넣기</Btn>} />
            </div>
          ) : (
            <>
              <div className="tl after">
                <div className="lr">
                  <div className="tx">
                    <div className="t1">마지막 관리일 모르면 오늘부터</div>
                    <div className="t2">{startToday ? '날짜를 비운 물건은 오늘 한 것으로 보고 다음 때를 셈' : '날짜를 비운 물건은 오늘 할 일로 올림'}</div>
                  </div>
                  <Toggle on={startToday} onChange={setStartToday} label="마지막 관리일 모르면 오늘부터" />
                </div>
              </div>
              <div className="stickf">
                <Btn kind="pri" block dis={n === 0 || future} onClick={save}>
                  {n === 0 ? '추가할 물건 고르기' : `${n}개 추가`}
                </Btn>
              </div>
            </>
          )}
        </>
      ) : (
        <Custom initName={fixTitle} />
      )}
    </BomFrame>
  )
}

/** 고른 물건의 마지막으로 한 날. 모르면 비워 둠 */
function LastDay({ preset, heat, value, today, onChange }: { preset: Preset; heat: boolean; value: string; today: string; onChange: (v: string) => void }) {
  const future = value > today
  const next = isDate(value) && !future ? nextDue({ ...fromPreset(preset, heat, today, true, ''), last: value }, today) : null
  return (
    <div className="subq">
      <div className="q">마지막으로 한 날 (모르면 비움)</div>
      <Input type="date" label={`${preset.name} 마지막으로 한 날`} value={value} max={today} onChange={onChange} />
      {future ? <p className="src warn">오늘까지의 날짜만 넣을 수 있음</p> : next && <p className="src">다음 때 {fmtDate(next, today)}</p>}
    </div>
  )
}

const units: (Unit | 'none')[] = ['none', 'week', 'month', 'year']

function Custom({ initName = '' }: { initName?: string }) {
  const today = todayStr()
  const [name, setName] = useState(initName)
  const [unit, setUnit] = useState<Unit | 'none'>(initName ? 'none' : 'month')
  const [num, setNum] = useState('')
  const [date, setDate] = useState(today)
  const [lead, setLead] = useState<Lead>(0)
  useLeaveGuard(name !== initName || num !== '' || date !== today || lead !== 0, '저장하지 않은 값이 있음. 저장하지 않고 나가기')
  const n = Math.floor(Number(num))
  const cycle = unit !== 'none' && n > 0 ? { n, unit } : null
  // 마지막으로 한 날은 지난 날만, 한 번짜리 날짜는 앞날도 됨
  const future = cycle !== null && date > today
  const ok = name.trim() !== '' && (unit === 'none' || cycle !== null) && isDate(date) && !future
  const next = ok && cycle ? addCycle(date, cycle) : null
  const save = () => {
    careActions.addCustom({ name, cycle, date, lead })
    finish('/care')
  }
  return (
    <>
      <div className="tl pad">
        <Field label="제목">
          <Input label="제목" value={name} onChange={(v) => setName(cut(v, NAME_MAX))} placeholder="예: 욕실 실리콘 점검" />
        </Field>
        <Field label="주기">
          <div className="opts">
            {units.map((u) => (
              <button key={u} type="button" className={`pill sm${u === unit ? ' on' : ''}`} aria-pressed={u === unit} onClick={() => setUnit(u)}>
                {u === 'none' ? '없음' : UNIT_LABEL[u]}
              </button>
            ))}
          </div>
          {unit !== 'none' && (
            <div className="num" style={{ marginTop: 8 }}>
              <input className="inp val" inputMode="numeric" aria-label="주기" value={num} placeholder="숫자" onChange={(e) => setNum(e.target.value.replace(/[^\d]/g, '').slice(0, 3))} />
              <span className="u">{unit === 'week' ? '주마다' : unit === 'month' ? '개월마다' : '년마다'}</span>
            </div>
          )}
          <p className="src" style={{ margin: '8px 0 0' }}>
            {unit === 'none' ? '한 번만 할 일' : '마지막으로 한 날부터 셈'}
          </p>
        </Field>
        <Field label={unit === 'none' ? '날짜' : '마지막으로 한 날'}>
          <Input type="date" label={unit === 'none' ? '날짜' : '마지막으로 한 날'} value={date} onChange={setDate} />
          {future ? (
            <p className="src warn">오늘까지의 날짜만 넣을 수 있음</p>
          ) : (
            next && <p className="src">다음 때 {fmtDate(next, today)}</p>
          )}
        </Field>
        <Field label="미리 알려 줄 때">
          <div className="opts">
            {LEADS.map((l) => (
              <button key={l} type="button" className={`pill sm${l === lead ? ' on' : ''}`} aria-pressed={l === lead} onClick={() => setLead(l)}>
                {LEAD_LABEL[l]}
              </button>
            ))}
          </div>
        </Field>
      </div>
      <div className="stickf">
        <Btn kind="pri" block dis={!ok} onClick={save}>
          저장
        </Btn>
      </div>
    </>
  )
}
