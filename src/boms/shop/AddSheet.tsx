// 상품 직접 넣기 [시트]: 가격은 쇼핑몰에서 읽지 않고 입력한 값만 쓴다 (manual.ts 검사)
import { useState } from 'react'
import { Btn, Field, Sheet } from '../../ui'
import { todayStr } from '../../lib/services'
import { useManual, writeManual } from './data'
import { guessAmount, removeManual, upsertManual, validateManual, type ManualForm } from './manual'
import type { Category } from './unitPrice'

const EMPTY: ManualForm = { link: '', title: '', price: '', shipping: '', amountPerPack: '', packCount: '1' }

export function AddSheet({ category, onClose }: { category: Category; onClose: () => void }) {
  const manual = useManual()
  const mine = manual.filter((m) => m.categoryId === category.id)
  const [f, setF] = useState<ManualForm>(EMPTY)
  const [tried, setTried] = useState(false)
  const set = (k: keyof ManualForm) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const r = validateManual(f, category.unit)
  const err = (k: keyof ManualForm) => (tried && !r.ok && r.errors[k] ? <div className="err">{r.errors[k]}</div> : null)

  const submit = () => {
    setTried(true)
    if (!r.ok) return
    writeManual(upsertManual(manual, { id: `${Date.now().toString(36)}`, categoryId: category.id, addedAt: todayStr(), ...r.value }))
    onClose()
  }
  const read = () => {
    const g = guessAmount(f.title, category.unit)
    if (g) setF({ ...f, ...g })
  }

  return (
    <Sheet title="상품 직접 넣기" onClose={onClose} foot={<Btn kind="pri" onClick={submit}>넣기</Btn>}>
      <p className="note" style={{ marginTop: 0 }}>
        품목 {category.name} · 가격은 쇼핑몰에서 보고 직접 입력
      </p>
      <Field label="상품명">
        <input className="inp val" aria-label="상품명" value={f.title} placeholder="예: 플레인 물티슈 100매 10팩" onChange={set('title')} />
        {err('title')}
      </Field>
      <button type="button" className="act q" onClick={read} style={{ marginBottom: 8 }}>
        상품명에서 용량 읽기
      </button>
      <Field label="판매가 (원)">
        <input className="inp val" aria-label="판매가" inputMode="numeric" value={f.price} onChange={set('price')} />
        {err('price')}
      </Field>
      <Field label="배송비 (원, 무료면 비움)">
        <input className="inp val" aria-label="배송비" inputMode="numeric" value={f.shipping} onChange={set('shipping')} />
        {err('shipping')}
      </Field>
      <Field label={`한 팩 양 (${category.unit})`}>
        <input className="inp val" aria-label="한 팩 양" inputMode="decimal" value={f.amountPerPack} onChange={set('amountPerPack')} />
        {err('amountPerPack')}
      </Field>
      <Field label="묶음 수 (팩)">
        <input className="inp val" aria-label="묶음 수" inputMode="numeric" value={f.packCount} onChange={set('packCount')} />
        {err('packCount')}
      </Field>
      <Field label="상품 링크 (선택)">
        <input className="inp val" aria-label="상품 링크" value={f.link} placeholder="https://" onChange={set('link')} />
        {err('link')}
      </Field>
      {mine.length > 0 && (
        <>
          <div className="sec"><h2>넣은 상품</h2></div>
          {mine.map((m) => (
            <div key={m.id} className="lr" style={{ padding: '6px 0' }}>
              <div className="tx"><div className="t1">{m.title}</div></div>
              <button type="button" className="act q" onClick={() => writeManual(removeManual(manual, m.id))}>
                빼기
              </button>
            </div>
          ))}
        </>
      )}
    </Sheet>
  )
}
