import { describe, expect, it } from 'vitest'
import { collectToday, groupToday, sortToday, whenLabel } from './today'
import type { TodayItem } from '../boms/types'

const it_ = (key: string, bom: TodayItem['bom'], due: number, when?: string): TodayItem => ({ key, bom, title: key, due, when })

describe('today', () => {
  const items = [it_('a', 'care', 3), it_('b', 'fix', -3), it_('c', 'discard', 0), it_('d', 'split', 8), it_('e', 'save', -3)]
  it('켠 봄 것만, 7일 안만', () => {
    expect(collectToday(items, ['care', 'fix', 'discard', 'split']).map((i) => i.key)).toEqual(['b', 'c', 'a'])
  })
  it('미리 볼 때를 2주로 고른 일은 14일부터, 15일은 빠짐', () => {
    const far = [{ ...it_('x', 'care', 14), ahead: 14 }, { ...it_('y', 'care', 15), ahead: 14 }, it_('z', 'care', 8)]
    expect(collectToday(far, ['care']).map((i) => i.key)).toEqual(['x'])
  })
  it('늦은 것부터, 같으면 들어온 순서', () => {
    expect(sortToday(items).map((i) => i.key)).toEqual(['b', 'e', 'c', 'a', 'd'])
  })
  it('날짜 글', () => {
    expect(whenLabel({ due: -3 })).toBe('3일 지남')
    expect(whenLabel({ due: 0 })).toBe('오늘')
    expect(whenLabel({ due: 5 })).toBe('D-5')
    expect(whenLabel({ due: 5, when: '월말' })).toBe('월말')
  })
  it('묶음', () => {
    const g = groupToday(sortToday(items))
    expect([g.late.length, g.today.length, g.week.length, g.next.length]).toEqual([2, 1, 1, 1])
  })
})
