// 시트 넷: SH-SPEND 쓴 돈 적기 · SH-FIXED 고정비 적기 · SH-PAY 보내기 · SH-SHARE 함께 보기
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Btn, Callout, Field, Sheet, Src, Toggle } from '../../ui'
import { todayStr } from '../../lib/services'
import {
  CATEGORIES, activePeople, directRest, dueDate, fmt, lastDay, minTransfers, monthOf, personRows, spendProblem, won,
  type Category, type Fixed, type House, type Origin, type Person, type Spend, type SpendMode, type Transfer,
} from './calc'
import { PAIR_LABEL, PAIR_ORDER } from './adapter'
import { build, linkUrl, packSpends, shareText, type LinkData } from './link'
import { buildSpend, getViewMonth, insertFixed, newId, putSpend, removeSpend, saveFixed, loadFixed } from './store'
import { Who, copyText, dateLabel, monthLabel } from './parts'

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
    <div className={`lr${children ? ' pick' : ''}`} role={onClick ? 'button' : undefined} onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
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
function ModePicker({ mode, house, amount, drafts, setDrafts, onChange, noDefault }: { mode: SpendMode; house: House; amount: number; drafts: Record<string, string>; setDrafts: (d: Record<string, string>) => void; onChange: (m: SpendMode) => void; noDefault?: boolean }) {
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
        <Choice items={noDefault ? MODES.filter((m) => m.id !== 'default') : MODES} on={mode.kind} onPick={pick} />
      </Field>
      {mode.kind === 'direct' && (
        <>
          <div className="tl" style={{ marginTop: 10 }}>
            {act.map((p) => (
              <div key={p.id} className="lr" style={{ minHeight: 48, paddingTop: 6, paddingBottom: 6 }}>
                <Who name={p.name} />
                <div className="tx" />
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
            return (
              <button key={p.id} type="button" className={`pill${on ? ' on' : ''}`} aria-pressed={on} onClick={() => onChange({ kind: 'exclude', ids: on ? mode.ids.filter((x) => x !== p.id) : [...mode.ids, p.id] })}>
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
  const people = activePeople(house)
  const month = getViewMonth()
  const lastPayer = [...spends].sort((a, b) => (a.at < b.at ? 1 : -1))[0]?.payer
  const startPayer = edit?.payer ?? fixed?.payer ?? (people.some((p) => p.id === lastPayer) ? lastPayer! : people[0]?.id ?? '')
  const t = todayStr()
  const [amount, setAmount] = useState(edit ? String(edit.amount) : '')
  const [category, setCategory] = useState<Category>(edit?.category ?? prefill?.category ?? '장보기')
  const [payer, setPayer] = useState(startPayer)
  const [date, setDate] = useState(edit?.date ?? (fixed ? dueDate(fixed, month) : monthOf(t) === month ? t : `${month}-01`))
  const [mode, setMode] = useState<SpendMode>(edit?.mode ?? { kind: 'default' })
  const [drafts, setDrafts] = useState<Record<string, string>>(draftsOf(edit?.mode ?? { kind: 'default' }))
  const [open, setOpen] = useState(edit?.mode ? edit.mode.kind !== 'default' : false)
  const amt = num(amount)
  const effective: SpendMode = fixed ? fixed.mode : mode
  const problem = spendProblem(amt, payer, effective)

  const save = () => {
    if (problem) return
    if (fixed) {
      insertFixed(fixed, month, amt, house, { date, payer })
    } else {
      const what = edit && edit.category === category ? edit.what : prefill && !edit ? prefill.what : category
      putSpend(
        buildSpend(
          { id: edit?.id ?? newId(), date, what, category, amount: amt, payer, mode, fixedId: edit?.fixedId, origin: edit?.origin ?? prefill?.origin ?? '직접', at: edit?.at ?? new Date().toISOString(), ...(edit ? { edited: new Date().toISOString() } : {}) },
          house,
        ),
      )
    }
    onClose()
  }

  return (
    <Sheet
      title={fixed ? '이번 달 금액' : '쓴 돈 적기'}
      onClose={onClose}
      foot={
        <>
          {edit && (
            <Btn
              kind="danger"
              onClick={() => {
                removeSpend(edit.id)
                onClose()
              }}
            >
              지우기
            </Btn>
          )}
          <Btn kind="pri" dis={!!problem} onClick={save}>
            저장
          </Btn>
        </>
      }
    >
      {fixed && <p className="note" style={{ margin: '2px 0 0' }}>고정비 이름 · 낸 사람은 채워진 값</p>}
      {fixed && (
        <Field label="이름">
          <div className="inp val" style={{ justifyContent: 'space-between' }}>
            <span>{fixed.name}</span>
            <span className="tag pt">고정비</span>
          </div>
        </Field>
      )}
      {fixed && <PayerField people={people} on={payer} onPick={setPayer} />}
      <Field label="금액">
        <div className="num">
          <input className="inp focus val amt-in" inputMode="numeric" aria-label="금액" placeholder="0" value={show(amount)} onChange={(e) => setAmount(digits(e.target.value))} autoFocus />
          <span className="u">원</span>
        </div>
      </Field>
      {!fixed && (
        <>
          <Field label="무엇">
            <Choice items={CATEGORIES.map((c) => ({ id: c, label: c }))} on={category} onPick={setCategory} />
          </Field>
          <PayerField people={people} on={payer} onPick={setPayer} />
        </>
      )}
      <div className="tl" style={{ marginTop: 14 }}>
        <DateRow value={date} onChange={setDate} min={fixed ? `${month}-01` : undefined} max={fixed ? `${month}-${lastDay(month)}` : undefined} />
        {!fixed && <ValueRow label="나누는 법" value={modeLabel(mode, house)} onClick={() => setOpen((o) => !o)} />}
      </div>
      {!fixed && open && <ModePicker mode={mode} house={house} amount={amt} drafts={drafts} setDrafts={setDrafts} onChange={setMode} />}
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
  const amt = num(amount)
  const bad = !name.trim() || !payer || (amountMode === 'same' && amt <= 0) || (mode.kind === 'direct' && amountMode === 'var')
  const save = () => {
    if (bad) return
    const rec: Fixed = { id: fixed?.id ?? newId(), name: name.trim(), amountMode, amount: amountMode === 'same' ? amt : fixed?.amount ?? 0, payer, day, mode, start, ...(fixed?.end ? { end: fixed.end } : {}), ...(amountMode === 'var' && pair ? { pair } : {}) }
    const all = loadFixed()
    saveFixed(fixed ? all.map((f) => (f.id === fixed.id ? rec : f)) : [...all, rec])
    onClose()
  }
  const stop = () => {
    if (!fixed) return
    // 이번 달부터 넣지 않는다. 시작 달보다 앞서면 시작 달부터 막는다
    const end = month > fixed.start ? month : fixed.start
    saveFixed(loadFixed().map((f) => (f.id === fixed.id ? { ...f, end } : f)))
    onClose()
  }
  const dayText = day === 0 ? '매달 말일' : `매달 ${day}일`
  return (
    <Sheet
      title="고정비 적기"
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
                if (PAIR_BY_NAME[q]) setPair(PAIR_BY_NAME[q])
              }}
            >
              {q}
            </button>
          ))}
        </div>
      )}
      <Field label="금액">
        <Choice items={[{ id: 'same', label: '매달 같음' }, { id: 'var', label: '매달 다름' }]} on={amountMode} onPick={setAmountMode} />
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
      {open && <ModePicker mode={mode} house={house} amount={amt} drafts={drafts} setDrafts={setDrafts} onChange={setMode} noDefault />}
      {fixed && (
        <button type="button" className="linkbtn danger" style={{ width: '100%', background: 'none', border: 0 }} onClick={stop}>
          그만 내기
        </button>
      )}
    </Sheet>
  )
}

