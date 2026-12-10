// 장보기 모듈: 비교(SP-CMP) · 내 목록(SP-LIST) · 다시 살 주기(SH-CYC 시트)
import { SERVICES, todayStr } from '../../lib/services'
import { notifyChange } from '../../lib/store'
import type { BomModule, TodayItem } from '../types'
import { writeList } from './data'
import { loadList, markBought, rebuyDue } from './list'
import { loadManual } from './manual'
import Compare from './Compare'
import MyList from './MyList'

const FIRST = '생필품 가격 비교'

const shop: BomModule = {
  id: 'shop',
  routes: [
    { path: '/shop/list', Page: MyList },
    { path: SERVICES.shop.path, Page: Compare },
  ],
  Block: ({ first }) => {
    if (first) return <div className="m">{FIRST}</div>
    const list = loadList()
    const due = rebuyDue(list, todayStr())
    return (
      <div className="m">
        <b>{due.length > 0 ? `다시 살 때 ${due.length}` : `내 목록 ${list.length}개`}</b>
        <br />
        {due.length > 0 ? due[0].item.name : '비교하고 담기'}
      </div>
    )
  },
  today: (): TodayItem[] =>
    rebuyDue(loadList(), todayStr()).map(({ item, due }) => ({
      key: `rebuy-${item.id}`,
      bom: 'shop',
      title: `${item.name} 다시 살 때`,
      due,
      to: '/shop/list',
      onDone: () => {
        writeList(loadList().map((x) => (x.id === item.id ? markBought(x, todayStr()) : x)))
        notifyChange()
      },
    })),
  used: () => loadList().length > 0 || loadManual().length > 0,
}

export default shop
