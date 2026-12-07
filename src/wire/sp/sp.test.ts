import { describe, expect, test } from 'vitest'
import { IA_STATE_KEYS } from '../../design/ia-data'
import { screen } from './index'

describe('SP 와이어', () => {
  test('등록 id 와 첫 상태', () => {
    expect(screen.id).toBe('sp')
    expect(screen.states[0]?.key).toBe('cmp')
  })
  test('상태 key 는 겹치지 않고 IA 5절 상태 key 와 일치한다', () => {
    const keys = screen.states.map((s) => s.key)
    expect(new Set(keys).size).toBe(keys.length)
    const doc = IA_STATE_KEYS.filter((k) => k.startsWith('sp-')).map((k) => k.slice(3))
    expect([...keys].sort()).toEqual([...doc].sort())
  })
  test('label 은 화면 ID 로 시작하고 em-dash 를 쓰지 않는다', () => {
    for (const s of screen.states) {
      expect(s.label).toMatch(/^[A-Z]{2}-[A-Z]+ /)
      expect(s.label).not.toContain('—')
    }
  })
})
