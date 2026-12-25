import { describe, expect, it } from 'vitest'
import { EMPTY_HOME } from '../../lib/home'
import { contractDraft, EMPTY_CONTRACT, normalizeCandidates, signContract, toggleCompare } from './candidates'
import { checkedCount, CHECKS, checksFor } from './contract'
import { cleanAmount, cleanArea, cleanRent, DEP_DIGITS, money, toNum } from './rent'
import { byDue, itemsFor, dueText, weekTitle } from './tasks'

describe('적은 금액', () => {
  it('반올림하지 않고 보여 줌', () => {
    expect(money(19500)).toBe('1억 9,500만')
    expect(money(5500)).toBe('5,500만')
    expect(money(5000)).toBe('5천')
    expect(money(12000)).toBe('1억 2천')
    expect(money(30000)).toBe('3억')
    expect(money(500)).toBe('500만')
    expect(money(0)).toBe('0만')
  })
  it('칸에는 숫자만, 자릿수 한도까지', () => {
    expect(cleanAmount('1억 2,000', DEP_DIGITS)).toBe('12000')
    expect(cleanAmount('-0050', DEP_DIGITS)).toBe('50')
    expect(cleanAmount('123456789012', DEP_DIGITS)).toBe('1234567')
    expect(cleanArea('59.123㎡')).toBe('59.12')
    expect(cleanArea('1.2.3')).toBe('1.2')
    expect(toNum('abc')).toBe(0)
  })
})

describe('비교에 올릴 후보', () => {
  it('셋이 차면 먼저 고른 것을 내보내고, 둘 아래로는 안 빠짐', () => {
    expect(toggleCompare(['a', 'b', 'c'], 'd')).toEqual(['b', 'c', 'd'])
    expect(toggleCompare(['a', 'b', 'c'], 'b')).toEqual(['a', 'c'])
    expect(toggleCompare(['a', 'b'], 'b')).toEqual(['a', 'b'])
  })
})

describe('이 집으로 계약', () => {
  const today = '2026-12-25'
  it('빈 우리 집에는 후보 이름과 거래를 채움', () => {
    expect(contractDraft(EMPTY_HOME, { name: '역삼 빌라', deal: 'wolse' }, today)).toMatchObject({ address: '역삼 빌라', contract: 'monthly' })
  })
  it('적어 둔 주소 · 반전세 · 앞날 이사일은 그대로', () => {
    const home = { ...EMPTY_HOME, address: '지금 집', contract: 'half' as const, moveDate: '2027-01-10' }
    expect(contractDraft(home, { name: 'x', deal: 'wolse' }, today)).toEqual(home)
  })
  it('지난 이사일은 비움', () => {
    expect(contractDraft({ ...EMPTY_HOME, moveDate: '2024-03-01' }, { name: 'x', deal: 'jeonse' }, today).moveDate).toBe('')
  })
  it('같은 집을 다시 누르면 체크가 남고 다른 집이면 새로 셈', () => {
    const a = { ...signContract(EMPTY_CONTRACT, 'a', today), checks: { reg: true }, stage: 'find' as const }
    expect(signContract(a, 'a', today)).toMatchObject({ checks: { reg: true }, stage: null })
    expect(signContract(a, 'b', today)).toMatchObject({ candidateId: 'b', checks: {} })
  })
})

describe('자가와 세입자의 차이', () => {
  it('자가면 확정일자 · 특약 · 보증보험 · 선순위 보증금을 뺌', () => {
    const own = itemsFor('2027-01-10', {}, 'own')
    const rent = itemsFor('2027-01-10', {}, 'jeonse')
    expect(rent.length - own.length).toBe(2)
    expect(own.some((i) => i.task.id === 'fixed')).toBe(false)
    expect(checksFor('own').map((c) => c.id)).toEqual(['reg', 'bld'])
    expect(checksFor('half')).toHaveLength(CHECKS.length)
    expect(checkedCount({ reg: true, special: true }, checksFor('own'))).toBe(1)
  })
})

describe('전월세 신고', () => {
  const report = (signedAt?: string) => itemsFor('2027-02-10', {}, 'jeonse', signedAt).find((i) => i.task.id === 'report')!
  it('기한은 이사일이 아니라 계약한 날에서 30일', () => {
    expect(report('2026-12-25').due).toBe('2027-01-24')
    expect(dueText(report('2026-12-25'))).toBe('기한 1월 24일')
  })
  it('계약한 날을 모르면 날짜 대신 세는 법', () => {
    expect(dueText(report())).toBe('계약한 날부터 30일 안')
  })
  it('자가는 없음', () => {
    expect(itemsFor('2027-02-10', {}, 'own').some((i) => i.task.id === 'report')).toBe(false)
  })
})

describe('이사 주간', () => {
  it('제목은 이사일이 지나면 지난 날로', () => {
    expect([weekTitle(3), weekTitle(0), weekTitle(-3)]).toEqual(['이사일까지 D-3', '오늘 이사', '이사한 지 3일'])
  })
  it('기한이 이른 일부터', () => {
    const due = byDue(itemsFor('2027-01-10', {})).map((i) => i.due)
    expect(due).toEqual([...due].sort())
  })
})

describe('월세 소수와 후보 한도', () => {
  it('52만 5천원을 한 글자씩 쳐도 10배가 되지 않는다', () => {
    let v = ''
    for (const ch of '52.5') v = cleanRent(v + ch)
    expect(v).toBe('52.5')
    expect(money(toNum(v))).toBe('52.5만')
    expect(cleanRent('52.55')).toBe('52.5')
    expect(cleanRent('1,250')).toBe('1250')
    expect(money(19500)).toBe('1억 9,500만')
  })
  it('지난 후보가 많아도 새로 담은 후보가 남는다', () => {
    const c = (i: number, past: boolean) => ({ id: `${past}${i}`, name: `집 ${i}`, past })
    const list = normalizeCandidates([...Array.from({ length: 28 }, (_, i) => c(i, true)), ...Array.from({ length: 4 }, (_, i) => c(i, false))])
    expect(list.filter((x) => !x.past)).toHaveLength(4)
    expect(list).toHaveLength(32)
  })
})
