// 돈 계산을 시드 고정 무작위로 많이 돌린다. 깨지면 같은 시드로 그대로 다시 나온다
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  activePeople, addMonth, balancesOf, carryOf, collectTransfers, minTransfers, monthOf, peopleInMonth, personRows, remainingAfter, resplit, settle, sharesFor,
  type Fixed, type House, type Spend, type SpendMode,
} from './calc'
import { build, linkDataOf, rowsOf, unpack } from './link'
import {
  buildSpend, closeMonth, insertFixed, loadFixed, loadMonths, loadSpends, markSent, monthBalances, monthView, personUsed, putSpend, removeSpend, reopenMonth, saveFixed, saveHouse, saveMonths, saveSpends,
} from './store'

function rng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1))
  const pick = <T,>(l: T[]): T => l[int(0, l.length - 1)]
  return { next, int, pick }
}
type R = ReturnType<typeof rng>

const total = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)
const zero = (o: Record<string, number>) => Object.keys(o).length === 0

function makeHouse(r: R, n = r.int(2, 5)): House {
  const people = Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `사람${i + 1}`, memo: `은행비밀계좌${i + 1}` }))
  return { people, mode: r.pick(['equal', 'ratio'] as const), ratio: Object.fromEntries(people.map((p) => [p.id, r.int(1, 9)])), created: '2026-01-01' }
}

const makeAmount = (r: R) => (r.next() < 0.2 ? r.int(1, 7) : r.next() < 0.5 ? r.int(1, 3000) * 100 : r.int(1, 3_000_000))

function makeMode(r: R, h: House, amount: number): SpendMode {
  const ids = activePeople(h).map((p) => p.id)
  switch (r.int(0, 5)) {
    case 0:
      return { kind: 'equal' }
    case 1:
      return { kind: 'ratio' }
    case 2:
      return { kind: 'one', id: r.pick(ids) }
    case 3:
      return { kind: 'exclude', ids: ids.filter(() => r.next() < 0.4) }
    case 4: {
      const amounts: Record<string, number> = {}
      let rest = amount
      ids.forEach((id, i) => {
        amounts[id] = i === ids.length - 1 ? rest : r.int(0, rest)
        rest -= amounts[id]
      })
      return { kind: 'direct', amounts }
    }
    default:
      return { kind: 'default' }
  }
}

let seq = 0
function makeSpend(r: R, h: House, month = '2026-12'): Spend {
  const amount = makeAmount(r)
  const mode = makeMode(r, h, amount)
  return buildSpend({ id: `s${++seq}`, date: `${month}-${String(r.int(1, 28)).padStart(2, '0')}`, what: '장보기', category: '장보기', amount, payer: r.pick(activePeople(h)).id, mode, origin: '직접', at: String(seq) }, h)
}

const hideSome = (r: R, h: House): House => ({ ...h, people: h.people.map((p, i) => (i > 0 && r.next() < 0.35 ? { ...p, hidden: true } : p)) })

