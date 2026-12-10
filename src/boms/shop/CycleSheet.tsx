// SH-CYC 다시 살 주기 [시트]. 바깥을 누르면 담지 않고 닫힌다
import { useState } from 'react'
import { Btn, Sheet, Toggle } from '../../ui'
import { useList, writeList } from './data'
import { CYCLE_CHIPS, parseWeeks, removeItem, upsertItem, type ListItem } from './list'
import type { Category } from './unitPrice'

export function CycleSheet({ category, onClose }: { category: Category; onClose: () => void }) {
  const list = useList()
  const cur = list.find((x) => x.categoryId === category.id)
  const preset = cur?.cycleWeeks
  const [chip, setChip] = useState<number | 'custom' | null>(preset ? ((CYCLE_CHIPS as readonly number[]).includes(preset) ? preset : 'custom') : null)
  const [custom, setCustom] = useState(preset && !(CYCLE_CHIPS as readonly number[]).includes(preset) ? String(preset) : '')
  const [onMain, setOnMain] = useState(cur?.onMain ?? true)

  const weeks = chip === 'custom' ? parseWeeks(custom) : chip
  const put = (cycleWeeks?: number) => {
    const item: ListItem = { id: category.id, categoryId: category.id, name: category.name, cycleWeeks, onMain: cycleWeeks ? onMain : false }
    writeList(upsertItem(list, cur && !cycleWeeks ? { ...item, cycleWeeks: undefined } : item))
    onClose()
  }

  return (
    <Sheet
      title="다시 살 주기 정하기"
      onClose={onClose}
      foot={
        <>
          <Btn onClick={() => put(undefined)}>주기 없이 담기</Btn>
          <Btn kind="pri" dis={!weeks} onClick={() => weeks && put(weeks)}>
            담기
          </Btn>
        </>
      }
    >
      <p className="note" style={{ marginTop: 0 }}>
        담는 품목 {category.name}
      </p>
      <div className="opts">
        {CYCLE_CHIPS.map((n) => (
          <button key={n} type="button" className={`pill${chip === n ? ' on' : ''}`} onClick={() => setChip(n)}>
            {n}주
          </button>
        ))}
        <button type="button" className={`pill${chip === 'custom' ? ' on' : ''}`} onClick={() => setChip('custom')}>
          직접 입력
        </button>
      </div>
      {chip === 'custom' && (
        <div className="field" style={{ marginTop: 10 }}>
          <label>주기 (1주 이상 52주 이하)</label>
          <input className="inp val" aria-label="주기 주 수" inputMode="numeric" value={custom} placeholder="예: 3" onChange={(e) => setCustom(e.target.value)} />
          {custom.trim() !== '' && !weeks && <div className="err">1 이상 52 이하의 정수</div>}
        </div>
      )}
      <div className="tl" style={{ marginTop: 16 }}>
        <div className="lr">
          <div className="tx">
            <div className="t1">정한 주기가 되면 메인에 표시</div>
            <div className="t2">메인 오늘 줄과 장보기 블록</div>
          </div>
          <Toggle on={onMain} onChange={setOnMain} label="정한 주기가 되면 메인에 표시" />
        </div>
      </div>
      {cur && (
        <button
          type="button"
          className="act q"
          style={{ marginTop: 14 }}
          onClick={() => {
            writeList(removeItem(list, cur.id))
            onClose()
          }}
        >
          내 목록에서 빼기
        </button>
      )}
    </Sheet>
  )
}
