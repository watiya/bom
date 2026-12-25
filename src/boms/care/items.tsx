// CR-IT 우리 집 물건 · CR-LG 지난 기록
import { useState } from 'react'
import { Btn, Empty, Sheet } from '../../ui'
import { Link } from '../../router'
import { todayStr, daysBetween } from '../../lib/services'
import { useHome } from '../../lib/store'
import { loadHome } from '../../lib/home'
import { loadItems } from './data'
import { cycleLabel, effectiveDue, hiddenWhy, monthsLabel, sortByDue, leftLabel, fmtDate, won, type Item, type LogEntry } from './model'
import { careEvents, buildIcs } from './ics'
import { useItems, useLog } from './store'
import { CareFrame } from './parts'
import { LogSheet } from './sheets'

/** 글을 .ics 파일로 내려받는다 */
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 지금 저장된 물건 · 우리 집으로 .ics 를 만들어 내려받는다. 담긴 일정 수를 돌려주고, 0이면 파일을 만들지 않는다 */
export function exportCareIcs(): number {
  const ev = careEvents(loadItems(), loadHome(), todayStr())
  if (ev.length) download('bom-care.ics', buildIcs(ev))
  return ev.length
}

function why(it: Item, today: string): string {
  if (!it.on) return '꺼 둠'
  const h = hiddenWhy(it, today)
  if (h === 'done') return '끝남'
  if (h === 'snooze') return `${fmtDate(it.snoozeUntil!, today)}까지 미룸`
  if (it.months) return `${monthsLabel(it.months)}만`
  return ''
}

const ItemLine = ({ it, today }: { it: Item; today: string }) => {
  const due = it.on ? effectiveDue(it, today) : null
  return (
    <Link to={`/care/items/${it.id}`} className={`lr${it.on ? '' : ' dim'}`}>
      <div className="tx">
        <div className="t1">{it.name}</div>
        <div className="t2">
          {[it.cycle || it.preset ? cycleLabel(it.cycle) : '한 번', why(it, today)].filter(Boolean).join(' · ')}
        </div>
      </div>
      <span className="v">{due ? leftLabel(daysBetween(today, due)) : ''}</span>
      <span className="go">›</span>
    </Link>
  )
}

export function Items() {
  const items = useItems()
  const home = useHome()
  const today = todayStr()
  const [made, setMade] = useState(0)
  const on = sortByDue(items.filter((i) => i.on), today)
  const off = items.filter((i) => !i.on)
  const n = careEvents(items, home, today).length
  const late = on.filter((i) => (effectiveDue(i, today) ?? today) < today).length
  return (
    <CareFrame on="우리 집 물건">
      {items.length === 0 ? (
        <Empty
          title="챙길 물건 없음"
          sub="우리 집에 있는 것을 고르면 마지막으로 한 날부터 다음 때를 세어 줌"
          action={
            <Btn kind="pri" to="/care/add">
              우리 집에 있는 것 고르기
            </Btn>
          }
        />
      ) : (
        <>
          {on.length > 0 && (
            <div className="tl">
              {on.map((it) => (
                <ItemLine key={it.id} it={it} today={today} />
              ))}
            </div>
          )}
          {off.length > 0 && (
            <>
              <div className="grp">
                꺼 둔 물건 <i>{off.length}</i>
              </div>
              <div className="tl">
                {off.map((it) => (
                  <ItemLine key={it.id} it={it} today={today} />
                ))}
              </div>
            </>
          )}
          <div className="tl" style={{ marginTop: 14 }}>
            <button type="button" className={`lr${n ? '' : ' dim'}`} disabled={!n} onClick={() => setMade(exportCareIcs())}>
              <div className="tx">
                <div className="t1">캘린더로 내보내기</div>
                <div className="t2" role="status">
                  {made ? `일정 ${made}개를 파일로 만듦` : n ? `다음 때 ${n}개를 파일로 만듦. 반복은 안 넣음` : '앞으로 올 일정이 없음'}
                  {late > 0 && `. 날짜가 지난 ${late}개는 빠짐`}
                </div>
              </div>
              {n > 0 && <span className="go">›</span>}
            </button>
          </div>
        </>
      )}
    </CareFrame>
  )
}

