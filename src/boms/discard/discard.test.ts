import { describe, expect, it } from 'vitest'
import { areaKey, dayLookup, feeLookup, largeUrl, regionUrl, rowsFor, sidoShort, tableOnlyNames, type DayTable, type FeeTable } from './adapter'
import { LARGE_URLS } from './links'
import { ITEMS, itemById, ownItem, primaryRoad } from './data'
import {
  areaFromInput, clampQty, dueText, exactHit, itemRoads, leftText, matchedAlias, restoreLines,
  ACT_LABEL, actsFor, addLine, areaFromAddress, changedFrom, dueDays, effectiveDue, isFinished, lineValue, listText, newLine, normalizeArea, normalizeDue, normalizeLines, normalizeRecent, pushRecent, searchItems, searchTable, sumText, summarize, won,
  type Line,
} from './logic'

const AREA = { sido: '서울특별시', sigungu: '강남구' }
const TABLE: FeeTable = {
  asOf: '2026-12-01',
  org: '강남구청',
  rows: [
    { name: '소파(3인용)', spec: '3인용', fee: 12000 },
    { name: '소파(1인용)', spec: '1인용', fee: 6000 },
    { name: '장롱', spec: '폭 1m 이상', fee: 8000 },
    { name: '피아노', spec: '', fee: 30000 },
  ],
}
const mk = (o: Partial<Line> = {}): Line => ({ id: 'a', itemId: 'sofa', name: '소파', road: 'large', spec: '', qty: 1, area: '', done: {}, from: 'direct', added: '2026-12-10', ...o })

describe('동네 키', () => {
  it('시도 이름이 달라도 같은 키', () => {
    expect(sidoShort('서울특별시')).toBe('서울')
    expect(sidoShort('서울시')).toBe('서울')
    expect(sidoShort('경기도')).toBe('경기')
    expect(sidoShort('충청북도')).toBe('충북')
    expect(areaKey({ sido: '서울', sigungu: '강남 구' })).toBe(areaKey(AREA))
  })
  it('우리 집 주소에서 시도와 시군구', () => {
    expect(areaFromAddress('서울 강남구 테헤란로 1')).toEqual({ sido: '서울', sigungu: '강남구' })
    expect(areaFromAddress('경기도 수원시 영통구 1')).toEqual({ sido: '경기도', sigungu: '수원시' })
    expect(areaFromAddress('강남구 테헤란로 1')).toBeNull()
    expect(areaFromAddress('')).toBeNull()
    expect(areaFromAddress('서울')).toBeNull()
  })
  it('저장값이 깨졌으면 null', () => {
    expect(normalizeArea(null)).toBeNull()
    expect(normalizeArea({ sido: '서울', sigungu: ' ' })).toBeNull()
    expect(normalizeArea({ sido: '서울', sigungu: '강남구', fromHome: true })).toMatchObject({ sido: '서울', sigungu: '강남구', fromHome: true, at: '' })
  })
})

describe('자료 어댑터', () => {
  it('표가 없으면 자료 없음', () => {
    expect(feeLookup(AREA)).toEqual({ status: 'nodata' })
    expect(feeLookup(null, { 'x|y': TABLE })).toEqual({ status: 'nodata' })
    expect(dayLookup(AREA)).toEqual({ status: 'nodata' })
  })
  it('표가 있으면 값', () => {
    expect(feeLookup({ sido: '서울', sigungu: '강남구' }, { '서울|강남구': TABLE })).toEqual({ status: 'ok', data: TABLE })
    const empty: FeeTable = { ...TABLE, rows: [] }
    expect(feeLookup(AREA, { '서울|강남구': empty })).toEqual({ status: 'nodata' })
    const day: DayTable = { asOf: '2026-12-01', zones: [] }
    expect(dayLookup(AREA, { '서울|강남구': day })).toEqual({ status: 'nodata' })
  })
  it('물건 이름이 표 이름에 걸림, 표에만 있는 이름', () => {
    expect(rowsFor(TABLE, ['소파', '쇼파']).map((r) => r.spec)).toEqual(['3인용', '1인용'])
    expect(rowsFor(TABLE, ['책상'])).toEqual([])
    expect(tableOnlyNames(TABLE, ITEMS.map((i) => [i.name, ...i.aliases]))).toEqual(['피아노'])
  })
})