describe('무작위: 몫과 송금', () => {
  it('몫의 합 = 금액, 음수 몫 없음, 끝수는 사람 수보다 작음 (4,000건)', () => {
    const r = rng(20261225)
    for (let k = 0; k < 4000; k++) {
      const h = hideSome(r, makeHouse(r))
      const s = makeSpend(r, h)
      expect(total(s.shares)).toBe(s.amount)
      expect(Object.values(s.shares).every((n) => Number.isInteger(n) && n >= 0)).toBe(true)
      const act = new Set(activePeople(h).map((p) => p.id))
      expect(Object.keys(s.shares).every((id) => act.has(id))).toBe(true)
    }
  })

  it('받을 돈 합 = 보낼 돈 합, 두 방식 모두 보내고 나면 전부 0 (3,000달)', () => {
    const r = rng(7)
    for (let k = 0; k < 3000; k++) {
      let h = makeHouse(r)
      const spends: Spend[] = []
      for (let i = r.int(1, 12); i > 0; i--) {
        if (r.next() < 0.1) h = hideSome(r, h)
        spends.push(makeSpend(r, h))
      }
      const bal = balancesOf(spends)
      expect(total(bal)).toBe(0)
      const rows = personRows(peopleInMonth(h, spends, { sent: [] }), spends)
      expect(rows.reduce((a, x) => a + Math.max(0, x.diff), 0)).toBe(rows.reduce((a, x) => a + Math.max(0, -x.diff), 0))
      expect(rows.reduce((a, x) => a + x.paid, 0)).toBe(rows.reduce((a, x) => a + x.share, 0))
      const min = minTransfers(bal)
      const col = collectTransfers(bal)
      for (const plan of [min, col]) {
        expect(plan.every((t) => t.amount > 0 && t.from !== t.to)).toBe(true)
        expect(zero(remainingAfter(bal, plan))).toBe(true)
      }
      expect(min.length).toBeLessThanOrEqual(col.length)
    }
  })

  it('보냄 표시 뒤 지출을 고쳐도, 차액까지 보내면 전부 0 (3,000번)', () => {
    const r = rng(99)
    let changed = 0
    for (let k = 0; k < 3000; k++) {
      const h = makeHouse(r)
      let spends = Array.from({ length: r.int(1, 8) }, () => makeSpend(r, h))
      const mode = r.pick(['min', 'collect'] as const)
      let st = settle(balancesOf(spends), [], mode)
      const sent = st.lines.filter(() => r.next() < 0.6).map((l) => ({ from: l.from, to: l.to, amount: l.amount, at: '' }))
      st = settle(balancesOf(spends), sent, mode)
      expect(st.changed).toBe(false)
      const later = hideSome(r, h)
      const i = r.int(0, spends.length - 1)
      const old = spends[i]
      const roll = r.next()
      if (roll < 0.25) spends = spends.filter((_, x) => x !== i)
      else if (roll < 0.4) spends = [...spends, makeSpend(r, later)]
      else {
        const amount = makeAmount(r)
        const next = { ...old, amount, mode: old.mode.kind === 'direct' ? ({ kind: 'equal' } as const) : old.mode }
        spends = spends.map((s, x) => (x === i ? buildSpend(next, later, old) : s))
        expect(total(spends[i].shares)).toBe(amount)
      }
      const bal = balancesOf(spends)
      const after = settle(bal, sent, mode)
      if (after.changed) changed++
      const todo = after.changed ? after.diff : after.lines.filter((l) => !l.sent)
      expect(zero(remainingAfter(bal, [...sent, ...todo]))).toBe(true)
      const end = settle(bal, [...sent, ...todo.map((t) => ({ ...t, at: '' }))], mode)
      expect(end.open).toBe(0)
      expect(zero(end.remaining)).toBe(true)
    }
    expect(changed).toBeGreaterThan(500)
  })
})

describe('이미 적은 돈 고치기', () => {
  const r = rng(1)
  const h: House = { ...makeHouse(r, 3), mode: 'equal' }
  const old: Spend = { ...makeSpend(r, h), amount: 30000, payer: 'p1', mode: { kind: 'default' }, shares: sharesFor(30000, 'p1', { kind: 'default' }, h) }
  const gone: House = { ...h, people: [...h.people.map((p) => (p.id === 'p3' ? { ...p, hidden: true } : p)), { id: 'p4', name: '새 사람' }] }
  it('돈에 관한 값이 그대로면 몫도 그대로', () => expect(resplit(old, old, gone)).toEqual({ p1: 10000, p2: 10000, p3: 10000 }))
  it('금액만 고치면 그때 나눈 사람끼리. 숨긴 사람 몫이 남고 새 사람은 안 낌', () => expect(resplit({ ...old, amount: 60000 }, old, gone)).toEqual({ p1: 20000, p2: 20000, p3: 20000 }))
  it('나누는 법을 바꾸면 지금 사람까지 넣어 다시 나눔', () => expect(Object.keys(resplit({ ...old, mode: { kind: 'equal' } }, old, gone)).sort()).toEqual(['p1', 'p2', 'p3', 'p4']))
})

