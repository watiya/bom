// CR-UP 다가오는 일 (상태: 기본 · 늦음 · 했음 · 우리 집 없음 · 만기 줄 · 빈 상태)
import { useMemo, useState } from 'react'
import { Btn, Empty, Src } from '../../ui'
import { dropQuery, Link, navigate } from '../../router'
import { HomeSheet } from '../shared'
import { todayStr } from '../../lib/services'
import { useHome, useServices, useStoreVersion } from '../../lib/store'
import { loadList, rebuyDue } from '../shop/list'
import { BUCKET_ORDER, buildRows, groupRows, hiddenWhy, withRebuy, type CareRow } from './model'
import { presetOf, tagOf } from './presets'
import { SNOOZE_DAYS } from './data'
import { careActions, useItems } from './store'
import { Group, CareFrame, UpRow } from './parts'
import { DoneSheet, ItemSheet, LeaseSheet } from './sheets'

/** 주소 뒤 ?done=<id>(메인 오늘 줄) · ?dt=<key> 로 들어오면 그 시트를 바로 연다 */
function fromQuery(key: 'done' | 'dt'): string | null {
  const v = new URLSearchParams(window.location.search).get(key)
  if (v) dropQuery()
  return v
}

export function Up() {
  const items = useItems()
  const home = useHome()
  const today = todayStr()
  const [done, setDone] = useState<string | null>(() => fromQuery('done'))
  const [dt, setDt] = useState<string | null>(() => fromQuery('dt'))
  const [homeOpen, setHomeOpen] = useState(false)
  useStoreVersion()
  const shopOn = !useServices().off.includes('shop')
  const own = useMemo(() => buildRows(items, home, today, tagOf), [items, home, today])
  const rows = shopOn ? withRebuy(own, rebuyDue(loadList(), today).map(({ item, due }) => ({ id: item.id, name: item.name, due })), today) : own
  const groups = groupRows(rows)
  const byId = (id?: string) => items.find((i) => i.id === id)
  const hidden = items.filter((i) => ['snooze', 'season'].includes(hiddenWhy(i, today) ?? '')).length
  const noHome = !home.expiry && home.contract !== 'own'
  const doneItem = byId(done ?? undefined)
  const dtRow: CareRow | undefined = rows.find((r) => r.key === dt)
  const dtItem = byId(dtRow?.itemId)

  const check = (r: CareRow) => {
    const it = byId(r.itemId)
    if (!it) return
    if (r.done) careActions.undo(it.id)
    else setDone(it.id)
  }

  return (
    <CareFrame on="다가오는 일">
      {items.length === 0 && rows.length === 0 ? (
        <>
          {noHome && <NoHome onOpen={() => setHomeOpen(true)} />}
          <Empty
            title="챙길 물건 없음"
            sub="우리 집에 있는 것을 고르면 마지막으로 한 날부터 다음 때를 세어 줌"
            action={
              <Btn kind="pri" to="/care/add">
                우리 집에 있는 것 고르기
              </Btn>
            }
          />
        </>
      ) : (
        <>
          {noHome && <NoHome onOpen={() => setHomeOpen(true)} />}
          {rows.length === 0 && <Empty title="다가오는 일 없음" sub={hidden ? '미뤘거나 쓰는 철이 아닌 물건은 때가 되면 여기에 보임' : '주기나 날짜를 넣은 물건이 여기에 보임'} action={<Btn to="/care/items">우리 집 물건 보기</Btn>} />}
          {BUCKET_ORDER.map((b) => {
            const g = groups.find((x) => x.bucket === b)
            if (!g) return null
            return (
              <Group key={b} bucket={b} count={g.rows.filter((r) => !r.done && r.kind !== 'shop').length}>
                {g.rows.map((r) => (
                  <UpRow
                    key={r.key}
                    row={r}
                    today={today}
                    rcv={presetOf(byId(r.itemId)?.preset)?.kind === 'visit'}
                    expiry={home.expiry}
                    onOpen={() => (r.kind === 'shop' ? navigate('/shop/list') : setDt(r.key))}
                    onCheck={() => check(r)}
                    onReceived={() => r.itemId && careActions.received(r.itemId)}
                  />
                ))}
              </Group>
            )
          })}
          {hidden > 0 && rows.length > 0 && (
            <div className="tl rest">
              <Link to="/care/items" className="lr">
                <div className="tx">
                  <div className="t2">미뤘거나 쓰는 철이 아닌 물건 {hidden}개</div>
                </div>
                <span className="go">›</span>
              </Link>
            </div>
          )}
          {rows.some((r) => r.done) && <Src>체크를 다시 누르면 되돌림. 내일부터는 다음 때로 보임</Src>}
        </>
      )}
      {doneItem && <DoneSheet item={doneItem} onClose={() => setDone(null)} />}
      {dtRow && dtRow.kind === 'item' && dtItem && <ItemSheet item={dtItem} date={dtRow.date} tag={dtRow.tag} canSnooze={!dtRow.done && dtRow.days < SNOOZE_DAYS} onClose={() => setDt(null)} />}
      {dtRow && dtRow.kind === 'lease' && <LeaseSheet title={dtRow.title} expiry={home.expiry} alert={dtRow.date} onClose={() => setDt(null)} />}
      {homeOpen && <HomeSheet fields="lease" note="만기 일정에 쓰는 값" onClose={() => setHomeOpen(false)} />}
    </CareFrame>
  )
}

function NoHome({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="callout nohome">
      <div className="tx">
        <div className="t1">우리 집 넣으면 만기 일정이 생김</div>
        <div className="t2">물건 일과 다른 봄에서 온 일은 우리 집 없이도 보임</div>
      </div>
      <Btn sm onClick={onOpen}>
        우리 집 넣기
      </Btn>
    </div>
  )
}

