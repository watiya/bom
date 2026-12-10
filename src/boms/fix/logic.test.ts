import { describe, expect, test } from 'vitest'
import { symptoms } from './data'
import { filterSymptoms, payMode, priceText, signalOf, smsHref, startsInDanger, telHref } from './logic'

describe('증상 찾기', () => {
  test('검색은 띄어쓰기를 무시하고 이름 · 설명에서 찾음', () => {
    expect(filterSymptoms(symptoms, '변기', null).map((s) => s.id)).toContain('toilet-clog')
    expect(filterSymptoms(symptoms, '차 단 기', null).map((s) => s.id)).toEqual(['breaker-trip'])
  })
  test('묶음과 검색을 같이 걸 수 있음', () => {
    expect(filterSymptoms(symptoms, '', 'water')).toHaveLength(6)
    expect(filterSymptoms(symptoms, '변기', 'electric')).toEqual([])
    expect(filterSymptoms(symptoms, '없는말없는말', null)).toEqual([])
    expect(filterSymptoms(symptoms, '   ', null)).toHaveLength(12)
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
