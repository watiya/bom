import { describe, expect, it } from 'vitest'
import { addCustom, addPicks, loadItems, loadLog, markDone, normalizeItems, normalizeLog, removeLog, saveItems, snooze, undoDone } from './data'
import { alarmTrigger, buildIcs, careEvents, fold } from './ics'
import { PRESETS, presetCycle, presetOf } from './presets'
import { effectiveDue, nextDue } from './model'

const today = '2026-12-10'
let n = 0
const mk = () => `id${n++}`
const mem = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}
const done = { date: today, method: 'self' as const, cost: 0, vendor: '', memo: '' }

describe('기본 목록', () => {
  it('여덟 개이고 근거 있는 주기만 채워짐', () => {
    expect(PRESETS).toHaveLength(8)
    expect(presetCycle(presetOf('water')!, 'lg')).toEqual({ n: 6, unit: 'month' })
    expect(presetCycle(presetOf('water')!, 'samsung')).toEqual({ n: 12, unit: 'month' })
    expect(presetCycle(presetOf('water')!, 'etc')).toBeNull()
    expect(presetCycle(presetOf('ac')!, 'samsung')).toEqual({ n: 4, unit: 'week' })
    expect(presetCycle(presetOf('ac')!, 'lg')).toEqual({ n: 2, unit: 'week' })
    expect(presetCycle(presetOf('citygas')!, 'cook')).toEqual({ n: 12, unit: 'month' })
    expect(presetCycle(presetOf('citygas')!, 'heat')).toEqual({ n: 6, unit: 'month' })
    for (const p of PRESETS) expect(p.sources.length).toBeGreaterThan(0)
  })
})

describe('물건 더하기', () => {
  it('고른 것만, 이미 있는 것은 건너뜀, 오늘부터', () => {
    const a = addPicks([], [{ presetId: 'water' }, { presetId: 'boiler' }, { presetId: 'nope' }], today, true, mk)
    expect(a.map((i) => i.preset)).toEqual(['water', 'boiler'])
    expect(a[0]).toMatchObject({ last: today, cycle: { n: 6, unit: 'month' } })
    expect(a[1]).toMatchObject({ baseMonth: 10, cycle: { n: 12, unit: 'month' } })
    expect(addPicks(a, [{ presetId: 'water' }], today, true, mk)).toHaveLength(2)
  })
  it('추가하면서 넣은 마지막 날을 쓰고, 앞날이나 잘못된 날은 쓰지 않는다', () => {
    const of = (last: string, start = true) => addPicks([], [{ presetId: 'water', last }], '2026-06-07', start, () => 'w')[0].last
    expect(of('2026-05-01')).toBe('2026-05-01')
    expect(of('2026-05-01', false)).toBe('2026-05-01')
    expect(of('2026-06-08')).toBe('2026-06-07')
    expect(of('2026-13-40', false)).toBe('')
  })
  it('「모르면 오늘부터」를 끄면 오늘 바로 챙김', () => {
    const a = addPicks([], [{ presetId: 'purifier' }], today, false, mk)
    expect(a[0].last).toBe('')
    expect(nextDue(a[0], today)).toBe(today)
  })
  it('도시가스: 난방도 가스로 6개월, 취사만 12개월', () => {
    expect(addPicks([], [{ presetId: 'citygas', heat: true }], today, true, mk)[0].cycle).toEqual({ n: 6, unit: 'month' })
    expect(addPicks([], [{ presetId: 'citygas', heat: false }], today, true, mk)[0].cycle).toEqual({ n: 12, unit: 'month' })
  })
  it('직접: 제목이 비면 안 더함, 주기 없으면 한 번짜리 날짜', () => {
    expect(addCustom([], { name: '  ', cycle: null, date: '', lead: 0 }, today)).toEqual([])
    const a = addCustom([], { name: '욕실 실리콘 점검', cycle: null, date: '2027-02-01', lead: 7 }, today, 'x')
    expect(a[0]).toMatchObject({ due: '2027-02-01', cycle: null, last: '' })
    const b = addCustom([], { name: '환풍기 청소', cycle: { n: 3, unit: 'month' }, date: '', lead: 0 }, today, 'y')
    expect(b[0].last).toBe(today)
    expect(nextDue(b[0], today)).toBe('2027-03-10')
  })
})

