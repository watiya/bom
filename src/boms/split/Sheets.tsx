// 시트 넷: SH-SPEND 쓴 돈 적기 · SH-FIXED 고정비 적기 · SH-PAY 보내기 · SH-SHARE 함께 보기
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Btn, Callout, Dialog, Field, Sheet, Src, Toggle, useChanged } from '../../ui'
import { todayStr } from '../../lib/services'
import {
  CATEGORIES, activePeople, addMonth, directRest, dueDate, editHouse, fmt, lastDay, monthOf, ratioMoved, resplit, sharesFor, spendProblem, won,
  type Category, type Fixed, type House, type Origin, type Person, type Spend, type SpendMode, type Transfer,
} from './calc'
import { PAIR_LABEL, PAIR_ORDER } from './adapter'
import { build, linkUrl, shareText, type LinkData } from './link'
import { buildSpend, getViewMonth, insertFixed, loadFixed, loadMonths, newId, putSpend, removeSpend, saveFixed } from './store'
import { Who, copyText, dateLabel, monthLabel, press } from './parts'

/** 한 칸 고르기 칩 (작은 것) */
function Choice<T extends string>({ items, on, onPick }: { items: { id: T; label: string }[]; on: T | null; onPick: (id: T) => void }) {
  return (
    <div className="opts s">
      {items.map((o) => (
        <button key={o.id} type="button" className={`pill${o.id === on ? ' on' : ''}`} onClick={() => onPick(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

const digits = (s: string) => s.replace(/\D/g, '').slice(0, 10)
const num = (s: string) => (s ? Number(s) : 0)
const show = (s: string) => (s ? fmt(Number(s)) : '')

/** 값 줄: 이름 + 오른쪽 값 + 꺾쇠. 누르면 onClick, pick 이면 투명한 고르개를 덮는다 */
function ValueRow({ label, value, onClick, children }: { label: string; value: string; onClick?: () => void; children?: ReactNode }) {
  return (
    <div className={`lr${children ? ' pick' : ''}`} {...(onClick ? press(onClick) : {})} style={onClick ? { cursor: 'pointer' } : undefined}>
      <div className="tx">
        <div className="t1">{label}</div>
      </div>
      <span className="v">{value}</span>
      <span className="go">›</span>
      {children}
    </div>
  )
}

const MODES: { id: SpendMode['kind']; label: string }[] = [
  { id: 'default', label: '기본' },
  { id: 'equal', label: '똑같이' },
  { id: 'ratio', label: '비율' },
  { id: 'direct', label: '직접 금액' },
  { id: 'one', label: '한 사람 몫' },
  { id: 'exclude', label: '뺄 사람' },
]

export function modeLabel(mode: SpendMode, house: House): string {
  const l = MODES.find((m) => m.id === mode.kind)?.label ?? '기본'
  return mode.kind === 'default' ? `기본 · ${house.mode === 'ratio' ? '비율' : '똑같이'}` : l
}

/** 나누는 법 고르기. 직접 금액은 사람마다 칸, 한 사람 몫 · 뺄 사람은 사람 칩 */
function ModePicker({ mode, house, amount, drafts, setDrafts, onChange, noDefault, noDirect }: { mode: SpendMode; house: House; amount: number; drafts: Record<string, string>; setDrafts: (d: Record<string, string>) => void; onChange: (m: SpendMode) => void; noDefault?: boolean; noDirect?: boolean }) {
  const act = activePeople(house)
  const rest = mode.kind === 'direct' ? directRest(amount, mode.amounts) : 0
  const pick = (k: SpendMode['kind']) => {
    if (k === 'direct') onChange({ kind: 'direct', amounts: Object.fromEntries(act.map((p) => [p.id, num(drafts[p.id] ?? '')])) })
    else if (k === 'one') onChange({ kind: 'one', id: mode.kind === 'one' ? mode.id : act[0]?.id ?? '' })
    else if (k === 'exclude') onChange({ kind: 'exclude', ids: mode.kind === 'exclude' ? mode.ids : [] })
    else onChange({ kind: k })
  }
  return (
    <>
      <Field label="나누는 법">
        <Choice items={MODES.filter((m) => !(noDefault && m.id === 'default') && !(noDirect && m.id === 'direct'))} on={mode.kind} onPick={pick} />
      </Field>
      {mode.kind === 'direct' && (
        <>
          <div className="tl" style={{ marginTop: 10 }}>
            {act.map((p) => (
              <div key={p.id} className="lr" style={{ minHeight: 48, paddingTop: 6, paddingBottom: 6 }}>
                <Who name={p.name} />
                <div className="tx">
                  <div className="t1" style={{ fontWeight: 500 }}>{p.name}</div>
                </div>
                <input
                  className="inp val"
                  inputMode="numeric"
                  aria-label={`${p.name} 몫`}
                  style={{ width: 128, height: 40, justifyContent: 'flex-end', borderRadius: 12, border: '1.5px solid var(--line2)', textAlign: 'right', maxWidth: 'none', padding: '0 12px', color: 'var(--ink)' }}
                  placeholder="0"
                  value={show(drafts[p.id] ?? '')}
                  onChange={(e) => {
                    const d = { ...drafts, [p.id]: digits(e.target.value) }
                    setDrafts(d)
                    onChange({ kind: 'direct', amounts: Object.fromEntries(act.map((q) => [q.id, num(d[q.id] ?? '')])) })
                  }}
                />
                <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--sub)', width: 18 }}>원</span>
              </div>
            ))}
          </div>
          {rest !== 0 && (
            <Callout style={{ marginTop: 10, padding: '10px 16px' }}>
              <b>
                {fmt(Math.abs(rest))}원 {rest > 0 ? '남음' : '넘음'}
              </b>{' '}
              · 합이 맞아야 저장
            </Callout>
          )}
        </>
      )}
      {mode.kind === 'one' && (
        <div style={{ marginTop: 10 }}>
          <Choice items={act.map((p) => ({ id: p.id, label: p.name }))} on={mode.id} onPick={(id) => onChange({ kind: 'one', id })} />
        </div>
      )}
      {mode.kind === 'exclude' && (
        <div className="opts s" style={{ marginTop: 10 }}>
          {act.map((p) => {
            const on = mode.ids.includes(p.id)
            // 마지막 한 사람까지 빼면 나눌 사람이 없다
            const last = !on && act.filter((q) => !mode.ids.includes(q.id)).length <= 1
            return (
              <button key={p.id} type="button" className={`pill${on ? ' on' : ''}`} aria-pressed={on} disabled={last} onClick={() => onChange({ kind: 'exclude', ids: on ? mode.ids.filter((x) => x !== p.id) : [...mode.ids, p.id] })}>
                {p.name}
              </button>
            )
          })}
        </div>
      )}
    </>
  )
}

const draftsOf = (mode: SpendMode): Record<string, string> => (mode.kind === 'direct' ? Object.fromEntries(Object.entries(mode.amounts).map(([k, v]) => [k, v ? String(v) : ''])) : {})

function DateRow({ value, onChange, min, max }: { value: string; onChange: (v: string) => void; min?: string; max?: string }) {
  const t = todayStr()
  return (
    <ValueRow label="날짜" value={value === t ? '오늘' : dateLabel(value)}>
      <input type="date" aria-label="날짜" value={value} min={min} max={max} onChange={(e) => e.target.value && onChange(e.target.value)} />
    </ValueRow>
  )
}

function PayerField({ people, on, onPick }: { people: Person[]; on: string; onPick: (id: string) => void }) {
  return (
    <Field label="낸 사람">
      <Choice items={people.map((p) => ({ id: p.id, label: p.name }))} on={on} onPick={onPick} />
    </Field>
  )
}

export interface Prefill {
  what: string
  category: Category
  origin: Origin
}

/** SH-SPEND 쓴 돈 적기 · 고치기 · (고정비면) 이번 달 금액 */
export function SpendSheet({ house, spends, edit, fixed, prefill, onClose }: { house: House; spends: Spend[]; edit?: Spend; fixed?: Fixed; prefill?: Prefill; onClose: () => void }) {
  // 고칠 때는 나중에 숨긴 사람이라도 그때 나눈 사람이면 고를 수 있다
  const h = edit ? editHouse(house, edit) : house
  const people = activePeople(h)
  const month = getViewMonth()
  const lastPayer = [...spends].sort((a, b) => (a.at < b.at ? 1 : -1))[0]?.payer
  const startPayer = edit?.payer ?? fixed?.payer ?? (people.some((p) => p.id === lastPayer) ? lastPayer! : people[0]?.id ?? '')
  const t = todayStr()
  const [amount, setAmount] = useState(edit ? String(edit.amount) : '')
  const [category, setCategory] = useState<Category>(edit?.category ?? prefill?.category ?? '장보기')
  const [payer, setPayer] = useState(startPayer)
  const [date, setDate] = useState(edit?.date ?? (fixed ? dueDate(fixed, month) : prefill || monthOf(t) === month ? t : `${month}-01`))
  const [mode, setMode] = useState<SpendMode>(edit?.mode ?? { kind: 'default' })
  const [drafts, setDrafts] = useState<Record<string, string>>(draftsOf(edit?.mode ?? { kind: 'default' }))
  const [open, setOpen] = useState(edit?.mode ? edit.mode.kind !== 'default' : false)
  const dirty = useChanged(amount, category, payer, date, mode)
  const amt = num(amount)
  const effective: SpendMode = fixed ? fixed.mode : mode
  const problem = spendProblem(amt, payer, effective)
  const to = monthOf(date)
  const locked = !!loadMonths()[to]?.closedAt
  const inMonth = fixed ? month : edit?.fixedId ? edit.month : null
  const own = edit && edit.what !== edit.category ? edit.what : !edit && prefill ? prefill.what : ''
  const shares = problem ? null : edit ? resplit({ amount: amt, payer, mode }, edit, house) : sharesFor(amt, payer, effective, house)
  /** 적은 뒤 집의 비율이 바뀐 돈은 그때 비율로 나뉜다. 이름도 그렇게 보인다 */
  const thenRatio = !!edit && mode.kind === edit.mode.kind && ratioMoved(edit, house)
  const [ask, setAsk] = useState(false)

  const save = () => {
    if (problem || locked) return
    if (fixed) {
      insertFixed(fixed, month, amt, house, { date, payer })
    } else {
      const what = own || category
      putSpend(
        buildSpend(
          { id: edit?.id ?? newId(), date, what, category, amount: amt, payer, mode, fixedId: edit?.fixedId, origin: edit?.origin ?? prefill?.origin ?? '직접', at: edit?.at ?? new Date().toISOString(), ...(edit ? { edited: new Date().toISOString() } : {}) },
          house,
          edit,
        ),
      )
    }
    onClose()
  }

  if (ask && edit)
    return (
      <Dialog title="쓴 돈 지우기" text={`${edit.what} ${won(edit.amount)}`} onClose={() => setAsk(false)}>
        <Btn onClick={() => setAsk(false)}>취소</Btn>
        <Btn
          kind="danger"
          onClick={() => {
            removeSpend(edit.id)
            onClose()
          }}
        >
          지우기
        </Btn>
      </Dialog>
    )

  return (
    <Sheet
      title={fixed ? `${monthLabel(month)} 금액` : edit ? '쓴 돈 고치기' : '쓴 돈 적기'}
      dirty={dirty}
      onClose={onClose}
      foot={
        <>
          {edit && (
            <Btn kind="danger" onClick={() => setAsk(true)}>
              지우기
            </Btn>
          )}
          <Btn kind="pri" dis={!!problem || locked} onClick={save}>
            저장
          </Btn>
        </>
      }
    >
      {fixed && <p className="note" style={{ margin: '2px 0 0' }}>고정비 이름 · 낸 사람은 채워진 값</p>}
      {(fixed || own) && (
        <Field label="이름">
          <div className="inp val" style={{ justifyContent: 'space-between' }}>
            <span className="cut">{fixed?.name ?? own}</span>
            {(fixed || edit?.fixedId || (edit?.origin ?? prefill?.origin) === '장보기') && <span className="tag pt">{fixed || edit?.fixedId ? '고정비' : '장보기'}</span>}
          </div>
        </Field>
      )}
      {fixed && <PayerField people={people} on={payer} onPick={setPayer} />}
      <Field label="금액">
        <div className="num">
          <input className="inp focus val amt-in" inputMode="numeric" aria-label="금액" placeholder="0" value={show(amount)} onChange={(e) => setAmount(digits(e.target.value))} autoFocus />
          <span className="u">원</span>
        </div>
        {fixed && fixed.amount > 0 && <Src>지난번 {won(fixed.amount)}</Src>}
      </Field>
      {!fixed && (
        <>
          <Field label="분류">
            <Choice items={CATEGORIES.map((c) => ({ id: c, label: c }))} on={category} onPick={setCategory} />
          </Field>
          <PayerField people={people} on={payer} onPick={setPayer} />
        </>
      )}
      <div className="tl" style={{ marginTop: 14 }}>
        <DateRow value={date} onChange={(d) => (!inMonth || monthOf(d) === inMonth) && setDate(d)} min={inMonth ? `${inMonth}-01` : undefined} max={inMonth ? `${inMonth}-${lastDay(inMonth)}` : undefined} />
        {!fixed && <ValueRow label="나누는 법" value={thenRatio ? `${mode.kind === 'default' ? '기본' : '비율'} · 그때 비율` : modeLabel(mode, house)} onClick={() => setOpen((o) => !o)} />}
      </div>
      {locked ? (
        <Callout style={{ marginTop: 10 }}>
          <b>{monthLabel(to)}은 마감한 달</b>
          <br />
          날짜를 바꾸거나 그 달 마감을 풀어야 저장
        </Callout>
      ) : (
        to !== month && <Src>{monthLabel(to)} 정산에 들어감</Src>
      )}
      {!fixed && open && <ModePicker mode={mode} house={h} amount={amt} drafts={drafts} setDrafts={setDrafts} onChange={setMode} />}
      {shares && people.length > 1 && (
        <Src>
          몫{' '}
          {Object.entries(shares)
            .filter(([, n]) => n > 0)
            .map(([id, n]) => `${house.people.find((p) => p.id === id)?.name ?? '?'} ${fmt(n)}`)
            .join(' · ')}
        </Src>
      )}
    </Sheet>
  )
}

const QUICK = ['월세', '관리비', '전기', '가스', '수도', '인터넷', '통신', '구독']
export const QUICK_FIXED = QUICK
const PAIR_BY_NAME: Record<string, Fixed['pair']> = { 관리비: 'mgmt', 전기: 'elec', 가스: 'gas', 수도: 'water' }

/** SH-FIXED 고정비 적기 · 고치기 */
export function FixedSheet({ house, fixed, name: pre, onClose }: { house: House; fixed?: Fixed; name?: string; onClose: () => void }) {
  const people = activePeople(house)
  const month = getViewMonth()
  const [name, setName] = useState(fixed?.name ?? pre ?? '')
  const [amountMode, setAmountMode] = useState<Fixed['amountMode']>(fixed?.amountMode ?? 'same')
  const [amount, setAmount] = useState(fixed?.amount ? String(fixed.amount) : '')
  const [payer, setPayer] = useState(fixed?.payer ?? people[0]?.id ?? '')
  const [day, setDay] = useState(fixed?.day ?? 1)
  const [mode, setMode] = useState<SpendMode>(fixed?.mode ?? { kind: 'equal' })
  const [drafts, setDrafts] = useState<Record<string, string>>(draftsOf(fixed?.mode ?? { kind: 'equal' }))
  const [open, setOpen] = useState(false)
  const [start, setStart] = useState(fixed?.start ?? month)
  const [pair, setPair] = useState<Fixed['pair']>(fixed?.pair ?? PAIR_BY_NAME[pre ?? ''])
  const dirty = useChanged(name, amountMode, amount, payer, day, mode, start, pair)
  const amt = num(amount)
  // 매달 다른 금액에는 「직접 금액」이 맞을 수 없어 고르지 못하게 하고, 매달 같으면 몫 합이 맞아야 저장
  const active = people.some((p) => p.id === payer) && (mode.kind !== 'one' || people.some((p) => p.id === mode.id))
  const bad = !name.trim() || !active || (amountMode === 'same' ? !!spendProblem(amt, payer, mode) : mode.kind === 'direct')
  const pickAmount = (m: Fixed['amountMode']) => {
    setAmountMode(m)
    if (m === 'var' && mode.kind === 'direct') setMode({ kind: 'equal' })
  }
  const [ask, setAsk] = useState(false)
  const save = () => {
    if (bad) return
    const rec: Fixed = { id: fixed?.id ?? newId(), name: name.trim(), amountMode, amount: amountMode === 'same' ? amt : fixed?.amount ?? 0, payer, day, mode, start, ...(fixed?.end ? { end: fixed.end } : {}), ...(amountMode === 'var' && pair ? { pair } : {}) }
    const all = loadFixed()
    saveFixed(fixed ? all.map((f) => (f.id === fixed.id ? rec : f)) : [...all, rec])
    onClose()
  }
  // 보는 달부터 넣지 않는다(이미 넣었으면 다음 달부터). 시작 달보다 앞서면 시작 달부터 막는다
  const from = fixed && loadMonths()[month]?.inserted.includes(fixed.id) ? addMonth(month, 1) : month
  const end = fixed && from > fixed.start ? from : fixed?.start ?? from
  const stop = () => {
    if (!fixed) return
    saveFixed(loadFixed().map((f) => (f.id === fixed.id ? { ...f, end } : f)))
    onClose()
  }
  const dayText = day === 0 ? '매달 말일' : `매달 ${day}일`
  if (ask && fixed)
    return (
      <Dialog title={`${fixed.name} 그만 내기`} text={`${monthLabel(end)}부터 안 넣음. 이미 넣은 돈은 그대로 남음`} onClose={() => setAsk(false)}>
        <Btn onClick={() => setAsk(false)}>취소</Btn>
        <Btn kind="ink" onClick={stop}>
          그만 내기
        </Btn>
      </Dialog>
    )
  return (
    <Sheet
      title={fixed ? '고정비 고치기' : '고정비 적기'}
      dirty={dirty}
      onClose={onClose}
      foot={
        <Btn kind="pri" dis={bad} onClick={save}>
          저장
        </Btn>
      }
    >
      <Field label="이름">
        <input className="inp val" aria-label="이름" value={name} placeholder="이름" onChange={(e) => setName(e.target.value)} />
      </Field>
      {!fixed && (
        <div className="chips" style={{ marginTop: 8 }}>
          {QUICK.map((q) => (
            <button
              key={q}
              type="button"
              className="pill"
              onClick={() => {
                setName(q)
                setPair(PAIR_BY_NAME[q])
              }}
            >
              {q}
            </button>
          ))}
        </div>
      )}
      <Field label="금액">
        <Choice items={[{ id: 'same', label: '매달 같음' }, { id: 'var', label: '매달 다름' }]} on={amountMode} onPick={pickAmount} />
        {amountMode === 'same' ? (
          <div className="num" style={{ marginTop: 8 }}>
            <input className="inp val" style={{ textAlign: 'right' }} inputMode="numeric" aria-label="금액" placeholder="0" value={show(amount)} onChange={(e) => setAmount(digits(e.target.value))} />
            <span className="u">원</span>
          </div>
        ) : (
          <p className="src" style={{ margin: '8px 2px 0' }}>달마다 입력. 안 넣은 달은 금액 필요 줄로 남음</p>
        )}
      </Field>
      <PayerField people={people} on={payer} onPick={setPayer} />
      <div className="tl" style={{ marginTop: 14 }}>
        <ValueRow label="나가는 날" value={dayText}>
          <select aria-label="나가는 날" value={day} onChange={(e) => setDay(Number(e.target.value))}>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                매달 {d}일
              </option>
            ))}
            <option value={0}>매달 말일</option>
          </select>
        </ValueRow>
        <ValueRow label="나누는 법" value={modeLabel(mode, house)} onClick={() => setOpen((o) => !o)} />
        <ValueRow label="시작 달" value={monthLabel(start)}>
          <input type="month" aria-label="시작 달" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} />
        </ValueRow>
        {amountMode === 'var' && (
          <ValueRow label="아끼기 항목과 짝" value={pair ? PAIR_LABEL[pair] : '없음'}>
            <select aria-label="아끼기 항목과 짝" value={pair ?? ''} onChange={(e) => setPair((e.target.value || undefined) as Fixed['pair'])}>
              <option value="">없음</option>
              {PAIR_ORDER.map((k) => (
                <option key={k} value={k}>
                  {PAIR_LABEL[k]}
                </option>
              ))}
            </select>
          </ValueRow>
        )}
      </div>
      {open && <ModePicker mode={mode} house={house} amount={amt} drafts={drafts} setDrafts={setDrafts} onChange={setMode} noDefault noDirect={amountMode === 'var'} />}
      {fixed && <Src>고친 값은 앞으로 넣을 달부터. 이미 넣은 돈은 쓴 돈에서 고치기</Src>}
      {fixed && (
        <button type="button" className="linkbtn danger" onClick={() => setAsk(true)}>
          그만 내기
        </button>
      )}
    </Sheet>
  )
}

/** SH-PAY 보낼 돈. mine 은 내가 받을 줄. 금액 복사만(송금은 은행 · 페이 앱에서). 받은 링크(SL-VW)에서는 계좌와 보냄 표시 단추가 없다 */
export function PaySheet({ line, nameOf, mine, memo, sent, canMark, view, onMark, onUnmark, onClose }: { line: Transfer; nameOf: (id: string) => string; mine?: boolean; memo?: string; sent?: boolean; canMark?: boolean; view?: boolean; onMark?: () => void; onUnmark?: () => void; onClose: () => void }) {
  const [copied, setCopied] = useState<'' | 'amount' | 'account' | 'fail'>('')
  const copy = async (what: 'amount' | 'account', text: string) => {
    setCopied((await copyText(text)) ? what : 'fail')
  }
  return (
    <Sheet
      title={mine ? '받을 돈' : '보낼 돈'}
      onClose={onClose}
      foot={
        canMark && !view ? (
          sent ? (
            <Btn
              onClick={() => {
                onUnmark?.()
                onClose()
              }}
            >
              {mine ? '받음 취소' : '보냄 취소'}
            </Btn>
          ) : (
            <Btn
              kind="pri"
              onClick={() => {
                onMark?.()
                onClose()
              }}
            >
              {mine ? '받음 표시' : '보냄 표시'}
            </Btn>
          )
        ) : undefined
      }
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '6px 0 2px' }}>
        <Who name={nameOf(line.from)} />
        <span className="ar" style={{ fontSize: 18 }}>→</span>
        <Who name={nameOf(line.to)} />
        <span className="cut" style={{ fontSize: 15, fontWeight: 600 }}>
          {nameOf(line.from)} → {nameOf(line.to)}
        </span>
      </div>
      <div className="big-n">{won(line.amount)}</div>
      <button type="button" className="btn ink block" style={{ marginTop: 16 }} onClick={() => copy('amount', String(line.amount))}>
        {copied === 'amount' ? '복사함' : '금액 복사'}
      </button>
      {copied === 'fail' && <Src>복사 안 됨. 글자를 길게 눌러 복사</Src>}
      {!view && memo && (
        <div className="tl" style={{ marginTop: 12 }}>
          <div className="lr">
            <div className="tx">
              <div className="t2" style={{ margin: '0 0 2px' }}>{nameOf(line.to)} 계좌 메모</div>
              <div className="t1">{memo}</div>
            </div>
            <button type="button" className="act" onClick={() => copy('account', memo)}>
              {copied === 'account' ? '복사함' : '계좌 복사'}
            </button>
          </div>
        </div>
      )}
      <Src>{view ? '송금은 은행 · 페이 앱에서. 받은 링크에는 계좌가 없음' : '송금은 은행 · 페이 앱에서'}</Src>
    </Sheet>
  )
}

