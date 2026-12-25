// 이사 모듈: 지금 단계(MV-NOW) · 가격 확인(MV-PR) · 후보(MV-CD) · 계약 확인(MV-CT) · 이사 할 일(MV-TD)
import './move.css'
import { SERVICES } from '../../lib/services'
import { notifyChange } from '../../lib/store'
import type { BomModule, TodayItem } from '../types'
import NowPage from './NowPage'
import PricePage from './PricePage'
import { CandidatesPage, ComparePage } from './CandidatesPage'
import ContractPage from './ContractPage'
import TodoPage from './TodoPage'
import { PHASES } from './phase'
import { dday, nearItems } from './tasks'
import { loadDone, saveDone } from './store'
import { readMove } from './state'

const FIRST = '가격 확인부터'

const move: BomModule = {
  id: 'move',
  routes: [
    { path: '/move/candidates/compare', Page: ComparePage },
    { path: '/move/candidates', Page: CandidatesPage },
    { path: '/move/price', Page: PricePage },
    { path: '/move/contract', Page: ContractPage },
    { path: '/move/todo', Page: TodoPage },
    { path: SERVICES.move.path, Page: NowPage },
  ],
  Block: ({ first }) => {
    if (first) return <div className="m">{FIRST}</div>
    const m = readMove()
    const label = PHASES.find((p) => p.id === m.phase)!.label
    return (
      <div className="m">
        <b>지금 단계 {label}</b>
        <br />
        {m.todoOpen && m.left != null ? `이사 할 일 ${dday(m.left)}` : `후보 ${m.cands.length}곳`}
      </div>
    )
  },
  today: (): TodayItem[] => {
    const m = readMove()
    if (!m.todoOpen) return []
    return nearItems(m.items, m.today).map(({ item, due }) => ({
      key: `todo-${item.task.id}`,
      bom: 'move',
      title: item.task.title,
      due,
      to: '/move/todo',
      onDone: () => {
        saveDone({ ...loadDone(), [item.task.id]: m.today })
        notifyChange()
      },
    }))
  },
  used: () => {
    const m = readMove()
    return m.all.length > 0 || m.contracted || m.contract.stage != null || Object.keys(loadDone()).length > 0
  },
}

export default move
