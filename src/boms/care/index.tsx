// 관리 봄 모듈: 다가오는 일 · 우리 집 물건 · 지난 기록 · 추가 · 물건 상세 (BOM-IA 2-4, 4)
import { navigate } from '../../router'
import { todayStr } from '../../lib/services'
import { loadHome } from '../../lib/home'
import { useHome } from '../../lib/store'
import type { BomModule, TodayItem } from '../types'
import { Add } from './add'
import { Detail } from './detail'
import { Items, Log } from './items'
import { Up } from './up'
import { loadItems, loadLog } from './data'
import { buildRows, counts, todayRows } from './model'
import { presetOf, tagOf } from './presets'
import { careActions, useItems } from './store'

const rowsNow = () => {
  const today = todayStr()
  return { today, items: loadItems(), rows: buildRows(loadItems(), loadHome(), today, tagOf) }
}

const mod: BomModule = {
  id: 'care',
  routes: [
    { path: '/care', Page: Up },
    { path: '/care/add', Page: Add },
    { path: '/care/items', Page: Items },
    { path: '/care/items/:id', Page: Detail },
    { path: '/care/log', Page: Log },
  ],
  Block: ({ first }) => {
    const items = useItems()
    const home = useHome()
    if (first) return <div className="m">우리 집에 있는 것 고르기</div>
    const c = counts(buildRows(items, home, todayStr(), tagOf))
    return (
      <div className="m">
        <b>늦음 {c.late}</b> · 다가옴 {c.upcoming}
      </div>
    )
  },
  // 늦음이 먼저(남은 날 순). 처리한 줄은 올리지 않는다
  today: () => {
    const { items, rows } = rowsNow()
    return todayRows(rows).map<TodayItem>((r) => {
      const it = items.find((i) => i.id === r.itemId)
      if (r.kind === 'lease') return { key: r.key, bom: 'care', title: r.title, due: r.days, to: `/care?dt=${r.key}` }
      const rcv = presetOf(it?.preset)?.kind === 'visit'
      return {
        key: r.key,
        bom: 'care',
        title: r.title,
        due: r.days,
        ahead: r.lead,
        onDone: rcv ? () => careActions.received(r.key) : () => navigate(`/care?done=${r.key}`),
      }
    })
  },
  used: () => loadItems().length > 0 || loadLog().length > 0,
}

export default mod
