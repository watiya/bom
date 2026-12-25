// MN 메인: 오늘 챙길 일 → 숨기기 제안 → 봄 블록 격자 → 꺼 둔 봄 줄. 시안 main/MN.html (BOM-IA 3-1)
import { useCallback, useEffect, useState } from 'react'
import { Link } from '../router'
import { Act, Block, Dot, Grid, Header, Screen, Sheet, Tab, TodayList, TodayRow } from '../ui'
import { SERVICES, daysBetween, enable, disable, hidden, keepAsIs, suggestHide, tabIds, todayStr, visible, type ServiceId } from '../lib/services'
import { getServices, resetCache, setServices, useHome, useServices } from '../lib/store'
import { undoOf } from '../lib/backup'
import { isEmptyHome } from '../lib/home'
import { TODAY_LIMIT, collectToday, groupToday, whenLabel } from '../lib/today'
import { BOMS, bomList } from '../boms/registry'
import { fixture } from '../boms/fixture'
import type { TodayItem } from '../boms/types'

type DoneFn = (i: TodayItem) => void
const Row = ({ i, done }: { i: TodayItem; done: DoneFn }) => <TodayRow bom={i.bom} title={i.title} when={whenLabel(i)} late={i.due < 0} onDone={i.onDone && (() => done(i))} to={i.to} />

const TOAST_MS = 6000
/** 「했음」 뒤 잠깐 뜨는 되돌리기. 누르는 순간 줄이 사라지고 아래 줄이 올라와서 잘못 누르기 쉽다 */
function Undo({ title, onUndo, onEnd }: { title: string; onUndo: () => void; onEnd: () => void }) {
  useEffect(() => {
    const t = setTimeout(onEnd, TOAST_MS)
    return () => clearTimeout(t)
  }, [onEnd])
  return (
    <div className="toast" role="status">
      <span>{title} 했음</span>
      <button type="button" onClick={onUndo}>
        되돌리기
      </button>
    </div>
  )
}

function ModBlock({ id }: { id: ServiceId }) {
  const m = BOMS[id]
  return <m.Block first={!m.used()} />
}

function TodaySection({ rows, onAll, done }: { rows: TodayItem[]; onAll: () => void; done: DoneFn }) {
  return (
    <section className="today" aria-label="오늘 챙길 일">
      <div className="today-h">
        <h2>오늘 챙길 일</h2>
        {rows.length > TODAY_LIMIT && (
          <button type="button" onClick={onAll}>
            모두 보기 {rows.length} ›
          </button>
        )}
      </div>
      {rows.length === 0 ? <TodayList none="오늘 챙길 일 없음" /> : <TodayList>{rows.slice(0, TODAY_LIMIT).map((i) => <Row key={`${i.bom}:${i.key}`} i={i} done={done} />)}</TodayList>}
    </section>
  )
}

function OffRow({ offs, hl, open, onOpen }: { offs: ServiceId[]; hl: ServiceId | null; open: boolean; onOpen: () => void }) {
  return (
    <div className={`offrow${open ? ' open' : ''}`}>
      <button type="button" className="hdr" onClick={onOpen} aria-expanded={open}>
        <div className="tx">
          <div className="t1">꺼 둔 봄 {offs.length}</div>
          <div className="t2">
            {offs.map((k) => (
              <span key={k} style={k === hl ? { color: 'var(--ink)', fontWeight: 600 } : undefined}>
                <Dot bom={k} off />
                {SERVICES[k].name}
              </span>
            ))}
          </div>
        </div>
        <span className="go">›</span>
      </button>
      {open &&
        offs.map((k) => (
          <div key={k} className="orow">
            <Dot bom={k} off />
            <div className="tx">
              <div className="t1">{SERVICES[k].name}</div>
            </div>
            <Act onClick={() => setServices(enable(getServices(), k))}>다시 켜기</Act>
          </div>
        ))}
    </div>
  )
}

