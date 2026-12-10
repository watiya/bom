// 버리기 화면: DS-FD 찾기 · DS-CD 버리는 법 카드 · DS-NB 우리 동네 · DS-LS 버릴 목록 (+ 우리 구 표 보기). 시안 lab/app-ideas/bom-screens/discard
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, navigate } from '../../router'
import { Act, Btn, Empty, Hero, Icon, Opts, Pills, Search, Src } from '../../ui'
import { BomFrame } from '../shared'
import { dueDays } from './logic'
import { todayStr } from '../../lib/services'
import { useStoreVersion } from '../../lib/store'
import { dayLookup, rowsFor, sidoShort, areaKey, type Area, type FeeRow, type FeeTable } from './adapter'
import { GROUPS, ITEMS, ROAD_ORDER, ROAD_TAG, WASTE_URL, itemById, primaryRoad, tableItem, type Group, type Item, type Road, type RoadKind } from './data'
import { ACT_LABEL, actsFor, areaLabel, changedFrom, isFinished, itemNames, lineNames, listText, searchItems, searchTable, sumText, won, type ActKey, type Line, type LineValue, type Summary } from './logic'
import { DsSheet, type SheetState } from './sheets'
import { currentArea, currentDue, homeArea, loadDue, loadLines, loadRecent, loadStoredArea, saveArea, saveLines, snapshot, touchRecent, updateLine } from './store'
import './discard.css'

const SEG = ['찾기', '우리 동네', '버릴 목록'] as const
type Seg = (typeof SEG)[number]
const SEG_TO: Record<Seg, string> = { 찾기: '/discard', '우리 동네': '/discard/area', '버릴 목록': '/discard/list' }
type Open = (s: SheetState) => void

const Callout = ({ children, soft, style }: { children: ReactNode; soft?: boolean; style?: CSSProperties }) => (
  <div className={`callout row${soft ? ' soft' : ''}`} style={style}>
    {children}
  </div>
)

const chipLabel = (a: Area | null) => (a ? `${sidoShort(a.sido)} ${a.sigungu}` : '동네 고르기')

/** 봄 안 화면 틀. seg 가 있으면 머리에 동네 칩 + 전환 칩, 없으면 「‹ 뒤로」 + 제목. 시트는 여기서 띄운다 */
function Shell({ seg, title, tag, children }: { seg?: Seg; title?: string; tag?: string; children: (open: Open) => ReactNode }) {
  useStoreVersion()
  const [sheet, setSheet] = useState<SheetState | null>(null)
  const area = currentArea()
  return (
    <BomFrame
      bom="discard"
      title={seg ? '버리기' : title}
      back={seg ? '메인' : '뒤로'}
      right={
        seg ? (
          <Btn sm onClick={() => setSheet({ t: 'area' })}>
            {chipLabel(area)} ▾
          </Btn>
        ) : tag ? (
          <span className="tag">{tag}</span>
        ) : undefined
      }
    >
      {seg && <Pills items={[...SEG]} on={seg} onPick={(t) => navigate(SEG_TO[t as Seg])} />}
      {children(setSheet)}
      {sheet && <DsSheet sheet={sheet} onClose={() => setSheet(null)} />}
    </BomFrame>
  )
}

const Sec = ({ t, r }: { t: string; r?: ReactNode }) => (
  <div className="sec">
    <h2>{t}</h2>
    {r}
  </div>
)
const TagOf = ({ kind }: { kind: RoadKind }) => <span className={`tag${kind === 'free' ? ' pt' : ''}`}>{ROAD_TAG[kind]}</span>
const kindsOf = (it: Item): RoadKind[] => ROAD_ORDER.filter((k) => it.roads.some((r) => r.kind === k))
const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className="lr" href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
)
const itemOf = (id: string): Item | null => (id.startsWith('tbl:') ? tableItem(id.slice(4)) : (itemById(id) ?? null))
const loadTable = () => snapshot().table

/* ---------- DS-FD 찾기 ---------- */

