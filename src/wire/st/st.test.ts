import { describe, expect, test } from 'vitest'
import { IA_STATE_KEYS } from '../../design/ia-data'
import { screen } from './index'

describe('ST 와이어', () => {
  test('문서 상태 key st-main 하나에 대응', () => {
    expect(screen.id).toBe('st')
    expect(IA_STATE_KEYS).toContain('st-main')
    expect(screen.states.map((s) => s.key)).toEqual(['main'])
  })
  test('em-dash 없음', () => {
    for (const s of screen.states) expect(s.label).not.toContain('—')
  })
})
