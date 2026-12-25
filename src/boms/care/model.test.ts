import { describe, expect, it } from 'vitest'
import { addCycle, addDays, addMonths, bucketOf, buildRows, counts, effectiveDue, fmtDate, groupRows, hiddenWhy, intoSeason, isListed, leaseRows, leftLabel, monthsLabel, nearestBase, nextDue, sortByDue, todayRows, withRebuy, type Item } from './model'

const it_ = (o: Partial<Item> = {}): Item => ({ version: 1, id: 'a', name: '정수기 필터', cycle: { n: 6, unit: 'month' }, last: '2026-06-10', lead: 7, hasPhoto: false, on: true, ...o })

describe('날짜 더하기', () => {
  it('월말은 그 달 마지막 날로', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonths('2026-08-31', 6)).toBe('2027-02-28')
    expect(addMonths('2026-12-10', 1)).toBe('2027-01-10')
    expect(addMonths('2026-03-10', -6)).toBe('2025-09-10')
  })
  it('주 · 년 · 일', () => {
    expect(addCycle('2026-12-28', { n: 2, unit: 'week' })).toBe('2027-01-11')
    expect(addCycle('2028-02-29', { n: 1, unit: 'year' })).toBe('2029-02-28')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('다음 때', () => {
  it('마지막으로 한 날 + 주기', () => {
    expect(nextDue(it_(), '2026-12-10')).toBe('2026-12-10')
    expect(nextDue(it_({ last: '2026-12-10' }), '2026-12-10')).toBe('2027-06-10')
  })
  it('마지막 날을 모르면 오늘', () => {
    expect(nextDue(it_({ last: '' }), '2026-12-10')).toBe('2026-12-10')
  })
  it('주기가 없으면 한 번짜리 날짜, 둘 다 없으면 null', () => {
    expect(nextDue(it_({ cycle: null, due: '2027-01-05' }), '2026-12-10')).toBe('2027-01-05')
    expect(nextDue(it_({ cycle: null }), '2026-12-10')).toBeNull()
  })
  it('기준 달은 가장 가까운 1일로(앞뒤 같으면 앞)', () => {
    expect(nearestBase('2027-12-10', 10)).toBe('2027-10-01')
    expect(nearestBase('2027-10-20', 10)).toBe('2027-10-01')
    expect(nearestBase('2027-02-01', 10)).toBe('2026-10-01')
    expect(nearestBase('2027-03-31', 10)).toBe('2026-10-01')
    expect(nearestBase('2027-04-02', 10)).toBe('2027-10-01')
  })
  it('보일러: 오늘부터 세도 이번 겨울 난방 전 10월로', () => {
    const b = it_({ cycle: { n: 12, unit: 'month' }, baseMonth: 10, last: '2026-12-10' })
    expect(nextDue(b, '2026-12-10')).toBe('2027-10-01')
  })
  it('쓰는 철 밖이면 다음 철 첫날, 철 안이면 그대로', () => {
    expect(intoSeason('2026-09-17', [6, 7, 8, 9])).toBe('2026-09-17')
    expect(intoSeason('2026-10-15', [6, 7, 8, 9])).toBe('2027-06-01')
    expect(intoSeason('2026-02-01', [6, 7, 8, 9])).toBe('2026-06-01')
    expect(intoSeason('2026-12-31', [1])).toBe('2027-01-01')
  })
})

describe('목록에 오르는 물건', () => {
  it('꺼 둔 것 · 다음 때 없는 것은 안 보임', () => {
    expect(isListed(it_({ on: false }), '2026-12-10')).toBe(false)
    expect(isListed(it_({ cycle: null }), '2026-12-10')).toBe(false)
    expect(isListed(it_(), '2026-12-10')).toBe(true)
  })
  it('미루기는 그 날이 되면 다시 보이고, 그날의 다음 때는 미룬 날', () => {
    const s = it_({ snoozeUntil: '2026-12-17' })
    expect(isListed(s, '2026-12-16')).toBe(false)
    expect(isListed(s, '2026-12-17')).toBe(true)
    expect(effectiveDue(s, '2026-12-17')).toBe('2026-12-17')
    expect(effectiveDue(it_({ snoozeUntil: '2026-12-01' }), '2026-12-17')).toBe('2026-12-10')
  })
  it('쓰는 철이 아닌 달에는 나중에도 안 보임', () => {
    const ac = it_({ months: [6, 7, 8, 9], cycle: { n: 4, unit: 'week' }, last: '2026-08-20' })
    expect(isListed(ac, '2026-09-30')).toBe(true)
    expect(isListed(ac, '2026-10-01')).toBe(false)
    expect(isListed(ac, '2027-05-31')).toBe(false)
    expect(isListed(ac, '2027-06-01')).toBe(true)
  })
})

describe('묶음 경계', () => {
  const today = '2026-12-10'
  it('하루 지남 · 오늘 · 7일 · 8일(이번 달) · 달 끝 · 다음 달', () => {
    expect(bucketOf(-1, '2026-12-09', today)).toBe('late')
    expect(bucketOf(0, today, today)).toBe('week')
    expect(bucketOf(7, '2026-12-17', today)).toBe('week')
    expect(bucketOf(8, '2026-12-18', today)).toBe('month')
    expect(bucketOf(21, '2026-12-31', today)).toBe('month')
    expect(bucketOf(22, '2027-01-01', today)).toBe('later')
  })
  it('남은 때 글자', () => {
    expect(leftLabel(-3)).toBe('3일 지남')
    expect(leftLabel(0)).toBe('오늘')
    expect(leftLabel(12)).toBe('12일 남음')
    expect(leftLabel(59)).toBe('59일 남음')
    expect(leftLabel(60)).toBe('2개월 남음')
  })
  it('날짜 글자는 올해가 아니면 해를 붙임', () => {
    expect(fmtDate('2026-12-03', today)).toBe('12월 3일')
    expect(fmtDate('2027-01-03', today)).toBe('2027년 1월 3일')
  })
})

describe('만기 줄', () => {
  const home = (expiry: string, contract: 'jeonse' | 'own' | null = 'jeonse') => ({ expiry, contract })
  it('만기일이 없거나 자가이거나 지났으면 없음', () => {
    expect(leaseRows(home(''), '2026-12-10')).toEqual([])
    expect(leaseRows(home('2027-12-10', 'own'), '2026-12-10')).toEqual([])
    expect(leaseRows(home('2026-12-09'), '2026-12-10')).toEqual([])
  })
  it('만기가 멀면 6개월 전 · 2개월 전 둘 다 앞날로', () => {
    const r = leaseRows(home('2027-12-10'), '2026-12-10')
    expect(r.map((x) => [x.key, x.alert, x.days])).toEqual([
      ['lease6', '2027-06-10', 182],
      ['lease2', '2027-10-10', 304],
    ])
  })
  it('6개월 전 알림은 시작 후 7일까지 0일로 남고 그 뒤 빠짐, 2개월 전이 이어짐', () => {
    expect(leaseRows(home('2027-06-10'), '2026-12-10').map((x) => [x.key, x.days])).toEqual([
      ['lease6', 0],
      ['lease2', 121],
    ])
    expect(leaseRows(home('2027-06-10'), '2026-12-17')[0].key).toBe('lease6')
    expect(leaseRows(home('2027-06-10'), '2026-12-18').map((x) => x.key)).toEqual(['lease2'])
  })
  it('만기 당일은 2개월 전 알림 창이 지나 아무것도 안 남음', () => {
    expect(leaseRows(home('2026-12-10'), '2026-12-10')).toEqual([])
  })
})

describe('줄 만들기', () => {
  const today = '2026-12-10'
  const tag = () => '교체'
  const late = it_({ id: 'w', last: '2026-06-07' }) // 2026-12-07 → 3일 지남
  const soon = it_({ id: 'p', name: '공기청정기 필터', last: '2026-06-15' }) // 12-15
  const later = it_({ id: 'e', name: '소화기', cycle: { n: 1, unit: 'year' }, last: '2026-06-01' }) // 2027-06-01
  it('늦음 먼저, 묶음 순서', () => {
    const rows = buildRows([soon, later, late], { expiry: '', contract: null }, today, tag)
    expect(rows.map((r) => r.itemId)).toEqual(['w', 'p', 'e'])
    expect(groupRows(rows).map((g) => g.bucket)).toEqual(['late', 'week', 'later'])
    expect(counts(rows)).toEqual({ late: 1, upcoming: 1 })
  })
  it('오늘 처리한 줄은 흐리게 남고 오늘 줄 · 건수에서 빠짐, 다음 날엔 보통 줄(다음 때)', () => {
    const done = it_({ id: 'w', last: '2026-12-10', undo: { date: today, was: '2026-12-07', logId: 'l', last: '2026-06-07' } })
    const rows = buildRows([done], { expiry: '', contract: null }, today, tag)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ done: true, bucket: 'late', next: '2027-06-10' })
    expect(todayRows(rows)).toEqual([])
    expect(counts(rows)).toEqual({ late: 0, upcoming: 0 })
    expect(buildRows([done], { expiry: '', contract: null }, '2026-12-11', tag)[0]).toMatchObject({ bucket: 'later', date: '2027-06-10' })
    expect(buildRows([done], { expiry: '', contract: null }, '2026-12-11', tag)[0].done).toBeUndefined()
  })
  it('오늘 줄: 늦은 일 전부, 아니면 미리 볼 때 안', () => {
    const lead0 = it_({ id: 'a', lead: 0, last: '2026-06-13' }) // 12-13, 3일 뒤, 당일만
    const lead7 = it_({ id: 'b', lead: 7, last: '2026-06-15' }) // 12-15, 5일 뒤
    const lead7far = it_({ id: 'c', lead: 7, last: '2026-06-20' }) // 12-20, 10일 뒤
    const rows = buildRows([lead0, lead7, lead7far, late], { expiry: '', contract: null }, today, tag)
    expect(todayRows(rows).map((r) => r.itemId)).toEqual(['w', 'b'])
    const lead14 = it_({ id: 'd', lead: 14, last: '2026-06-20' }) // 12-20, 10일 뒤
    expect(todayRows(buildRows([lead14], { expiry: '', contract: null }, today, tag)).map((r) => r.itemId)).toEqual(['d'])
  })
  it('만기 줄은 우리 집 이름표로 섞임', () => {
    const rows = buildRows([], { expiry: '2027-06-10', contract: 'jeonse' }, today, tag)
    expect(rows.map((r) => [r.title, r.tag, r.bucket])).toEqual([
      ['계약 만기 6개월 전', '우리 집', 'week'],
      ['계약 만기 2개월 전', '우리 집', 'later'],
    ])
  })
})

