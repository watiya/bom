import { describe, expect, it } from 'vitest'
import { DEFAULT_STATE, STORAGE_KEY, hidden, load, move, normalize, save, toggle, visible } from './services'

const mem = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('normalize', () => {
  it('비었거나 깨진 값은 기본값', () => {
    expect(normalize(null)).toEqual(DEFAULT_STATE)
    expect(normalize('x')).toEqual(DEFAULT_STATE)
    expect(normalize({ order: 3, off: 'a' })).toEqual(DEFAULT_STATE)
  })
  it('모르는 id 와 중복을 걷고 빠진 봄을 뒤에 채움', () => {
    expect(normalize({ order: ['shop', 'zzz', 'shop'], off: ['fix', 'q'] })).toEqual({ order: ['shop', 'move', 'fix'], off: ['fix'] })
  })
  it('전부 꺼진 저장값도 하나는 켬', () => {
    expect(visible(normalize({ order: ['move', 'fix', 'shop'], off: ['move', 'fix', 'shop'] })).length).toBe(1)
  })
})

describe('toggle', () => {
  it('끄면 홈 목록에서 빠지고 숨긴 목록으로', () => {
    const s = toggle(DEFAULT_STATE, 'fix')
    expect(visible(s)).toEqual(['move', 'shop'])
    expect(hidden(s)).toEqual(['fix'])
  })
  it('다시 켜면 원래 순서 자리로', () => {
    expect(visible(toggle(toggle(DEFAULT_STATE, 'fix'), 'fix'))).toEqual(['move', 'fix', 'shop'])
  })
  it('마지막 하나는 끌 수 없음', () => {
    const one = toggle(toggle(DEFAULT_STATE, 'move'), 'fix')
    expect(visible(one)).toEqual(['shop'])
    expect(toggle(one, 'shop')).toBe(one)
  })
})

describe('move', () => {
  it('위·아래로 한 칸', () => {
    expect(visible(move(DEFAULT_STATE, 'fix', -1))).toEqual(['fix', 'move', 'shop'])
    expect(visible(move(DEFAULT_STATE, 'fix', 1))).toEqual(['move', 'shop', 'fix'])
  })
  it('끝에서는 그대로', () => {
    expect(move(DEFAULT_STATE, 'move', -1)).toBe(DEFAULT_STATE)
    expect(move(DEFAULT_STATE, 'shop', 1)).toBe(DEFAULT_STATE)
  })
  it('숨긴 봄은 건너뜀', () => {
    const s = toggle(DEFAULT_STATE, 'fix')
    expect(visible(move(s, 'shop', -1))).toEqual(['shop', 'move'])
  })
})

describe('저장', () => {
  it('bom:services:v1 에 저장하고 읽음', () => {
    const st = mem()
    const s = toggle(move(DEFAULT_STATE, 'shop', -1), 'move')
    save(s, st)
    expect(st.getItem(STORAGE_KEY)).toBeTruthy()
    expect(load(st)).toEqual(s)
  })
  it('깨진 JSON 은 기본값', () => {
    const st = mem()
    st.setItem(STORAGE_KEY, '{oops')
    expect(load(st)).toEqual(DEFAULT_STATE)
  })
})
