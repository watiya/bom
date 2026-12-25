import { describe, expect, it } from 'vitest'
import {
  addMonth, balancesOf, carryOf, collectTransfers, directRest, dueDate, fixedActive, fixedPending, fixedState, lastDay, minTransfers, personRows, ratioMoved, ratioTotal, remainingAfter, resplit, settle,
  sharesFor, spendFromFixed, spendProblem, totalsOf, daysToMonthEnd, type Fixed, type House, type MonthRec, type Spend,
} from './calc'

const house = (n = 3, extra: Partial<House> = {}): House => ({
  people: ['A', 'B', 'C', 'D', 'E'].slice(0, n).map((x) => ({ id: x, name: x })),
  mode: 'equal',
  ratio: {},
  created: '2026-12-01',
  ...extra,
})
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)
const spend = (payer: string, amount: number, h: House, mode: Spend['mode'] = { kind: 'default' }, fixedId?: string): Spend => ({
  id: `${payer}${amount}`, month: '2026-12', date: '2026-12-05', what: 'x', category: '그 밖', amount, payer, mode, shares: sharesFor(amount, payer, mode, h), origin: fixedId ? '고정비' : '직접', fixedId, at: '',
})

describe('적은 돈 고치기', () => {
  const by = (a: number, b: number) => house(2, { mode: 'ratio', ratio: { A: a, B: b } })
  const again = (s: Spend, amount: number, h: House) => resplit({ amount, payer: s.payer, mode: s.mode }, s, h)
  it('집 비율을 바꾼 뒤 금액만 고쳐도 그때 비율로 나눈다', () => {
    const s = spend('A', 10000, by(2, 1))
    expect(again(s, 900000, by(1, 1))).toEqual({ A: 600000, B: 300000 })
    expect(again(s, 900000, house(2))).toEqual({ A: 600000, B: 300000 })
    expect(ratioMoved(s, by(1, 1))).toBe(true)
    expect(ratioMoved(s, by(2, 1))).toBe(false)
    expect(ratioMoved(spend('A', 10000, by(2, 1), { kind: 'equal' }), by(1, 1))).toBe(false)
  })
  it('똑같이 나눴던 돈은 비율로 바꾼 뒤에도 똑같이', () => {
    expect(again(spend('A', 10001, house(2)), 5000, by(3, 1))).toEqual({ A: 2500, B: 2500 })
  })
  it('비율을 안 바꿨으면 지금 비율 그대로, 합은 금액과 같다', () => {
    const s = again(spend('B', 10000, by(7, 3)), 777, by(7, 3))
    expect(s).toEqual(sharesFor(777, 'B', { kind: 'default' }, by(7, 3)))
    expect(sum(s)).toBe(777)
  })
  it('나중에 온 사람은 끼지 않고 숨긴 사람 몫은 남는다', () => {
    const h = house(3)
    h.people[1].hidden = true
    expect(again(spend('A', 10000, house(2)), 6000, h)).toEqual({ A: 3000, B: 3000 })
  })
  it('나누는 법을 바꾸면 새로 고른 법으로', () => {
    expect(resplit({ amount: 10000, payer: 'A', mode: { kind: 'equal' } }, spend('A', 10000, by(3, 1)), by(3, 1))).toEqual({ A: 5000, B: 5000 })
  })
})