describe('했음 · 되돌림 · 미루기', () => {
  const base = () => addPicks([], [{ presetId: 'water' }], '2026-06-07', true, () => 'w')
  it('날짜 + 주기가 다음 때, 지난 기록에 한 줄', () => {
    const r = markDone(base(), [], 'w', { ...done, method: 'pro', cost: 35000, vendor: ' 필터샵 ', memo: ' 메모 ' }, today, 'L1')
    expect(nextDue(r.items[0], today)).toBe('2027-06-10')
    expect(r.log).toEqual([{ id: 'L1', date: today, itemId: 'w', title: '정수기 필터 교체', method: 'pro', cost: 35000, vendor: '필터샵', memo: '메모' }])
  })
  it('직접 했으면 업체명을 버리고 비용은 0 이상으로', () => {
    const r = markDone(base(), [], 'w', { ...done, cost: -5, vendor: 'x' }, today, 'L')
    expect(r.log[0]).toMatchObject({ method: 'self', vendor: '', cost: 0 })
  })
  it('렌털이면 기록 제목이 관리 기사 방문', () => {
    const items = base().map((i) => ({ ...i, rental: true }))
    expect(markDone(items, [], 'w', { ...done, method: 'pro' }, today, 'L').log[0].title).toBe('관리 기사 방문')
  })
  it('오늘 되돌리면 전 값과 기록이 돌아옴, 다른 날엔 안 됨', () => {
    const r = markDone(base(), [], 'w', done, today, 'L1')
    const u = undoDone(r.items, r.log, 'w', today)
    expect(u.items[0]).toMatchObject({ last: '2026-06-07', undo: undefined })
    expect(u.log).toEqual([])
    expect(undoDone(r.items, r.log, 'w', '2026-12-11')).toEqual({ items: r.items, log: r.log })
  })
  it('한 번짜리는 했음 뒤 다음 때가 없음, 되돌리면 날짜 복귀', () => {
    const items = addCustom([], { name: '점검', cycle: null, date: '2026-12-12', lead: 0 }, today, 'o')
    const r = markDone(items, [], 'o', done, today, 'L')
    expect(nextDue(r.items[0], today)).toBeNull()
    expect(undoDone(r.items, r.log, 'o', today).items[0].due).toBe('2026-12-12')
  })
  it('미루기는 1주, 했음은 미루기를 지움', () => {
    const s = snooze(base(), 'w', today)
    expect(s[0].snoozeUntil).toBe('2026-12-17')
    expect(markDone(s, [], 'w', done, today, 'L').items[0].snoozeUntil).toBeUndefined()
  })
})

describe('저장', () => {
  it('깨진 값은 버림', () => {
    expect(normalizeItems('x')).toEqual([])
    expect(normalizeItems([{ id: '', name: 'a' }, null, 3])).toEqual([])
    expect(normalizeLog('x')).toEqual([])
  })
  it('저장했다 다시 읽으면 같음', () => {
    const s = mem()
    const items = addPicks([], [{ presetId: 'ac' }], today, true, mk)
    saveItems(items, s)
    expect(loadItems(s)).toEqual(items)
    expect(loadLog(s)).toEqual([])
  })
})

