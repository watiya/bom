import { describe, expect, test } from 'vitest'
import { searchItems } from '../discard/logic'
import { symptoms } from './data'
import { CONTRACT_NOTE, dangerCalls, discardHref, filterSymptoms, payMode, priceText, signalOf, smsHref, spotFor, startsInDanger, telHref } from './logic'

describe('증상 찾기', () => {
  test('검색은 띄어쓰기를 무시하고 이름 · 설명에서 찾음', () => {
    expect(filterSymptoms(symptoms, '변기', null).map((s) => s.id)).toContain('toilet-clog')
    expect(filterSymptoms(symptoms, '차 단 기', null).map((s) => s.id)).toEqual(['breaker-trip'])
  })
  test('묶음과 검색을 같이 걸 수 있음', () => {
    expect(filterSymptoms(symptoms, '', 'water')).toHaveLength(6)
    expect(filterSymptoms(symptoms, '변기', 'electric')).toEqual([])
    expect(filterSymptoms(symptoms, '없는말없는말', null)).toEqual([])
    expect(filterSymptoms(symptoms, '   ', null)).toHaveLength(18)
  })
})

describe('일상말로 찾기', () => {
  const ids = (q: string) => filterSymptoms(symptoms, q, null).map((s) => s.id)
  test.each([
    ['물 새', 'faucet-leak'],
    ['물이 새요', 'ceiling-sag'],
    ['정전', 'breaker-trip'],
    ['전기가 나갔어요', 'breaker-trip'],
    ['불이 안 켜져요', 'light-flicker'],
    ['타는 냄새', 'breaker-trip'],
    ['가스 냄새', 'boiler-error'],
    ['뜨거운 물', 'no-hot-water'],
    ['온수가 안 나와요', 'no-hot-water'],
    ['변기 막혔어요', 'toilet-clog'],
    ['하수구 막힘', 'sink-clog'],
    ['물이 안 나와요', 'frozen-pipe'],
    ['문이 안 열려요', 'doorlock-dead'],
    ['문고리', 'door-latch'],
    ['모기장', 'screen-torn'],
    ['곰팡이', 'wall-mold'],
    ['창문에 물', 'window-condensation'],
  ])('%s → %s', (q, id) => expect(ids(q)).toContain(id))
  test('가스 냄새에 배수구 냄새를 내지 않음, 이름이 맞는 카드가 먼저', () => {
    expect(ids('가스 냄새')).not.toContain('drain-smell')
    expect(ids('곰팡이')[0]).toBe('wall-mold')
    expect(ids('보일러')[0]).toBe('boiler-error')
  })
})

describe('카드 이어지는 곳', () => {
  const by = (id: string) => symptoms.find((s) => s.id === id)!
  test('위험 전화는 자료 그대로, 전기 카드는 한국전력도', () => {
    expect(dangerCalls(by('breaker-trip')).map((c) => c.tel)).toEqual(['119', '123'])
    expect(dangerCalls(by('toilet-clog')).map((c) => c.tel)).toEqual(['119'])
  })
  test('설비 자리: 얼면 수도, 천장 누수면 차단기, 문은 없음', () => {
    expect(['faucet-leak', 'outlet-dead', 'boiler-error', 'frozen-pipe', 'ceiling-sag', 'doorlock-dead', 'wall-mold'].map((i) => spotFor(by(i)))).toEqual(['water', 'breaker', 'boiler', 'water', 'breaker', null, null])
  })
  test('전세권 기준은 전세에만', () => expect(Object.keys(CONTRACT_NOTE)).toEqual(['jeonse']))
  test('버리는 법: 결과가 있는 말만 검색어로', () => {
    const has = (q: string) => searchItems(q).length > 0
    const q = (e: { symptomId?: string; title: string }) => new URL(discardHref(e, has), 'http://x').searchParams.get('q')
    for (const id of ['light-flicker', 'doorlock-dead']) expect(has(q({ symptomId: id, title: '' })!)).toBe(true)
    expect(discardHref({ symptomId: 'toilet-clog', title: '변기 막힘' }, has)).toBe('/discard')
    expect(q({ title: '형광등 교체' })).toBeTruthy()
    expect(discardHref({ title: '없는말없는말' }, has)).toBe('/discard')
  })
})

describe('위험 신호', () => {
  const by = (id: string) => symptoms.find((s) => s.id === id)!
  test('위험 안내가 있는 카드는 위험 상태로 시작, 문장은 자료 그대로', () => {
    expect(startsInDanger(by('breaker-trip'))).toBe(true)
    expect(signalOf(by('breaker-trip'))).toBe(by('breaker-trip').danger!.message)
  })
  test('없는 카드는 묶음의 일반 문장', () => {
    expect(startsInDanger(by('toilet-clog'))).toBe(false)
    expect(signalOf(by('toilet-clog'))).toBe('물이 넘치거나 전기 근처로 번짐')
    expect(signalOf(by('no-hot-water'))).toContain('가스 냄새')
  })
})

describe('누가 내나 칸', () => {
  test('유형 없음 = 묻기, 건너뛰면 기준만', () => {
    expect(payMode(null, false)).toBe('ask')
    expect(payMode(null, true)).toBe('set')
  })
  test('전세 · 월세 · 반전세 = 기준, 자가 = 숨김(건너뛰기와 무관)', () => {
    for (const c of ['jeonse', 'monthly', 'half'] as const) expect(payMode(c, false)).toBe('set')
    expect(payMode('own', false)).toBe('own')
    expect(payMode('own', true)).toBe('own')
  })
})

describe('글자와 링크', () => {
  test('시세 글자: 범위 · 부터 · 만 단위 아닌 값', () => {
    expect(priceText({ min: 50000, max: 150000 })).toBe('5만 ~ 15만 원')
    expect(priceText({ min: 30000 })).toBe('3만 원부터')
    expect(priceText({ min: 12500, max: 30000 })).toBe('1만 2,500 ~ 3만 원')
    expect(priceText({ min: 9000, max: 9500 })).toBe('9,000 ~ 9,500 원')
  })
  test('전화 · 문자 링크는 숫자와 + 만 남기고 본문을 인코딩', () => {
    expect(telHref('010-1234 5678')).toBe('tel:01012345678')
    expect(telHref('  ')).toBe('')
    expect(smsHref('010-1234-5678', '안녕 &')).toBe('sms:01012345678?&body=%EC%95%88%EB%85%95%20%26')
    expect(smsHref('', 'a')).toBe('sms:?&body=a')
  })
})