describe('몫 나누기', () => {
  it('똑같이 나누고 합이 금액과 같다', () => {
    const s = sharesFor(900000, 'A', { kind: 'equal' }, house())
    expect(s).toEqual({ A: 300000, B: 300000, C: 300000 })
  })
  it('나머지 원은 낸 사람 몫에 붙는다', () => {
    const s = sharesFor(10000, 'B', { kind: 'equal' }, house())
    expect(s).toEqual({ A: 3333, B: 3334, C: 3333 })
    expect(sum(s)).toBe(10000)
  })
  it('나머지가 2원이면 낸 사람이 2원 더', () => {
    const s = sharesFor(10001, 'C', { kind: 'equal' }, house())
    expect(s.C).toBe(3335)
    expect(sum(s)).toBe(10001)
  })
  it('낸 사람이 나누는 사람이 아니면 몫이 큰 사람에게 붙는다', () => {
    const s = sharesFor(10001, 'A', { kind: 'exclude', ids: ['A'] }, house())
    expect(sum(s)).toBe(10001)
    expect(s.A).toBeUndefined()
    expect(s.B + s.C).toBe(10001)
  })
  it('0원은 전부 0', () => {
    expect(sharesFor(0, 'A', { kind: 'equal' }, house())).toEqual({ A: 0, B: 0, C: 0 })
  })
  it('1명이면 그 사람이 전부', () => {
    expect(sharesFor(7777, 'A', { kind: 'equal' }, house(1))).toEqual({ A: 7777 })
  })
  it('1원을 셋이 나누면 낸 사람이 1원', () => {
    expect(sharesFor(1, 'C', { kind: 'equal' }, house())).toEqual({ A: 0, B: 0, C: 1 })
  })
  it('비율은 2 : 2 : 1', () => {
    const h = house(3, { mode: 'ratio', ratio: { A: 2, B: 2, C: 1 } })
    const s = sharesFor(100000, 'A', { kind: 'default' }, h)
    expect(s).toEqual({ A: 40000, B: 40000, C: 20000 })
    expect(ratioTotal(h)).toBe(5)
  })
  it('비율 나머지도 낸 사람에게', () => {
    const h = house(3, { mode: 'ratio', ratio: { A: 2, B: 2, C: 1 } })
    const s = sharesFor(1001, 'C', { kind: 'ratio' }, h)
    expect(sum(s)).toBe(1001)
    expect(s.C).toBe(200 + 1)
  })
  it('비율에 0 이나 빈 값은 1 로 본다', () => {
    const h = house(2, { mode: 'ratio', ratio: { A: 0 } })
    expect(sharesFor(100, 'A', { kind: 'ratio' }, h)).toEqual({ A: 50, B: 50 })
  })
  it('기본은 집 기본(똑같이 · 비율)을 따른다', () => {
    const h = house(2, { mode: 'ratio', ratio: { A: 3, B: 1 } })
    expect(sharesFor(400, 'A', { kind: 'default' }, h)).toEqual({ A: 300, B: 100 })
    expect(sharesFor(400, 'A', { kind: 'equal' }, h)).toEqual({ A: 200, B: 200 })
  })
  it('한 사람 몫은 그 사람이 전부', () => {
    expect(sharesFor(5000, 'A', { kind: 'one', id: 'C' }, house())).toEqual({ C: 5000 })
  })
  it('뺄 사람은 나머지가 똑같이', () => {
    expect(sharesFor(9000, 'A', { kind: 'exclude', ids: ['C'] }, house())).toEqual({ A: 4500, B: 4500 })
  })
  it('모두 빼면 전원이 나눈다', () => {
    expect(sharesFor(900, 'A', { kind: 'exclude', ids: ['A', 'B', 'C'] }, house())).toEqual({ A: 300, B: 300, C: 300 })
  })
  it('숨긴 사람은 새 몫에서 빠진다', () => {
    const h = house(3)
    h.people[2].hidden = true
    expect(sharesFor(1000, 'A', { kind: 'equal' }, h)).toEqual({ A: 500, B: 500 })
  })
})

describe('직접 금액', () => {
  it('합이 맞으면 0', () => expect(directRest(45000, { A: 20000, B: 10000, C: 15000 })).toBe(0))
  it('모자라면 남은 돈이 양수', () => expect(directRest(45000, { A: 20000, B: 10000, C: 5000 })).toBe(10000))
  it('넘치면 음수', () => expect(directRest(1000, { A: 800, B: 800 })).toBe(-600))
  it('빈 칸은 0 으로 센다', () => expect(directRest(1000, { A: 1000, B: NaN })).toBe(0))
  it('직접 금액 몫은 그대로', () => {
    expect(sharesFor(45000, 'C', { kind: 'direct', amounts: { A: 20000, B: 10000, C: 15000 } }, house())).toEqual({ A: 20000, B: 10000, C: 15000 })
  })
})

