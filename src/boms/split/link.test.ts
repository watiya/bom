import { describe, expect, it } from 'vitest'
import { ageDays, build, isStale, linkUrl, pack, packSpends, rowsOf, shareText, unpack, LINK_LIMIT, type LinkData } from './link'

const base = (extra: Partial<LinkData> = {}): LinkData => ({
  v: 1,
  m: '2026-12',
  t: Date.UTC(2026, 11, 18, 11, 0),
  n: ['A', 'B', 'C'],
  tr: [[2, 0, 327000], [1, 0, 231000]],
  pp: [[930000, 372000], [141000, 372000], [45000, 372000]],
  ...extra,
})

const many = (n: number) =>
  packSpends(Array.from({ length: n }, (_, i) => ({ date: '2026-12-05', what: `품목 ${Math.random().toString(36).slice(2)}${i}${Math.random().toString(36).slice(2)}`, category: '장보기' as const, amount: 1000 + i * 37, payer: i % 3, fixed: false })))

describe('링크 묶고 풀기', () => {
  it('되돌리면 같다', async () => {
    const d = base({ sp: packSpends([{ date: '2026-12-01', what: '월세', category: '공과금', amount: 900000, payer: 0, fixed: true }]) })
    expect(await unpack(await pack(d))).toEqual(d)
  })
  it('# 가 붙어도 읽는다', async () => {
    expect(await unpack('#' + (await pack(base())))).toEqual(base())
  })
  it('쓴 돈 줄을 되살린다', async () => {
    const d = base({ sp: packSpends([{ date: '2026-12-01', what: '월세', category: '공과금', amount: 900000, payer: 0, fixed: true }]) })
    expect(rowsOf((await unpack(await pack(d)))!)).toEqual([{ date: '2026-12-01', what: '월세', category: '공과금', amount: 900000, payer: 0, fixed: true }])
  })
  it('계좌 메모 자리가 없다', async () => {
    const t = await pack(base())
    expect(JSON.stringify(base())).not.toMatch(/memo|계좌/)
    expect(t[0]).toBe('z')
  })
  it('짧은 링크는 8000자 안', async () => {
    expect((await pack(base())).length).toBeLessThan(LINK_LIMIT)
  })
})

describe('보냄 표시', () => {
  const d = base({ tr: [[2, 0, 327000, 1], [1, 0, 231000]] })
  it('보낸 줄만 표시가 실리고 되돌리면 같다', async () => expect(await unpack(await pack(d))).toEqual(d))
  it('글에도 보냄이 붙는다', () => expect(shareText(d, '')).toBe('12월 정산\nC → A 327,000원 (보냄)\nB → A 231,000원\n합계 1,116,000원'))
  it('표시 자리에 다른 값이 오면 안 연다', async () => {
    for (const x of [0, 2, '1', null]) expect(await unpack(await pack({ ...d, tr: [[2, 0, 1000, x]] } as unknown as LinkData))).toBeNull()
  })
})

describe('상한', () => {
  it('목록이 짧으면 그대로', async () => {
    const b = await build(base({ sp: many(5) }))
    expect(b?.summary).toBe(false)
  })
  it('목록이 길면 요약만 싣는다', async () => {
    const b = await build(base({ sp: many(900) }))
    expect(b?.summary).toBe(true)
    expect(b!.fragment.length).toBeLessThanOrEqual(LINK_LIMIT)
    const back = await unpack(b!.fragment)
    expect(back?.sp).toBeUndefined()
    expect(back?.tr.length).toBe(2)
  })
  it('요약도 길면 null(글 복사로)', async () => {
    const tr = Array.from({ length: 3 }, () => [0, 1, 1000] as [number, number, number])
    expect(await build(base({ tr }), 20)).toBeNull()
  })
})

describe('열 수 없는 링크', () => {
  it('빈 값', async () => expect(await unpack('')).toBeNull())
  it('한 글자', async () => expect(await unpack('z')).toBeNull())
  it('엉뚱한 글자', async () => expect(await unpack('hello world')).toBeNull())
  it('압축이 깨짐', async () => expect(await unpack('zAAAA')).toBeNull())
  it('잘려 나간 링크', async () => {
    const t = await pack(base({ sp: many(20) }))
    expect(await unpack(t.slice(0, t.length - 40))).toBeNull()
  })
  it('모양이 틀린 데이터', async () => {
    expect(await unpack(await pack({ ...base(), v: 2 } as unknown as LinkData))).toBeNull()
    expect(await unpack(await pack({ ...base(), n: [] }))).toBeNull()
    expect(await unpack(await pack({ ...base(), tr: [[0, 9, 100]] }))).toBeNull()
    expect(await unpack(await pack({ ...base(), pp: [[1, 1]] }))).toBeNull()
  })
})

describe('지난 정산', () => {
  const t = Date.UTC(2026, 11, 1)
  const day = 86400000
  it('6일은 아직', () => expect(isStale(t, t + 6 * day)).toBe(false))
  it('7일부터 지난 정산', () => expect(isStale(t, t + 7 * day)).toBe(true))
  it('며칠', () => expect(ageDays(t, t + 3.5 * day)).toBe(3))
})

describe('글 복사', () => {
  it('송금 줄과 합계와 링크', () => {
    const txt = shareText(base(), 'https://x/split/v#abc')
    expect(txt).toBe('12월 정산\nC → A 327,000원\nB → A 231,000원\n합계 1,116,000원\nhttps://x/split/v#abc')
  })
  it('계좌 메모는 켠 사람만 글에 넣는다', () => {
    const txt = shareText(base(), '', { 0: '은행 123', 1: '  ' })
    expect(txt).toContain('A 계좌 은행 123')
    expect(txt).not.toContain('B 계좌')
  })
  it('보낼 돈이 없으면 그렇게 쓴다', () => expect(shareText(base({ tr: [] }), '')).toContain('보낼 돈 없음'))
  it('링크 주소 꼴', () => expect(linkUrl('https://a.b', 'zQ')).toBe('https://a.b/split/v#zQ'))
})
