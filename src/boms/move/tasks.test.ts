import { describe, expect, it } from 'vitest'
import { CHECKS, checkedCount, normalizeChecks } from './contract'
import { addDays, byGroup, dday, itemsFor, nearItems, normalizeDone, remaining, shortDate, TASKS } from './tasks'

describe('날짜 셈', () => {
  it('날짜 더하기는 월 · 연 경계를 건넘', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
  it('D 표기', () => {
    expect(dday(7)).toBe('D-7')
    expect(dday(0)).toBe('D-day')
    expect(dday(-3)).toBe('D+3')
  })
  it('짧은 날짜', () => {
    expect(shortDate('2026-12-08')).toBe('12월 8일')
  })
})

describe('이사 할 일', () => {
  it('이사일이 없으면 할 일 없음', () => {
    expect(itemsFor('', {})).toEqual([])
  })
  it('기한은 이사일에서 오프셋만큼', () => {
    const items = itemsFor('2026-12-20', {})
    const due = (id: string) => items.find((i) => i.task.id === id)!.due
    expect(due('bill')).toBe('2026-12-17')
    expect(due('keys')).toBe('2026-12-20')
    expect(due('junip')).toBe('2027-01-03')
  })
  it('세 묶음에 모두 들어가고 id 가 겹치지 않음', () => {
    const items = itemsFor('2026-12-20', {})
    expect(byGroup(items, 'pre').length + byGroup(items, 'day').length + byGroup(items, 'post').length).toBe(TASKS.length)
    expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length)
  })
  it('처리한 일은 남은 일에서 빠짐', () => {
    const items = itemsFor('2026-12-20', { bill: '2026-12-10' })
    expect(remaining(items).length).toBe(TASKS.length - 1)
    expect(items.find((i) => i.task.id === 'bill')!.done).toBe('2026-12-10')
  })
  it('오늘 줄: 7일 안과 지난 일만, 가까운 순', () => {
    const items = itemsFor('2026-12-20', {})
    const near = nearItems(items, '2026-12-13')
    expect(near.map((x) => x.item.task.id)).toEqual(['bill', 'reg3', 'meter', 'keys', 'room', 'gas', 'fixed'].filter((id) => near.some((n) => n.item.task.id === id)))
    expect(near.every((x) => x.due <= 7)).toBe(true)
    expect(near.find((x) => x.item.task.id === 'junip')).toBeUndefined()
  })
  it('경계: 정확히 7일 남은 일은 들어가고 8일은 빠짐', () => {
    const items = itemsFor('2026-12-20', {})
    expect(nearItems(items, '2026-12-13').some((x) => x.item.task.id === 'keys')).toBe(true)
    expect(nearItems(items, '2026-12-12').some((x) => x.item.task.id === 'keys')).toBe(false)
  })
  it('기한이 지난 일은 음수로 올라옴', () => {
    const near = nearItems(itemsFor('2026-12-01', {}), '2026-12-10')
    expect(near.find((x) => x.item.task.id === 'bill')!.due).toBe(-12)
  })
  it('저장값 정리: 모르는 id · 잘못된 날짜는 버림', () => {
    expect(normalizeDone({ bill: '2026-12-10', x: '2026-12-10', keys: 'abc', gas: 3 })).toEqual({ bill: '2026-12-10' })
    expect(normalizeDone(null)).toEqual({})
    expect(normalizeDone([1])).toEqual({})
  })
})

describe('계약 확인', () => {
  it('항목은 다섯이고 id 가 겹치지 않음', () => {
    expect(CHECKS.map((c) => c.id)).toEqual(['reg', 'bld', 'senior', 'ins', 'special'])
  })
  it('체크 수 세기와 저장값 정리', () => {
    const c = normalizeChecks({ reg: true, bld: true, senior: false, foo: true, ins: 'yes' })
    expect(c).toEqual({ reg: true, bld: true })
    expect(checkedCount(c)).toBe(2)
    expect(normalizeChecks(undefined)).toEqual({})
  })
})