describe('저장 검사', () => {
  it('금액 0 이나 소수는 막는다', () => {
    expect(spendProblem(0, 'A', { kind: 'default' })).toBe('금액 필요')
    expect(spendProblem(10.5, 'A', { kind: 'default' })).toBe('금액 필요')
    expect(spendProblem(-1, 'A', { kind: 'default' })).toBe('금액 필요')
  })
  it('낸 사람이 없으면 막는다', () => expect(spendProblem(100, '', { kind: 'default' })).toBe('낸 사람 필요'))
  it('직접 금액 합 불일치는 막는다', () => {
    expect(spendProblem(100, 'A', { kind: 'direct', amounts: { A: 50 } })).toBe('합 불일치')
    expect(spendProblem(100, 'A', { kind: 'direct', amounts: { A: 50, B: 50 } })).toBeNull()
  })
})

describe('가장 적은 송금', () => {
  it('아무도 안 냈으면 줄이 없다', () => expect(minTransfers({})).toEqual([]))
  it('모두 0 이면 줄이 없다', () => expect(minTransfers({ A: 0, B: 0, C: 0 })).toEqual([]))
  it('1명이면 줄이 없다', () => expect(minTransfers({ A: 0 })).toEqual([]))
  it('둘이면 한 줄', () => expect(minTransfers({ A: 500, B: -500 })).toEqual([{ from: 'B', to: 'A', amount: 500 }]))
  it('시안 기본 세트: C → A, B → A', () => {
    const h = house()
    const sp = [spend('A', 900000, h, { kind: 'equal' }, 'f1'), spend('B', 120000, h, { kind: 'equal' }, 'f2'), spend('C', 45000, h), spend('A', 30000, h), spend('B', 21000, h)]
    const bal = balancesOf(sp)
    expect(bal).toEqual({ A: 558000, B: -231000, C: -327000 })
    expect(minTransfers(bal)).toEqual([
      { from: 'C', to: 'A', amount: 327000 },
      { from: 'B', to: 'A', amount: 231000 },
    ])
  })
  it('서로 맞아떨어지는 두 묶음은 두 줄만', () => {
    // A 는 B 에게 100, C 는 D 에게 50: 네 사람이어도 두 줄
    const t = minTransfers({ A: -100, B: 100, C: -50, D: 50 })
    expect(t.length).toBe(2)
    expect(t).toContainEqual({ from: 'A', to: 'B', amount: 100 })
    expect(t).toContainEqual({ from: 'C', to: 'D', amount: 50 })
  })
  it('묶이지 않는 넷은 세 줄', () => {
    const t = minTransfers({ A: 100, B: 30, C: -60, D: -70 })
    expect(t.length).toBe(3)
  })
  it('송금 줄을 모두 따르면 잔액이 0', () => {
    const bal = { A: 700, B: -100, C: -250, D: -350, E: 0 }
    const t = minTransfers(bal)
    const rest = remainingAfter(bal, t.map((x) => ({ ...x, at: '' })))
    expect(rest).toEqual({})
    expect(t.length).toBeLessThanOrEqual(3)
  })
  it('다섯 명 두 묶음(2 + 3)은 세 줄', () => {
    const t = minTransfers({ A: 10, B: -10, C: 30, D: -20, E: -10 })
    expect(t.length).toBe(3)
  })
  it('큰 금액끼리 먼저 짝짓는다', () => {
    const t = minTransfers({ A: 300, B: 200, C: -400, D: -100 })
    expect(t[0].amount).toBe(300)
    expect(t[0]).toEqual({ from: 'C', to: 'A', amount: 300 })
  })
  it('1원 잔액도 보낸다', () => expect(minTransfers({ A: 1, B: -1 })).toEqual([{ from: 'B', to: 'A', amount: 1 }]))
})

