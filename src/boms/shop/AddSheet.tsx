// 상품 직접 넣기 · 고치기 [시트]: 가격은 쇼핑몰에서 읽지 않고 입력한 값만 쓴다 (manual.ts 검사)
import { useRef, useState, type KeyboardEvent } from 'react'
import { Btn, Sheet, useChanged } from '../../ui'
import { todayStr } from '../../lib/services'
import { useManual, writeManual } from './data'
import { guessAmount, num, removeManual, toOffer, upsertManual, validateManual, type ManualForm, type ManualProduct } from './manual'
import { baseLabel, formatWon, formula, rankOffers, type Category } from './unitPrice'

const EMPTY: ManualForm = { link: '', title: '', price: '', shipping: '', amountPerPack: '', packCount: '1' }
const comma = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 12 })
const formOf = (m: ManualProduct): ManualForm => ({
  link: m.link,
  title: m.title,
  price: comma(m.price),
  shipping: m.shipping ? comma(m.shipping) : '',
  amountPerPack: comma(m.amountPerPack),
  packCount: comma(m.packCount),
})

export function AddSheet({ category, edit, onClose }: { category: Category; edit?: ManualProduct; onClose: () => void }) {
  const manual = useManual()
  const box = useRef<HTMLDivElement>(null)
  const [f, setF] = useState<ManualForm>(edit ? formOf(edit) : EMPTY)
  const [tried, setTried] = useState(false)
  /** 양 칸을 손으로 고쳤으면 상품명에서 다시 채우지 않는다 */
  const [touched, setTouched] = useState(!!edit)
  const [saved, setSaved] = useState('')
  const { unit } = category
  const dirty = useChanged(f)
  const r = validateManual(f, unit, edit)
  const read = guessAmount(f.title, unit)

  const change = (k: keyof ManualForm, v: string) => {
    const next = { ...f, [k]: v }
    if (k === 'title' && !touched) {
      const g = guessAmount(v, unit)
      next.amountPerPack = g?.amountPerPack ?? ''
      next.packCount = g?.packCount ?? '1'
    }
    if (k === 'amountPerPack' || k === 'packCount') setTouched(true)
    setSaved('')
    setF(next)
  }

  const save = (more: boolean) => {
    setTried(true)
    if (!r.ok) {
      requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus())
      return
    }
    // 값을 고친 날이 가격 기준일. 이름이나 링크만 고쳤으면 그대로 둔다
    const same = edit && edit.price === r.value.price && edit.shipping === r.value.shipping
    const id = edit?.id ?? Date.now().toString(36)
    writeManual(upsertManual(manual, { id, categoryId: category.id, addedAt: same ? edit.addedAt : todayStr(), ...r.value }))
    if (!more) return onClose()
    setSaved(r.value.title)
    setF(EMPTY)
    setTried(false)
    setTouched(false)
    box.current?.querySelector('input')?.focus()
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return
    e.preventDefault()
    save(false)
  }

  // 넣기 전에 단위 가격과 지금 1위와의 차이를 미리 보인다
  const others = rankOffers(manual.filter((m) => m.categoryId === category.id && m.id !== edit?.id).map((m) => toOffer(m, unit)), category)
  const me = r.ok ? rankOffers([toOffer({ id: 'new', categoryId: category.id, ...r.value }, unit)], category)[0] : null
  const gap = me && others[0] ? Math.round(me.unitPrice) - Math.round(others[0].unitPrice) : null

  const input = (k: keyof ManualForm, label: string, o: { mode?: 'numeric' | 'decimal' | 'url'; hint?: string; name?: string } = {}) => {
    const err = tried && !r.ok ? r.errors[k] : undefined
    const id = `add-${k}`
    return (
      <div className="field">
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          className="inp val"
          aria-label={o.name ?? label}
          aria-invalid={!!err}
          aria-describedby={err ? `${id}-e` : undefined}
          autoComplete="off"
          inputMode={o.mode}
          value={f[k]}
          placeholder={o.hint}
          onChange={(e) => change(k, e.target.value)}
          onBlur={() => {
            const n = num(f[k])
            if ((o.mode === 'numeric' || o.mode === 'decimal') && Number.isFinite(n)) setF((c) => ({ ...c, [k]: comma(n) }))
          }}
        />
        {err && <div className="err" id={`${id}-e`}>{err}</div>}
      </div>
    )
  }

  return (
    <Sheet
      title={edit ? '넣은 상품 고치기' : '상품 직접 넣기'}
      dirty={dirty}
      onClose={onClose}
      foot={
        edit ? (
          <>
            <Btn
              kind="danger"
              onClick={() => {
                writeManual(removeManual(manual, edit.id))
                onClose()
              }}
            >
              빼기
            </Btn>
            <Btn kind="pri" onClick={() => save(false)}>저장</Btn>
          </>
        ) : (
          <>
            <Btn onClick={() => save(true)}>넣고 하나 더</Btn>
            <Btn kind="pri" onClick={() => save(false)}>넣기</Btn>
          </>
        )
      }
    >
      <div ref={box} onKeyDown={onKey}>
        <p className="note" style={{ marginTop: 0 }} role="status">
          {saved ? <b className="ok">「{saved}」 넣음. 다음 상품 입력</b> : `${category.name}. 쇼핑몰이나 마트에서 본 값 그대로 입력`}
        </p>
        {input('title', '상품명', { hint: `예: ${category.name} ${unit === 'ml' ? '500ml 3개' : unit === 'g' ? '500g 3개' : unit === '매' ? '100매 10팩' : unit === '롤' ? '30롤' : '20개입 2팩'}` })}
        {!touched && f.title.trim() && (
          <p className={`read${read ? ' on' : ''}`}>
            {read ? `상품명에서 읽은 양 ${comma(+read.amountPerPack)}${unit}${read.packCount === '1' ? '' : ` × ${read.packCount}묶음`}. 다르면 아래에서 고치기` : '상품명에서 양을 읽지 못함. 아래에 직접 입력'}
          </p>
        )}
        <div className="pair">
          {input('price', '판매가 (원)', { mode: 'numeric', name: '판매가' })}
          {input('shipping', '배송비 (원)', { mode: 'numeric', name: '배송비', hint: '무료면 비움' })}
        </div>
        <div className="pair">
          {input('amountPerPack', `한 팩 양 (${unit})`, { mode: 'decimal', name: '한 팩 양', hint: unit === 'ml' ? '1L는 1000' : unit === 'g' ? '1kg은 1000' : undefined })}
          {input('packCount', '묶음 수 (팩)', { mode: 'numeric', name: '묶음 수' })}
        </div>
        {me && (
          <div className="pre" role="status">
            <div>
              {baseLabel(category)} <b>{formatWon(me.unitPrice)}</b>
              <span>{formula(me, category.baseAmount)}</span>
            </div>
            {gap !== null && <em className={gap < 0 ? 'win' : undefined}>{gap < 0 ? `지금 1위보다 ${formatWon(-gap)} 낮음` : gap === 0 ? '지금 1위와 같음' : `지금 1위보다 ${formatWon(gap)} 높음`}</em>}
          </div>
        )}
        {input('link', '상품 링크 (선택)', { mode: 'url', name: '상품 링크', hint: 'https://' })}
      </div>
    </Sheet>
  )
}
