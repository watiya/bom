import { describe, expect, test } from 'vitest'
import { symptoms } from './symptoms'
import { FREQUENT_IDS } from '../logic'

describe('symptoms', () => {
  test('카드 18개, 묶음은 물 6 · 전기 3 · 난방 3 · 문 3 · 벽 3', () => {
    expect(symptoms).toHaveLength(18)
    const n = (g: string) => symptoms.filter((s) => s.group === g).length
    expect([n('water'), n('electric'), n('heating'), n('door'), n('wall')]).toEqual([6, 3, 3, 3, 3])
  })

  test('카드마다 그림 있음', () => {
    const art = Object.keys(import.meta.glob('/public/fix/art/*.webp', { query: '?url' }))
    for (const s of symptoms) expect(art).toContain(`/public/fix/art/${s.id}.webp`)
  })

  test('id 중복 없음, 자주 찾는 증상은 모두 있음', () => {
    const ids = symptoms.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of FREQUENT_IDS) expect(ids).toContain(id)
  })

  test.each(symptoms.map((s) => [s.id, s] as const))('%s: 출처 · 확인일 · 지금 할 일 · 누가 내나', (_id, s) => {
    expect(s.sources.length).toBeGreaterThanOrEqual(1)
    for (const source of s.sources) {
      expect(source.url).toMatch(/^https:\/\//)
      expect(source.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
    expect(s.now.length).toBeGreaterThan(0)
    expect(s.diy.steps.length).toBeGreaterThan(0)
    expect(s.payer.message.length).toBeGreaterThan(0)
  })
})