describe('한 사람에게 모으기', () => {
  it('받을 돈이 가장 큰 사람에게 모인다', () => {
    expect(collectTransfers({ A: 558000, B: -231000, C: -327000 })).toEqual([
      { from: 'C', to: 'A', amount: 327000 },
      { from: 'B', to: 'A', amount: 231000 },
    ])
  })
  it('다른 받을 사람은 모으는 사람에게서 받는다', () => {
    const t = collectTransfers({ A: 500, B: 100, C: -600 })
    expect(t).toContainEqual({ from: 'C', to: 'A', amount: 600 })
    expect(t).toContainEqual({ from: 'A', to: 'B', amount: 100 })
    expect(t.length).toBe(2)
  })
  it('따라 하면 잔액이 0', () => {
    const bal = { A: 500, B: 100, C: -600 }
    expect(remainingAfter(bal, collectTransfers(bal).map((x) => ({ ...x, at: '' })))).toEqual({})
  })
  it('빈 잔액은 줄이 없다', () => expect(collectTransfers({})).toEqual([]))
})

describe('사람별 · 합계', () => {
  it('낸 돈 · 몫 · 차이', () => {
    const h = house()
    const sp = [spend('A', 900, h), spend('B', 300, h)]
    const rows = personRows(['A', 'B', 'C'], sp)
    expect(rows).toEqual([
      { id: 'A', paid: 900, share: 400, carry: 0, diff: 500 },
      { id: 'B', paid: 300, share: 400, carry: 0, diff: -100 },
      { id: 'C', paid: 0, share: 400, carry: 0, diff: -400 },
    ])
  })
  it('이월을 더한다', () => {
    expect(personRows(['A'], [], { A: 700 })[0].diff).toBe(700)
  })
  it('합계는 고정비와 쓴 돈', () => {
    const h = house()
    expect(totalsOf([spend('A', 900, h, { kind: 'equal' }, 'f'), spend('B', 100, h)])).toEqual({ fixed: 900, spent: 100, all: 1000 })
  })
  it('기록이 없으면 합계 0', () => expect(totalsOf([])).toEqual({ fixed: 0, spent: 0, all: 0 }))
})

describe('보냄 표시 · 차액 줄', () => {
  const bal = { A: 558000, B: -231000, C: -327000 }
  const m = (from: string, to: string, amount: number) => ({ from, to, amount, at: '' })
  it('아무도 안 보냈으면 줄 둘, 안 보냄', () => {
    const s = settle(bal, [])
    expect(s.lines.map((l) => l.sent)).toEqual([false, false])
    expect(s.open).toBe(2)
    expect(s.done).toBe(false)
    expect(s.changed).toBe(false)
  })
  it('한 줄 보냄: 남은 줄 하나', () => {
    const s = settle(bal, [m('C', 'A', 327000)])
    expect(s.open).toBe(1)
    expect(s.lines.filter((l) => l.sent).length).toBe(1)
    expect(s.done).toBe(false)
  })
  it('둘 다 보냄: 끝', () => {
    const s = settle(bal, [m('C', 'A', 327000), m('B', 'A', 231000)])
    expect(s.done).toBe(true)
    expect(s.open).toBe(0)
  })
  it('쓴 돈이 바뀌면 차액 줄', () => {
    const sent = [m('C', 'A', 327000), m('B', 'A', 231000)]
    const bal2 = { A: 570000, B: -237000, C: -333000 }
    const s = settle(bal2, sent)
    expect(s.changed).toBe(true)
    expect(s.sentLines.length).toBe(2)
    expect(s.diff).toEqual([
      { from: 'B', to: 'A', amount: 6000 },
      { from: 'C', to: 'A', amount: 6000 },
    ])
    expect(s.done).toBe(false)
  })
  it('차액을 다 보내면 끝', () => {
    const sent = [m('C', 'A', 327000), m('B', 'A', 231000), m('C', 'A', 6000), m('B', 'A', 6000)]
    const s = settle({ A: 570000, B: -237000, C: -333000 }, sent)
    expect(s.done).toBe(true)
  })
  it('쓴 돈이 지워져 보낸 돈이 더 많으면 받는 쪽이 되돌려 줄 차액', () => {
    const s = settle({ A: 100, B: -100 }, [m('B', 'A', 150)])
    expect(s.changed).toBe(true)
    expect(s.diff).toEqual([{ from: 'A', to: 'B', amount: 50 }])
  })
  it('보낸 표시가 없고 잔액이 0 이면 끝 아님(보낼 돈 없음)', () => {
    const s = settle({}, [])
    expect(s.done).toBe(false)
    expect(s.lines).toEqual([])
  })
  it('모으기 방식으로 보낸 표시도 맞춰 읽는다', () => {
    const b = { A: 500, B: 100, C: -600 }
    const s = settle(b, [m('C', 'A', 600)], 'collect')
    expect(s.changed).toBe(false)
    expect(s.open).toBe(1)
  })
  it('남은 돈은 다음 달 이월', () => {
    expect(carryOf(bal, [m('C', 'A', 327000)])).toEqual({ A: 231000, B: -231000 })
    expect(carryOf(bal, [m('C', 'A', 327000), m('B', 'A', 231000)])).toEqual({})
  })
  it('이월을 받은 달의 잔액에 더해진다', () => {
    const h = house(2)
    const b = balancesOf([spend('A', 1000, h)], { A: 231, B: -231 })
    expect(b).toEqual({ A: 731, B: -731 })
  })
})

