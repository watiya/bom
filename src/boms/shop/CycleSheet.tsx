// SH-CYC 다시 살 주기 [시트]. 바깥을 누르면 담지 않고 닫힌다
import { useState } from 'react'
import { Btn, Sheet, Toggle } from '../../ui'
import { todayStr } from '../../lib/services'
import { useList, writeList } from './data'
import { CYCLE_CHIPS, dueText, isDate, nextDate, parseWeeks, putItem, removeItem, type ListItem } from './list'
import type { Category } from './unitPrice'

const isChip = (n?: number) => (CYCLE_CHIPS as readonly number[]).includes(n ?? 0)

export function CycleSheet({ category, onClose }: { category: Pick<Category, 'id' | 'name'>; onClose: () => void }) {
  const list = useList()
  const today = todayStr()
  const cur = list.find((x) => x.categoryId === category.id)
  const preset = cur?.cycleWeeks
  const [chip, setChip] = useState<number | 'custom' | null>(preset ? (isChip(preset) ? preset : 'custom') : null)
  const [custom, setCustom] = useState(preset && !isChip(preset) ? String(preset) : '')
  const [last, setLast] = useState(cur?.lastBought ?? '')
  // 주기 없이 담은 품목은 onMain 이 꺼진 채 저장된다. 주기를 새로 정할 때는 켠 상태에서 시작
  const [onMain, setOnMain] = useState(preset ? cur!.onMain : true)

  const weeks = chip === 'custom' ? parseWeeks(custom) : chip
  const badDate = last !== '' && (!isDate(last) || last > today)
  const make = (cycleWeeks?: number): ListItem => ({
    id: cur?.id ?? category.id,
    categoryId: category.id,
    name: cur?.name ?? category.name,
    lastBought: last || undefined,
    cycleWeeks,
    onMain: cycleWeeks ? onMain : false,
  })
  const put = (cycleWeeks?: number) => {
    writeList(putItem(list, make(cycleWeeks)))
    onClose()
  }
  const next = weeks && !badDate ? nextDate(make(weeks)) : null

  return (
    <Sheet
      title="다시 살 주기 정하기"
      onClose={onClose}
      foot={
        <>
          <Btn dis={badDate} onClick={() => put(undefined)}>{cur ? '주기 없이 저장' : '주기 없이 담기'}</Btn>
          <Btn kind="pri" dis={!weeks || badDate} onClick={() => weeks && put(weeks)}>
            {cur ? '저장' : '담기'}
          </Btn>
        </>
      }
    >
      <p className="note" style={{ marginTop: 0 }}>
        담는 품목 {category.name}
      </p>
      <div className="opts">
        {CYCLE_CHIPS.map((n) => (
          <button key={n} type="button" className={`pill${chip === n ? ' on' : ''}`} aria-pressed={chip === n} onClick={() => setChip(n)}>
            {n}주
          </button>
        ))}
        <button type="button" className={`pill${chip === 'custom' ? ' on' : ''}`} aria-pressed={chip === 'custom'} onClick={() => setChip('custom')}>
          직접 입력
        </button>
      </div>
      {chip === 'custom' && (
        <div className="field" style={{ marginTop: 10 }}>
          <label htmlFor="cyc-n">주기 (1주 이상 52주 이하)</label>
          <input id="cyc-n" className="inp val" aria-label="주기 주 수" inputMode="numeric" value={custom} placeholder="예: 3" onChange={(e) => setCustom(e.target.value)} />
          {custom.trim() !== '' && !weeks && <div className="err">1 이상 52 이하의 정수</div>}
        </div>
      )}
      <div className="field">
        <label htmlFor="cyc-d">마지막 산 날 (선택)</label>
        <div className="day">
          <input id="cyc-d" className="inp val" type="date" max={today} value={last} onChange={(e) => setLast(e.target.value)} />
          <Btn dis={last === today} onClick={() => setLast(today)}>오늘</Btn>
        </div>
        {badDate && <div className="err">오늘이나 그 전 날짜만</div>}
      </div>
      {weeks && !badDate && <p className="read on" role="status">{next ? `다시 살 때 ${dueText(next, today)}` : '산 날을 적거나 내 목록에서 「샀음」을 누르면 그날부터 셈'}</p>}
      <div className="tl" style={{ marginTop: 14 }}>
        <div className="lr">
          <div className="tx">
            <div className="t1">다시 살 때 메인에 표시</div>
            <div className="t2">7일 전부터 메인 「오늘 챙길 일」과 장보기에 표시</div>
          </div>
          <Toggle on={!!weeks && onMain} lock={!weeks} onChange={setOnMain} label="다시 살 때 메인에 표시" />
        </div>
      </div>
      {cur && (
        <button
          type="button"
          className="act q"
          style={{ marginTop: 18 }}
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
