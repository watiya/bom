// 개발 서버 전용 시드. 일곱 봄의 실제 저장 키에 오늘 기준 날짜로 값을 써서, 오늘 줄 · 블록 · 모든 화면을 값이 있는 상태로 열어 보게 한다.
// 사용: 개발 서버 콘솔에서 window.__bomSeed() 한 뒤 새로고침. smoke 스크립트도 이걸 부른다. 운영 번들에는 없음
import { todayStr } from '../lib/services'
import { HOME_KEY } from '../lib/home'

const addDays = (d: string, n: number) => {
  const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n))
  return t.toISOString().slice(0, 10)
}

export function seedAll() {
  const today = todayStr()
  const month = today.slice(0, 7)
  const prev = addDays(`${month}-01`, -1).slice(0, 7)
  const put = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v))

  put(HOME_KEY, { address: '서울 강남구 역삼동 123-4', contract: 'monthly', dwelling: 'other', moveDate: addDays(today, 5), expiry: addDays(today, 200), landlord: '집주인', mgmt: '' })

  // 관리: 늦은 일 둘, 다가오는 일, 한 번짜리
  put('bom:care-items:v1', [
    { version: 1, id: 'c1', name: '정수기 필터', cycle: { n: 6, unit: 'month' }, last: addDays(today, -190), lead: 0, hasPhoto: false, on: true },
    { version: 1, id: 'c2', preset: 'boiler', name: '보일러 점검', cycle: { n: 12, unit: 'month' }, last: addDays(today, -367), lead: 0, hasPhoto: false, on: true },
    { version: 1, id: 'c3', name: '욕실 실리콘 점검', cycle: { n: 3, unit: 'month' }, last: addDays(today, -30), lead: 0, hasPhoto: false, on: true },
    { version: 1, id: 'c4', name: '화재보험 갱신', cycle: null, last: '', due: addDays(today, 2), lead: 0, hasPhoto: false, on: true },
  ])
  put('bom:care-log:v1', [])

  // 고장
  put('bom:fix-log:v1', [{ id: 'f1', date: addDays(today, -10), symptomId: '', title: '싱크대 배수관 교체', method: 'pro', cost: 45000, payer: 'me', vendor: '배관 업체', phone: '', memo: '', hasPhoto: false }])

  // 장보기: 다시 살 때가 지난 품목
  put('bom:shop-list:v1', [{ id: 's1', categoryId: 'tissue', name: '휴지', lastBought: addDays(today, -30), cycleWeeks: 4, onMain: true }])

  // 이사: 후보 둘과 계약
  put('bom:move-candidates:v1', [
    { id: 'm1', name: '역삼동 래미안', deal: 'monthly', type: 'apt', dep: 10000, rent: 80, area: 59, floor: '5', vs: null, memo: '', photos: [], addedAt: today },
    { id: 'm2', name: '논현동 빌라', deal: 'monthly', type: 'rh', dep: 5000, rent: 70, area: 45, floor: '2', vs: null, memo: '', photos: [], addedAt: today },
  ])
  put('bom:move-contract:v1', { candidateId: 'm1', at: today, checks: {}, stage: null })

  // 버리기: 이사일이 가까운 목록
  put('bom:discard-list:v1', [{ id: 'd1', itemId: '', name: '낡은 소파', road: 'large', spec: '', qty: 1, area: '', done: {}, from: 'direct', added: today }])

  // 아끼기: 지난달 · 이번 달 금액
  const bill = (kind: string, m: string, amount: number) => ({ id: `${kind}:${m}`, kind, month: m, amount, from: 'direct', at: today })
  put('bom:save-bills:v1', [bill('mgmt', prev, 120000), bill('mgmt', month, 125000), bill('elec', prev, 48000), bill('elec', month, 52000)])

  // 나누기: 둘이 사는 집, 쓴 돈과 이번 달 넣기 전 고정비
  put('bom:split-house:v1', { people: [{ id: 'p1', name: '지유' }, { id: 'p2', name: '수아' }], mode: 'equal', ratio: {}, created: today })
  put('bom:split-me:v1', 'p1')
  put('bom:split-spend:v1', [{ id: 'x1', month, date: today, what: '장보기', category: '장보기', amount: 40000, payer: 'p1', mode: { kind: 'default' }, shares: { p1: 20000, p2: 20000 }, origin: '직접', at: today }])
  put('bom:split-fixed:v1', [{ id: 'fx1', name: '관리비', amountMode: 'var', amount: 0, payer: 'p1', day: Math.min(28, Number(today.slice(8, 10)) + 2), mode: { kind: 'default' }, start: prev, pair: 'mgmt' }])
}