function Find() {
  const [q, setQ] = useState(() => new URLSearchParams(window.location.search).get('q') ?? '')
  const [group, setGroup] = useState<Group | null>(null)
  const ref = useRef(q)
  useEffect(() => {
    if (!ref.current) return
    const hit = searchItems(ref.current)
    if (hit.length === 1) navigate(`/discard/item/${hit[0].id}`, true)
  }, [])
  return (
    <Shell seg="찾기">
      {(open) => {
        const area = currentArea()
        const table = loadTable()
        const hits = searchItems(q)
        const tbl = searchTable(q, table)
        const typed = q.trim() !== ''
        const recent = loadRecent().map(itemOf).filter((i): i is Item => !!i)
        return (
          <>
            <Search placeholder="버릴 물건 검색 (예: 물건 이름)" value={q} onChange={setQ} />
            {!typed && (
              <>
                {!area && (
                  <Callout style={{ marginBottom: 4 }}>
                    <div className="row-in">
                      <div className="tx">
                        <b>동네 고르기</b>
                        <div className="t2">동네 고르면 우리 구 값 표시</div>
                      </div>
                      <Btn kind="pri" sm onClick={() => open({ t: 'area' })}>고르기</Btn>
                    </div>
                  </Callout>
                )}
                <Sec t="묶음" r={<span className="note" style={{ margin: 0 }}>품목 {ITEMS.length}개</span>} />
                <Opts items={GROUPS.map((g) => ({ id: g, label: g }))} on={group} onPick={setGroup} />
                {group && ITEMS.filter((i) => i.group === group).map((i) => <ResCard key={i.id} item={i} />)}
                {!group && (
                  <>
                    <Sec t="최근 본 것" />
                    {recent.length === 0 ? (
                      <Empty line title="본 물건 없음" />
                    ) : (
                      <div className="tl">
                        {recent.map((i) => (
                          <Link key={i.id} to={`/discard/item/${encodeURIComponent(i.id)}`} className="tr nav">
                            <div className="tx"><div className="t1">{i.name}</div></div>
                            <TagOf kind={primaryRoad(i)} />
                            <span className="go">›</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            {typed && (hits.length > 0 || tbl.length > 0) && (
              <>
                <div className="hint">
                  <b>{q.trim()}</b>
                  <span>결과 {hits.length + tbl.length}개</span>
                </div>
                {hits.map((i) => <ResCard key={i.id} item={i} />)}
                {tbl.map((n) => <ResCard key={`t:${n}`} item={tableItem(n)} fromTable />)}
              </>
            )}
            {typed && hits.length === 0 && tbl.length === 0 && (
              <>
                <Empty
                  title="찾는 물건 없음"
                  sub="우리 구 표에서 이름으로 찾거나 누리집 검색 이용"
                  action={
                    <div style={{ marginTop: 14 }}>
                      <Btn kind="pri" block to="/discard/table">우리 구 대형폐기물 표 전체 보기</Btn>
                      <a className="btn block" style={{ marginTop: 8, boxShadow: 'inset 0 0 0 1.5px var(--line2)' }} href={WASTE_URL} target="_blank" rel="noopener noreferrer">누리집에서 찾기</a>
                    </div>
                  }
                />
                <Src>누리집은 분리배출 누리집으로 이동</Src>
              </>
            )}
          </>
        )
      }}
    </Shell>
  )
}

function ResCard({ item, fromTable }: { item: Item; fromTable?: boolean }) {
  return (
    <Link to={`/discard/item/${encodeURIComponent(item.id)}`} className="card">
      <div className="art" />
      <div className="tx">
        <div className="t1">{item.name}</div>
        <div className="t2">{fromTable ? '우리 구 표에만 있는 이름' : item.group}</div>
        <div className="tags">{fromTable ? <span className="tag">우리 구 표</span> : kindsOf(item).map((k) => <TagOf key={k} kind={k} />)}</div>
      </div>
      <span className="go">›</span>
    </Link>
  )
}

/* ---------- DS-CD 버리는 법 카드 ---------- */

type LargeState = 'ok' | 'noarea' | 'nodata' | 'norow'
function largeState(area: Area | null, table: FeeTable | null, item: Item): { st: LargeState; rows: FeeRow[] } {
  if (!area) return { st: 'noarea', rows: [] }
  if (!table) return { st: 'nodata', rows: [] }
  const rows = rowsFor(table, itemNames(item))
  return rows.length ? { st: 'ok', rows } : { st: 'norow', rows: [] }
}

const Rows = ({ rows }: { rows: Road['rows'] }) => (
  <>
    {rows.map((r, i) => (
      <div key={i} className="lr">
        <div className="tx">
          <div className="t1">{r.t1}</div>
          {r.t2 && <div className="t2">{r.t2}</div>}
        </div>
      </div>
    ))}
  </>
)

function LargeBlock({ item, area, table, open }: { item: Item; area: Area | null; table: FeeTable | null; open: Open }) {
  const { st, rows } = largeState(area, table, item)
  const multiName = new Set(rows.map((r) => r.name)).size > 1
  return (
    <div className="tl">
      <div className="rh">
        <TagOf kind="large" />우리 구 값
      </div>
      {st === 'ok' &&
        rows.map((r, i) => (
          <div key={i} className="lr">
            <div className="tx"><div className="t1">{multiName ? `${r.name} ${r.spec}`.trim() : r.spec || r.name}</div></div>
            <span className="v" style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{r.fee === 0 ? '무료' : won(r.fee)}</span>
          </div>
        ))}
      {st === 'noarea' && (
        <div className="lr">
          <div className="tx">
            <div className="t1">동네 고르면 값 표시</div>
            <div className="t2">값은 우리 구 표 기준</div>
          </div>
          <Btn kind="pri" sm onClick={() => open({ t: 'area' })}>고르기</Btn>
        </div>
      )}
      {(st === 'nodata' || st === 'norow') && (
        <div className="lr">
          <div className="tx">
            <div className="t1">{st === 'nodata' ? '우리 구 자료 없음' : '우리 구 표에 이 물건이 없음'}</div>
            <div className="t2">값을 추정하지 않음</div>
          </div>
        </div>
      )}
      {st === 'ok' || st === 'noarea' ? (
        <Out href={WASTE_URL}>
          <div className="tx"><div className="t1">신고 안내</div><div className="t2">분리배출 누리집 지역별 안내로 이동</div></div>
          <span className="go">›</span>
        </Out>
      ) : (
        <Out href={WASTE_URL}>
          <div className="tx"><div className="t1">구청 안내 확인</div><div className="t2">분리배출 누리집 지역별 안내로 이동</div></div>
          <span className="go">›</span>
        </Out>
      )}
    </div>
  )
}

function RoadBlock({ road, item, area, table, open }: { road: Road; item: Item; area: Area | null; table: FeeTable | null; open: Open }) {
  if (road.kind === 'large') return <LargeBlock item={item} area={area} table={table} open={open} />
  return (
    <div className="tl">
      <div className="rh">
        <TagOf kind={road.kind} />
        {road.title}
      </div>
      <Rows rows={road.rows} />
      {road.kind === 'free' && (
        <button type="button" className="lr" onClick={() => open({ t: 'free' })}>
          <div className="tx"><div className="t1">예약 방법</div></div>
          <span className="go">›</span>
        </button>
      )}
      {road.link && (
        <Out href={road.link.href}>
          <div className="tx"><div className="t1">{road.link.t1}</div><div className="t2">{road.link.t2}</div></div>
          <span className="go">›</span>
        </Out>
      )}
    </div>
  )
}

function ItemCard({ params }: { params: Record<string, string> }) {
  const item = itemOf(params.id)
  const [added, setAdded] = useState<{ spec: string; qty: number } | null>(null)
  useEffect(() => {
    if (item) touchRecent(item.id)
  }, [item?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!item)
    return (
      <Shell title="버리는 법">
        {() => <Empty title="찾는 물건 없음" action={<Btn kind="pri" sm to="/discard">찾기</Btn>} />}
      </Shell>
    )
  return (
    <Shell title={item.name} tag={item.id.startsWith('tbl:') ? '우리 구 표' : item.group}>
      {(open) => {
        const area = currentArea()
        const table = loadTable()
        const main = item.roads.filter((r) => !r.fallback)
        const fallback = item.roads.filter((r) => r.fallback)
        const big = primaryRoad(item) === 'large'
        const ls = largeState(area, table, item).st
        const sub = big ? (ls === 'ok' ? item.verdict.s : ls === 'noarea' ? '동네 고르면 값 표시' : '우리 구 값 자료 없음') : item.verdict.s
        const noteSrc = big ? (ls === 'noarea' ? '동네 없이 담으면 동네 고른 뒤 값이 채워짐' : ls === 'ok' ? null : '담으면 값 모르는 물건으로 셈') : null
        const road = primaryRoad(item)
        const add = () => open({ t: 'size', itemId: item.id.startsWith('tbl:') ? '' : item.id, name: item.name, road, names: itemNames(item), onAdded: setAdded })
        return (
          <>
            <Hero kicker={item.verdict.k} title={item.verdict.t} sub={sub} />
            {item.varies && (
              <Callout soft style={{ marginTop: 12 }}>
                <div className="row-in">
                  <div className="tx">구마다 다름<div className="t2">조례에 따라 달라지는 물건</div></div>
                  <a className="act" href={WASTE_URL} target="_blank" rel="noopener noreferrer">우리 구 안내</a>
                </div>
              </Callout>
            )}
            {added && (
              <>
                <div className="card" style={{ marginTop: 12 }}>
                  <div className="tx">
                    <div className="t1">버릴 목록에 담김</div>
                    <div className="t2">{[added.spec, `${added.qty}개`].filter(Boolean).join(' · ')}</div>
                  </div>
                  <span className="done"><Icon name="check" />담김</span>
                </div>
                <Btn kind="pri" block to="/discard/list"><span className="cta-t">목록 보기</span></Btn>
              </>
            )}
            {main.map((r, i) => (
              <div key={i} style={{ marginTop: i === 0 ? 12 : 10 }}>
                <RoadBlock road={r} item={item} area={area} table={table} open={open} />
              </div>
            ))}
            {fallback.length > 0 && <Sec t="무상 수거가 안 될 때" />}
            {fallback.map((r, i) => (
              <RoadBlock key={i} road={r} item={item} area={area} table={table} open={open} />
            ))}
            {big && ls === 'ok' && table && <Src>기준일 {table.asOf} · 관리기관 {table.org} · 공공데이터 표준데이터</Src>}
            {!added && (
              <div style={{ marginTop: 14 }}>
                <Btn kind="pri" block onClick={add}>
                  <span className="cta-t">버릴 목록에 담기</span>
                </Btn>
              </div>
            )}
            {noteSrc && <Src>{noteSrc}</Src>}
            <Src>{item.source}</Src>
          </>
        )
      }}
    </Shell>
  )
}

/* ---------- DS-NB 우리 동네 ---------- */

function Neighborhood() {
  return (
    <Shell seg="우리 동네">
      {(open) => {
        const area = currentArea()
        const stored = loadStoredArea()
        const home = homeArea()
        const moved = !!stored?.fromHome && !!home && areaKey(home) !== areaKey(stored)
        const day = dayLookup(area)
        const zones = day.status === 'ok' ? day.data.zones : []
        const zone = zones.length === 1 ? zones[0] : zones.find((z) => z.name === area?.zone)
        const needZone = zones.length > 1 && !zone
        const big = (
          <>
            <Sec t="큰 물건" />
            <div className="tl">
              <Link to="/discard/table" className="lr">
                <div className="tx"><div className="t1">우리 구 대형폐기물 표 보기</div></div>
                <span className="go">›</span>
              </Link>
              <Out href={WASTE_URL}>
                <div className="tx"><div className="t1">신고 안내</div></div>
                <span className="go">›</span>
              </Out>
              <button type="button" className="lr" onClick={() => open({ t: 'free' })}>
                <div className="tx"><div className="t1">무상 방문 수거</div></div>
                <span className="go">›</span>
              </button>
            </div>
          </>
        )
        if (!area)
          return (
            <>
              <Empty title="동네 없음" sub="동네 고르면 배출 요일과 시간 표시" action={<Btn kind="pri" onClick={() => open({ t: 'area' })}>동네 고르기</Btn>} />
              {big}
            </>
          )
        return (
          <>
            {moved && home && (
              <Callout style={{ marginBottom: 12 }}>
                <div className="row-in">
                  <div className="tx"><b>우리 집 주소가 바뀜</b><div className="t2">{areaLabel(home)}</div></div>
                  <Btn kind="pri" sm onClick={() => saveArea(home, true)}>새 동네로 바꾸기</Btn>
                </div>
              </Callout>
            )}
            <div className="tl">
              <div className="lr">
                <div className="tx">
                  <div className="t1">{areaLabel(area)}</div>
                  {(area.zone || needZone) && <div className="t2">{area.zone ? `관리구역 ${area.zone}` : '관리구역 미선택'}</div>}
                </div>
                <Act onClick={() => open({ t: 'area' })}>동네 바꾸기</Act>
              </div>
            </div>
            {needZone && (
              <Callout style={{ marginTop: 12 }}>
                <div className="row-in">
                  <div className="tx"><b>관리구역 고르기</b><div className="t2">구역마다 배출 요일이 다름</div></div>
                  <Btn kind="pri" sm onClick={() => open({ t: 'area', zone: true })}>고르기</Btn>
                </div>
              </Callout>
            )}
            {day.status === 'nodata' ? (
              <>
                <Sec t="배출 요일 · 시간" />
                <Empty title="우리 동네 배출 요일 자료 없음" sub="담당 부서에 확인" />
              </>
            ) : needZone ? (
              <>
                <Sec t="배출 요일 · 시간" />
                <Empty line title="관리구역 고르면 요일 표시" />
              </>
            ) : (
              <>
                <Sec t="배출 요일 · 시간" r={<span className="note" style={{ margin: 0 }}>기준일 {day.status === 'ok' ? day.data.asOf : ''}</span>} />
                <div className="tl">
                  {zone?.rows.map((r, i) => (
                    <div key={i} className="lr">
                      <div className="tx"><div className="t1">{r.label}</div></div>
                      <span className="v">{r.when}</span>
                    </div>
                  ))}
                  {day.status === 'ok' && day.data.dept && (
                    <div className="lr">
                      <div className="tx">
                        <div className="t1">담당 부서</div>
                        <div className="t2">{[day.data.dept, day.data.contact].filter(Boolean).join(' · ')}</div>
                      </div>
                      {day.data.contact && <a className="act" href={`tel:${day.data.contact.replace(/[^\d+]/g, '')}`}>전화</a>}
                    </div>
                  )}
                </div>
              </>
            )}
            {big}
            {day.status === 'ok' && !needZone && <Src>배출 요일 자료 기준일 {day.data.asOf} · 공공데이터 표준데이터</Src>}
          </>
        )
      }}
    </Shell>
  )
}

/* ---------- 우리 구 표 보기 ---------- */

function TableScreen() {
  return (
    <Shell title="우리 구 대형폐기물 표">
      {(open) => {
        const { area, lk, table } = snapshot()
        if (!area) return <Empty title="동네 없음" sub="동네 고르면 우리 구 표 표시" action={<Btn kind="pri" onClick={() => open({ t: 'area' })}>동네 고르기</Btn>} />
        if (lk.status === 'nodata' || !table)
          return (
            <>
              <Empty title="우리 구 자료 없음" sub="값을 추정하지 않음. 구청 안내 확인" action={<a className="btn pri" href={WASTE_URL} target="_blank" rel="noopener noreferrer">구청 안내 확인</a>} />
              <Src>{areaLabel(area)}</Src>
            </>
          )
        return (
          <>
            <div className="tl">
              {table.rows.map((r, i) => (
                <div key={i} className="lr">
                  <div className="tx">
                    <div className="t1">{r.name}</div>
                    {r.spec && <div className="t2">{r.spec}</div>}
                  </div>
                  <span className="v" style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{r.fee === 0 ? '무료' : won(r.fee)}</span>
                </div>
              ))}
            </div>
            <Src>기준일 {table.asOf} · 관리기관 {table.org} · 공공데이터 표준데이터</Src>
          </>
        )
      }}
    </Shell>
  )
}

/* ---------- DS-LS 버릴 목록 ---------- */

const SPEC_LABEL: Partial<Record<RoadKind, string>> = { free: '무상 방문 수거', box: '전용 수거함', rec: '재활용', bag: '종량제 봉투', other: '조례 기준' }

function Swipe({ onRemove, onOpen, children }: { onRemove: () => void; onOpen: () => void; children: ReactNode }) {
  const [shown, setShown] = useState(false)
  const x0 = useRef<number | null>(null)
  const moved = useRef(false)
  return (
    <div
      className={`swp${shown ? ' open' : ''}`}
      onPointerDown={(e) => ((x0.current = e.clientX), (moved.current = false))}
      onPointerUp={(e) => {
        if (x0.current === null) return
        const dx = e.clientX - x0.current
        x0.current = null
        if (dx < -40) (setShown(true), (moved.current = true))
        else if (dx > 40) (setShown(false), (moved.current = true))
      }}
      onClick={(e) => {
        if (moved.current) return
        if ((e.target as HTMLElement).closest('button,a')) return
        if (shown) setShown(false)
        else onOpen()
      }}
    >
      <button type="button" className="rm" onClick={onRemove}>빼기</button>
      {children}
    </div>
  )
}

function LineRow({ l, v, area, open }: { l: Line; v: LineValue; area: Area | null; open: Open }) {
  const fin = isFinished(l)
  const prev = changedFrom(l, v, area)
  const names = lineNames(l)
  const spec =
    v.kind === 'amount' ? [v.spec, `${l.qty}개`] : v.kind === 'unknown' ? [l.spec || (l.road === 'large' ? '규격 모름' : ''), `${l.qty}개`] : [SPEC_LABEL[l.road] ?? '', `${l.qty}개`]
  const toggle = (a: ActKey) => {
    if (a === 'reserve' && !l.done.reserve) return open({ t: 'free', line: l })
    updateLine(l.id, (x) => ({ ...x, done: { ...x.done, [a]: !x.done[a] }, seen: a === 'report' && v.kind === 'amount' && area ? { area: areaKey(area), fee: v.each } : x.seen }))
  }
  return (
    <Swipe onRemove={() => saveLines(loadLines().filter((x) => x.id !== l.id))} onOpen={() => navigate(`/discard/item/${encodeURIComponent(l.itemId || `tbl:${l.name}`)}`)}>
      <div className={`lsr${fin ? ' fin' : ''}`}>
        <div className="top">
          <div className="nm">{l.name}</div>
          <div className="val">
            {v.kind === 'free' && '무료'}
            {v.kind === 'tag' && <span className="tag">{v.tag}</span>}
            {v.kind === 'amount' && (v.total === 0 ? '무료' : won(v.total))}
            {v.kind === 'unknown' && <span className="tag">값 모름</span>}
            {prev !== null && v.kind === 'amount' && <small>이전 {won(prev * l.qty)}</small>}
          </div>
        </div>
        <div className="bot">
          <span className="spec">
            {spec.filter(Boolean).join(' · ')}
            {prev !== null && <span className="tag pt" style={{ marginLeft: 6 }}>값 바뀜</span>}
          </span>
          <span className="acts">
            {v.kind === 'unknown' && v.reason === 'nospec' && <Act q onClick={() => open({ t: 'size', itemId: l.itemId, name: l.name, road: l.road, names, line: l })}>규격 고르기</Act>}
            {actsFor(l.road).map((a) =>
              l.done[a] ? (
                <button key={a} type="button" className="done" onClick={() => toggle(a)}><Icon name="check" />{ACT_LABEL[a]}</button>
              ) : (
                <Act key={a} onClick={() => toggle(a)}>{ACT_LABEL[a]}</Act>
              ),
            )}
          </span>
        </div>
      </div>
    </Swipe>
  )
}

function DueNote({ open }: { open: Open }) {
  const due = currentDue()
  if (!due) return null
  const d = dueDays(due, todayStr())
  const follow = loadDue().follow
  return (
    <Callout soft style={{ marginBottom: 12 }}>
      <div className="row-in">
        <div className="tx">{d > 0 ? `이사 전까지 D-${d}` : d === 0 ? '이사 전까지 오늘' : `기한 ${-d}일 지남`}<div className="t2">{follow ? '우리 집 이사일 기준' : '직접 정한 기한'}</div></div>
        <Act onClick={() => open({ t: 'due' })}>기한 바꾸기</Act>
      </div>
    </Callout>
  )
}

function SumHero({ sum, done, text }: { sum: Summary; done: boolean; text: string }) {
  const [copied, setCopied] = useState(false)
  if (done)
    return (
      <div className="hero compact">
        <div className="k">처리 완료</div>
        <div className="t">모두 처리함</div>
        <div className="s">신고와 내놓음 끝 · 물건 {sum.count}개</div>
      </div>
    )
  return (
    <div className="hero compact split">
      <div>
        <div className="k">예상 합계 · 스티커 값만</div>
        <div className="t">{sumText(sum)}</div>
        <div className="s">운반비 별도{sum.free > 0 ? ` · 무료 ${sum.free}개` : ''} · 물건 {sum.count}개</div>
      </div>
      <button
        type="button"
        className="btn sm"
        onClick={() =>
          navigator.clipboard
            ?.writeText(text)
            .then(() => (setCopied(true), window.setTimeout(() => setCopied(false), 1800)))
            .catch(() => {})
        }
      >
        {copied ? '복사함' : '목록 글로 복사'}
      </button>
    </div>
  )
}

function ListScreen() {
  return (
    <Shell seg="버릴 목록">
      {(open) => {
        const { area, lk, lines, vals, sum, due, table } = snapshot()
        // 처음 값이 정해진 줄에 본 값을 적어 둔다 (표가 바뀌면 「값 바뀜」으로 알려 주려고)
        useSeen(lines, vals, area)
        if (lines.length === 0) return <Empty title="버릴 물건 없음" sub="찾기에서 물건을 담으면 합계 표시" action={<Btn kind="pri" sm to="/discard">찾기</Btn>} />
        const allDone = lines.every(isFinished)
        const changed = lines.filter((l, i) => changedFrom(l, vals[i], area) !== null).length
        const noArea = vals.some((v) => v.kind === 'unknown' && v.reason === 'noarea')
        const noData = vals.some((v) => v.kind === 'unknown' && v.reason === 'nodata')
        const noSpec = vals.some((v) => v.kind === 'unknown' && v.reason === 'nospec')
        const text = listText(lines, vals, sum, lk.status === 'ok' ? lk.data.asOf : undefined)
        const groups: [string, (l: Line) => boolean][] = [
          ['무료 수거', (l) => l.road === 'free'],
          ['대형폐기물', (l) => l.road === 'large'],
          ['그 밖', (l) => l.road !== 'free' && l.road !== 'large'],
        ]
        return (
          <>
            <DueNote open={open} />
            {changed > 0 && (
              <Callout style={{ marginBottom: 12 }}>
                <b>표가 바뀌어 값이 달라진 줄 {changed}개</b>
                <div className="t2">열 때마다 지금 표로 다시 계산</div>
              </Callout>
            )}
            <SumHero sum={sum} done={allDone} text={text} />
            {sum.unknown > 0 && !allDone && (
              <Callout style={{ marginTop: 12 }}>
                <div className="row-in">
                  <div className="tx">
                    <b>값 모르는 물건 {sum.unknown}개 제외</b>
                    <div className="t2">{noArea ? '동네 고르면 값 채움' : noSpec && !noData ? '줄에서 규격을 고르면 값 채움' : '우리 구 자료 없음, 구청 안내 확인'}</div>
                  </div>
                  {noArea && <Btn kind="pri" sm onClick={() => open({ t: 'area' })}>동네 고르기</Btn>}
                </div>
              </Callout>
            )}
            {groups.map(([label, test]) => {
              const idx = lines.map((_, i) => i).filter((i) => test(lines[i]))
              if (idx.length === 0) return null
              return (
                <div key={label}>
                  <div className="grp">
                    {label} <i>{idx.reduce((n, i) => n + lines[i].qty, 0)}개</i>
                  </div>
                  <div className="tl">{idx.map((i) => <LineRow key={lines[i].id} l={lines[i]} v={vals[i]} area={area} open={open} />)}</div>
                </div>
              )
            })}
            {!allDone && <Src>줄을 밀어서 빼기</Src>}
            {!due && (
              <div style={{ marginTop: 14 }}>
                <Act q onClick={() => open({ t: 'due' })}>이사 전 기한 넣기</Act>
              </div>
            )}
            {table && null}
          </>
        )
      }}
    </Shell>
  )
}

function useSeen(lines: Line[], vals: LineValue[], area: Area | null) {
  useEffect(() => {
    if (!area) return
    const key = areaKey(area)
    const stamp = lines.map((l, i) => ({ l, v: vals[i] })).filter(({ l, v }) => v.kind === 'amount' && (!l.seen || l.seen.area !== key))
    if (stamp.length === 0) return
    saveLines(
      loadLines().map((l) => {
        const hit = stamp.find((s) => s.l.id === l.id)
        return hit && hit.v.kind === 'amount' ? { ...l, seen: { area: key, fee: hit.v.each } } : l
      }),
    )
  })
}

export { Find, ItemCard, Neighborhood, ListScreen, TableScreen }
