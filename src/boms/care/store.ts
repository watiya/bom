// 관리 저장을 화면에서 읽고 바꾸는 훅 · 동작. 바꾼 뒤에는 notifyChange() 로 메인 오늘 줄 · 블록이 다시 그려지게 한다
import { useMemo } from 'react'
import { notifyChange, useStoreVersion } from '../../lib/store'
import { todayStr } from '../../lib/services'
import { addCustom, addPicks, loadItems, loadLog, markDone, patchItem, removeItem, removeLog, saveItems, saveLog, snooze, undoDone, type CustomInput, type DoneInput, type PickInput } from './data'
import { delPhoto } from './photo'
import type { Item, LogEntry } from './model'

export function useItems(): Item[] {
  const v = useStoreVersion()
  return useMemo(() => loadItems(), [v])
}

export function useLog(): LogEntry[] {
  const v = useStoreVersion()
  return useMemo(() => loadLog(), [v])
}

function commit(items: Item[], log?: LogEntry[]) {
  saveItems(items)
  if (log) saveLog(log)
  notifyChange()
}

export const careActions = {
  addPicks(picks: PickInput[], startToday: boolean) {
    commit(addPicks(loadItems(), picks, todayStr(), startToday))
  },
  addCustom(c: CustomInput) {
    commit(addCustom(loadItems(), c, todayStr()))
  },
  done(id: string, d: DoneInput) {
    const r = markDone(loadItems(), loadLog(), id, d, todayStr())
    commit(r.items, r.log)
  },
  /** 받는 점검(도시가스): 시트 없이 오늘 받았음으로 */
  received(id: string) {
    careActions.done(id, { date: todayStr(), method: 'pro', cost: 0, vendor: '', memo: '' })
  },
  undo(id: string) {
    const r = undoDone(loadItems(), loadLog(), id, todayStr())
    commit(r.items, r.log)
  },
  snooze(id: string) {
    commit(snooze(loadItems(), id, todayStr()))
  },
  patch(id: string, patch: Partial<Item>) {
    commit(patchItem(loadItems(), id, patch))
  },
  removeLog(logId: string) {
    const r = removeLog(loadItems(), loadLog(), logId, todayStr())
    commit(r.items, r.log)
  },
  remove(id: string) {
    commit(removeItem(loadItems(), id))
    delPhoto(id).catch(() => {})
  },
}
