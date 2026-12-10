import { expect, test } from 'vitest'
import { EQUIP_KEY, emptyEquipment, equipmentUsed, loadEquipment, normalizeEquipment, saveEquipment, spotSub } from './equipment'

const mem = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

test('빈 저장소 · 깨진 값은 빈 설비', () => {
  const s = mem()
  expect(loadEquipment(s)).toEqual(emptyEquipment())
  expect(equipmentUsed(loadEquipment(s))).toBe(false)
  s.setItem(EQUIP_KEY, '{oops')
  expect(loadEquipment(s)).toEqual(emptyEquipment())
})

test('쓴 값을 그대로 읽고, 보일러 밖 자리의 제조사는 버림', () => {
  const s = mem()
  const e = emptyEquipment()
  e.water.note = '싱크대 아래'
  e.boiler = { note: '베란다', maker: '귀뚜라미', model: 'KRB-1', hasPhoto: true }
  saveEquipment(e, s)
  expect(loadEquipment(s)).toEqual(e)
  expect(equipmentUsed(e)).toBe(true)
  const n = normalizeEquipment({ water: { note: 3, maker: 'x' }, boiler: { maker: 'y' } })
  expect(n.water).toEqual({ note: '', maker: '', model: '', hasPhoto: false })
  expect(n.boiler.maker).toBe('y')
})

test('줄 아래 글', () => {
  const e = emptyEquipment()
  expect(spotSub('water', e.water)).toBe('위치 · 사진 없음')
  expect(spotSub('boiler', e.boiler)).toBe('위치 · 제조사 · 모델 · 사진 없음')
  expect(spotSub('boiler', { note: '베란다', maker: '귀뚜라미', model: '', hasPhoto: false })).toBe('베란다\n귀뚜라미')
  expect(spotSub('breaker', { note: '', maker: '', model: '', hasPhoto: true })).toBe('사진만 있음')
})
