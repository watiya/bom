// 개발 서버 전용 샘플 값(시안 main/MN.html 의 재료). localStorage `bom:dev:fixture` = full3 | many | none 일 때만 켜진다. 운영에는 없음
import { createElement as h } from 'react'
import { setFixture, type Fixture } from '../boms/fixture'
import type { TodayItem } from '../boms/types'
import { OffEntry } from '../boms/shared'
import { Ph } from '../ui'

const noop = () => {}
const water: TodayItem = { key: 'water', bom: 'care', title: '정수기 필터', due: -3, when: '3일 지남', onDone: noop }
const boiler: TodayItem = { key: 'boiler', bom: 'care', title: '보일러 점검', due: -2, when: 'n일 지남', onDone: noop }
const recheck: TodayItem = { key: 'recheck', bom: 'fix', title: '재점검', due: 0, onDone: noop }
const trash: TodayItem = { key: 'trash', bom: 'discard', title: '버릴 물건 정리', due: 5, when: '이사 전 D-5' }
const pay: TodayItem = { key: 'pay', bom: 'split', title: '이번 달 송금 A → B', due: 6, when: '월말' }

const m = (...c: unknown[]) => h('div', { className: 'm' }, ...(c as never[]))
const b = (t: string) => h('b', null, t)
const blocks: Fixture['blocks'] = {
  care: m(b('늦은 일 n'), h('br'), '다가오는 일 n', h(OffEntry, { bom: 'move' }, '만기 줄')),
  discard: m(b('버릴 목록 n개'), h('br'), '예상 합계 ', h(Ph)),
  fix: m(b('자주 찾는 증상'), h('div', { className: 'tags' }, h('span', { className: 'tag' }, '증상'), h('span', { className: 'tag' }, '증상'))),
  save: m(b('이번 달 '), h(Ph), h('br'), '넣은 항목 n/m'),
  split: m(b('이번 달 송금'), h('br'), 'A → B ', h(Ph), h('br'), '고정비 n개 넣기 전'),
  move: m(b('지금 단계 '), h(Ph), h('br'), '이사 할 일 D-n'),
}

const sets: Record<string, Fixture> = {
  full3: { today: [water, trash, pay], hasRecords: true, blocks },
  many: { today: [water, boiler, recheck, trash, pay], hasRecords: true, blocks },
  none: { today: [], hasRecords: true, blocks },
}

export function installFixture() {
  const name = localStorage.getItem('bom:dev:fixture')
  if (name && sets[name]) setFixture(sets[name])
}