/** SH-SHARE 함께 보기 */
export function ShareSheet({ data, ids, house, onClose }: { data: LinkData; ids: string[]; house: House; onClose: () => void }) {
  const [state, setState] = useState<'wait' | { fragment: string; summary: boolean } | null>('wait')
  const [withMemo, setWithMemo] = useState(false)
  const [copied, setCopied] = useState<'' | 'link' | 'text' | 'fail'>('')
  useEffect(() => {
    let live = true
    void build(data).then((b) => live && setState(b))
    return () => {
      live = false
    }
  }, [data])
  const origin = window.location.origin
  const url = state && state !== 'wait' ? linkUrl(origin, state.fragment) : ''
  const memos = useMemo(() => {
    if (!withMemo) return undefined
    const out: Record<number, string> = {}
    for (const t of data.tr) {
      if (t[3]) continue
      const m = house.people.find((p) => p.id === ids[t[1]])?.memo
      if (m) out[t[1]] = m
    }
    return out
  }, [withMemo, data, ids, house])
  const anyMemo = data.tr.some((t) => !t[3] && house.people.find((p) => p.id === ids[t[1]])?.memo)
  const sd: LinkData = state && state !== 'wait' && state.summary ? { ...data, sp: undefined } : data
  const text = shareText(sd, url, memos)
  const preview = shareText(sd, url ? `${url.slice(0, 44)}…` : '', memos)
  const copy = async (what: 'link' | 'text', t: string) => {
    setCopied((await copyText(t)) ? what : 'fail')
  }
  const summary = state !== 'wait' && state !== null && state.summary
  return (
    <Sheet title="함께 보기" onClose={onClose}>
      {state === 'wait' && <p className="note">링크 만드는 중</p>}
      {state !== 'wait' && state && !summary && <p className="note" style={{ margin: '2px 0 10px' }}>{monthLabel(data.m)} 읽기 전용. 쓴 돈 목록까지 담김</p>}
      {summary && (
        <Callout style={{ margin: '2px 0 10px' }}>
          <b>링크가 길어 요약만 담김</b>
          <br />
          쓴 돈 목록은 빠지고 송금 줄 · 사람별 금액만 보임
        </Callout>
      )}
      {state === null && (
        <Callout style={{ margin: '2px 0 10px' }}>
          <b>링크가 너무 길어 담지 못함</b>
          <br />
          글 복사로 보내기
        </Callout>
      )}
      {state !== 'wait' && state && (
        <>
          <div className={`lnk${copied === 'fail' ? ' all' : ''}`}>{url}</div>
          <button type="button" className="btn ink block" style={{ marginTop: 10 }} onClick={() => copy('link', url)}>
            {copied === 'link' ? '복사함' : summary ? '링크 복사 · 요약만' : '링크 복사'}
          </button>
        </>
      )}
      {copied === 'fail' && <Src>복사 안 됨. 글자를 길게 눌러 복사</Src>}
      {summary && <Callout style={{ marginTop: 14 }}>링크로도 길면 글 복사로 보내기</Callout>}
      {state !== 'wait' && !summary && <div className="lead">글 복사 미리보기</div>}
      {state !== 'wait' && !summary && <div className="txt">{preview}</div>}
      {state !== 'wait' && (
        <>
          {anyMemo && (
            <div className="tl" style={{ marginTop: 10 }}>
              <div className="lr">
                <div className="tx">
                  <div className="t1" style={{ fontSize: 15 }}>글에 계좌 메모 넣기</div>
                </div>
                <Toggle on={withMemo} onChange={setWithMemo} label="글에 계좌 메모 넣기" />
              </div>
            </div>
          )}
          <button type="button" className="btn block" style={{ marginTop: 10 }} onClick={() => copy('text', text)}>
            {copied === 'text' ? '복사함' : '글 복사'}
          </button>
          <Src>링크에는 계좌 메모 · 다른 달 · 고정비 설정이 안 담김{data.tr.some((t) => t[3]) && '. 보냄 표시는 지금 상태로 담김'}</Src>
        </>
      )}
    </Sheet>
  )
}
