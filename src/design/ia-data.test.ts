import { describe, expect, test } from 'vitest'
import { IA_COLUMNS, IA_DECISIONS, IA_STATE_KEYS, SCREEN_IDS, allIaCells, iaTargetIds } from './ia-data'

describe('IA 데이터', () => {
  test('칸 id 는 겹치지 않는다', () => {
    const ids = [...IA_COLUMNS.map((c) => c.id), ...IA_COLUMNS.flatMap((c) => c.groups.map((g) => g.id)), ...allIaCells().map((x) => x.id)]
    expect(new Set(ids).size).toBe(ids.length)
  })

  test('모든 화살표의 대상이 존재한다', () => {
    const targets = iaTargetIds()
    const gos = allIaCells().flatMap((x) => (x.go ?? []).map((g) => ({ from: x.id, to: g.to })))
    expect(gos.length).toBeGreaterThan(10)
    for (const g of gos) expect(targets.has(g.to), `${g.from} -> ${g.to}`).toBe(true)
  })

  test('화면 ID 30개가 모두 판에 있다', () => {
    expect(SCREEN_IDS).toHaveLength(30)
    expect(new Set(SCREEN_IDS).size).toBe(30)
    const targets = iaTargetIds()
    for (const id of SCREEN_IDS) expect(targets.has(id), id).toBe(true)
  })

  test('상태 key 는 48개이고 겹치지 않는다', () => {
    expect(IA_STATE_KEYS).toHaveLength(48)
    expect(new Set(IA_STATE_KEYS).size).toBe(48)
  })

  test('결정 필요 1~23, 칸에 붙은 번호는 모두 있는 결정이다', () => {
    expect(IA_DECISIONS.map((d) => d.n)).toEqual(Array.from({ length: 23 }, (_, i) => i + 1))
    expect(IA_DECISIONS.filter((d) => d.status === '남음').map((d) => d.n)).toEqual([1, 18])
    const used = new Set(allIaCells().flatMap((x) => x.q ?? []))
    for (const n of used) expect(IA_DECISIONS.some((d) => d.n === n), `결정 ${n}`).toBe(true)
  })

  test('열은 MN · ED · MV · FX · SP · CR · HO · ST · SH 아홉 개', () => {
    expect(IA_COLUMNS.map((c) => c.id)).toEqual(['MN', 'ED', 'MV', 'FX', 'SP', 'CR', 'HO', 'ST', 'SH'])
  })
})
