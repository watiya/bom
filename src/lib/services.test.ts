import { describe, expect, it } from 'vitest'
import { ALL_IDS, DEFAULT_STATE, STORAGE_KEY, daysBetween, disable, enable, keepAsIs, load, move, normalize, save, suggestHide, tabIds, todayStr, toggle, touch, visible, hidden, type ServicesState } from './services'

const st = (p: Partial<ServicesState>): ServicesState => ({ ...DEFAULT_STATE, ...p })
const mem = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('normalize', () => {
  it('빈 값은 일곱 전부 켠 기본', () => {
    expect(normalize(null)).toEqual({ order: ALL_IDS, off: [], created: undefined, lastOpen: {}, keep: {} })
  })
  it('옛 봄 셋 저장값을 읽고 빠진 봄을 뒤에 채움', () => {
    const s = normalize({ order: ['shop', 'move', 'fix'], off: ['fix'] })
    expect(s.order).toEqual(['shop', 'move', 'fix', 'care', 'discard', 'save', 'split'])
    expect(s.off).toEqual(['fix'])
  })
  it('모르는 id 와 중복을 걷음', () => {
    expect(normalize({ order: ['x', 'move', 'move'], off: ['y'] }).order[0]).toBe('move')
    expect(normalize({ order: ['x', 'move', 'move'], off: ['y'] }).off).toEqual([])
  })
  it('전부 꺼진 저장값도 하나는 켬', () => {
    expect(visible(normalize({ order: ALL_IDS, off: ALL_IDS })).length).toBe(1)
  })
  it('날짜 모양이 아니면 버림', () => {
    expect(normalize({ lastOpen: { move: 'x', fix: '2026-01-02' } }).lastOpen).toEqual({ fix: '2026-01-02' })
  })
})

describe('끄고 켜기', () => {
  it('끄면 보이는 목록에서 빠지고 숨긴 목록으로', () => {
    const s = disable(DEFAULT_STATE, 'fix')
    expect(visible(s)).not.toContain('fix')
    expect(hidden(s)).toEqual(['fix'])
  })
  it('다시 켜면 켠 봄 맨 아래로 (결정 19)', () => {
    const s = enable(disable(DEFAULT_STATE, 'move'), 'move')
    expect(visible(s)[visible(s).length - 1]).toBe('move')
  })
  it('마지막 하나는 끌 수 없음', () => {
    let s = DEFAULT_STATE
    for (const id of ALL_IDS) s = disable(s, id)
    expect(visible(s).length).toBe(1)
    expect(toggle(s, visible(s)[0])).toBe(s)
  })
})

describe('탭은 켠 봄 앞 4개', () => {
  it('기본', () => expect(tabIds(DEFAULT_STATE)).toEqual(['move', 'fix', 'shop', 'care']))
  it('숨기면 다음 봄이 올라옴', () => expect(tabIds(disable(DEFAULT_STATE, 'fix'))).toEqual(['move', 'shop', 'care', 'discard']))
  it('둘만 켜면 둘', () => expect(tabIds(st({ off: ['fix', 'shop', 'care', 'discard', 'save'] }))).toEqual(['move', 'split']))
})

describe('move', () => {
  it('위 · 아래로 한 칸', () => expect(move(DEFAULT_STATE, 'fix', -1).order.slice(0, 2)).toEqual(['fix', 'move']))
  it('끝에서는 그대로', () => {
    expect(move(DEFAULT_STATE, 'move', -1)).toBe(DEFAULT_STATE)
    expect(move(DEFAULT_STATE, 'split', 1)).toBe(DEFAULT_STATE)
  })
  it('숨긴 봄은 건너뜀', () => {
    const s = disable(DEFAULT_STATE, 'fix')
    expect(visible(move(s, 'shop', -1)).slice(0, 2)).toEqual(['shop', 'move'])
  })
})

describe('날짜', () => {
  it('daysBetween', () => {
    expect(daysBetween('2026-01-01', '2026-01-31')).toBe(30)
    expect(daysBetween('2026-03-01', '2026-02-28')).toBe(-1)
  })
  it('todayStr', () => expect(todayStr(new Date(2026, 11, 9))).toBe('2026-12-09'))
})

describe('touch · keepAsIs', () => {
  it('열면 마지막 연 날과 처음 날이 적힘, 같은 날은 그대로', () => {
    const s = touch(DEFAULT_STATE, 'care', '2026-12-01')
    expect(s.lastOpen.care).toBe('2026-12-01')
    expect(s.created).toBe('2026-12-01')
    expect(touch(s, 'care', '2026-12-01')).toBe(s)
  })
  it('keepAsIs', () => expect(keepAsIs(DEFAULT_STATE, 'move', '2026-12-01').keep.move).toBe('2026-12-01'))
})

describe('suggestHide', () => {
  const base = st({ created: '2026-10-01', lastOpen: Object.fromEntries(ALL_IDS.map((i) => [i, '2026-12-09'])) })
  it('다 최근이면 없음', () => expect(suggestHide(base, '2026-12-10')).toBeNull())
  it('30일 안 쓴 봄', () => expect(suggestHide({ ...base, lastOpen: { ...base.lastOpen, save: '2026-11-01' } }, '2026-12-10')).toBe('save'))
  it('29일은 아직', () => expect(suggestHide({ ...base, lastOpen: { ...base.lastOpen, save: '2026-11-11' } }, '2026-12-10')).toBeNull())
  it('연 적 없으면 처음 저장한 날 기준', () => expect(suggestHide(st({ created: '2026-10-01' }), '2026-12-10')).toBe('move'))
  it('처음 저장 전이면 없음', () => expect(suggestHide(DEFAULT_STATE, '2026-12-10')).toBeNull())
  it('가장 오래 안 쓴 봄부터 하나', () => {
    const s = { ...base, lastOpen: { ...base.lastOpen, save: '2026-10-20', split: '2026-10-01' } }
    expect(suggestHide(s, '2026-12-10')).toBe('split')
  })
  it('그대로 뒤 30일은 묻지 않음', () => {
    const s = keepAsIs({ ...base, lastOpen: { ...base.lastOpen, save: '2026-10-01' } }, 'save', '2026-12-01')
    expect(suggestHide(s, '2026-12-10')).toBeNull()
    expect(suggestHide(s, '2026-12-31')).toBe('save')
  })
  it('이사일이 지난 이사 봄', () => expect(suggestHide(base, '2026-12-10', '2026-12-05')).toBe('move'))
  it('이사일 전이면 없음', () => expect(suggestHide(base, '2026-12-10', '2026-12-20')).toBeNull())
  it('켠 봄이 하나뿐이면 없음', () => {
    const one = st({ off: ALL_IDS.filter((i) => i !== 'move'), created: '2020-01-01' })
    expect(suggestHide(one, '2026-12-10')).toBeNull()
  })
  it('숨긴 봄은 제안하지 않음', () => expect(suggestHide({ ...base, off: ['save'], lastOpen: { ...base.lastOpen, save: '2026-01-01' } }, '2026-12-10')).toBeNull())
})

describe('load · save', () => {
  it('저장하고 다시 읽음', () => {
    const m = mem()
    save(disable(DEFAULT_STATE, 'fix'), m)
    expect(load(m).off).toEqual(['fix'])
    expect(m.getItem(STORAGE_KEY)).toContain('"off"')
  })
  it('깨진 글은 기본값', () => {
    expect(load({ getItem: () => '{' })).toEqual(DEFAULT_STATE)
  })
})
