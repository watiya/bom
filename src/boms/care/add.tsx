// CR-ADD 추가: 목록에서 고르기 · 직접
import { Fragment, useState } from 'react'
import { BomFrame } from '../shared'
import { Btn, Field, Input, Toggle } from '../../ui'
import { navigate } from '../../router'
import { todayStr } from '../../lib/services'
import { LEADS, LEAD_LABEL, UNIT_LABEL, type Lead, type Unit } from './model'
import { PRESETS, presetOf, type Preset } from './presets'
import { careActions, useItems } from './store'
import { Chk } from './parts'
import './care.css'

const metaOf = (p: Preset) => p.pickMeta

export function Add() {
  const items = useItems()
  const q = new URLSearchParams(window.location.search)
  // 봄 사이 입구: 아끼기는 state {from:'save', pick}, 고장은 ?from=fix&title=
  const pre = q.get('pick') ?? (window.history.state as { pick?: string } | null)?.pick ?? null
  const fixTitle = q.get('from') === 'fix' ? (q.get('title') ?? '') : ''
  const [tab, setTab] = useState<'pick' | 'custom'>(fixTitle ? 'custom' : 'pick')
  const [sel, setSel] = useState<string[]>(() => (pre && presetOf(pre) ? [pre] : []))
  const [heat, setHeat] = useState(true)
  const [startToday, setStartToday] = useState(true)
  const have = (p: Preset) => items.some((i) => i.preset === p.id)
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const n = sel.length
  const save = () => {
    careActions.addPicks(
      sel.map((presetId) => ({ presetId, heat })),
      startToday,
    )
    navigate('/care', true)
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
          <button key={id} type="button" className={`pill${tab === id ? ' on' : ''}`} onClick={() => setTab(id)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'pick' ? (
        <>
          <div className="care-pad">
          <div className="tl">
            {PRESETS.map((p) => {
              const added = have(p)
              const on = added || sel.includes(p.id)
              return (
                <Fragment key={p.id}>
                  <div className={`tr${added ? ' dim' : ''}`} style={{ minHeight: 56, paddingTop: 8, paddingBottom: 8, cursor: added ? 'default' : 'pointer' }} onClick={() => !added && toggle(p.id)}>
                    <div className="tx">
                      <div className="t1">{p.name}</div>
                      <div className="t2">{added ? '이미 우리 집 물건에 있음' : metaOf(p)}</div>
                    </div>
                    <Chk on={on} label={`${p.name} 고르기`} />
                  </div>
                  {p.id === 'citygas' && sel.includes(p.id) && !added && (
                    <div className="subq">
                      <div className="q">난방도 가스로</div>
                      <div className="opts">
                        <button type="button" className={`pill sm${!heat ? ' on' : ''}`} onClick={() => setHeat(false)}>
                          취사만 · 12개월
                        </button>
                        <button type="button" className={`pill sm${heat ? ' on' : ''}`} onClick={() => setHeat(true)}>
                          난방도 가스 · 6개월
                        </button>
                      </div>
                      <p className="src" style={{ margin: '8px 0 0' }}>
                        지역 도시가스사마다 다를 수 있음
                      </p>
                    </div>
                  )}
                </Fragment>
              )
            })}
          </div>
          </div>
          <div className="stickf">
            <div className="tgl">
              <span>마지막 관리일 모르면 오늘부터</span>
              <Toggle on={startToday} onChange={setStartToday} label="마지막 관리일 모르면 오늘부터" />
            </div>
            <Btn kind="pri" block dis={n === 0} onClick={save}>
              {n}개 추가
            </Btn>
          </div>
        </>
      ) : (
        <Custom initName={fixTitle} />
      )}
    </BomFrame>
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
  const n = Math.floor(Number(num))
  const cycle = unit !== 'none' && n > 0 ? { n, unit } : null
  const ok = name.trim() !== '' && (unit === 'none' || cycle !== null)
  const save = () => {
    careActions.addCustom({ name, cycle, date, lead })
    navigate('/care/items', true)
  }
  return (
    <>
      <div className="care-pad">
      <div className="tl pad">
        <Field label="제목">
          <Input label="제목" value={name} onChange={setName} placeholder="예: 욕실 실리콘 점검" />
        </Field>
        <Field label="주기">
          <div className="opts">
            {units.map((u) => (
              <button key={u} type="button" className={`pill sm${u === unit ? ' on' : ''}`} onClick={() => setUnit(u)}>
                {u === 'none' ? '없음' : UNIT_LABEL[u]}
              </button>
            ))}
          </div>
          {unit !== 'none' && (
            <div className="num" style={{ marginTop: 8 }}>
              <input className="inp val" inputMode="numeric" aria-label="주기" value={num} placeholder="n" onChange={(e) => setNum(e.target.value.replace(/[^\d]/g, ''))} />
              <span className="u">{unit === 'week' ? '주마다' : unit === 'month' ? '개월마다' : '년마다'}</span>
            </div>
          )}
          <p className="src" style={{ margin: '8px 0 0' }}>
            주기 없음은 한 번짜리 날짜
          </p>
        </Field>
        <Field label={unit === 'none' ? '날짜' : '마지막으로 한 날'}>
          <Input type="date" label="날짜" value={date} onChange={setDate} />
        </Field>
        <Field label="미리 볼 때">
          <div className="opts">
            {LEADS.map((l) => (
              <button key={l} type="button" className={`pill sm${l === lead ? ' on' : ''}`} onClick={() => setLead(l)}>
                {LEAD_LABEL[l]}
              </button>
            ))}
          </div>
        </Field>
      </div>
      </div>
      <div className="stickf">
        <Btn kind="pri" block dis={!ok} onClick={save}>
          저장
        </Btn>
      </div>
    </>
  )
}
