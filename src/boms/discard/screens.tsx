// 버리기 화면: DS-FD 찾기 · DS-CD 버리는 법 카드 · DS-NB 우리 동네 · DS-LS 버릴 목록 (+ 우리 구 표 보기). 시안 lab/app-ideas/bom-screens/discard
import { cut, enc } from '../../lib/text'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, navigate } from '../../router'
import { Act, Btn, Empty, Hero, Icon, Opts, Pills, Search, Src } from '../../ui'
import { BomFrame } from '../shared'
import { todayStr } from '../../lib/services'
import { useStoreVersion } from '../../lib/store'
import { areaKey, dayLookup, hasDayTables, hasFeeTables, largeUrl, regionUrl, rowsFor, sidoShort, type Area, type FeeRow, type FeeTable } from './adapter'
import { GROUPS, ITEMS, MAP_URL, ROAD_ORDER, ROAD_TAG, dicSearch, itemById, ownItem, primaryRoad, tableItem, type Group, type Item, type Road, type RoadKind } from './data'
import { MARK_LABEL, NAME_MAX, actsFor, areaLabel, changedFrom, dueDays, dueText, exactHit, isFinished, isUnsure, itemNames, leftText, lineNames, listText, matchedAlias, restoreLines, searchItems, searchTable, won, type ActKey, type Line, type LineValue, type Summary } from './logic'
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
const loadTable = () => snapshot().table
/** `tbl:이름` 은 우리 구 표에 있으면 대형폐기물 카드, 없으면 직접 적은 물건 */
function itemOf(id: string): Item | null {
  if (!id.startsWith('tbl:')) return itemById(id) ?? null
  const name = id.slice(4).trim()
  if (!name) return null
  const table = loadTable()
  return table && rowsFor(table, [name]).length > 0 ? tableItem(name) : ownItem(name)
}
const itemTo = (id: string) => `/discard/item/${enc(id)}`

/** 대형폐기물 안내 줄: 공식 쪽을 아는 구는 그리로 바로, 모르면 누리집 지역별 안내로 보낸다 */
const LargeRow = ({ area, sub }: { area: Area | null; sub: string }) => {
  const url = largeUrl(area)
  if (!area || !url) return <RegionRow area={area} sub={sub} />
  return (
    <Out href={url}>
      <div className="tx">
        <div className="t1">{area.sigungu} 대형폐기물 안내</div>
        <div className="t2">{sub}. {area.sigungu} 공식 안내로 이동</div>
      </div>
      <span className="go">›</span>
    </Out>
  )
}

/** 누리집 지역별 안내 줄: 배출 요일처럼 대형폐기물 말고도 볼 때, 공식 쪽을 모를 때 */
const RegionRow = ({ area, sub }: { area: Area | null; sub: string }) => (
  <Out href={regionUrl(area)}>
    <div className="tx">
      <div className="t1">{area ? `${area.sigungu} 안내 찾기` : '우리 구 안내 찾기'}</div>
      <div className="t2">{sub}. 분리배출 누리집 지역별 안내로 이동</div>
    </div>
    <span className="go">›</span>
  </Out>
)

/* ---------- DS-FD 찾기 ---------- */

/** 되돌아왔을 때 찾던 말과 묶음이 남도록 기록 칸에 적어 둔다 (주소로 바로 들어온 ?q= 와도 구분) */
interface FindState {
  dsQ?: string
  dsG?: Group | null
}
const findState = () => (window.history.state ?? {}) as FindState

const ALL = '전체'