/** 지난 기록: 올해 쓴 비용 · 물건 거르기 · 달별 묶음 */
export function Log() {
  const items = useItems()
  const log = useLog()
  const today = todayStr()
  const q = new URLSearchParams(window.location.search).get('item')
  const [item, setItem] = useState<string | null>(q)
  const [pick, setPick] = useState(false)
  const year = today.slice(0, 4)
  const [open, setOpen] = useState<string | null>(null)
  // 지운 물건도 기록이 남아 있으면 거를 수 있게, 이름은 마지막 기록 제목으로
  const logged = [...new Map(log.map((l) => [l.itemId, items.find((i) => i.id === l.itemId)?.name ?? `${l.title} (지운 물건)`]))].map(([id, name]) => ({ id, name }))
  const cur = item ? { name: logged.find((i) => i.id === item)?.name ?? items.find((i) => i.id === item)?.name ?? '지운 물건' } : null
  const opened = log.find((l) => l.id === open)
  const list = log.filter((l) => !item || l.itemId === item)
  const sum = list.filter((l) => l.date.startsWith(year)).reduce((a, l) => a + l.cost, 0)
  const months: { key: string; rows: LogEntry[] }[] = []
  for (const l of [...list].sort((a, b) => b.date.localeCompare(a.date))) {
    const k = l.date.slice(0, 7)
    const g = months.find((m) => m.key === k)
    if (g) g.rows.push(l)
    else months.push({ key: k, rows: [l] })
  }
  const label = (k: string) => (k.startsWith(year) ? `${+k.slice(5)}월` : `${k.slice(0, 4)}년 ${+k.slice(5)}월`)
  return (
    <CareFrame on="지난 기록" right={null}>
      {log.length === 0 ? (
        <Empty title="기록 없음" sub="「했음」을 누르면 여기 남음" action={<Btn kind="pri" to="/care">다가오는 일 보기</Btn>} />
      ) : (
        <>
          <div className="sum">
            <span className="k">{cur ? '올해 이 물건에 쓴 비용' : '올해 쓴 비용'}</span>
            <span className="v">{won(sum)}</span>
          </div>
          <div className="chiprow">
            {cur ? (
              <button type="button" className="pill on" onClick={() => setItem(null)}>
                <span className="cut">{cur.name}</span> · 해제
              </button>
            ) : (
              <button type="button" className="pill" onClick={() => setPick(true)}>
                전체 물건 ▾
              </button>
            )}
          </div>
          {list.length === 0 && <Empty title="이 물건은 기록 없음" action={<Btn onClick={() => setItem(null)}>전체 물건 보기</Btn>} />}
          {months.map((m) => (
            <div key={m.key}>
              <div className="grp">
                {label(m.key)} <i>{m.rows.length}건</i>
              </div>
              <div className="tl">
                {m.rows.map((l) => (
                  <button type="button" className="tr" key={l.id} onClick={() => setOpen(l.id)}>
                    <div className="tx">
                      <div className="t1">{l.title}</div>
                      <div className="t2">
                        {fmtDate(l.date, today)} · {l.method === 'pro' ? `업체${l.vendor ? ' ' + l.vendor : ''}` : '직접 함'}
                      </div>
                      {l.memo && <div className="t2 memo">{l.memo}</div>}
                    </div>
                    {l.cost > 0 && <span className="v">{won(l.cost)}</span>}
                    <span className="go">›</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
      {pick && (
        <Sheet title="물건 고르기" onClose={() => setPick(false)}>
          <div className="tl">
            {logged.map((i) => (
              <button
                key={i.id}
                type="button"
                className="lr"
                onClick={() => {
                  setItem(i.id)
                  setPick(false)
                }}
              >
                <div className="tx">
                  <div className="t1">{i.name}</div>
                </div>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {opened && <LogSheet entry={opened} back={items.some((i) => i.undo?.logId === opened.id && i.undo.date === today)} onClose={() => setOpen(null)} />}
    </CareFrame>
  )
}
