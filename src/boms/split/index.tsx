// 나누기 모듈: 같이 사는 사람과 쓴 돈을 모아 가장 적은 송금으로 정산
import type { BomModule, TodayItem } from '../types'
import { todayStr, daysBetween } from '../../lib/services'
import { useStoreVersion } from '../../lib/store'
import { dueDate, fixedPending, daysToMonthEnd, monthOf, settle, won, type Transfer } from './calc'
import { loadFixed, loadHouse, loadSpends, monthBalances, monthView } from './store'
import Se from './Se'
import Ex from './Ex'
import Fix from './Fix'
import Ppl from './Ppl'
import Vw from './Vw'
import './split.css'

function snapshot() {
  const house = loadHouse()
  if (!house) return null
  const month = monthOf(todayStr())
  const view = monthView(month, loadSpends())
  const pending = fixedPending(loadFixed(), month, view.rec)
  const plan = settle(monthBalances(view), view.rec.sent)
  const open: Transfer[] = view.closed ? [] : plan.changed ? plan.diff : plan.lines.filter((l) => !l.sent)
  return { house, month, view, pending, open }
}

const nameIn = (house: { people: { id: string; name: string }[] }, id: string) => house.people.find((p) => p.id === id)?.name ?? '?'

function SplitBlock({ first }: { first: boolean }) {
  useStoreVersion()
  const s = snapshot()
  if (first || !s) return <div className="m">같이 사는 사람 정하기</div>
  const open = s.open
  const top = open[0]
  return (
    <div className="m">
      <b>이번 달 송금</b>
      <br />
      {top ? `${nameIn(s.house, top.from)} → ${nameIn(s.house, top.to)} ${won(top.amount)}${open.length > 1 ? ` 외 ${open.length - 1}건` : ''}` : s.view.closed ? '이번 달 마감' : s.view.spends.length === 0 && !s.view.rec.sent.length ? '이번 달 기록 없음' : '이번 달 정산 끝'}
      {s.pending.length > 0 && !s.view.closed && (
        <>
          <br />
          고정비 {s.pending.length}개 넣기 전
        </>
      )}
    </div>
  )
}

export default {
  id: 'split',
  routes: [
    { path: '/split', Page: () => <Se /> },
    { path: '/split/ex', Page: () => <Ex /> },
    { path: '/split/fix', Page: () => <Fix /> },
    { path: '/split/ppl', Page: () => <Ppl /> },
    { path: '/split/v', Page: () => <Vw /> },
  ],
  Block: SplitBlock,
  today() {
    const s = snapshot()
    if (!s) return []
    const out: TodayItem[] = []
    const top = s.open[0]
    if (top && !s.view.closed) {
      const due = daysToMonthEnd(todayStr())
      if (due <= 7) out.push({ key: 'split-send', bom: 'split', title: `이번 달 송금 ${nameIn(s.house, top.from)} → ${nameIn(s.house, top.to)}`, due, when: '월말', to: '/split' })
    }
    if (s.pending.length > 0 && !s.view.closed) {
      const first = Math.min(...s.pending.map((p) => daysBetween(todayStr(), dueDate(p, s.month))))
      if (first <= 7) out.push({ key: 'split-fixed', bom: 'split', title: `이번 달 고정비 ${s.pending.length}개 넣기 전`, due: first, to: '/split/fix' })
    }
    return out
  },
  used() {
    return loadSpends().length > 0 || loadFixed().length > 0 || (loadHouse()?.people.length ?? 0) >= 2
  },
} satisfies BomModule
