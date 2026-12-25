// 버리기 시트: SH-AREA 동네 고르기 · SH-SIZE 담기(고치기) · SH-FREE 무상 수거 안내, 그리고 기한 바꾸기
import { cut } from '../../lib/text'
import { useState } from 'react'
import { Btn, Field, Input, Opts, Sheet, Src, Act, useChanged } from '../../ui'
import { todayStr } from '../../lib/services'
import { loadHome } from '../../lib/home'
import { SIDO_LIST, areaKey, dayLookup, feeLookup, hasFeeTables, rowsFor, sidoShort } from './adapter'
import { FREE_BIG, FREE_PHONE, FREE_SMALL, FREE_SMALL_NOTE, FREE_SRC, FREE_TEL, FREE_URL, type RoadKind } from './data'
import { NAME_MAX, QTY_MAX, addLine, areaFromInput, areaLabel, clampQty, itemRoads, newLine, won, type Line } from './logic'
import { currentArea, currentDue, homeArea, loadDue, loadLines, loadStoredArea, newId, saveArea, saveDue, saveLines, updateLine } from './store'

export type SheetState =
  | { t: 'area'; zone?: boolean }
  /** 담기. itemId 가 비면 직접 적은 물건. line 이 있으면 담은 줄 고치기 */
  | { t: 'size'; itemId: string; name: string; road: RoadKind; names: string[]; line?: Line; onRemove?: () => void }
  | { t: 'free'; line?: Line }
  | { t: 'due' }

const Rad = ({ on, t1, t2, v, onClick }: { on: boolean; t1: string; t2?: string; v?: string; onClick: () => void }) => (
  <button type="button" className="lr" onClick={onClick} aria-pressed={on}>
    <span className={`rad${on ? ' on' : ''}`} />
    <div className="tx">
      <div className="t1">{t1}</div>
      {t2 && <div className="t2">{t2}</div>}
    </div>
    {v && <span className="v" style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{v}</span>}
  </button>
)