function Find() {
  const [q, setQ] = useState(() => findState().dsQ ?? new URLSearchParams(window.location.search).get('q') ?? '')
  const [group, setGroup] = useState<Group | null>(() => findState().dsG ?? null)
  useEffect(() => {
    // 다른 봄에서 ?q= 로 들어와 하나만 걸리면 바로 그 물건으로
    if (!q || findState().dsQ !== undefined) return
    const hit = searchItems(q)
    if (hit.length === 1) navigate(itemTo(hit[0].id), true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const keep = (dsQ: string, dsG: Group | null) => {
    setQ(dsQ)
    setGroup(dsG)
    try {
      window.history.replaceState({ ...window.history.state, dsQ, dsG }, '', window.location.pathname)
    } catch {
      /* 기록 칸을 못 쓰면 되돌아왔을 때 처음 화면 */
    }
  }
  return (
    <Shell seg="찾기">
      {(open) => {
        const table = loadTable()
        const hits = searchItems(q)
        const tbl = searchTable(q, table)
        const word = cut(q.trim(), NAME_MAX)
        const recent = loadRecent().map(itemOf).filter((i): i is Item => !!i && i.roads.length > 0)
        const addOwn = () => open({ t: 'size', itemId: '', name: word, road: 'other', names: [word] })
        const held = loadLines().filter((l) => l.itemId === '' && l.name === word)
        if (!word)
          return (
            <>
              <Search placeholder="예: 소파, 건전지, 우산" value={q} onChange={(v) => keep(v, group)} />
              {!currentArea() && hasFeeTables() && (
                <Callout style={{ marginBottom: 14 }}>
                  <div className="row-in">
                    <div className="tx"><b>동네 고르기</b><div className="t2">동네 고르면 우리 구 값 표시</div></div>
                    <Btn kind="pri" sm onClick={() => open({ t: 'area' })}>고르기</Btn>
                  </div>
                </Callout>
              )}
              <Opts items={[{ id: ALL, label: ALL }, ...GROUPS.map((g) => ({ id: g, label: g }))]} on={group ?? ALL} onPick={(g) => keep(q, !g || g === ALL ? null : g)} />
              {!group && recent.length > 0 && (
                <>
                  <Sec t="최근 본 것" />
                  <div className="chiprow ds-recent">
                    {recent.map((i) => <Link key={i.id} to={itemTo(i.id)} className="pill">{i.name}</Link>)}
                  </div>
                </>
              )}
              {GROUPS.filter((g) => !group || g === group).map((g) => {
                const list = ITEMS.filter((i) => i.group === g)
                return (
                  <section key={g}>
                    <Sec t={g} r={<span className="note" style={{ margin: 0 }}>{list.length}개</span>} />
                    <div className="ds-grid">{list.map((i) => <Cell key={i.id} item={i} />)}</div>
                  </section>
                )
              })}
            </>
          )
        const any = hits.length + tbl.length > 0
        return (
          <>
            <Search placeholder="예: 소파, 건전지, 우산" value={q} onChange={(v) => keep(v, group)} />
            {any && (
              <>
                <div className="hint"><span>결과 {hits.length + tbl.length}개</span></div>
                {hits.map((i) => <ResCard key={i.id} item={i} sub={matchedAlias(q, i) ?? undefined} />)}
                {tbl.map((n) => <ResCard key={`t:${n}`} item={tableItem(n)} sub="우리 구 표에만 있는 이름" />)}
              </>
            )}
            {!(any && exactHit(q)) && (
              <>
                {any ? (
                  <Sec t="찾는 물건이 아닐 때" />
                ) : (
                  <Empty title={<span className="ds-wrap">「{word}」 안내 없음</span>} sub="누리집 품목사전에서 찾거나 목록에 바로 담기" />
                )}
                <div className="tl" style={{ marginTop: any ? 0 : 12 }}>
                  <Out href={dicSearch(word)}>
                    <div className="tx"><div className="t1">누리집에서 찾기</div><div className="t2 ds-wrap">분리배출 누리집 품목사전 「{word}」 검색으로 이동</div></div>
                    <span className="go">›</span>
                  </Out>
                  {held.length > 0 ? (
                    <Link to="/discard/list" className="lr">
                      <div className="tx"><div className="t1">버릴 목록에 담김</div><div className="t2 ds-wrap">{word} {held.reduce((n, l) => n + l.qty, 0)}개</div></div>
                      <span className="go">›</span>
                    </Link>
                  ) : (
                    <button type="button" className="lr" onClick={addOwn}>
                      <div className="tx"><div className="t1">이 이름으로 목록에 담기</div><div className="t2 ds-wrap">{word}</div></div>
                      <span className="go">›</span>
                    </button>
                  )}
                  {table && (
                    <Link to="/discard/table" className="lr">
                      <div className="tx"><div className="t1">우리 구 대형폐기물 표 보기</div></div>
                      <span className="go">›</span>
                    </Link>
                  )}
                </div>
              </>
            )}
          </>
        )
      }}
    </Shell>
  )
}

/** 첫 화면 품목 칸: 이름 + 맨 앞 길 */
function Cell({ item }: { item: Item }) {
  const k = primaryRoad(item)
  return (
    <Link to={itemTo(item.id)} className="ds-cell">
      <b>{item.name}</b>
      <TagOf kind={k} />
    </Link>
  )
}

function ResCard({ item, sub }: { item: Item; sub?: string }) {
  return (
    <Link to={itemTo(item.id)} className="card">
      <div className="tx">
        <div className="t1">{item.name}</div>
        <div className="t2">{sub ? `${sub} · ${item.verdict.t}` : item.verdict.t}</div>
        <div className="tags">{kindsOf(item).map((k) => <TagOf key={k} kind={k} />)}</div>
      </div>
      <span className="go">›</span>
    </Link>
  )
}

/* ---------- DS-CD 버리는 법 카드 ---------- */

type LargeState = 'ok' | 'noarea' | 'nodata' | 'norow'
function largeState(area: Area | null, table: FeeTable | null, item: Item): { st: LargeState; rows: FeeRow[] } {
  if (!area && hasFeeTables()) return { st: 'noarea', rows: [] }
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
        <TagOf kind="large" />{st === 'ok' || st === 'noarea' ? '우리 구 값' : '대형폐기물'}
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
      <LargeRow area={area} sub={st === 'ok' ? '신고 방법' : '수수료와 신고 방법'} />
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
  useEffect(() => {
    if (item && item.roads.length > 0) touchRecent(item.id)
  }, [item?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!item)
    return (
      <Shell title="버리는 법">
        {() => <Empty title="찾는 물건 없음" action={<Btn kind="pri" sm to="/discard">찾기</Btn>} />}
      </Shell>
    )
  const own = item.roads.length === 0
  const title = own ? '버리는 법' : item.name.length > 9 ? `${item.name.slice(0, 9)}…` : item.name
  return (
    <Shell title={title} tag={own ? undefined : item.id.startsWith('tbl:') ? '우리 구 표' : item.group}>
      {(open) => {
        const area = currentArea()
        const table = loadTable()
        const main = item.roads.filter((r) => !r.fallback)
        const fallback = item.roads.filter((r) => r.fallback)
        const road = primaryRoad(item)
        const ls = largeState(area, table, item).st
        const priced = item.roads.some((r) => r.kind === 'large') && ls === 'ok' && table
        const itemId = item.id.startsWith('tbl:') ? '' : item.id
        const held = loadLines().filter((l) => (itemId ? l.itemId === itemId : l.itemId === '' && l.name === item.name))
        const near = own ? searchItems(item.name) : []
        const add = () => open({ t: 'size', itemId, name: item.name, road, names: itemNames(item) })
        return (
          <>
            <Hero kicker={item.verdict.k} title={<span className="ds-wrap">{item.verdict.t}</span>} sub={item.verdict.s} />
            {item.varies && (
              <Callout soft style={{ marginTop: 12 }}>
                <div className="row-in">
                  <div className="tx">구마다 다름<div className="t2">조례에 따라 달라지는 물건</div></div>
                  <a className="act" href={regionUrl(area)} target="_blank" rel="noopener noreferrer">우리 구 안내</a>
                </div>
              </Callout>
            )}
            {own && (
              <div className="tl" style={{ marginTop: 12 }}>
                <Out href={dicSearch(item.name)}>
                  <div className="tx"><div className="t1">누리집에서 찾기</div><div className="t2">분리배출 누리집 품목사전에서 이 이름 검색</div></div>
                  <span className="go">›</span>
                </Out>
                <LargeRow area={area} sub="수수료와 신고 방법" />
              </div>
            )}
            {near.length > 0 && (
              <>
                <Sec t="비슷한 물건" />
                {near.slice(0, 3).map((i) => <ResCard key={i.id} item={i} />)}
              </>
            )}
            {main.map((r, i) => (
              <div key={i} style={{ marginTop: i === 0 ? 12 : 10 }}>
                <RoadBlock road={r} item={item} area={area} table={table} open={open} />
              </div>
            ))}
            {fallback.length > 0 && <Sec t={item.fallbackTitle ?? '무상 수거가 안 될 때'} />}
            {fallback.map((r, i) => (
              <RoadBlock key={i} road={r} item={item} area={area} table={table} open={open} />
            ))}
            <div className="ds-add">
              {held.length > 0 && (
                <Link to="/discard/list" className="card">
                  <span className="ds-ok"><Icon name="check" /></span>
                  <div className="tx">
                    <div className="t1">버릴 목록에 {held.reduce((n, l) => n + l.qty, 0)}개 담김</div>
                    <div className="t2">목록 보기</div>
                  </div>
                  <span className="go">›</span>
                </Link>
              )}
              <Btn kind={held.length > 0 ? undefined : 'pri'} block onClick={add}>{held.length > 0 ? '더 담기' : '버릴 목록에 담기'}</Btn>
            </div>
            {priced && <Src>기준일 {table.asOf} · 관리기관 {table.org} · 공공데이터 표준데이터</Src>}
            {item.source && <Src>{item.source}</Src>}
            {item.src && (
              <a className="ds-srclink" href={item.src.href} target="_blank" rel="noopener noreferrer">품목사전 「{item.src.label}」 열기 · {item.src.at} 확인</a>
            )}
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
            <Sec t="버리는 곳 · 신고" />
            <div className="tl">
              {largeUrl(area) ? (
                <>
                  <LargeRow area={area} sub="수수료와 신고 방법" />
                  {day.status !== 'ok' && <RegionRow area={area} sub="배출 요일과 분리배출" />}
                </>
              ) : (
                <RegionRow area={area} sub={day.status === 'ok' ? '대형폐기물 신고 방법' : '배출 요일, 대형폐기물 수수료와 신고 방법'} />
              )}
              {loadTable() && (
                <Link to="/discard/table" className="lr">
                  <div className="tx"><div className="t1">우리 구 대형폐기물 표 보기</div></div>
                  <span className="go">›</span>
                </Link>
              )}
              <Out href={MAP_URL}>
                <div className="tx"><div className="t1">가까운 수거함 찾기</div><div className="t2">건전지 · 형광등 · 소형 전자제품 · 헌 옷. 분리배출 누리집 지도로 이동</div></div>
                <span className="go">›</span>
              </Out>
              <button type="button" className="lr" onClick={() => open({ t: 'free' })}>
                <div className="tx"><div className="t1">폐가전 무상 방문 수거</div><div className="t2">대형 가전 1대부터 무료</div></div>
                <span className="go">›</span>
              </button>
            </div>
          </>
        )
        if (!area)
          return (
            <>
              <Empty title="동네 없음" sub={hasDayTables() ? '동네 고르면 배출 요일과 시간 표시' : '동네 고르면 그 지역 안내로 바로 연결'} action={<Btn kind="pri" onClick={() => open({ t: 'area' })}>동네 고르기</Btn>} />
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
            {day.status === 'nodata' ? null : needZone ? (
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
        if (!area) return <Empty title="동네 없음" sub={hasFeeTables() ? '동네 고르면 우리 구 표 표시' : '동네 고르면 그 지역 안내로 바로 연결'} action={<Btn kind="pri" onClick={() => open({ t: 'area' })}>동네 고르기</Btn>} />
        if (lk.status === 'nodata' || !table)
          return (
            <>
              <Empty title={`${areaLabel(area)} 수수료 표 연결 전`} sub={largeUrl(area) ? '공식 안내에서 수수료와 신고 방법 확인' : '분리배출 누리집에서 수수료와 신고 방법 확인'} action={<a className="btn pri" href={largeUrl(area) ?? regionUrl(area)} target="_blank" rel="noopener noreferrer">{area.sigungu} {largeUrl(area) ? '대형폐기물 안내' : '안내 찾기'}</a>} />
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

function Swipe({ onRemove, label, children }: { onRemove: () => void; label: string; children: ReactNode }) {
  const [shown, setShown] = useState(false)
  const x0 = useRef<number | null>(null)
  return (
    <div
      className={`swp${shown ? ' open' : ''}`}
      onPointerDown={(e) => (x0.current = e.clientX)}
      onPointerUp={(e) => {
        if (x0.current === null) return
        const dx = e.clientX - x0.current
        x0.current = null
        if (dx < -40) setShown(true)
        else if (dx > 40) setShown(false)
      }}
    >
      <button type="button" className="rm" aria-label={label} onClick={onRemove}>빼기</button>
      {children}
    </div>
  )
}

function LineRow({ l, v, area, open, onRemove }: { l: Line; v: LineValue; area: Area | null; open: Open; onRemove: () => void }) {
  const fin = isFinished(l)
  const prev = changedFrom(l, v, area)
  const spec = [v.kind === 'amount' ? v.spec : l.spec || (isUnsure(l) ? '버리는 길 확인 전' : (SPEC_LABEL[l.road] ?? '')), `${l.qty}개`]
  const noSpec = v.kind === 'unknown' && v.reason === 'nospec'
  const toggle = (a: ActKey) => {
    if (a === 'reserve' && !l.done.reserve) return open({ t: 'free', line: l })
    updateLine(l.id, (x) => ({ ...x, done: { ...x.done, [a]: !x.done[a] }, seen: a === 'report' && v.kind === 'amount' && area ? { area: areaKey(area), fee: v.each } : x.seen }))
  }
  return (
    <Swipe onRemove={onRemove} label={`${l.name} 빼기`}>
      <div className={`lsr${fin ? ' fin' : ''}`}>
        <div className="top">
          <Link to={itemTo(l.itemId || `tbl:${l.name}`)} className="nm">{l.name}</Link>
          <div className="val">
            {v.kind === 'free' && '무료'}
            {v.kind === 'amount' && (v.total === 0 ? '무료' : won(v.total))}
            {prev !== null && v.kind === 'amount' && <small>이전 {won(prev * l.qty)}</small>}
          </div>
        </div>
        <div className="spec">
          {spec.filter(Boolean).join(' · ')}
          {prev !== null && <span className="tag pt" style={{ marginLeft: 6 }}>값 바뀜</span>}
        </div>
        <div className="bot">
          <button type="button" className="act q" aria-label={`${l.name} ${noSpec ? '규격 고르기' : '고치기'}`} onClick={() => open({ t: 'size', itemId: l.itemId, name: l.name, road: l.road, names: lineNames(l), line: l, onRemove })}>
            {noSpec ? '규격 고르기' : '고치기'}
          </button>
          <span className="acts">
            {actsFor(l.road).map((a) => (
              <button key={a} type="button" className={l.done[a] ? 'done' : 'act'} aria-pressed={!!l.done[a]} aria-label={`${l.name} ${MARK_LABEL[a]}`} onClick={() => toggle(a)}>
                {l.done[a] && <Icon name="check" />}
                {MARK_LABEL[a]}
              </button>
            ))}
          </span>
        </div>
      </div>
    </Swipe>
  )
}

function DueNote({ open }: { open: Open }) {
  const due = currentDue()
  if (!due) return null
  const follow = loadDue().follow
  const [, m, d] = due.split('-').map(Number)
  return (
    <Callout soft style={{ marginBottom: 12 }}>
      <div className="row-in">
        <div className="tx">{dueText(dueDays(due, todayStr()), follow)}<div className="t2">{m}월 {d}일 · {follow ? '우리 집 이사일' : '직접 정한 기한'}</div></div>
        <Act onClick={() => open({ t: 'due' })}>기한 바꾸기</Act>
      </div>
    </Callout>
  )
}

/** 글로 복사. 클립보드가 막힌 브라우저에서는 옛 방식으로 한 번 더, 그래도 안 되면 안 됐다고 알린다 */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const t = document.createElement('textarea')
    t.value = text
    t.style.cssText = 'position:fixed;opacity:0'
    document.body.append(t)
    t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  }
}

function SumHero({ sum, lines, text }: { sum: Summary; lines: Line[]; text: string }) {
  const [said, setSaid] = useState('')
  const left = lines.filter((l) => !isFinished(l))
  const all = left.length === 0
  const k = all ? '처리 완료' : sum.hasTotal ? '예상 합계 · 스티커 값만' : '버릴 목록'
  const t = all ? '모두 끝' : sum.hasTotal ? won(sum.total) : `${lines.length}가지 중 ${lines.length - left.length}가지 끝`
  const s = all ? `물건 ${sum.count}개` : sum.hasTotal ? `운반비 별도${sum.free > 0 ? ` · 무료 ${sum.free}개` : ''} · 물건 ${sum.count}개` : `남은 일 ${leftText(lines)}`
  const copy = async () => {
    setSaid((await copyText(text)) ? '복사함' : '복사 안 됨')
    window.setTimeout(() => setSaid(''), 1800)
  }
  return (
    <div className="hero compact split">
      <div className="tx">
        <div className="k">{k}</div>
        <div className="t">{t}</div>
        <div className="s">{s}</div>
      </div>
      <button type="button" className="btn sm" onClick={copy}><span aria-live="polite">{said || '글로 복사'}</span></button>
    </div>
  )
}

type Gone = { at: number; line: Line }[]

function ListScreen() {
  const [gone, setGone] = useState<Gone>([])
  useEffect(() => {
    if (gone.length === 0) return
    const t = window.setTimeout(() => setGone([]), 7000)
    return () => window.clearTimeout(t)
  }, [gone])
  const drop = (test: (l: Line) => boolean) => {
    const all = loadLines()
    setGone(all.flatMap((line, at) => (test(line) ? [{ at, line }] : [])))
    saveLines(all.filter((l) => !test(l)))
  }
  const undo = gone.length > 0 && (
    <div className="ds-undo" role="status">
      <span className="ds-wrap">{gone.length === 1 ? gone[0].line.name : `물건 ${gone.length}가지`} 뺌</span>
      <button type="button" onClick={() => (saveLines(restoreLines(loadLines(), gone)), setGone([]))}>되돌리기</button>
    </div>
  )
  return (
    <Shell seg="버릴 목록">
      {(open) => {
        const { area, lk, lines, vals, sum, due } = snapshot()
        // 처음 값이 정해진 줄에 본 값을 적어 둔다 (표가 바뀌면 「값 바뀜」으로 알려 주려고)
        useSeen(lines, vals, area)
        if (lines.length === 0)
          return (
            <>
              <Empty title="버릴 물건 없음" sub="물건을 담으면 신고와 내놓은 것을 여기서 표시" action={<Btn kind="pri" to="/discard">물건 찾기</Btn>} />
              {undo}
            </>
          )
        const fin = lines.filter(isFinished).length
        const allDone = fin === lines.length
        const changed = lines.filter((l, i) => changedFrom(l, vals[i], area) !== null).length
        const has = (r: string) => vals.some((v) => v.kind === 'unknown' && v.reason === r)
        const askArea = has('noarea') && hasFeeTables()
        const text = listText(lines, vals, sum, lk.status === 'ok' ? lk.data.asOf : undefined)
        const groups: [string, (l: Line) => boolean][] = [
          ['무료 수거', (l) => l.road === 'free'],
          ['대형폐기물', (l) => l.road === 'large'],
          ['그 밖', (l) => l.road !== 'free' && l.road !== 'large'],
        ]
        return (
          <>
            {!allDone && <DueNote open={open} />}
            {changed > 0 && (
              <Callout style={{ marginBottom: 12 }}>
                <div className="tx">
                  <b>표가 바뀌어 값이 달라진 물건 {changed}가지</b>
                  <div className="t2">열 때마다 지금 표로 다시 계산</div>
                </div>
              </Callout>
            )}
            <SumHero sum={sum} lines={lines} text={text} />
            {!allDone && (askArea || (sum.hasTotal && sum.unknown > 0) || has('nospec')) && (
              <Callout style={{ marginTop: 12 }}>
                <div className="row-in">
                  <div className="tx">
                    <b>합계에서 빠진 물건 {sum.unknown}개</b>
                    <div className="t2">{askArea ? '동네 고르면 값 채움' : has('nospec') ? '규격을 고르면 값 채움' : '우리 구 표에 없는 물건'}</div>
                  </div>
                  {askArea && <Btn kind="pri" sm onClick={() => open({ t: 'area' })}>동네 고르기</Btn>}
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
                  <div className="tl">
                    {idx.map((i) => <LineRow key={lines[i].id} l={lines[i]} v={vals[i]} area={area} open={open} onRemove={() => drop((x) => x.id === lines[i].id)} />)}
                  </div>
                  {label === '대형폐기물' && !allDone && (
                    <div className="tl" style={{ marginTop: 8 }}>
                      <LargeRow area={area} sub={has('nodata') || has('noarea') ? '수수료와 신고 방법' : '신고 방법'} />
                    </div>
                  )}
                </div>
              )
            })}
            <div className="ds-end">
              <Btn sm to="/discard">물건 더 담기</Btn>
              {!due && !allDone && <Btn sm onClick={() => open({ t: 'due' })}>기한 넣기</Btn>}
              {fin > 0 && <Btn sm onClick={() => drop(isFinished)}>끝난 물건 빼기</Btn>}
            </div>
            {undo}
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
