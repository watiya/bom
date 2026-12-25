import { describe, expect, it } from 'vitest'
import { cut, enc } from './text'

describe('글자 자르기와 주소 글', () => {
  it('이모지가 제한에 걸리면 통째로 뺀다', () => {
    expect(cut('가'.repeat(29) + '😀', 30)).toBe('가'.repeat(29))
    expect(cut('가'.repeat(28) + '😀', 30)).toBe('가'.repeat(28) + '😀')
    expect(cut('소파', 30)).toBe('소파')
  })
  it('이미 저장된 반쪽 이모지도 주소로 만든다', () => {
    expect(enc('가' + '😀'.slice(0, 1))).toBe(encodeURIComponent('가'))
    expect(enc('소파 😀')).toBe(encodeURIComponent('소파 😀'))
  })
})