/** SH-AREA: 시도 · 시군구는 직접 쓰고, 배출 요일 자료에 구역이 여럿이면 관리구역을 고른다 */
function AreaSheet({ zoneFirst, onClose }: { zoneFirst?: boolean; onClose: () => void }) {
  const cur = currentArea()
  const home = homeArea()
  const [mode, setMode] = useState<'sgg' | 'zone'>(zoneFirst && cur ? 'zone' : 'sgg')
  const [sido, setSido] = useState(() => (cur && SIDO_LIST.includes(sidoShort(cur.sido)) ? sidoShort(cur.sido) : ''))
  const [sgg, setSgg] = useState(cur?.sigungu ?? '')
  const [zone, setZone] = useState(cur?.zone ?? '')
  const typed = areaFromInput(sido, sgg)

  if (mode === 'zone' && cur) {
    const day = dayLookup(cur)
    const zones = day.status === 'ok' ? day.data.zones : []
    return (
      <Sheet
        title="동네 고르기"
        onClose={onClose}
        foot={
          <>
            <Btn onClick={onClose}>나중에</Btn>
            <Btn kind="pri" dis={!zone} onClick={() => (saveArea({ ...cur, zone }, loadStoredArea()?.fromHome ?? false), onClose())}>
              고르기
            </Btn>
          </>
        }
      >
        <p className="note" style={{ marginTop: 2 }}>구역마다 배출 요일이 다름</p>
        <div className="tl">
          <div className="lr">
            <div className="tx"><div className="t1">{areaLabel(cur)}</div></div>
            <Act onClick={() => setMode('sgg')}>바꾸기</Act>
          </div>
        </div>
        <div className="grp">관리구역</div>
        <div className="tl">{zones.map((z) => <Rad key={z.name} on={zone === z.name} t1={z.name} onClick={() => setZone(z.name)} />)}</div>
      </Sheet>
    )
  }

  const fee = feeLookup(typed)
  const save = () => {
    if (!typed) return
    const same = cur && areaKey(cur) === areaKey(typed)
    saveArea(same && cur?.zone ? { ...typed, zone: cur.zone } : typed, !!home && areaKey(home) === areaKey(typed))
    onClose()
  }
  return (
    <Sheet
      title="동네 고르기"
      onClose={onClose}
      foot={
        <>
          <Btn onClick={onClose}>나중에</Btn>
          <Btn kind="pri" dis={!typed} onClick={save}>고르기</Btn>
        </>
      }
    >
      <p className="note" style={{ marginTop: 2 }}>구청 안내로 바로 가는 데 씀. 처음 값은 우리 집 주소</p>
      <Field label="시도">
        <select className={`inp ds-sel${sido ? ' val' : ''}`} aria-label="시도" value={sido} onChange={(e) => setSido(e.target.value)}>
          <option value="">시도 고르기</option>
          {SIDO_LIST.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </Field>
      {sido !== '세종' && (
        <Field label="시군구">
          <Input label="시군구" value={sgg} onChange={setSgg} placeholder="예: 강남구" />
          {sgg.trim() !== '' && sido && !typed && <p className="ds-err" role="status">시 · 군 · 구로 끝나는 이름 필요</p>}
        </Field>
      )}
      {typed && (
        <div className="tl" style={{ marginTop: 14 }}>
          <div className="lr">
            <div className="tx">
              <div className="t1">{areaLabel(typed)}</div>
              {home && areaKey(home) === areaKey(typed) && <div className="t2">우리 집 주소</div>}
            </div>
            {hasFeeTables() && <span className={`tag${fee.status === 'ok' ? ' pt' : ''}`}>{fee.status === 'ok' ? '값 있음' : '값 없음'}</span>}
          </div>
        </div>
      )}
    </Sheet>
  )
}

const ROAD_PICK: Record<RoadKind, string> = { free: '무상 방문 수거', large: '대형폐기물', rec: '재활용', bag: '종량제 봉투', box: '전용 수거함', other: '조례 기준' }

/** SH-SIZE: 담기와 담은 줄 고치기. 길이 여럿이면 길, 우리 구 표가 있으면 규격, 그리고 개수 */
function SizeSheet({ s, onClose }: { s: Extract<SheetState, { t: 'size' }>; onClose: () => void }) {
  const area = currentArea()
  const lk = feeLookup(area)
  const own = s.itemId === ''
  const [name, setName] = useState(s.name)
  const dirty = useChanged(name)
  const [road, setRoad] = useState<RoadKind>(s.line?.road ?? s.road)
  const names = own ? [name] : s.names
  const rows = road === 'large' && lk.status === 'ok' ? rowsFor(lk.data, names) : []
  const [spec, setSpec] = useState<string | null>(s.line?.spec || null)
  const [qty, setQty] = useState(String(s.line?.qty ?? 1))
  const row = rows.length === 1 ? rows[0] : rows.find((r) => r.spec === spec)
  const roads = itemRoads(s.itemId, s.line?.road)
  const multiName = new Set(rows.map((r) => r.name)).size > 1
  const n = clampQty(qty)
  const cleanName = name.trim().replace(/\s+/g, ' ')
  const step = (d: number) => setQty(String(clampQty(n + d)))

  const submit = () => {
    const next = { name: own ? cleanName : s.name, road, spec: row?.spec ?? (s.line?.road === road ? s.line.spec : ''), qty: n }
    if (s.line)
      updateLine(s.line.id, (l) => ({
        ...l,
        ...next,
        // 길이 바뀌면 그 길에 없는 처리 표시는 지운다
        done: l.road === road ? l.done : { out: l.done.out },
        seen: row && area ? { area: areaKey(area), fee: row.fee } : l.seen,
      }))
    else saveLines(addLine(loadLines(), newLine({ itemId: s.itemId, ...next, area, fee: row?.fee, today: todayStr(), id: newId() })))
    onClose()
  }
  return (
    <Sheet
      title={s.line ? '고치기' : '버릴 목록에 담기'}
      dirty={dirty}
      onClose={onClose}
      foot={
        <>
          {s.onRemove && <Btn kind="danger" onClick={() => (s.onRemove?.(), onClose())}>목록에서 빼기</Btn>}
          <Btn kind="pri" dis={!cleanName || (rows.length > 1 && !row)} onClick={submit}>{s.line ? '저장' : '담기'}</Btn>
        </>
      }
    >
      {own ? (
        <Field label="물건 이름">
          <Input label="물건 이름" value={name} onChange={(v) => setName(cut(v, NAME_MAX))} placeholder="예: 낡은 카펫" />
        </Field>
      ) : (
        <p className="ds-name">{s.name}</p>
      )}
      {roads.length > 1 && (
        <Field label="버리는 길">
          <Opts items={roads.map((r) => ({ id: r, label: own && r === 'other' ? '아직 모름' : ROAD_PICK[r] }))} on={road} onPick={(r) => r && setRoad(r)} />
        </Field>
      )}
      {rows.length > 0 && (
        <>
          <div className="grp">규격</div>
          <div className="tl">
            {rows.map((r, i) => (
              <Rad key={i} on={row === r} t1={multiName ? `${r.name} ${r.spec}`.trim() : r.spec || r.name} v={r.fee === 0 ? '무료' : won(r.fee)} onClick={() => setSpec(r.spec)} />
            ))}
          </div>
        </>
      )}
      <Field label="개수">
        <div className="ds-step">
          <button type="button" aria-label="하나 줄이기" disabled={n <= 1} onClick={() => step(-1)}>−</button>
          <input inputMode="numeric" aria-label="개수" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, '').slice(0, 2))} onBlur={() => setQty(String(n))} />
          <button type="button" aria-label="하나 늘리기" disabled={n >= QTY_MAX} onClick={() => step(1)}>+</button>
        </div>
      </Field>
    </Sheet>
  )
}