/** SH-PAY 보내기. 금액 복사만(송금은 은행 · 페이 앱에서). 받은 링크(SL-VW)에서는 계좌와 보냄 표시가 없다 */
export function PaySheet({ line, nameOf, memo, sent, canMark, view, onMark, onUnmark, onClose }: { line: Transfer; nameOf: (id: string) => string; memo?: string; sent?: boolean; canMark?: boolean; view?: boolean; onMark?: () => void; onUnmark?: () => void; onClose: () => void }) {
  const [copied, setCopied] = useState<'' | 'amount' | 'account'>('')
  const copy = async (what: 'amount' | 'account', text: string) => {
    if (await copyText(text)) setCopied(what)
  }
  return (
    <Sheet
      title="보내기"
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
              보냄 취소
            </Btn>
          ) : (
            <Btn
              kind="pri"
              onClick={() => {
                onMark?.()
                onClose()
              }}
            >
              보냄 표시
            </Btn>
          )
        ) : undefined
      }
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '6px 0 2px' }}>
        <Who name={nameOf(line.from)} />
        <span className="ar" style={{ fontSize: 18 }}>→</span>
        <Who name={nameOf(line.to)} />
      </div>
      <div className="big-n">{won(line.amount)}</div>
      <button type="button" className="btn ink block" style={{ marginTop: 16 }} onClick={() => copy('amount', String(line.amount))}>
        {copied === 'amount' ? '복사함' : '금액 복사'}
      </button>
      {!view && memo && (
        <div className="tl" style={{ marginTop: 12 }}>
          <div className="lr">
            <div className="tx">
              <div className="t2" style={{ margin: '0 0 2px' }}>{nameOf(line.to)} 의 계좌 메모</div>
              <div className="t1">{memo}</div>
            </div>
            <button type="button" className="act" onClick={() => copy('account', memo)}>
              {copied === 'account' ? '복사함' : '계좌 복사'}
            </button>
          </div>
        </div>
      )}
      <Src>{view ? '송금은 은행 · 페이 앱에서. 받은 링크에는 계좌와 보냄 표시가 없음' : '송금은 은행 · 페이 앱에서'}</Src>
    </Sheet>
  )
}

