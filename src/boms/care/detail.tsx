// CR-ITD 물건 상세 (상태: 기본 · 주기 없음 · 렌털)
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BomFrame } from '../shared'
import { Btn, Dialog, Empty, Field, Input, Src, Toggle } from '../../ui'
import { Link, finish } from '../../router'
import { daysBetween, todayStr } from '../../lib/services'
import { NAME_MAX, isDate } from './data'
import { monthsLabel, LEADS, LEAD_LABEL, UNIT_LABEL, fmtDate, leftLabel, nextDue, effectiveDue, type Cycle, type Item, type Unit } from './model'
import { CHECKED, MAKER_LABEL, presetCycle, presetOf, type Preset } from './presets'
import { careActions, useItems, useLog } from './store'
import { getPhoto, putPhoto, delPhoto, shrink } from './photo'
import { DoneSheet } from './sheets'
import './care.css'

const Chips = <T extends string | number>({ items, on, onPick }: { items: { id: T; label: string }[]; on: T | null; onPick: (id: T) => void }) => (
  <div className="opts">
    {items.map((o) => (
      <button key={o.id} type="button" className={`pill sm${o.id === on ? ' on' : ''}`} aria-pressed={o.id === on} onClick={() => onPick(o.id)}>
        {o.label}
      </button>
    ))}
  </div>
)

const Sec = ({ title, right }: { title: string; right?: ReactNode }) => (
  <div className="sec">
    <h2>{title}</h2>
    {right}
  </div>
)

const unitItems = (['week', 'month', 'year'] as Unit[]).map((u) => ({ id: u, label: UNIT_LABEL[u] }))

/** 주기 칸: 숫자 + 단위. 값이 맞으면 바로 저장, 비면 주기 없음 */
function CycleEdit({ it, p, rental }: { it: Item; p?: Preset; rental: boolean }) {
  const [num, setNum] = useState(it.cycle ? String(it.cycle.n) : '')
  const [unit, setUnit] = useState<Unit>(it.cycle?.unit ?? 'month')
  useEffect(() => {
    setNum(it.cycle ? String(it.cycle.n) : '')
    if (it.cycle) setUnit(it.cycle.unit)
  }, [it.cycle?.n, it.cycle?.unit]) // eslint-disable-line react-hooks/exhaustive-deps
  const commit = (n: string, u: Unit) => {
    const v = Math.floor(Number(n))
    // 한 번짜리 날짜(due)는 남겨 둔다. 주기를 다시 비우면 그 날짜로 돌아온다
    if (v > 0) careActions.patch(it.id, { cycle: { n: v, unit: u } as Cycle })
    else if (it.cycle) careActions.patch(it.id, { cycle: null })
  }
  const box = useRef<HTMLInputElement>(null)
  const today = todayStr()
  const once = !it.cycle && !p
  const makers = p?.makers
  const label = rental ? '방문 주기' : '주기'
  const srcs = (p?.sources ?? []).filter((s) => !s.makers || (it.maker && s.makers.includes(it.maker)))
  return (
    <>
      <Sec title={label} />
      <div className="tl pad">
        {makers && (
          <Field label="제조사">
            <Chips
              items={makers.map((m) => ({ id: m, label: MAKER_LABEL[m] }))}
              on={it.maker ?? null}
              onPick={(m) => {
                const c = p ? presetCycle(p, m) : null
                careActions.patch(it.id, { maker: m, cycle: c })
              }}
            />
          </Field>
        )}
        <div className="field">
          {makers && <label>{label}</label>}
          <div className="num">
            <input
              ref={box}
              className="inp val"
              inputMode="numeric"
              aria-label={label}
              placeholder="주기 없음"
              value={num}
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d]/g, '').slice(0, 3)
                setNum(v)
                commit(v, unit)
              }}
            />
            <div className="unit">
              {unitItems.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`pill sm${o.id === unit ? ' on' : ''}`}
                  aria-pressed={o.id === unit}
                  onClick={() => {
                    setUnit(o.id)
                    commit(num, o.id)
                  }}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {!it.cycle && p?.noCycleNote && <p className="note" style={{ margin: '10px 0 12px' }}>{p.noCycleNote}</p>}
        {!it.cycle && p && (
          <Btn kind="pri" block onClick={() => box.current?.focus()}>
            주기 직접 정하기
          </Btn>
        )}
        {once ? (
          <DateField label="날짜" value={it.due ?? ''} hint={it.due ? '한 번만 할 일. 되풀이하려면 주기 넣기' : it.last ? '끝난 일. 다시 하려면 날짜나 주기 넣기' : '날짜나 주기를 넣으면 챙길 일에 오름'} onSave={(d) => careActions.patch(it.id, { due: d || undefined, snoozeUntil: undefined, undo: undefined })} />
        ) : (
          <DateField label="마지막으로 한 날" value={it.last} max={today} hint={it.last ? '' : '비워 두면 오늘 할 일로 보임'} onSave={(d) => careActions.patch(it.id, { last: d, snoozeUntil: undefined, undo: undefined })} />
        )}
        {srcs.length > 0 && (
          <Src>
            {it.cycle ? '' : '참고 '}
            {srcs.map((s) => s.label).join(' · ')} · 기준일 {CHECKED}
          </Src>
        )}
        {p?.note && <Src>{p.note}</Src>}
        {p?.indicator && (
          <p className="note" style={{ margin: '10px 0 0' }}>
            기기에 표시등이 있으면 표시등 먼저
          </p>
        )}
      </div>
    </>
  )
}