describe('찾기', () => {
  it('별칭까지 찾음 (장농 -> 장롱)', () => {
    expect(searchItems('장농').map((i) => i.name)).toEqual(['장롱'])
    expect(searchItems(' 쇼 파 ').map((i) => i.name)).toEqual(['소파'])
  })
  it('이름이 같은 것이 먼저', () => {
    expect(searchItems('TV')[0].name).toBe('TV')
    expect(searchItems('냉장고').map((i) => i.name)).toEqual(['냉장고', '김치냉장고'])
  })
  it('빈 입력 · 없는 물건', () => {
    expect(searchItems('')).toEqual([])
    expect(searchItems('우주선')).toEqual([])
  })
  it('우리 구 표에만 있는 이름', () => {
    expect(searchTable('피아', TABLE)).toEqual(['피아노'])
    expect(searchTable('소파', TABLE)).toEqual([])
    expect(searchTable('피아', null)).toEqual([])
  })
  it('사전: 길과 맨 앞 길', () => {
    expect(primaryRoad(itemById('washer')!)).toBe('free')
    expect(primaryRoad(itemById('sofa')!)).toBe('large')
    expect(primaryRoad(itemById('fluorescent')!)).toBe('box')
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
  })
})

describe('줄 값 계산', () => {
  it('무료 · 수거함 · 종량제는 값이 아니라 길 표시', () => {
    expect(lineValue(mk({ road: 'free' }), AREA, null)).toEqual({ kind: 'free' })
    expect(lineValue(mk({ road: 'box' }), null, null)).toEqual({ kind: 'tag', tag: '수거함' })
  })
  it('동네 없음 · 자료 없음', () => {
    expect(lineValue(mk(), null, TABLE)).toEqual({ kind: 'unknown', reason: 'noarea' })
    expect(lineValue(mk(), AREA, null)).toEqual({ kind: 'unknown', reason: 'nodata' })
  })
  it('규격 하나면 자동, 여럿이면 고를 때까지 값 모름', () => {
    expect(lineValue(mk({ itemId: 'wardrobe', name: '장롱' }), AREA, TABLE)).toMatchObject({ kind: 'amount', each: 8000, total: 8000 })
    expect(lineValue(mk(), AREA, TABLE)).toEqual({ kind: 'unknown', reason: 'nospec' })
    expect(lineValue(mk({ spec: '1인용', qty: 3 }), AREA, TABLE)).toMatchObject({ kind: 'amount', each: 6000, total: 18000, spec: '1인용' })
  })
  it('고른 규격이 표에서 사라지면 규격 다시 고르기', () => {
    expect(lineValue(mk({ spec: '5인용' }), AREA, TABLE)).toEqual({ kind: 'unknown', reason: 'nospec' })
  })
  it('표에 이름이 없으면 자료 없음', () => {
    expect(lineValue(mk({ itemId: 'desk', name: '책상' }), AREA, TABLE)).toEqual({ kind: 'unknown', reason: 'nodata' })
  })
  it('표에만 있는 이름(사전 밖)도 이름으로 찾음', () => {
    expect(lineValue(mk({ itemId: '', name: '피아노' }), AREA, TABLE)).toMatchObject({ kind: 'amount', total: 30000 })
  })
})

describe('값 바뀜', () => {
  const v = lineValue(mk({ spec: '1인용' }), AREA, TABLE)
  it('같은 동네에서 단가가 달라졌을 때만', () => {
    expect(changedFrom(mk({ spec: '1인용', seen: { area: areaKey(AREA), fee: 5000 } }), v, AREA)).toBe(5000)
    expect(changedFrom(mk({ spec: '1인용', seen: { area: areaKey(AREA), fee: 6000 } }), v, AREA)).toBeNull()
    expect(changedFrom(mk({ spec: '1인용', seen: { area: '부산|해운대구', fee: 5000 } }), v, AREA)).toBeNull()
    expect(changedFrom(mk({ spec: '1인용' }), v, AREA)).toBeNull()
  })
})

