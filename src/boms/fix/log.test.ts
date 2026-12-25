import { expect, test } from 'vitest'
import { addEntry, loadLog, LOG_KEY, parseNewParam, removeEntry, saveLog, toCsv, updateEntry, yearSummary, type LogInput } from './log'

const base: LogInput = { date: '2026-03-02', title: '변기 막힘', method: 'self', cost: 0, payer: 'me', vendor: '', phone: '', memo: '', hasPhoto: false }

function mem() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

test('저장 키는 합친 판 꼴', () => {
  expect(LOG_KEY).toBe('bom:fix-log:v1')
})

test('추가는 최신순, 같은 날은 나중 것이 위', () => {
  let l = addEntry([], base, 'a')
  l = addEntry(l, { ...base, date: '2026-05-01', title: '수전 교체' }, 'b')
  l = addEntry(l, { ...base, date: '2025-12-30' }, 'c')
  l = addEntry(l, base, 'd')
  expect(l.map((e) => e.id)).toEqual(['b', 'd', 'a', 'c'])
})

test('고치기와 지우기', () => {
  let l = addEntry([], base, 'a')
  l = updateEntry(l, 'a', { ...base, cost: 50000, method: 'pro' })
  expect(l[0].cost).toBe(50000)
  expect(l[0].id).toBe('a')
  expect(removeEntry(l, 'a')).toEqual([])
})

test('올해 합계와 건수: 연말 · 연초 경계', () => {
  let l = addEntry([], { ...base, date: '2026-01-01', cost: 50000 }, 'a')
  l = addEntry(l, { ...base, date: '2026-12-31', cost: 120000 }, 'b')
  l = addEntry(l, { ...base, date: '2025-12-31', cost: 999999 }, 'c')
  l = addEntry(l, { ...base, date: '2027-01-01', cost: 1 }, 'd')
  expect(yearSummary(l, 2026)).toEqual({ me: 170000, landlord: 0, split: 0, count: 2 })
  expect(yearSummary([], 2026)).toEqual({ me: 0, landlord: 0, split: 0, count: 0 })
  l = addEntry(l, { ...base, date: '2026-05-01', cost: 45000, payer: 'landlord' }, 'e')
  l = addEntry(l, { ...base, date: '2026-05-02', cost: 30000, payer: 'split' }, 'f')
  expect(yearSummary(l, 2026)).toEqual({ me: 170000, landlord: 45000, split: 30000, count: 4 })
})

test('저장과 불러오기, 깨진 값은 빈 목록', () => {
  const s = mem()
  expect(loadLog(s)).toEqual([])
  const l = addEntry([], base, 'a')
  saveLog(l, s)
  expect(loadLog(s)).toEqual(l)
  s.setItem(LOG_KEY, '깨진 값')
  expect(loadLog(s)).toEqual([])
  s.setItem(LOG_KEY, '{"a":1}')
  expect(loadLog(s)).toEqual([])
})

test('빠진 칸은 채우고 날짜 모양이 틀린 줄은 버림', () => {
  const s = mem()
  s.setItem(LOG_KEY, JSON.stringify([{ id: 'a', date: '2026-03-02', title: 'x', cost: 3000 }, { id: 'b', date: '어제', title: 'y', cost: 0 }]))
  const l = loadLog(s)
  expect(l).toHaveLength(1)
  expect(l[0]).toMatchObject({ method: 'self', payer: 'me', vendor: '', hasPhoto: false, cost: 3000 })
})

test('CSV: BOM, 쉼표 · 따옴표 · 줄바꿈 감싸기, 수식 막기', () => {
  const l = addEntry([], { ...base, method: 'pro', cost: 80000, payer: 'landlord', vendor: '김, 설비', phone: '010-1234-5678', memo: '"급함"\n=SUM(A1)' }, 'a')
  const csv = toCsv(l)
  expect(csv.startsWith('﻿날짜,증상,방법,비용(원),낸 사람,업체,전화,메모\r\n')).toBe(true)
  expect(csv).toContain('2026-03-02,변기 막힘,업체 부름,80000,집주인,"김, 설비",010-1234-5678,"""급함""\n=SUM(A1)"')
  expect(toCsv([])).toBe('﻿날짜,증상,방법,비용(원),낸 사람,업체,전화,메모\r\n')
  expect(toCsv(addEntry([], { ...base, title: '=1+1' }, 'z'))).toContain("'=1+1")
})

test('주소의 new 값', () => {
  expect(parseNewParam('?new=toilet-clog')).toBe('toilet-clog')
  expect(parseNewParam('')).toBeNull()
  expect(parseNewParam('?new=')).toBeNull()
})