/** 날짜 칸. 맞는 날짜만 바로 저장하고, 해를 치는 중(0002년)이나 앞날은 저장하지 않는다 */
function DateField({ label, value, max, hint, onSave }: { label: string; value: string; max?: string; hint: string; onSave: (d: string) => void }) {
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  const over = !!max && v > max
  return (
    <Field label={label}>
      <Input
        type="date"
        label={label}
        value={v}
        onChange={(d) => {
          setV(d)
          if (d === '' || (isDate(d) && d >= '2000-01-01' && !(max && d > max))) onSave(d)
        }}
      />
      {over ? <p className="src warn">오늘까지의 날짜만 넣을 수 있음</p> : hint && <p className="src">{hint}</p>}
    </Field>
  )
}

/** 이름 칸. 비우면 저장하지 않고, 나가면 전 이름으로 돌아온다 */
function NameLine({ it }: { it: Item }) {
  const [v, setV] = useState(it.name)
  return (
    <label className="lr">
      <div className="tx">
        <div className="t1">이름</div>
      </div>
      <input
        value={v}
        aria-label="이름"
        maxLength={NAME_MAX}
        onChange={(e) => {
          setV(e.target.value)
          if (e.target.value.trim()) careActions.patch(it.id, { name: e.target.value.trim() })
        }}
        onBlur={() => setV(it.name)}
      />
    </label>
  )
}

/** 달 고르기 칩 열두 개 */
const Months = ({ on, onPick }: { on: number[]; onPick: (m: number) => void }) => (
  <div className="mon">
    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
      <button key={m} type="button" className={`pill sm${on.includes(m) ? ' on' : ''}`} aria-pressed={on.includes(m)} onClick={() => onPick(m)}>
        {m}월
      </button>
    ))}
  </div>
)

