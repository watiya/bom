import { describe, expect, it } from 'vitest'
import { addCandidate, archiveMove, CAND_MAX, comparable, current, EMPTY_CONTRACT, isContracted, normalizeCandidates, normalizeContract, pastOnes, priceText, type Candidate } from './candidates'
import { normalizeChecks } from './contract'
import { won } from './rent'

const c = (id: string, o: Partial<Candidate> = {}): Candidate => ({ id, name: `건물${id}`, deal: 'jeonse', type: 'apt', dep: 30000, rent: 0, area: 30, floor: '', vs: null, memo: '', photos: [], addedAt: '2026-12-01', past: false, ...o })

describe('후보 저장값', () => {
  it('이름 없는 항목과 잘못된 값은 거름', () => {
    const l = normalizeCandidates([{ id: 'a', name: ' 건물 ', deal: 'x', type: 'zzz', dep: -5, area: 'a', photos: ['p1', 3] }, { id: 'b', name: '' }, null, { name: 'x' }])
    expect(l).toHaveLength(1)
    expect(l[0]).toMatchObject({ name: '건물', deal: 'jeonse', type: 'apt', dep: 0, area: 0, floor: '', photos: ['p1'], vs: null, past: false })
  })
  it('배열이 아니면 빈 목록, 가득 차면 잘라 냄', () => {
    expect(normalizeCandidates('x')).toEqual([])
    const many = Array.from({ length: CAND_MAX + 5 }, (_, i) => ({ id: String(i), name: `n${i}` }))
    expect(normalizeCandidates(many)).toHaveLength(CAND_MAX)
  })
  it('층은 8자까지', () => {
    expect(normalizeCandidates([{ id: 'a', name: 'n', floor: ' 3 ' }])[0].floor).toBe('3')
    expect(normalizeCandidates([{ id: 'a', name: 'n', floor: '123456789012' }])[0].floor).toHaveLength(8)
  })
  it('메모는 300자까지', () => {
    expect(normalizeCandidates([{ id: 'a', name: 'n', memo: 'a'.repeat(400) }])[0].memo).toHaveLength(300)
  })
})

describe('후보 담기', () => {
  it('같은 조건은 새로 담지 않고 값만 고침', () => {
    const l = addCandidate([c('1', { vs: null })], c('2', { name: '건물1', vs: 5 }))!
    expect(l).toHaveLength(1)
    expect(l[0].vs).toBe(5)
    expect(l[0].id).toBe('1')
  })
  it('가격이 다르면 새 후보', () => {
    expect(addCandidate([c('1')], c('2', { name: '건물1', dep: 31000 }))).toHaveLength(2)
  })
  it('30곳이 차면 담지 못함(null), 지난 이사 후보는 세지 않음', () => {
    const full = Array.from({ length: CAND_MAX }, (_, i) => c(String(i)))
    expect(addCandidate(full, c('new'))).toBeNull()
    const withPast = full.map((x, i) => (i === 0 ? { ...x, past: true } : x))
    expect(addCandidate(withPast, c('new'))).toHaveLength(CAND_MAX + 1)
  })
  it('나란히 비교는 지금 후보 중 최근 3곳', () => {
    const l = [c('1'), c('2', { past: true }), c('3'), c('4'), c('5')]
    expect(comparable(l).map((x) => x.id)).toEqual(['3', '4', '5'])
    expect(comparable([c('1'), c('2')]).map((x) => x.id)).toEqual(['1', '2'])
  })
})

describe('지난 이사', () => {
  it('접으면 모두 지난 후보가 되고 지금 후보는 비어 있음', () => {
    const l = archiveMove([c('1'), c('2', { past: true })])
    expect(current(l)).toHaveLength(0)
    expect(pastOnes(l)).toHaveLength(2)
  })
})

describe('계약 저장값', () => {
  it('기본은 계약 안 함', () => {
    expect(isContracted(normalizeContract(null, normalizeChecks))).toBe(false)
    expect(normalizeContract(EMPTY_CONTRACT, normalizeChecks)).toEqual(EMPTY_CONTRACT)
  })
  it('후보 id · 체크 · 직접 고른 단계를 읽음', () => {
    const s = normalizeContract({ candidateId: 'a', at: '2026-12-01', checks: { reg: true, zz: true }, stage: 'week' }, normalizeChecks)
    expect(s).toEqual({ candidateId: 'a', at: '2026-12-01', checks: { reg: true }, stage: 'week' })
    expect(isContracted(s)).toBe(true)
  })
  it('모르는 단계는 버림', () => {
    expect(normalizeContract({ stage: 'later' }, normalizeChecks).stage).toBeNull()
  })
})

describe('가격 글자', () => {
  it('전세와 월세', () => {
    expect(priceText({ deal: 'jeonse', dep: 32000, rent: 0 }, won)).toBe('3억 2천')
    expect(priceText({ deal: 'wolse', dep: 5000, rent: 50 }, won)).toBe('5천 / 월 50만')
    expect(priceText({ deal: 'wolse', dep: 0, rent: 45 }, won)).toBe('월 45만')
  })
})
