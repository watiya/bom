import { describe, expect, it } from 'vitest'
import { applyBackup, backupFileName, bomKeys, clearBom, countByBom, isBomKey, makeBackup, parseBackup, serializeBackup, undoOf } from './backup'

const mem = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init))
  return {
    get length() { return m.size },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

describe('backup', () => {
  const data = { 'bom:services:v1': '{"order":[]}', 'bom:home:v1': '{"address":"a"}', 'bom:care-items:v1': '[1,2,3]', 'bom:dev:fixture': 'x', other: 'y' }
  it('봄 키만, 개발용은 뺌', () => {
    expect(isBomKey('bom:dev:fixture')).toBe(false)
    expect(bomKeys(mem(data))).toEqual(['bom:care-items:v1', 'bom:home:v1', 'bom:services:v1'])
  })
  it('만들고 읽기', () => {
    const f = makeBackup(mem(data), new Date('2026-12-10T00:00:00Z'))
    expect(Object.keys(f.keys).length).toBe(3)
    expect(parseBackup(serializeBackup(f))).toEqual(f)
    expect(backupFileName(new Date('2026-12-10T00:00:00Z'))).toBe('bom-backup-2026-12-10.json')
  })
  it('봄 백업이 아니면 null', () => {
    expect(parseBackup('{')).toBeNull()
    expect(parseBackup('{"app":"x","version":1,"keys":{}}')).toBeNull()
    expect(parseBackup('{"app":"bom","version":9,"keys":{}}')).toBeNull()
    expect(parseBackup('{"app":"bom","version":1,"keys":[]}')).toBeNull()
  })
  it('가져올 때 봄 키가 아닌 것은 걸러짐', () => {
    expect(Object.keys(parseBackup('{"app":"bom","version":1,"keys":{"evil":"1","bom:home:v1":"{}"}}')!.keys)).toEqual(['bom:home:v1'])
  })
  it('봄별 건수', () => {
    const c = countByBom(makeBackup(mem(data)))
    expect(c.care).toBe(3)
    expect(c.move).toBe(0)
  })
  it('덮어쓰기는 옛 봄 키를 지우고 파일 것으로 채움', () => {
    const s = mem(data)
    applyBackup({ app: 'bom', version: 1, at: '', keys: { 'bom:save-month:v1': '{}' } }, s)
    expect(bomKeys(s)).toEqual(['bom:save-month:v1'])
    expect(s.getItem('other')).toBe('y')
    expect(s.getItem('bom:dev:fixture')).toBe('x')
  })
  it('건수는 목록만 셈: 설정 묶음 · 최근 본 것 · 깨진 값은 빼기', () => {
    const c = countByBom({ app: 'bom', version: 1, at: '', keys: { 'bom:split-house:v1': '{"people":[],"mode":"equal","ratio":{}}', 'bom:split-spend:v1': '[1,2]', 'bom:discard-recent:v1': '["a"]', 'bom:save-bills:v1': '{' } })
    expect([c.split, c.discard, c.save]).toEqual([2, 0, 0])
  })
  it('파일 이름은 기기 날짜', () => {
    expect(backupFileName(new Date(2026, 11, 10, 0, 30))).toBe('bom-backup-2026-12-10.json')
    expect(backupFileName(new Date(2026, 11, 10, 23, 30))).toBe('bom-backup-2026-12-10.json')
  })
  it('덮어쓰다 저장 공간이 모자라면 있던 기록 그대로', () => {
    const s = mem(data)
    const put = s.setItem
    s.setItem = (k, v) => {
      if (v === 'BIG') throw new Error('quota')
      put(k, v)
    }
    const before = makeBackup(s).keys
    expect(() => applyBackup({ app: 'bom', version: 1, at: '', keys: { 'bom:home:v1': '{}', 'bom:care-items:v1': 'BIG' } }, s)).toThrow()
    expect(makeBackup(s).keys).toEqual(before)
  })
  it('되돌리기는 그 동작이 바꾼 키만', () => {
    const s = mem(data)
    const undo = undoOf(() => (s.setItem('bom:care-items:v1', '[]'), s.setItem('bom:care-log:v1', '[1]')), s)!
    s.setItem('bom:home:v1', '{"address":"b"}')
    undo()
    expect(s.getItem('bom:care-items:v1')).toBe('[1,2,3]')
    expect(s.getItem('bom:care-log:v1')).toBeNull()
    expect(s.getItem('bom:home:v1')).toBe('{"address":"b"}')
    expect(undoOf(() => {}, s)).toBeNull()
  })
  it('기록 지우기', () => {
    const s = mem(data)
    clearBom(s)
    expect(bomKeys(s)).toEqual([])
  })
})