export function Detail({ params }: { params: Record<string, string> }) {
  const items = useItems()
  const log = useLog()
  const it = items.find((i) => i.id === params.id)
  const today = todayStr()
  const [doing, setDoing] = useState(false)
  const [del, setDel] = useState(false)
  const [photo, setPhoto] = useState<string | null>(null)
  const [photoVer, setPhotoVer] = useState(0)
  const [photoErr, setPhotoErr] = useState('')
  useEffect(() => {
    if (!it?.hasPhoto) return setPhoto(null)
    let url: string | null = null
    let dead = false
    getPhoto(it.id)
      .then((b) => {
        if (b && !dead) setPhoto((url = URL.createObjectURL(b)))
      })
      .catch(() => {})
    return () => {
      dead = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [it?.id, it?.hasPhoto, photoVer])

  if (!it)
    return (
      <BomFrame bom="care" title="물건" back="뒤로">
        <Empty title="이 물건을 찾지 못함" sub="지웠거나 다른 기기에 넣은 물건일 수 있음" action={<Btn kind="pri" to="/care/items">우리 집 물건 보기</Btn>} />
      </BomFrame>
    )
  const p = presetOf(it.preset)
  const rental = !!it.rental
  const next = nextDue(it, today)
  const eff = effectiveDue(it, today)
  const mine = log.filter((l) => l.itemId === it.id).slice(0, 3)
  const patch = (x: Partial<Item>) => careActions.patch(it.id, x)
  const pickPhoto = async (f?: File | null) => {
    if (!f) return
    try {
      await putPhoto(it.id, await shrink(f))
      patch({ hasPhoto: true })
      setPhotoErr('')
      setPhotoVer((x) => x + 1)
    } catch {
      setPhotoErr('사진을 저장하지 못함. 다른 사진으로 다시 넣기')
    }
  }
  const monthsOn = !!it.months
  const doneToday = it.undo?.date === today
  const snoozed = it.on && !!it.snoozeUntil && it.snoozeUntil > today
  const headline = !it.on ? '꺼 둠' : eff ? leftLabel(daysBetween(today, eff)) : p ? '주기 정하면 표시' : it.last ? '끝남' : '날짜 정하면 표시'
  return (
    <BomFrame bom="care" title={it.name} back="뒤로">
      <div className="hero cp">
        {it.on && next && <div className="k">다음 때 {fmtDate(eff ?? next, today)}</div>}
        <div className="t">{headline}</div>
        {it.last && <div className="s">마지막으로 한 날 {fmtDate(it.last, today)}</div>}
        {snoozed && <div className="s">{fmtDate(it.snoozeUntil!, today)}까지 미룸</div>}
        <div className="acts">
          {!it.on ? (
            <button type="button" className="btn" onClick={() => patch({ on: true })}>
              다시 챙기기
            </button>
          ) : doneToday ? (
            <button type="button" className="btn" onClick={() => careActions.undo(it.id)}>
              오늘 한 것 되돌리기
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => setDoing(true)}>
              {rental ? '방문 기록 남기기' : '했음'}
            </button>
          )}
          {snoozed && (
            <button type="button" className="btn" onClick={() => patch({ snoozeUntil: undefined })}>
              미루기 풀기
            </button>
          )}
        </div>
      </div>

      {p?.rentalOk && (
        <>
          <Sec title="렌털" />
          <div className="tl">
            <div className="lr">
              <div className="tx">
                <div className="t1">렌털 중</div>
                <div className="t2">켜면 관리 기사 방문 기록으로 바뀜</div>
              </div>
              <Toggle on={rental} onChange={(v) => patch({ rental: v })} label="렌털 중" />
            </div>
          </div>
          {rental && <Src>렌털은 관리 기사가 필터를 갈아 주는 경우가 많아 기록만 남김</Src>}
        </>
      )}

      <CycleEdit it={it} p={p} rental={rental} />

      {!rental && (
        <>
          <Sec title="미리 알려 줄 때" />
          <div className="tl pad">
            <Chips items={LEADS.map((l) => ({ id: l, label: LEAD_LABEL[l] }))} on={it.lead} onPick={(l) => patch({ lead: l })} />
          </div>
        </>
      )}

      {p?.months && !rental && (
        <div className="tl after">
          <div className="lr">
            <div className="tx">
              <div className="t1">쓰는 철만</div>
              <div className="t2">
                {monthsLabel(it.months ?? p.months)}
                {monthsOn ? '에만 챙김' : '에만 챙기기'}
              </div>
            </div>
            <Toggle on={monthsOn} onChange={(v) => patch({ months: v ? [...p.months!] : undefined })} label="쓰는 철만" />
          </div>
          {monthsOn && (
            <Months
              on={it.months!}
              onPick={(m) => {
                const cur = it.months!
                const nx = cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m].sort((a, b) => a - b)
                if (nx.length) patch({ months: nx })
              }}
            />
          )}
          {it.months?.length === 1 && <p className="src monsrc">한 달은 남아야 함. 모두 빼려면 위에서 끄기</p>}
        </div>
      )}

      {p?.baseMonth && !rental && (
        <div className="tl after">
          <div className="lr">
            <div className="tx">
              <div className="t1">기준 달에 맞추기</div>
              <div className="t2">{it.baseMonth ? `다음 때를 ${it.baseMonth}월 1일로 맞춤` : `난방 전인 ${p.baseMonth}월로 다음 때를 맞춤`}</div>
            </div>
            <Toggle on={!!it.baseMonth} onChange={(v) => patch({ baseMonth: v ? p.baseMonth : undefined })} label="기준 달에 맞추기" />
          </div>
          {it.baseMonth && <Months on={[it.baseMonth]} onPick={(m) => patch({ baseMonth: m })} />}
        </div>
      )}

      <Sec title="물건 정보" />
      <div className="tl">
        <NameLine key={it.id} it={it} />
        <label className="lr">
          <div className="tx">
            <div className="t1">모델명</div>
          </div>
          <input value={it.model ?? ''} placeholder="넣기" aria-label="모델명" onChange={(e) => patch({ model: e.target.value || undefined })} />
        </label>
        <label className="lr">
          <div className="tx">
            <div className="t1">둔 곳 메모</div>
          </div>
          <input value={it.note ?? ''} placeholder="넣기" aria-label="둔 곳 메모" onChange={(e) => patch({ note: e.target.value || undefined })} />
        </label>
        {photo && <img className="photo" src={photo} alt={`${it.name} 사진`} />}
        <label className="lr file">
          <div className="tx">
            <div className="t1">사진</div>
            {photoErr && (
              <div className="t2 warn" role="alert">
                {photoErr}
              </div>
            )}
          </div>
          <span className="v">{it.hasPhoto ? '바꾸기' : '1장 추가'}</span>
          <span className="go">›</span>
          <input
            type="file"
            accept="image/*"
            aria-label={it.hasPhoto ? '사진 바꾸기' : '사진 추가'}
            onChange={(e) => {
              const f = e.target.files?.[0]
              void pickPhoto(f)
              e.target.value = '' // 같은 사진을 다시 골라도 바뀜으로 받게
            }}
          />
        </label>
        {it.hasPhoto && (
          <button
            type="button"
            className="lr"
            onClick={() => {
              delPhoto(it.id).catch(() => {})
              patch({ hasPhoto: false })
            }}
          >
            <div className="tx">
              <div className="t1">사진 지우기</div>
            </div>
          </button>
        )}
      </div>

      {mine.length > 0 && (
        <>
          <Sec title="최근 기록" right={<Link to={`/care/log?item=${it.id}`}>기록 전체 ›</Link>} />
          <div className="tl">
            {mine.map((l) => (
              <div className="tr" key={l.id}>
                <div className="tx">
                  <div className="t1">{l.title}</div>
                  <div className="t2">
                    {fmtDate(l.date, today)} · {l.method === 'pro' ? `업체${l.vendor ? ' ' + l.vendor : ''}` : '직접 함'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="row2">
        {it.on && <Btn onClick={() => patch({ on: false })}>챙기지 않기</Btn>}
        <Btn kind="danger" onClick={() => setDel(true)}>
          지우기
        </Btn>
      </div>

      {doing && <DoneSheet item={it} onClose={() => setDoing(false)} />}
      {del && (
        <Dialog title="물건 지우기" text="지난 기록은 남음" onClose={() => setDel(false)}>
          <Btn onClick={() => setDel(false)}>취소</Btn>
          <Btn
            kind="danger"
            onClick={() => {
              careActions.remove(it.id)
              finish('/care/items')
            }}
          >
            지우기
          </Btn>
        </Dialog>
      )}
    </BomFrame>
  )
}
