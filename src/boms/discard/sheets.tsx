// 버리기 시트: SH-AREA 동네 고르기 · SH-SIZE 담기 · SH-FREE 무상 수거 안내, 그리고 기한 바꾸기
import { useState } from 'react'
import { Btn, Field, Input, Sheet, Src, Act } from '../../ui'
import { todayStr } from '../../lib/services'
import { loadHome } from '../../lib/home'
import { dayLookup, feeLookup, rowsFor, areaKey, type Area } from './adapter'
import { FREE_BIG, FREE_PHONE, FREE_SMALL, FREE_SMALL_NOTE, FREE_SRC, FREE_TEL, FREE_URL } from './data'
import { addLine, areaLabel, newLine, won, type Line } from './logic'
import { currentArea, homeArea, loadLines, loadStoredArea, newId, saveArea, saveDue, saveLines, updateLine } from './store'
import type { RoadKind } from './data'

export type SheetState =
  | { t: 'area'; zone?: boolean }
  | { t: 'size'; itemId: string; name: string; road: RoadKind; names: string[]; line?: Line; onAdded?: (r: { spec: string; qty: number }) => void }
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
  const [sido, setSido] = useState(cur?.sido ?? '')
  const [sgg, setSgg] = useState(cur?.sigungu ?? '')
  const [zone, setZone] = useState(cur?.zone ?? '')
  const typed: Area | null = sido.trim() && sgg.trim() ? { sido: sido.trim(), sigungu: sgg.trim() } : null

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
      <p className="note" style={{ marginTop: 2 }}>처음 값은 우리 집 주소의 시군구. 안 고르면 전국 공통 기준만 표시</p>
      <Field label="시도">
        <Input label="시도" value={sido} onChange={setSido} placeholder="예: 서울" />
      </Field>
      <Field label="시군구">
        <Input label="시군구" value={sgg} onChange={setSgg} placeholder="예: 강남구" />
      </Field>
      {typed && (
        <div className="tl" style={{ marginTop: 14 }}>
          <div className="lr">
            <div className="tx">
              <div className="t1">{areaLabel(typed)}</div>
              {home && areaKey(home) === areaKey(typed) && <div className="t2">우리 집 주소</div>}
            </div>
            <span className={`tag${fee.status === 'ok' ? ' pt' : ''}`}>{fee.status === 'ok' ? '값 있음' : '값 없음'}</span>
          </div>
        </div>
      )}
    </Sheet>
  )
}

/** SH-SIZE: 우리 구 표에서 규격 하나 + 개수. 동네나 표가 없으면 규격은 생략하고 개수만 */
function SizeSheet({ s, onClose }: { s: Extract<SheetState, { t: 'size' }>; onClose: () => void }) {
  const area = currentArea()
  const lk = feeLookup(area)
  const rows = s.road === 'large' && lk.status === 'ok' ? rowsFor(lk.data, s.names) : []
  const [pick, setPick] = useState<number | null>(() => (s.line?.spec ? rows.findIndex((r) => r.spec === s.line!.spec) : rows.length === 1 ? 0 : -1) ?? -1)
  const [qty, setQty] = useState('1')
  const repick = !!s.line
  const need = rows.length > 1 && (pick === null || pick < 0)
  const multiName = new Set(rows.map((r) => r.name)).size > 1
  const label = (i: number) => (multiName ? `${rows[i].name} ${rows[i].spec}`.trim() : rows[i].spec || rows[i].name)
  const note =
    s.road !== 'large' ? null : !area ? '동네 없이 담으면 동네 고른 뒤 값이 채워짐' : lk.status === 'nodata' ? '우리 구 자료 없음. 담으면 값 모르는 물건으로 셈' : rows.length === 0 ? '우리 구 표에 이 물건이 없음. 값 모르는 물건으로 셈' : null

  const submit = () => {
    const row = pick !== null && pick >= 0 ? rows[pick] : rows.length === 1 ? rows[0] : undefined
    const spec = row?.spec ?? ''
    if (s.line) {
      updateLine(s.line.id, (l) => ({ ...l, spec, seen: row && area ? { area: areaKey(area), fee: row.fee } : l.seen }))
    } else {
      const n = Math.max(1, Math.floor(Number(qty)) || 1)
      saveLines(addLine(loadLines(), newLine({ itemId: s.itemId, name: s.name, road: s.road, spec, qty: n, area, fee: row?.fee, today: todayStr(), id: newId() })))
      s.onAdded?.({ spec, qty: n })
    }
    onClose()
  }
  return (
    <Sheet title={repick ? '규격 고르기' : '담기'} onClose={onClose} foot={<Btn kind="pri" dis={need} onClick={submit}>{repick ? '고르기' : '담기'}</Btn>}>
      <div className="tl" style={{ marginTop: 6 }}>
        <div className="lr">
          <div className="tx">
            <div className="t1">{s.name}</div>
            {rows.length > 0 && <div className="t2">{rows.length === 1 ? '우리 구 표 기준 · 규격 하나' : '우리 구 표에서 여러 줄이 걸림'}</div>}
          </div>
        </div>
      </div>
      {rows.length > 0 && (
        <>
          <div className="grp">규격</div>
          <div className="tl">{rows.map((r, i) => <Rad key={i} on={pick === i} t1={label(i)} v={r.fee === 0 ? '무료' : won(r.fee)} onClick={() => setPick(i)} />)}</div>
        </>
      )}
      {note && <p className="note" style={{ marginTop: 12 }}>{note}</p>}
      {!repick && (
        <Field label="개수">
          <div className="num">
            <Input label="개수" type="number" value={qty} onChange={setQty} />
            <span className="u">개</span>
          </div>
        </Field>
      )}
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
  const [date, setDate] = useState('')
  return (
    <Sheet
      title="기한 바꾸기"
      onClose={onClose}
      foot={
        <>
          {move && <Btn onClick={() => (saveDue({ date: '', follow: true }), onClose())}>이사일 따르기</Btn>}
          <Btn kind="pri" dis={!date} onClick={() => (saveDue({ date, follow: false }), onClose())}>저장</Btn>
        </>
      }
    >
      <p className="note" style={{ marginTop: 2 }}>{move ? '직접 정하면 우리 집 이사일과 따로 움직임' : '이사 전 버릴 일을 끝낼 날'}</p>
      <Field label="기한">
        <Input label="기한" type="date" value={date} onChange={setDate} />
      </Field>
    </Sheet>
  )
}

export function DsSheet({ sheet, onClose }: { sheet: SheetState; onClose: () => void }) {
  if (sheet.t === 'area') return <AreaSheet zoneFirst={sheet.zone} onClose={onClose} />
  if (sheet.t === 'size') return <SizeSheet s={sheet} onClose={onClose} />
  if (sheet.t === 'free') return <FreeSheet line={sheet.line} onClose={onClose} />
  return <DueSheet onClose={onClose} />
}

