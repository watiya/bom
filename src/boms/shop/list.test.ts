import { describe, expect, it } from 'vitest'
import { addDays, byDue, dateLabel, daysLeft, dueText, isDate, loadList, markBought, nextDate, parseWeeks, putItem, rebuyDue, removeItem, saveList, upsertItem, LIST_KEY, LIST_MAX, type ListItem } from './list'

const memory = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}
const tissue: ListItem = { id: 'tissue', categoryId: 'tissue', name: '두루마리 휴지', lastBought: '2026-12-01', cycleWeeks: 6, onMain: true }

describe('날짜 계산', () => {
  it('addDays 는 달 · 해 경계를 넘는다', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-12-10', 0)).toBe('2026-12-10')
  })
  it('다시 살 날 = 마지막 산 날 + 주기 x 7', () => {
    expect(nextDate(tissue)).toBe('2027-01-12')
    expect(nextDate({ ...tissue, cycleWeeks: undefined })).toBeNull()
    expect(nextDate({ ...tissue, lastBought: undefined })).toBeNull()
  })
  it('남은 날: 당일 0, 하루 전 1, 하루 지남 -1', () => {
    expect(daysLeft(tissue, '2027-01-12')).toBe(0)
    expect(daysLeft(tissue, '2027-01-11')).toBe(1)
    expect(daysLeft(tissue, '2027-01-13')).toBe(-1)
  })
  it('날짜 글자', () => {
    expect(dateLabel('2027-01-02')).toBe('1월 2일')
  })
})

describe('parseWeeks', () => {
  it.each([['1', 1], ['52', 52], [' 6 ', 6]])('%s 허용', (s, n) => expect(parseWeeks(s)).toBe(n))
  it.each(['0', '53', '-1', '1.5', '', '여섯', '6주'])('%s 거부', (s) => expect(parseWeeks(s)).toBeNull())
})

describe('rebuyDue (메인 오늘 줄)', () => {
  it('7일 안과 지난 것만, 늦은 것 먼저', () => {
    const a = { ...tissue, id: 'a' } // 2027-01-12
    const b = { ...tissue, id: 'b', lastBought: '2026-11-01' } // 2026-12-13
    const c = { ...tissue, id: 'c', cycleWeeks: undefined }
    const d = { ...tissue, id: 'd', onMain: false, lastBought: '2026-11-01' }
    const list = [a, b, c, d]
    expect(rebuyDue(list, '2026-12-10').map((x) => [x.item.id, x.due])).toEqual([['b', 3]])
    expect(rebuyDue(list, '2026-12-20').map((x) => [x.item.id, x.due])).toEqual([['b', -7]])
  })
  it('경계: 7일 뒤는 들어오고 8일 뒤는 빠진다', () => {
    expect(rebuyDue([tissue], '2027-01-05')).toHaveLength(1)
    expect(rebuyDue([tissue], '2027-01-04')).toHaveLength(0)
  })
})

describe('샀음', () => {
  it('마지막 산 날이 오늘로, 다음 날짜가 주기만큼 밀린다', () => {
    const r = markBought({ ...tissue, lastBought: '2026-11-01' }, '2026-12-10')
    expect(r.lastBought).toBe('2026-12-10')
    expect(nextDate(r)).toBe('2027-01-21')
  })
})

describe('저장', () => {
  it('저장 · 불러오기 · 고치기 · 빼기', () => {
    const store = memory()
    let list = upsertItem([], { ...tissue, lastBought: undefined })
    list = upsertItem(list, { ...tissue, lastBought: undefined, cycleWeeks: 4 })
    expect(list).toHaveLength(1)
    expect(list[0].cycleWeeks).toBe(4)
    saveList(list, store)
    expect(loadList(store)[0].cycleWeeks).toBe(4)
    expect(removeItem(list, 'tissue')).toEqual([])
  })
  it('고쳐도 마지막 산 날은 지워지지 않는다', () => {
    const list = upsertItem([tissue], { ...tissue, lastBought: undefined, cycleWeeks: 2 })
    expect(list[0].lastBought).toBe('2026-12-01')
  })
  it('깨진 값은 걸러 낸다', () => {
    const store = memory()
    store.setItem(LIST_KEY, JSON.stringify([{ id: 1 }, { id: 'x', categoryId: 'c', name: 'n', cycleWeeks: 99, lastBought: '어제' }]))
    expect(loadList(store)).toEqual([{ id: 'x', categoryId: 'c', name: 'n', lastBought: undefined, cycleWeeks: undefined, onMain: true }])
    store.setItem(LIST_KEY, '{')
    expect(loadList(store)).toEqual([])
  })
  it(`${LIST_MAX}개를 넘으면 오래된 것이 밀려난다`, () => {
    let list: ListItem[] = []
    for (let i = 0; i < LIST_MAX + 1; i++) list = upsertItem(list, { ...tissue, id: `i${i}` })
    expect(list).toHaveLength(LIST_MAX)
    expect(list[0].id).toBe(`i${LIST_MAX}`)
  })
})

describe('시트에서 정한 대로', () => {
  const a = { id: 's1', categoryId: 'tissue', name: '휴지', lastBought: '2026-12-01', cycleWeeks: 4, onMain: true }
  it('산 날을 비우면 비운 대로 저장하고, 줄은 늘지 않는다', () => {
    const next = putItem([a], { ...a, lastBought: undefined })
    expect(next).toHaveLength(1)
    expect(next[0].lastBought).toBeUndefined()
  })
  it('없던 품목은 맨 앞에 담는다', () => {
    expect(putItem([a], { ...a, id: 'egg', categoryId: 'egg' }).map((x) => x.id)).toEqual(['egg', 's1'])
  })
  it('품목 42개를 다 담아도 밀려나지 않는다', () => {
    let l: ListItem[] = []
    for (let i = 0; i < 42; i++) l = putItem(l, { ...a, id: `x${i}` })
    expect(l).toHaveLength(42)
  })
  it('다시 살 때 글자', () => {
    expect(dueText('2026-12-29', '2026-12-25')).toBe('12월 29일')
    expect(dueText('2026-12-25', '2026-12-25')).toBe('오늘')
    expect(dueText('2026-12-20', '2026-12-25')).toBe('5일 지남')
    expect(dueText('2027-12-24', '2026-12-25')).toBe('2027년 12월 24일')
  })
  it('가까운 순, 날짜 없는 것은 뒤', () => {
    const l = [{ ...a, id: 'none', lastBought: undefined }, { ...a, id: 'far', cycleWeeks: 8 }, a]
    expect(byDue(l, '2026-12-25').map((x) => x.id)).toEqual(['s1', 'far', 'none'])
  })
  it('달력에 없는 날짜는 버린다', () => {
    expect(isDate('2026-02-31')).toBe(false)
    expect(isDate('2026-02-28')).toBe(true)
  })
})