describe('캘린더 내보내기', () => {
  it('알람 시각: 당일 9시, n일 전 9시', () => {
    expect(alarmTrigger(0)).toBe('PT9H')
    expect(alarmTrigger(1)).toBe('-P0DT15H')
    expect(alarmTrigger(7)).toBe('-P6DT15H')
  })
  it('켠 물건의 다음 때와 만기 알림 날만', () => {
    const items = addPicks([], [{ presetId: 'water' }, { presetId: 'purifier' }], '2026-06-10', true, mk)
    items[1].on = false
    const ev = careEvents(items, { expiry: '2027-06-10', contract: 'jeonse' }, today)
    expect(ev.map((e) => e.date)).toEqual(['2026-12-10', '2026-12-10', '2027-04-10'])
    expect(ev[0].title).toBe('정수기 필터')
    expect(careEvents([], { expiry: '2027-06-10', contract: 'own' }, today)).toEqual([])
  })
  it('파일 꼴: CRLF · 종일 일정 · 알람 · 이스케이프', () => {
    const t = buildIcs([{ uid: 'a', title: '정수기, 필터;', date: '2026-12-10', lead: 7 }], new Date('2026-12-10T01:02:03Z'))
    expect(t).toContain('BEGIN:VCALENDAR\r\n')
    expect(t).toContain('DTSTART;VALUE=DATE:20261210\r\nDTEND;VALUE=DATE:20261211')
    expect(t).toContain('SUMMARY:정수기\\, 필터\\;')
    expect(t).toContain('DTSTAMP:20261210T010203Z')
    expect(t).toContain('TRIGGER:-P6DT15H')
    expect(t.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })
})

describe('되돌림과 기록 지우기', () => {
  const items = () => snooze(addPicks([], [{ presetId: 'water' }], '2026-06-07', true, () => 'w'), 'w', '2026-12-08')
  it('되돌리면 미루기와 다음 때까지 그대로', () => {
    const before = items()
    const r = markDone(before, [], 'w', done, today, 'L')
    const u = undoDone(r.items, r.log, 'w', today)
    expect(effectiveDue(u.items[0], today)).toBe(effectiveDue(before[0], today))
    expect(u.items[0].snoozeUntil).toBe('2026-12-15')
  })
  it('오늘 한 기록을 지우면 다음 때도 돌아오고, 지난 기록은 기록만 지움', () => {
    const r = markDone(items(), [], 'w', done, today, 'L')
    const same = removeLog(r.items, r.log, 'L', today)
    expect(same.items[0].last).toBe('2026-06-07')
    expect(same.log).toEqual([])
    const later = removeLog(r.items, r.log, 'L', '2026-12-11')
    expect(later.items[0].last).toBe(today)
    expect(later.log).toEqual([])
  })
})

describe('캘린더 표준', () => {
  it('75옥텟에서 접고, 펴면 원래 글', () => {
    const line = `SUMMARY:${'욕실 실리콘 점검 '.repeat(12)}`
    const out = fold(line)
    for (const l of out.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
    expect(out.replace(/\r\n /g, '')).toBe(line)
    expect(fold('A'.repeat(75))).toBe('A'.repeat(75))
    expect(fold('A'.repeat(76))).toBe(`${'A'.repeat(75)}\r\n A`)
  })
  it('줄바꿈은 세 꼴 모두 \\n, 제어 문자는 뺌', () => {
    const t = buildIcs([{ uid: 'a', title: 'a\r\nb\rc\nd\u0007\\', date: today, lead: 0 }])
    expect(t).toContain('SUMMARY:a\\nb\\nc\\nd\\\\\r\n')
  })
  it('날짜가 바뀌어도 같은 물건은 같은 UID, 물건끼리는 다름', () => {
    const a = addPicks([], [{ presetId: 'water' }, { presetId: 'purifier' }], today, true, mk)
    const b = a.map((i) => ({ ...i, last: '2026-12-01' }))
    const home = { expiry: '', contract: null }
    const u = (x: typeof a) => careEvents(x, home, today).map((e) => e.uid).sort()
    expect(u(a)).toEqual(u(b))
    expect(new Set(u(a)).size).toBe(2)
  })
  it('쓰는 철이 지난 물건은 다음 철 첫날로 담김', () => {
    const ac = addPicks([], [{ presetId: 'ac' }], '2026-08-01', true, mk)
    expect(careEvents(ac, { expiry: '', contract: null }, today)[0].date).toBe('2027-06-01')
  })
})

describe('깨진 날짜', () => {
  it('달력에 없는 날은 버림', () => {
    const [i] = normalizeItems([{ id: 'a', name: 'x', last: '2026-02-30', due: '2026-13-01' }])
    expect(i.last).toBe('')
    expect(i.due).toBeUndefined()
    expect(normalizeLog([{ id: 'l', itemId: 'a', date: '2026-02-30' }])).toEqual([])
  })
})
