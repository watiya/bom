import { describe, expect, test } from 'vitest'
import { FLOWS, SPINE } from './flow-data'
import { IA_STATE_KEYS, SCREEN_IDS } from './ia-data'
import { WIRES } from '../wire/registry'

const WEBP = Object.keys(import.meta.glob('./shots/*.webp'))

describe('Flow 데이터', () => {
  test('흐름 14개, 단계 합계 72', () => {
    expect(FLOWS).toHaveLength(14)
    expect(FLOWS.reduce((a, f) => a + f.steps.length, 0)).toBe(72)
  })

  test('흐름 목록 표의 단계 수와 실제 단계 수가 같고 번호가 1부터 이어진다', () => {
    for (const f of FLOWS) {
      expect(f.steps.length, f.id).toBe(f.stepCount)
      expect(f.steps.map((x) => x.n), f.id).toEqual(f.steps.map((_, i) => i + 1))
    }
  })

  test('칩의 「→ Fn」 대상 흐름과 단계가 존재한다', () => {
    const byId = new Map(FLOWS.map((f) => [f.id, f]))
    const chips = FLOWS.flatMap((f) => f.steps.flatMap((st) => st.chips.filter((c) => c.k === 'flow').map((c) => ({ at: `${f.id}-${st.n}`, c }))))
    expect(chips.length).toBeGreaterThan(10)
    for (const { at, c } of chips) {
      const target = byId.get(c.to ?? '')
      expect(target, `${at} -> ${c.to}`).toBeTruthy()
      if (c.step) expect(c.step <= target!.steps.length, `${at} -> ${c.to} ${c.step}`).toBe(true)
      expect(c.text, at).toContain(`${c.to}`)
    }
  })

  test('척추 흐름은 F1 F2 F3', () => {
    expect(SPINE).toEqual(['F1', 'F2', 'F3'])
    expect(FLOWS.filter((f) => f.spine).map((f) => f.id)).toEqual(SPINE)
  })

  test('화면 이름은 화면 ID 로 시작하고 ID 와 상태 key 가 IA 에 있다', () => {
    for (const f of FLOWS)
      for (const st of f.steps) {
        const at = `${f.id}-${st.n}`
        expect(st.screen.startsWith(st.sid), at).toBe(true)
        expect(SCREEN_IDS, at).toContain(st.sid)
        if (st.state) expect(IA_STATE_KEYS, at).toContain(st.state)
      }
  })

  test('캡처 파일은 모두 어느 단계의 shot 이고 등록된 와이어가 있다', () => {
    const shots = new Set(FLOWS.flatMap((f) => f.steps.map((st) => `./shots/${st.shot}.webp`)))
    for (const w of WEBP) {
      expect(shots.has(w), w).toBe(true)
      expect(WIRES.some((x) => w.startsWith(`./shots/${x.id}-`)), w).toBe(true)
    }
  })
})
