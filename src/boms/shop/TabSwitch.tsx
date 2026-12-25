import { navigate } from '../../router'
import { Pills } from '../../ui'

/** 장보기 전환: 비교 · 내 목록. 품목을 고른 상태에서 「비교」 를 누르면 품목 목록으로 */
export function TabSwitch({ on }: { on: '비교' | '내 목록' }) {
  return (
    <Pills
      items={['비교', '내 목록']}
      on={on}
      onPick={(t) => (t !== on || window.location.search) && navigate(t === '비교' ? '/shop' : '/shop/list')}
    />
  )
}