export function Main() {
  const s = useServices()
  const home = useHome()
  const [sheet, setSheet] = useState<'today' | 'hide' | null>(null)
  const [offOpen, setOffOpen] = useState(false)
  const [justHidden, setJustHidden] = useState<ServiceId | null>(null)

  const today = todayStr()
  const vis = visible(s)
  const offs = hidden(s)
  const mods = bomList()
  const items = fixture ? fixture.today : mods.flatMap((m) => m.today())
  const rows = collectToday(items, vis)
  const hasRecords = fixture ? fixture.hasRecords : mods.some((m) => m.used()) || !isEmptyHome(home)
  const first = !hasRecords
  const sug = suggestHide(s, today, home.moveDate || null)
  const moved = sug === 'move' && !!home.moveDate && daysBetween(home.moveDate, today) > 0

  const hide = (id: ServiceId) => {
    setServices(disable(getServices(), id))
    setJustHidden(id)
    setSheet(null)
  }
  const asIs = (id: ServiceId) => {
    setServices(keepAsIs(getServices(), id, today))
    setSheet(null)
  }
  const groups = groupToday(rows)
  const [undo, setUndo] = useState<{ n: number; title: string; run: () => void } | null>(null)
  const done: DoneFn = (i) => {
    const run = undoOf(() => i.onDone?.(), localStorage)
    if (run) setUndo((u) => ({ n: (u?.n ?? 0) + 1, title: i.title, run }))
  }
  const endUndo = useCallback(() => setUndo(null), [])

  return (
    <Screen>
      <Header />
      <div className="body">
        {first && offs.length === 0 && (
          <h1>
            <span>집에서 필요한 일</span>봄 일곱 한눈에
          </h1>
        )}
        {sug && (
          <div className="sug" role="group" aria-label="숨기기 제안">
            <div className="tx">
              {SERVICES[sug].name} 봄 숨기기<small>{moved ? '이사일 지난 봄' : '30일 안 쓴 봄'}</small>
            </div>
            <Act onClick={() => setSheet('hide')}>숨기기</Act>
            <Act q onClick={() => asIs(sug)}>
              그대로
            </Act>
          </div>
        )}
        {!first && <TodaySection rows={rows} onAll={() => setSheet('today')} done={done} />}
        {first ? (
          <p className="hint first-hint">
            <span>필요한 봄만 남기고 순서도 바꿀 수 있음</span>
          </p>
        ) : (
          <div className="hint">
            <span>켠 봄 {vis.length} · 순서는 편집에서</span>
            <Link to="/edit">
              <b>편집</b>
            </Link>
          </div>
        )}
        <Grid used={!first}>
          {vis.map((id) => (
            <Block key={id} bom={id}>
              {fixture?.blocks[id] ?? <ModBlock id={id} />}
            </Block>
          ))}
          <Link to="/edit" className="blk dash">
            봄 편집
          </Link>
        </Grid>
        {offs.length > 0 && <OffRow offs={offs} hl={justHidden} open={offOpen} onOpen={() => setOffOpen((o) => !o)} />}
      </div>
      <Tab keys={tabIds(s)} active="main" />
      {sheet === 'today' && (
        <Sheet title={`오늘 챙길 일 ${rows.length}`} onClose={() => setSheet(null)}>
          {rows.length === 0 && <TodayList none="오늘 챙길 일 없음" />}
          {(
            [
              ['늦음', groups.late],
              ['오늘', groups.today],
              ['이번 주', groups.week],
              ['다음 주', groups.next],
            ] as const
          ).map(
            ([label, list]) =>
              list.length > 0 && (
                <div key={label}>
                  <div className="grp">
                    {label} <i>{list.length}</i>
                  </div>
                  <div className="tl">{list.map((i) => <Row key={`${i.bom}:${i.key}`} i={i} done={done} />)}</div>
                </div>
              ),
          )}
        </Sheet>
      )}
      {sheet === 'hide' && sug && (
        <Sheet
          title={`${SERVICES[sug].name} 봄 숨기기`}
          closeLabel={null}
          onClose={() => setSheet(null)}
          foot={
            <>
              <button type="button" className="btn" onClick={() => asIs(sug)}>
                그대로
              </button>
              <button type="button" className="btn ink" onClick={() => hide(sug)}>
                숨기기
              </button>
            </>
          }
        >
          <p className="note" style={{ marginTop: 4 }}>
            메인과 아래 탭에서 빠지고 꺼 둔 봄 줄로 이동. 다시 켜기는 편집이나 꺼 둔 봄 줄에서
          </p>
          <div className="callout">그대로 두면 30일 동안 다시 묻지 않음</div>
        </Sheet>
      )}
      {undo && (
        <Undo
          key={undo.n}
          title={undo.title}
          onEnd={endUndo}
          onUndo={() => {
            undo.run()
            resetCache()
            setUndo(null)
          }}
        />
      )}
    </Screen>
  )
}
