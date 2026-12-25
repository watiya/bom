import { describe, expect, it } from 'vitest'
import { BOMS, findBomRoute, matchPath } from './registry'
import { ALL_IDS } from '../lib/services'

describe('registry', () => {
  it('일곱 봄 모듈이 id 와 맞음', () => {
    for (const id of ALL_IDS) expect(BOMS[id].id).toBe(id)
  })
  it('matchPath', () => {
    expect(matchPath('/care/items/:id', '/care/items/7')).toEqual({ id: '7' })
    expect(matchPath('/care', '/care/x')).toBeNull()
    expect(matchPath('/care', '/fix')).toBeNull()
  })
  it('풀 수 없는 주소는 없는 화면', () => {
    expect(matchPath('/care/items/:id', '/care/items/%E0%A4%A')).toBeNull()
    expect(matchPath('/care/items/:id', '/care/items/%EA%B0%80')).toEqual({ id: '가' })
  })
  it('첫 화면 주소는 봄마다 하나씩 찾아짐', () => {
    for (const id of ALL_IDS) expect(findBomRoute(`/${id}`)?.route.path).toBe(`/${id}`)
    expect(findBomRoute('/nope')).toBeNull()
  })
})