describe('쓰는 철에 밀린 일', () => {
  const ac = it_({ months: [6, 7, 8, 9], cycle: { n: 2, unit: 'week' }, last: '2026-08-01' })
  it('철이 지났으면 다음 철 첫날, 철이 오면 그 첫날부터 셈', () => {
    expect(nextDue(ac, '2026-09-20')).toBe('2026-08-15')
    expect(nextDue(ac, '2026-12-25')).toBe('2027-06-01')
    expect(nextDue(ac, '2027-06-03')).toBe('2027-06-01')
  })
  it('해를 넘기는 철 · 열두 달 모두', () => {
    const w = it_({ months: [11, 12, 1, 2], cycle: { n: 2, unit: 'week' }, last: '2026-01-10' })
    expect(nextDue(w, '2027-01-20')).toBe('2026-11-01')
    const all = it_({ months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], last: '2025-01-10' })
    expect(nextDue(all, '2026-12-25')).toBe('2025-07-10')
  })
  it('마지막 날을 모르는 물건도 철이 아니면 다음 철로', () => {
    expect(nextDue({ ...ac, last: '' }, '2026-12-25')).toBe('2027-06-01')
  })
})

describe('기준 달과 짧은 주기', () => {
  it('다음 때가 마지막으로 한 날보다 앞이 되지 않음', () => {
    const b = it_({ cycle: { n: 3, unit: 'month' }, baseMonth: 10, last: '2026-10-15' })
    expect(nextDue(b, '2026-12-25')).toBe('2027-10-01')
    expect(nextDue({ ...b, last: '2026-10-01' }, '2026-12-25')).toBe('2027-10-01')
  })
})