describe('합계', () => {
  const lines = [mk({ id: '1', spec: '1인용', qty: 2 }), mk({ id: '2', itemId: 'desk', name: '책상' }), mk({ id: '3', road: 'free', name: '세탁기', itemId: 'washer', qty: 2 }), mk({ id: '4', road: 'box', name: '형광등', itemId: 'fluorescent' })]
  const vals = lines.map((l) => lineValue(l, AREA, TABLE))
  it('값 아는 것만 더하고 모르는 것 · 무료를 따로 센다', () => {
    const s = summarize(lines, vals)
    expect(s).toEqual({ count: 6, total: 12000, hasTotal: true, unknown: 1, free: 2 })
    expect(sumText(s)).toBe('12,000원')
  })
  it('값 아는 줄이 없으면 확인 필요', () => {
    const s = summarize([mk()], [lineValue(mk(), null, null)])
    expect(s.hasTotal).toBe(false)
    expect(sumText(s)).toBe('확인 필요')
  })
  it('금액 글', () => {
    expect(won(0)).toBe('0원')
    expect(won(1234567)).toBe('1,234,567원')
  })
})

describe('담기와 처리', () => {
  it('같은 물건 · 같은 규격은 개수만 합침', () => {
    const a = mk({ spec: '1인용', qty: 1 })
    expect(addLine([a], mk({ id: 'b', spec: '1인용', qty: 2 }))).toEqual([{ ...a, qty: 3 }])
    expect(addLine([a], mk({ id: 'b', spec: '3인용' }))).toHaveLength(2)
  })
  it('처리 칸: 무료 예약, 대형 신고, 모두 내놓음', () => {
    expect(actsFor('free')).toEqual(['reserve', 'out'])
    expect(actsFor('large')).toEqual(['report', 'out'])
    expect(actsFor('box')).toEqual(['out'])
    expect(ACT_LABEL.report).toBe('신고')
  })
  it('다 처리했나', () => {
    expect(isFinished(mk({ done: { report: true } }))).toBe(false)
    expect(isFinished(mk({ done: { report: true, out: true } }))).toBe(true)
    expect(isFinished(mk({ road: 'box', done: { out: true } }))).toBe(true)
  })
  it('새 줄: 동네와 값이 있으면 본 값을 적어 둠', () => {
    const l = newLine({ itemId: 'sofa', name: '소파', road: 'large', spec: '1인용', qty: 2, area: AREA, fee: 6000, today: '2026-12-10', id: 'x' })
    expect(l.seen).toEqual({ area: areaKey(AREA), fee: 6000 })
    expect(newLine({ itemId: 'sofa', name: '소파', road: 'large', spec: '', qty: 1, area: null, today: '2026-12-10', id: 'y' })).toMatchObject({ area: '', seen: undefined })
  })
})

