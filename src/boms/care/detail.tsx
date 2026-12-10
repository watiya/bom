// CR-ITD 물건 상세 (상태: 기본 · 주기 없음 · 렌털)
import { useEffect, useState, type ReactNode } from 'react'
import { BomFrame } from '../shared'
import { Btn, Dialog, Empty, Field, Src, Toggle } from '../../ui'
import { Link, navigate } from '../../router'
import { daysBetween, todayStr } from '../../lib/services'
import { LEADS, LEAD_LABEL, UNIT_LABEL, fmtDate, leftLabel, nextDue, effectiveDue, type Cycle, type Item, type Unit } from './model'
import { CHECKED, MAKER_LABEL, presetCycle, presetOf, type Preset } from './presets'
import { careActions, useItems, useLog } from './store'
import { getPhoto, putPhoto, delPhoto, shrink } from './photo'
import { DoneSheet } from './sheets'
import './care.css'

const Chips = <T extends string | number>({ items, on, onPick }: { items: { id: T; label: string }[]; on: T | null; onPick: (id: T) => void }) => (
  <div className="opts">
    {items.map((o) => (
      <button key={o.id} type="button" className={`pill sm${o.id === on ? ' on' : ''}`} onClick={() => onPick(o.id)}>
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
    if (v > 0) careActions.patch(it.id, { cycle: { n: v, unit: u } as Cycle, due: undefined })
  }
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
        <Field label={label}>
          <div className="num">
            <input
              className="inp val"
              inputMode="numeric"
              aria-label={label}
              placeholder="주기 없음"
              value={num}
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d]/g, '')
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
        </Field>
        {!it.cycle && p?.noCycleNote && <p className="note" style={{ margin: '10px 0 12px' }}>{p.noCycleNote}</p>}
        {!it.cycle && (
          <Btn kind="pri" block dis={!(Number(num) > 0)} onClick={() => commit(num, unit)}>
            주기 직접 정하기
          </Btn>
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

export function Detail({ params }: { params: Record<string, string> }) {
  const items = useItems()
  const log = useLog()
  const it = items.find((i) => i.id === params.id)
  const today = todayStr()
  const [doing, setDoing] = useState(false)
  const [del, setDel] = useState(false)
  const [photo, setPhoto] = useState<string | null>(null)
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
  }, [it?.id, it?.hasPhoto])

  if (!it)
    return (
      <BomFrame bom="care" title="물건" back="뒤로">
        <Empty title="이 물건을 찾지 못함" action={<Btn to="/care/items">우리 집 물건</Btn>} />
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
    } catch {
      // 저장이 안 되면 사진 없음으로 둔다
    }
  }
  const monthsOn = !!it.months
  return (
    <BomFrame bom="care" title={it.name} back="뒤로">
      <div className="hero cp">
        {next && <div className="k">다음 때 {fmtDate(eff ?? next, today)}</div>}
        <div className="t">{eff ? leftLabel(daysBetween(today, eff)) : '주기 정하면 표시'}</div>
        {it.last && <div className="s">마지막으로 한 날 {fmtDate(it.last, today)}</div>}
        <button type="button" className="btn" onClick={() => setDoing(true)}>
          {rental ? '방문 기록 남기기' : '했음'}
        </button>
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
          <Sec title="미리 볼 때" />
          <div className="tl pad">
            <Chips items={LEADS.map((l) => ({ id: l, label: LEAD_LABEL[l] }))} on={it.lead} onPick={(l) => patch({ lead: l })} />
          </div>
        </>
      )}

      {p?.months && !rental && (
        <div className="tl" style={{ marginTop: 12 }}>
          <div className="lr">
            <div className="tx">
              <div className="t1">쓰는 철만</div>
              <div className="t2">
                {p.months[0]}~{p.months[p.months.length - 1]}월 기본, 바꿀 수 있음
              </div>
            </div>
            <Toggle on={monthsOn} onChange={(v) => patch({ months: v ? [...p.months!] : undefined })} label="쓰는 철만" />
          </div>
          {monthsOn && (
            <div className="mon" style={{ padding: '0 16px 14px' }}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`pill sm${it.months!.includes(m) ? ' on' : ''}`}
                  onClick={() => {
                    const cur = it.months!
                    const nx = cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m].sort((a, b) => a - b)
                    if (nx.length) patch({ months: nx })
                  }}
                >
                  {m}월
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <Sec title="물건 정보" />
      <div className="tl">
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
        <label className="lr" style={{ cursor: 'pointer' }}>
          <div className="tx">
            <div className="t1">사진</div>
          </div>
          {photo && <img className="photo" src={photo} alt="" />}
          <span className="v">{it.hasPhoto ? '바꾸기' : '1장 추가'}</span>
          <span className="go">›</span>
          <input type="file" accept="image/*" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
        </label>
        {it.hasPhoto && (
          <div
            className="lr"
            role="button"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              delPhoto(it.id).catch(() => {})
              patch({ hasPhoto: false })
            }}
          >
            <div className="tx">
              <div className="t1">사진 지우기</div>
            </div>
          </div>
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
        <Btn onClick={() => patch({ on: !it.on })}>{it.on ? '챙기지 않기' : '다시 챙기기'}</Btn>
        <Btn kind="danger" onClick={() => setDel(true)}>
          지우기
        </Btn>
      </div>

      {doing && <DoneSheet item={it} onClose={() => setDoing(false)} />}
      {del && (
        <Dialog title="이 물건을 지울까요" text="지난 기록은 남음" onClose={() => setDel(false)}>
          <Btn onClick={() => setDel(false)}>그만두기</Btn>
          <Btn
            kind="danger"
            onClick={() => {
              careActions.remove(it.id)
              navigate('/care/items', true)
            }}
          >
            지우기
          </Btn>
        </Dialog>
      )}
    </BomFrame>
  )
}