describe('물건 목록 도우미', () => {
  it('안 보이는 까닭', () => {
    const t = '2026-12-25'
    expect(hiddenWhy(it_(), t)).toBeNull()
    expect(hiddenWhy(it_({ on: false }), t)).toBeNull()
    expect(hiddenWhy(it_({ snoozeUntil: '2027-01-01' }), t)).toBe('snooze')
    expect(hiddenWhy(it_({ months: [6, 7] }), t)).toBe('season')
    expect(hiddenWhy(it_({ cycle: null, last: '2026-12-01' }), t)).toBe('done')
    expect(hiddenWhy(it_({ cycle: null, preset: 'water' }), t)).toBe('empty')
  })
  it('달 이름', () => {
    expect(monthsLabel([6, 7, 8, 9])).toBe('6~9월')
    expect(monthsLabel([12, 1, 2, 11])).toBe('11~2월')
    expect(monthsLabel([9, 3])).toBe('3, 9월')
    expect(monthsLabel([5])).toBe('5월')
    expect(monthsLabel([1, 2, 6])).toBe('1, 2, 6월')
  })
  it('다음 때 순, 없으면 뒤, 저장된 순서는 그대로', () => {
    const l = [it_({ id: 'n', cycle: null }), it_({ id: 'b', last: '2026-08-01' }), it_({ id: 'a', last: '2026-07-01' })]
    expect(sortByDue(l, '2026-12-25').map((i) => i.id)).toEqual(['a', 'b', 'n'])
    expect(l.map((i) => i.id)).toEqual(['n', 'b', 'a'])
  })
  it('두 해 넘게 남으면 년으로', () => {
    expect(leftLabel(729)).toBe('24개월 남음')
    expect(leftLabel(730)).toBe('2년 남음')
  })
})

describe('withRebuy (장보기 소모품 줄)', () => {
  it('날짜순으로 끼어들고 지난 것은 늦음으로 간다', () => {
    const rows = withRebuy([], [{ id: 'b', name: '세제', due: 3 }, { id: 'a', name: '휴지', due: -2 }], '2026-12-10')
    expect(rows.map((r) => [r.title, r.kind, r.bucket, r.date])).toEqual([
      ['휴지 다시 살 때', 'shop', 'late', '2026-12-08'],
      ['세제 다시 살 때', 'shop', 'week', '2026-12-13'],
    ])
  })
  it('관리 블록 건수에는 세지 않는다', () => {
    expect(counts(withRebuy([], [{ id: 'a', name: '휴지', due: 0 }], '2026-12-10'))).toEqual({ late: 0, upcoming: 0 })
  })
})
