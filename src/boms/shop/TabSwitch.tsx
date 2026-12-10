import { navigate } from '../../router'
import { Pills } from '../../ui'

/** 장보기 전환: 비교 · 내 목록 */
export function TabSwitch({ on }: { on: '비교' | '내 목록' }) {
  return <Pills items={['비교', '내 목록']} on={on} onPick={(t) => t !== on && navigate(t === '비교' ? '/shop' : '/shop/list')} />
}