describe('달 · 날짜', () => {
  it('달 더하기', () => {
    expect(addMonth('2026-12', 1)).toBe('2027-01')
    expect(addMonth('2026-01', -1)).toBe('2025-12')
    expect(addMonth('2026-05', 0)).toBe('2026-05')
  })
  it('말일', () => {
    expect(lastDay('2026-02')).toBe(28)
    expect(lastDay('2028-02')).toBe(29)
    expect(lastDay('2026-12')).toBe(31)
  })
  it('나가는 날: 31일은 짧은 달 말일로, 0 은 말일', () => {
    expect(dueDate({ day: 31 }, '2026-02')).toBe('2026-02-28')
    expect(dueDate({ day: 0 }, '2026-04')).toBe('2026-04-30')
    expect(dueDate({ day: 5 }, '2026-04')).toBe('2026-04-05')
  })
  it('달 끝까지 남은 날', () => {
    expect(daysToMonthEnd('2026-12-31')).toBe(0)
    expect(daysToMonthEnd('2026-12-25')).toBe(6)
  })
})

describe('고정비', () => {
  const fx = (p: Partial<Fixed>): Fixed => ({ id: 'f1', name: '월세', amountMode: 'same', amount: 900000, payer: 'A', day: 1, mode: { kind: 'equal' }, start: '2026-11', ...p })
  const rec = (ids: string[]): MonthRec => ({ inserted: ids, sent: [] })
  it('시작 달 전에는 나가지 않는다', () => {
    expect(fixedActive(fx({}), '2026-10')).toBe(false)
    expect(fixedActive(fx({}), '2026-11')).toBe(true)
  })
  it('그만 낸 달부터는 나가지 않는다', () => {
    const f = fx({ end: '2027-01' })
    expect(fixedActive(f, '2026-12')).toBe(true)
    expect(fixedActive(f, '2027-01')).toBe(false)
  })
  it('상태: 넣음 · 금액 필요 · 넣기 전', () => {
    expect(fixedState(fx({}), rec(['f1']))).toBe('done')
    expect(fixedState(fx({ amountMode: 'var' }), undefined)).toBe('need')
    expect(fixedState(fx({}), undefined)).toBe('todo')
  })
  it('넣기 전 목록', () => {
    const list = [fx({}), fx({ id: 'f2', name: '인터넷' }), fx({ id: 'f3', start: '2027-01' })]
    expect(fixedPending(list, '2026-12', rec(['f1'])).map((f) => f.id)).toEqual(['f2'])
  })
  it('쓴 돈으로 넣으면 고정비 꼬리표와 몫이 붙는다', () => {
    const s = spendFromFixed(fx({ day: 0 }), '2026-12', 900000, house(), 'x', 't')
    expect(s.fixedId).toBe('f1')
    expect(s.date).toBe('2026-12-31')
    expect(s.origin).toBe('고정비')
    expect(sum(s.shares)).toBe(900000)
  })
})
