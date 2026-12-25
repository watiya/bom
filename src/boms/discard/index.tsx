// 버리기 모듈: 찾기 · 버리는 법 카드 · 우리 동네 · 버릴 목록 (BOM-IA 2-5, 3, 4)
import { useStoreVersion } from '../../lib/store'
import type { BomModule, TodayItem } from '../types'
import { todayStr } from '../../lib/services'
import { dueDays, dueText, isFinished, won } from './logic'
import { ItemCard, Find, ListScreen, Neighborhood, TableScreen } from './screens'
import { loadLines, loadRecent, loadStoredArea, snapshot, currentDue, loadDue } from './store'

const used = () => loadLines().length > 0 || loadStoredArea() !== null || loadRecent().length > 0

const mod: BomModule = {
  id: 'discard',
  routes: [
    { path: '/discard', Page: Find },
    { path: '/discard/area', Page: Neighborhood },
    { path: '/discard/list', Page: ListScreen },
    { path: '/discard/table', Page: TableScreen },
    { path: '/discard/item/:id', Page: ItemCard },
  ],
  Block: ({ first }) => {
    useStoreVersion()
    if (first) return <div className="m">버릴 물건 검색</div>
    const { lines, sum } = snapshot()
    if (lines.length === 0) return <div className="m"><b>버릴 물건 검색</b></div>
    const left = lines.filter((l) => !isFinished(l)).length
    return (
      <div className="m">
        <b>버릴 목록 {lines.length}개</b>
        <br />
        {sum.hasTotal ? `예상 합계 ${won(sum.total)}` : left ? `남은 물건 ${left}개` : '모두 끝'}
      </div>
    )
  },
  today: (): TodayItem[] => {
    const due = currentDue()
    const open = loadLines().filter((l) => !isFinished(l))
    if (!due || open.length === 0) return []
    const d = dueDays(due, todayStr())
    if (d > 7) return []
    return [{ key: 'discard-list', bom: 'discard', title: '버릴 물건 정리', due: d, when: d > 0 ? dueText(d, loadDue().follow) : undefined, to: '/discard/list' }]
  },
  used,
}

export default mod
