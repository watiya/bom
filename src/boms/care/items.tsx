// CR-IT 우리 집 물건 · CR-LG 지난 기록
import { useState } from 'react'
import { Btn, Empty, Sheet } from '../../ui'
import { navigate } from '../../router'
import { todayStr, daysBetween } from '../../lib/services'
import { useHome } from '../../lib/store'
import { cycleLabel, effectiveDue, leftLabel, fmtDate, won, type Item, type LogEntry } from './model'
import { careEvents, buildIcs } from './ics'
import { useItems, useLog } from './store'
import { CareFrame } from './parts'

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const ItemLine = ({ it, today }: { it: Item; today: string }) => {
  const due = it.on ? effectiveDue(it, today) : null
  return (
    <div className={`lr${it.on ? '' : ' dim'}`} role="link" style={{ cursor: 'pointer' }} onClick={() => navigate(`/care/items/${it.id}`)}>
      <div className="tx">
        <div className="t1">{it.name}</div>
        <div className="t2">
          {cycleLabel(it.cycle)}
          {it.on ? '' : ' · 꺼 둠'}
        </div>
      </div>
      <span className="v">{due ? leftLabel(daysBetween(today, due)) : ''}</span>
      <span className="go">›</span>
    </div>
  )
}

export function Items() {
  const items = useItems()
  const home = useHome()
  const today = todayStr()
  const on = items.filter((i) => i.on)
  const off = items.filter((i) => !i.on)
  const exportIcs = () => {
    const ev = careEvents(items, home, today)
    if (ev.length) download('bom-care.ics', buildIcs(ev))
  }
  const canExport = careEvents(items, home, today).length > 0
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
            <div className="lr" role="button" style={{ cursor: canExport ? 'pointer' : 'default', opacity: canExport ? 1 : 0.5 }} onClick={canExport ? exportIcs : undefined}>
              <div className="tx">
                <div className="t1">캘린더로 내보내기</div>
                <div className="t2">지금 잡힌 다음 때만 파일로 · 반복은 안 넣음</div>
              </div>
              <span className="go">›</span>
            </div>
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
  const cur = items.find((i) => i.id === item)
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
  const logged = items.filter((i) => log.some((l) => l.itemId === i.id))
  return (
    <CareFrame on="지난 기록" right={null}>
      {log.length === 0 ? (
        <Empty title="기록 없음" sub="했음 누르면 여기 남음" />
      ) : (
        <>
          <div className="sum">
            <span className="k">{cur ? '올해 이 물건에 쓴 비용' : '올해 쓴 비용'}</span>
            <span className="v">{won(sum)}</span>
          </div>
          <div className="chiprow">
            {cur ? (
              <button type="button" className="pill sm on" onClick={() => setItem(null)}>
                {cur.name} · 해제
              </button>
            ) : (
              <button type="button" className="pill sm" onClick={() => setPick(true)}>
                전체 물건 ▾
              </button>
            )}
          </div>
          {months.map((m) => (
            <div key={m.key}>
              <div className="grp">
                {label(m.key)} <i>{m.rows.length}건</i>
              </div>
              <div className="tl">
                {m.rows.map((l) => (
                  <div className="tr" key={l.id}>
                    <div className="tx">
                      <div className="t1">{l.title}</div>
                      <div className="t2">
                        {fmtDate(l.date, today)} · {l.method === 'pro' ? `업체${l.vendor ? ' ' + l.vendor : ''}` : '직접 함'}
                      </div>
                    </div>
                    {l.cost > 0 && <span className="v">{won(l.cost)}</span>}
                  </div>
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
              <div
                key={i.id}
                className="lr"
                role="button"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setItem(i.id)
                  setPick(false)
                }}
              >
                <div className="tx">
                  <div className="t1">{i.name}</div>
                </div>
              </div>
            ))}
          </div>
        </Sheet>
      )}
    </CareFrame>
  )
}