/** 지금 달을 링크에 실을 모양으로. 계좌 메모 · 다른 달 · 고정비 설정 · 보냄 표시는 담지 않는다 */
export function linkDataOf(month: string, house: House, spends: Spend[], carry: Record<string, number> | undefined, balances: Record<string, number>): LinkData {
  const ids = house.people.filter((p) => !p.hidden || spends.some((s) => s.payer === p.id || (s.shares[p.id] ?? 0) > 0) || (carry?.[p.id] ?? 0) !== 0).map((p) => p.id)
  const idx = (id: string) => ids.indexOf(id)
  const rows = personRows(ids, spends, carry)
  const sorted = [...spends].sort((a, b) => (a.date < b.date ? 1 : -1))
  return {
    v: 1,
    m: month,
    t: Date.now(),
    n: ids.map((id) => house.people.find((p) => p.id === id)!.name),
    tr: minTransfers(balances).filter((t) => idx(t.from) >= 0 && idx(t.to) >= 0).map((t) => [idx(t.from), idx(t.to), t.amount]),
    pp: rows.map((r) => (r.carry ? [r.paid, r.share, r.carry] : [r.paid, r.share])),
    sp: packSpends(sorted.filter((s) => idx(s.payer) >= 0).map((s) => ({ date: s.date, what: s.what, category: s.category, amount: s.amount, payer: idx(s.payer), fixed: !!s.fixedId }))),
  }
}

/** SH-SHARE 함께 보기 */
export function ShareSheet({ data, house, onClose }: { data: LinkData; house: House; onClose: () => void }) {
  const [state, setState] = useState<'wait' | { fragment: string; summary: boolean } | null>('wait')
  const [withMemo, setWithMemo] = useState(false)
  const [copied, setCopied] = useState<'' | 'link' | 'text'>('')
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
      const name = data.n[t[1]]
      const m = house.people.find((p) => p.name === name)?.memo
      if (m) out[t[1]] = m
    }
    return out
  }, [withMemo, data, house])
  const sd: LinkData = state && state !== 'wait' && state.summary ? { ...data, sp: undefined } : data
  const text = shareText(sd, url, memos)
  const preview = shareText(sd, url ? `${url.slice(0, 44)}…` : '', memos)
  const copy = async (what: 'link' | 'text', t: string) => {
    if (await copyText(t)) setCopied(what)
  }
  const summary = state !== 'wait' && state !== null && state.summary
  return (
    <Sheet title="함께 보기" onClose={onClose}>
      {state === 'wait' && <p className="note">링크 만드는 중</p>}
      {state !== 'wait' && state && !summary && <p className="note" style={{ margin: '2px 0 10px' }}>이번 달 읽기 전용. 쓴 돈 목록까지 담김</p>}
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
          <div className="lnk">{url}</div>
          <button type="button" className="btn ink block" style={{ marginTop: 10 }} onClick={() => copy('link', url)}>
            {copied === 'link' ? '복사함' : summary ? '링크 복사 · 요약만' : '링크 복사'}
          </button>
        </>
      )}
      {summary && <Callout style={{ marginTop: 14 }}>링크로도 길면 글 복사로 보내기</Callout>}
      {state !== 'wait' && !summary && <div className="lead">글 복사 미리보기</div>}
      {state !== 'wait' && !summary && <div className="txt">{preview}</div>}
      {state !== 'wait' && (
        <>
          <div className="tl" style={{ marginTop: 10 }}>
            <div className="lr">
              <div className="tx">
                <div className="t1" style={{ fontSize: 15 }}>글에 계좌 메모 넣기</div>
              </div>
              <Toggle on={withMemo} onChange={setWithMemo} label="글에 계좌 메모 넣기" />
            </div>
          </div>
          <button type="button" className="btn block" style={{ marginTop: 10 }} onClick={() => copy('text', text)}>
            {copied === 'text' ? '복사함' : '글 복사'}
          </button>
          <Src>링크에는 계좌 메모 · 다른 달 · 고정비 설정 · 보냄 표시가 안 담김</Src>
        </>
      )}
    </Sheet>
  )
}
