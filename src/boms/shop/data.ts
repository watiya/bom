// 장보기 저장 읽기 · 쓰기. 쓴 뒤 notifyChange() 로 메인 줄 · 블록을 다시 그리게 한다
import { notifyChange, useStoreVersion } from '../../lib/store'
import { loadList, saveList, type ListItem } from './list'
import { loadManual, saveManual, type ManualProduct } from './manual'

export function useList(): ListItem[] {
  useStoreVersion()
  return loadList()
}

export function useManual(): ManualProduct[] {
  useStoreVersion()
  return loadManual()
}

export function writeList(list: ListItem[]) {
  saveList(list)
  notifyChange()
}

export function writeManual(list: ManualProduct[]) {
  saveManual(list)
  notifyChange()
}
