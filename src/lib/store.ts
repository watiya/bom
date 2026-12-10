// 기기 저장(localStorage) 변경을 화면에 알리는 가벼운 구독. 키는 모두 `bom:` 로 시작한다 (BOM-IA 4-1)
import { useSyncExternalStore } from 'react'
import { load, save, todayStr, type ServicesState } from './services'
import { loadHome, saveHome, type HomeData } from './home'

const listeners = new Set<() => void>()
let version = 0

/** 저장을 바꾼 뒤 부른다. 메인 오늘 줄 · 블록 · 탭이 다시 그려진다 */
export function notifyChange() {
  version++
  listeners.forEach((l) => l())
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => void listeners.delete(l)
}

/** 저장이 바뀔 때마다 값이 바뀌는 번호. 봄 모듈의 today() · used() 를 다시 읽게 할 때 쓴다 */
export function useStoreVersion(): number {
  return useSyncExternalStore(subscribe, () => version)
}

let services: ServicesState | null = null

export function getServices(): ServicesState {
  return (services ??= load())
}

export function setServices(next: ServicesState) {
  if (next === services) return
  services = next
  save(next)
  notifyChange()
}

/** 처음 저장하는 순간에 기준일을 둔다 */
export function ensureCreated() {
  const s = getServices()
  if (!s.created) setServices({ ...s, created: todayStr() })
}

/** 저장소를 통째로 바꾼 뒤(복원 · 지우기) 메모리 값을 버리고 다시 읽게 한다 */
export function resetCache() {
  services = null
  notifyChange()
}

export function useServices(): ServicesState {
  useStoreVersion()
  return getServices()
}

export function useHome(): HomeData {
  useStoreVersion()
  return loadHome()
}

export function setHome(h: HomeData) {
  saveHome(h)
  notifyChange()
}