/** SH-FREE: 폐가전 무상 방문 수거. 목록의 예약 칸에서 열면 예약 표시를 바로 켜고 끌 수 있다 */
function FreeSheet({ line, onClose }: { line?: Line; onClose: () => void }) {
  const done = !!line && loadLines().find((l) => l.id === line.id)?.done.reserve
  return (
    <Sheet
      title="무상 수거 안내"
      onClose={onClose}
      foot={
        <>
          <a className="btn pri" href={FREE_TEL}>{FREE_PHONE} 전화</a>
          <a className="btn" href={FREE_URL} target="_blank" rel="noopener noreferrer">예약 누리집</a>
        </>
      }
    >
      <p className="note" style={{ marginTop: 2 }}>폐가전 무상 방문 수거 · 예약은 전화나 누리집</p>
      <div className="tl">
        <div className="lr">
          <div className="tx">
            <div className="t1">대형 <span className="tag pt">1대부터</span></div>
            <div className="t2">{FREE_BIG}</div>
          </div>
        </div>
        <div className="lr">
          <div className="tx">
            <div className="t1">중소형 <span className="tag">지역마다 다름</span></div>
            <div className="t2">{FREE_SMALL}. {FREE_SMALL_NOTE}</div>
          </div>
        </div>
      </div>
      {line && (
        <div style={{ marginTop: 12 }}>
          <Btn block onClick={() => (updateLine(line.id, (l) => ({ ...l, done: { ...l.done, reserve: !done } })), onClose())}>{done ? '예약 표시 풀기' : '예약했음으로 표시'}</Btn>
        </div>
      )}
      <Src>{FREE_SRC}</Src>
    </Sheet>
  )
}

/** 기한 바꾸기: 직접 정하면 우리 집 이사일과 끊긴다 */
function DueSheet({ onClose }: { onClose: () => void }) {
  const move = loadHome().moveDate
  const cur = currentDue()
  const follow = loadDue().follow
  const [date, setDate] = useState(cur ?? '')
  return (
    <Sheet
      title={cur ? '기한 바꾸기' : '기한 넣기'}
      onClose={onClose}
      foot={
        <>
          {cur && <Btn onClick={() => (saveDue({ date: '', follow: false }), onClose())}>기한 없애기</Btn>}
          <Btn kind="pri" dis={!date} onClick={() => (date !== cur && saveDue({ date, follow: false }), onClose())}>저장</Btn>
        </>
      }
    >
      <p className="note" style={{ marginTop: 2 }}>{move ? '직접 정하면 우리 집 이사일과 따로 움직임' : '버릴 일을 끝낼 날'}</p>
      <Field label="기한">
        <Input label="기한" type="date" value={date} onChange={setDate} />
      </Field>
      {move && !follow && (
        <div style={{ marginTop: 12 }}>
          <Btn block onClick={() => (saveDue({ date: '', follow: true }), onClose())}>우리 집 이사일 따르기</Btn>
        </div>
      )}
    </Sheet>
  )
}

export function DsSheet({ sheet, onClose }: { sheet: SheetState; onClose: () => void }) {
  if (sheet.t === 'area') return <AreaSheet zoneFirst={sheet.zone} onClose={onClose} />
  if (sheet.t === 'size') return <SizeSheet s={sheet} onClose={onClose} />
  if (sheet.t === 'free') return <FreeSheet line={sheet.line} onClose={onClose} />
  return <DueSheet onClose={onClose} />
}

