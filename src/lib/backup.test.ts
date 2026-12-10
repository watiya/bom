import { describe, expect, it } from 'vitest'
import { applyBackup, backupFileName, bomKeys, clearBom, countByBom, isBomKey, makeBackup, parseBackup, serializeBackup } from './backup'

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
  it('기록 지우기', () => {
    const s = mem(data)
    clearBom(s)
    expect(bomKeys(s)).toEqual([])
  })
})