describe('저장까지 거친 달 넘김', () => {
  beforeEach(() => {
    const m = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) })
  })
  afterEach(() => vi.unstubAllGlobals())

  const FIRST = '2026-09'
  const MONTHS = Array.from({ length: 5 }, (_, i) => addMonth(FIRST, i))

  /** 마감한 달 다음 달의 이월은 늘 그 달에 남은 돈, 안 마감한 달 다음 달에는 이월이 없다 */
  function checkChain() {
    for (const m of MONTHS) {
      const v = monthView(m)
      const next = monthView(addMonth(m, 1)).rec
      expect(next.carry ?? {}).toEqual(v.closed ? carryOf(monthBalances(v), v.rec.sent) : {})
      expect(total(monthBalances(v))).toBe(0)
    }
  }

  it('적기 · 고치기 · 지우기 · 보냄 · 마감 · 풀기를 섞어도 이월이 맞음 (150집 x 40번)', () => {
    const r = rng(4242)
    for (let k = 0; k < 150; k++) {
      let h = makeHouse(r)
      saveHouse(h)
      saveSpends([])
      saveMonths({})
      for (let step = 0; step < 40; step++) {
        const m = r.pick(MONTHS)
        const v = monthView(m)
        const roll = r.next()
        if (v.closed) {
          if (roll < 0.4) reopenMonth(m)
        } else if (roll < 0.4) putSpend(makeSpend(r, h, m))
        else if (roll < 0.5 && v.spends.length) removeSpend(r.pick(v.spends).id)
        else if (roll < 0.6 && v.spends.length) {
          const s = r.pick(v.spends)
          if (s.mode.kind !== 'direct') putSpend(buildSpend({ ...s, amount: makeAmount(r) }, h, s))
        } else if (roll < 0.75) {
          const st = settle(monthBalances(v), v.rec.sent)
          const l = (st.changed ? st.diff : st.lines.filter((x) => !x.sent))[0]
          if (l) markSent(m, l.from, l.to, l.amount)
        } else if (roll < 0.95) closeMonth(m)
        else h = hideSome(r, h)
        checkChain()
      }
      // 앞에서부터 모두 마감하고 마지막 남은 줄을 보내면 온 집이 0
      for (const m of MONTHS) closeMonth(m)
      checkChain()
      const last = monthBalances(monthView(addMonth(MONTHS[4], 1)))
      expect(zero(remainingAfter(last, minTransfers(last)))).toBe(true)
    }
  })

  it('가운데 달을 풀어 고치고 다시 마감하면 뒤에 마감한 달까지 다시 셈', () => {
    const h: House = { people: [{ id: 'p1', name: '가' }, { id: 'p2', name: '나' }], mode: 'equal', ratio: {}, created: '' }
    const sp = (id: string, date: string, amount: number) => buildSpend({ id, date, what: 'x', category: '그 밖', amount, payer: 'p1', mode: { kind: 'default' }, origin: '직접', at: id }, h)
    putSpend(sp('a', '2026-10-05', 10000))
    closeMonth('2026-10')
    closeMonth('2026-11')
    expect(loadMonths()['2026-12'].carry).toEqual({ p1: 5000, p2: -5000 })
    reopenMonth('2026-10')
    expect(loadMonths()['2026-12'].carry).toBeUndefined()
    putSpend(sp('a', '2026-10-05', 30000))
    closeMonth('2026-10')
    expect(loadMonths()['2026-12'].carry).toEqual({ p1: 15000, p2: -15000 })
  })

  it('고정비: 같은 달 두 번 안 들어가고, 지우면 다시 넣을 수 있고, 다음 달에도 이어짐', () => {
    const h: House = { people: [{ id: 'p1', name: '가' }, { id: 'p2', name: '나' }], mode: 'equal', ratio: {}, created: '' }
    const f: Fixed = { id: 'f', name: '관리비', amountMode: 'var', amount: 0, payer: 'p1', day: 0, mode: { kind: 'equal' }, start: '2026-11', pair: 'mgmt' }
    saveFixed([f])
    insertFixed(f, '2026-11', 125001, h)
    insertFixed(f, '2026-11', 125001, h)
    expect(loadSpends().length).toBe(1)
    expect(loadSpends()[0]).toMatchObject({ date: '2026-11-30', amount: 125001, shares: { p1: 62501, p2: 62500 } })
    expect(loadFixed()[0].amount).toBe(125001)
    removeSpend(loadSpends()[0].id)
    expect(loadMonths()['2026-11'].inserted).toEqual([])
    insertFixed(f, '2026-11', 90000, h)
    closeMonth('2026-11')
    insertFixed(f, '2026-12', 80000, h)
    expect(loadSpends().map((s) => monthOf(s.date))).toEqual(['2026-11', '2026-12'])
    expect(monthBalances(monthView('2026-12'))).toEqual({ p1: 85000, p2: -85000 })
  })

  it('기록 있는 사람만 「지우기」 막음', () => {
    const h: House = { people: [{ id: 'p1', name: '가' }, { id: 'p2', name: '나' }], mode: 'equal', ratio: {}, created: '' }
    putSpend(buildSpend({ id: 'a', date: '2026-10-05', what: 'x', category: '그 밖', amount: 10, payer: 'p1', mode: { kind: 'default' }, origin: '직접', at: '' }, h))
    expect([personUsed('p1'), personUsed('p2'), personUsed('p3')]).toEqual([true, true, false])
  })
})

