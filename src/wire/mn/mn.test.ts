import { describe, expect, test } from 'vitest'
import { IA_STATE_KEYS } from '../../design/ia-data'
import { screen } from './index'

describe('MN 와이어', () => {
  test('상태 key 가 문서와 일치', () => {
    expect(screen.id).toBe('mn')
    expect(screen.states.map((s) => `mn-${s.key}`).sort()).toEqual(IA_STATE_KEYS.filter((k) => k.startsWith('mn-')).sort())
  })
  test('첫 상태와 em-dash', () => {
    expect(screen.states[0]?.key).toBe('first')
    for (const s of screen.states) expect(s.label).not.toContain('—')
  })
})