describe('저장값 정리', () => {
  it('깨진 줄은 버리고 개수는 1 이상 정수', () => {
    const out = normalizeLines([{ id: 'a', name: '소파', road: 'large', qty: 0 }, { id: 'b', name: '', road: 'large' }, { id: 'c', name: 'x', road: '모름' }, null, { id: 'd', name: '장롱', road: 'free', qty: 3, done: { reserve: true } }])
    expect(out.map((l) => [l.id, l.qty])).toEqual([['a', 1], ['d', 3]])
    expect(out[1].done).toMatchObject({ reserve: true, out: false })
    expect(normalizeLines('x')).toEqual([])
  })
  it('최근 본 물건: 앞에 올리고 6개까지, 겹침 없이', () => {
    expect(pushRecent(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c'])
    expect(pushRecent(['1', '2', '3', '4', '5', '6'], '7')).toEqual(['7', '1', '2', '3', '4', '5'])
    expect(normalizeRecent(['a', 'a', 3, ''])).toEqual(['a'])
  })
})

describe('기한', () => {
  it('저장이 없으면 이사일을 따름', () => {
    expect(effectiveDue(normalizeDue(null), '2026-12-20')).toBe('2026-12-20')
    expect(effectiveDue(normalizeDue(null), '')).toBeNull()
  })
  it('직접 바꾸면 이사일과 끊김', () => {
    expect(effectiveDue({ date: '2026-12-15', follow: false }, '2026-12-20')).toBe('2026-12-15')
    expect(effectiveDue({ date: '', follow: false }, '2026-12-20')).toBeNull()
  })
  it('남은 날 경계: 당일 0, 하루 지남 -1, 7일 뒤 7', () => {
    expect(dueDays('2026-12-10', '2026-12-10')).toBe(0)
    expect(dueDays('2026-12-09', '2026-12-10')).toBe(-1)
    expect(dueDays('2026-12-17', '2026-12-10')).toBe(7)
    expect(dueDays('2027-01-02', '2026-12-31')).toBe(2)
  })
})

describe('글로 복사', () => {
  it('물건 · 규격 · 값 · 합계 · 기준일만', () => {
    const lines = [mk({ spec: '1인용', qty: 2 }), mk({ id: 'b', road: 'free', name: '세탁기', itemId: 'washer' })]
    const vals = lines.map((l) => lineValue(l, AREA, TABLE))
    const t = listText(lines, vals, summarize(lines, vals), TABLE.asOf)
    expect(t).toBe('소파 · 1인용 · 2개 · 12,000원\n세탁기 · 1개 · 무료\n수수료 합계 12,000원 (운반비 별도)\n기준일 2026-12-01')
  })
  it('값 모르는 줄은 수수료 확인 필요, 기준일 없으면 생략', () => {
    const lines = [mk()]
    const vals = [lineValue(lines[0], null, null)]
    expect(listText(lines, vals, summarize(lines, vals))).toBe('소파 · 1개 · 수수료 확인 필요\n수수료 합계 확인 필요 (운반비 별도)')
  })
  it('일부만 알면 뺀 개수를, 낼 것이 없으면 합계 줄을 빼고', () => {
    const some = [mk({ spec: '1인용' }), mk({ id: 'b', itemId: 'desk', name: '책상' })]
    const sv = some.map((l) => lineValue(l, AREA, TABLE))
    expect(listText(some, sv, summarize(some, sv))).toContain('수수료 합계 6,000원 (운반비 별도, 확인 필요 1개 제외)')
    const free = [mk({ road: 'free', name: '세탁기', itemId: 'washer' })]
    const fv = free.map((l) => lineValue(l, AREA, TABLE))
    expect(listText(free, fv, summarize(free, fv))).toBe('세탁기 · 1개 · 무료')
  })
})

describe('사전 품목', () => {
  it('IA 결정: 모두 40개, 뺀 물건(가스통 · 소화기 · 약 · 아이스팩)은 없음', () => {
    expect(ITEMS).toHaveLength(40)
    for (const q of ['가스통', '소화기', '의약품', '아이스팩']) expect(searchItems(q)).toEqual([])
  })
  it('새로 넣은 품목은 직접 연 쪽 주소와 확인일을 갖는다', () => {
    const fresh = ITEMS.filter((i) => i.src)
    expect(fresh.length).toBeGreaterThanOrEqual(15)
    for (const i of fresh) expect(i.src).toMatchObject({ href: expect.stringMatching(/^https:\/\/www\.wasteguide\.or\.kr\/.*niIdx=\d+$/), at: '2026-12-25' })
  })
  it('맨 앞 길은 안내 첫 줄과 같음 (깨진 유리는 재활용이 아니라 종량제)', () => {
    expect(primaryRoad(itemById('broken-glass')!)).toBe('bag')
    expect(primaryRoad(itemById('cup-noodle')!)).toBe('bag')
    expect(primaryRoad(itemById('bedding')!)).toBe('bag')
    expect(primaryRoad(itemById('rice-cooker')!)).toBe('box')
    expect(primaryRoad(ownItem('우주선'))).toBe('other')
  })
  it('별칭 · 띄어쓰기로 찾음', () => {
    expect(searchItems('여행 가방')[0].name).toBe('캐리어')
    expect(searchItems('led전구')[0].name).toBe('형광등')
    expect(searchItems('솜 이불')[0].name).toBe('이불 · 베개')
    expect(searchItems('낡은 소파').map((i) => i.name)).toEqual(['소파'])
    expect(matchedAlias('밥통', itemById('rice-cooker')!)).toBe('밥통')
    expect(matchedAlias('소파', itemById('sofa')!)).toBeNull()
    expect(exactHit('쇼 파')).toBe(true)
    expect(exactHit('낡은 소파')).toBe(false)
  })
  it('한 글자 별칭은 긴 낱말 속에서 걸리지 않음', () => {
    expect(searchItems('꽃병')).toEqual([])
    expect(searchItems('병').map((i) => i.name)).toContain('깨진 유리')
  })
})

describe('직접 적은 물건 · 고치기', () => {
  it('길을 모르면 확인 전, 조례 기준으로 단정하지 않음', () => {
    expect(lineValue(mk({ itemId: '', name: '우주선', road: 'other' }), null, null)).toEqual({ kind: 'tag', tag: '확인 전' })
    expect(lineValue(mk({ itemId: 'ceramic', name: '사기 · 도자기', road: 'other' }), null, null)).toEqual({ kind: 'tag', tag: '조례 기준' })
  })
  it('고를 수 있는 길', () => {
    expect(itemRoads('fridge')).toEqual(['free', 'large'])
    expect(itemRoads('sofa')).toEqual(['large'])
    expect(itemRoads('sofa', 'bag')).toEqual(['large', 'bag'])
    expect(itemRoads('')).toHaveLength(6)
  })
  it('개수는 1~99', () => {
    expect([clampQty(''), clampQty('0'), clampQty('-3'), clampQty('2.7'), clampQty('99999')]).toEqual([1, 1, 1, 2, 99])
    expect(addLine([mk({ qty: 98 })], mk({ id: 'b', qty: 5 }))[0].qty).toBe(99)
  })
  it('이미 처리한 줄에는 새로 담은 것을 섞지 않음', () => {
    expect(addLine([mk({ done: { report: true, out: true } })], mk({ id: 'b' }))).toHaveLength(2)
  })
  it('뺀 줄은 있던 자리로, 두 번 되돌려도 하나', () => {
    const [a, b, c] = ['a', 'b', 'c'].map((id) => mk({ id }))
    const back = restoreLines([b], [{ at: 0, line: a }, { at: 2, line: c }])
    expect(back.map((l) => l.id)).toEqual(['a', 'b', 'c'])
    expect(restoreLines(back, [{ at: 0, line: a }])).toHaveLength(3)
  })
  it('남은 일 글', () => {
    expect(leftText([mk({ done: { report: true } }), mk({ road: 'free' })])).toBe('예약 1 · 내놓음 2')
  })
})

describe('동네 고르기 · 구청 안내', () => {
  it('시군구 꼴만 받음', () => {
    expect(areaFromInput('서울', ' 강남구 ')).toEqual({ sido: '서울', sigungu: '강남구' })
    expect(areaFromInput('경기', '수원시 영통구')).toEqual({ sido: '경기', sigungu: '수원시' })
    expect(areaFromInput('서울', '아무말')).toBeNull()
    expect(areaFromInput('', '강남구')).toBeNull()
    expect(areaFromInput('세종', '')).toEqual({ sido: '세종', sigungu: '세종시' })
  })
  it('시도를 알면 그 자리로', () => {
    expect(regionUrl({ sido: '서울특별시', sigungu: '강남구' })).toMatch(/#city01$/)
    expect(regionUrl({ sido: '제주', sigungu: '제주시' })).toMatch(/#city17$/)
    for (const a of [{ sido: '전남', sigungu: '담양군' }, { sido: '광주광역시', sigungu: '북구' }, { sido: '전남광주통합특별시', sigungu: '여수시' }]) expect(regionUrl(a)).toMatch(/#city05$/)
    expect(regionUrl(null)).not.toContain('#')
  })
  it('공식 대형폐기물 안내는 옛 이름 · 새 이름 모두 같은 곳', () => {
    const url = (sido: string, sigungu: string) => largeUrl({ sido, sigungu })
    expect(url('서울특별시', '강남구')).toMatch(/gangnam/)
    expect(url('전남광주통합특별시', '북구')).toBe(url('광주광역시', '북구'))
    expect(url('전남광주통합특별시', '여수시')).toBe(url('전라남도', '여수시'))
    expect(url('전남광주통합특별시', '북구')).toBeTruthy()
    expect(url('인천', '동구')).toBe(url('인천', '제물포구'))
    // 이름만 같은 다른 시도의 구와 섞이지 않는다
    expect(new Set(['서울', '부산', '대구', '대전', '울산'].map((s) => url(s, '중구'))).size).toBe(5)
    expect([url('인천', '서구'), url('전남', '담양군'), url('서울', '없는구'), largeUrl(null)]).toEqual([null, null, null, null])
  })
  it('안내 표는 https 주소와 시도|시군구 키', () => {
    for (const [k, u] of Object.entries(LARGE_URLS)) {
      expect(k).toMatch(/^[가-힣]{2}\|[가-힣]+(시|군|구)$/)
      expect(new URL(u).protocol, k).toBe('https:')
      expect(u).not.toMatch(/jsessionid|\s/i)
    }
  })
  it('기한 글', () => {
    expect([dueText(5, true), dueText(0, true), dueText(-2, false)]).toEqual(['이사 D-5', '이사 오늘', '기한 2일 지남'])
  })
})