describe('함께 보기 링크', () => {
  const month = (r: R, n: number) => {
    const h = makeHouse(r)
    const spends = Array.from({ length: n }, () => makeSpend(r, h))
    const bal = balancesOf(spends)
    return { h, spends, bal, lines: r.next() < 0.5 ? minTransfers(bal) : collectTransfers(bal) }
  }
  it('만들고 풀면 그대로, 송금 줄과 사람별 차액이 맞고 계좌 메모는 없음 (200달)', async () => {
    const r = rng(31)
    for (let k = 0; k < 200; k++) {
      const { h, spends, lines } = month(r, r.int(1, 20))
      const { data } = linkDataOf('2026-12', h, spends, { sent: [] }, lines, 1)
      const got = await unpack((await build(data))!.fragment)
      expect(got).toEqual(data)
      expect(JSON.stringify(got)).not.toContain('비밀계좌')
      expect(rowsOf(got!).reduce((a, s) => a + s.amount, 0)).toBe(spends.reduce((a, s) => a + s.amount, 0))
      const left = got!.pp.map((p) => p[0] - p[1])
      for (const [f, t, a] of got!.tr) {
        left[f] += a
        left[t] -= a
      }
      expect(left.every((x) => x === 0)).toBe(true)
    }
  })
  it('어디서 잘려도 열 수 없는 링크로 떨어짐', async () => {
    const { h, spends, lines } = month(rng(5), 12)
    const frag = (await build(linkDataOf('2026-12', h, spends, { sent: [] }, lines, 1).data))!.fragment
    for (let i = 0; i < frag.length; i += 3) expect(await unpack(frag.slice(0, i))).toBeNull()
  })
  it('아주 긴 달은 8,000자 안에서 요약만 싣고 송금 줄은 그대로', async () => {
    const r = rng(6)
    const { h, spends, lines } = month(r, 900)
    const long = spends.map((s) => ({ ...s, what: Array.from({ length: 12 }, () => String.fromCharCode(r.int(0xac00, 0xd7a3))).join('') }))
    const { data } = linkDataOf('2026-12', h, long, { sent: [] }, lines, 1)
    const b = (await build(data))!
    expect(b.summary).toBe(true)
    expect(b.fragment.length).toBeLessThanOrEqual(8000)
    const got = await unpack(b.fragment)
    expect(got?.sp).toBeUndefined()
    expect(got?.tr).toEqual(data.tr)
  })
  it('숨긴 사람도 그 달 기록이나 보냄이 있으면 실림', () => {
    const h: House = { people: [{ id: 'p1', name: '가' }, { id: 'p2', name: '나', hidden: true }], mode: 'equal', ratio: {}, created: '' }
    const sent = [{ from: 'p2', to: 'p1', amount: 500, at: '' }]
    const st = settle({}, sent)
    expect(linkDataOf('2026-12', h, [], { sent }, st.diff, 1).data).toMatchObject({ n: ['가', '나'], tr: [[0, 1, 500]] })
  })
  it('보낸 뒤 금액이 바뀌어도 보낸 줄과 차액 줄을 합하면 사람별 차액과 같음 (200달)', () => {
    const r = rng(47)
    for (let k = 0; k < 200; k++) {
      const { h, spends, bal } = month(r, r.int(2, 12))
      const sent = settle(bal, []).lines.filter(() => r.next() < 0.6).map((l) => ({ from: l.from, to: l.to, amount: l.amount, at: '' }))
      const now = r.next() < 0.5 ? spends.slice(1) : spends
      const st = settle(balancesOf(now), sent)
      const { data } = linkDataOf('2026-12', h, now, { sent }, st.changed ? [...st.diff, ...st.sentLines] : st.lines, 1)
      expect(data.tr.filter((t) => t[3]).length).toBe(sent.length)
      const left = data.pp.map((p) => p[0] - p[1])
      for (const [f, t, a] of data.tr) {
        left[f] += a
        left[t] -= a
      }
      expect(left.every((x) => x === 0)).toBe(true)
    }
  })
  it('이월 자리에 숫자가 아닌 값이 오면 안 엶', async () => {
    const bad = { v: 1, m: '2026-12', t: 1, n: ['가'], tr: [], pp: [[1, 1, 'x']] }
    expect(await unpack('j' + btoa(unescape(encodeURIComponent(JSON.stringify(bad)))))).toBeNull()
  })
})
