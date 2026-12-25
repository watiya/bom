// 아끼기 시트 넷: SH-SETUP 항목 구성 · SH-ENTRY 금액 넣기 · SH-PAST 지난 달 몰아 넣기 · SH-TIER 전기 누진 구간
import { useState, type ReactNode } from 'react'
import { Btn, Callout, Dialog, Empty, Field, Pills, Sheet, Src, Toggle, useChanged } from '../../ui'
import { todayStr } from '../../lib/services'
import { useHome } from '../../lib/store'
import { TIER_CUTS, TIER_SPAN, nextEmpty, seasonOf, tierPos, type Season } from './calc'
import { TARIFF_META, fmtRate, tariffLookup } from './data'
import {
  CONTRACT_LABEL,
  INCLUDED_LABEL,
  INCLUDED_ORDER,
  KINDS,
  KIND_LABEL,
  UNITS,
  activeKinds,
  addMonths,
  billOf,
  monthLabel,
  monthsEndingAt,
  tierShown,
  won,
  type Bill,
  type Contract,
  type Included,
  type Kind,
  type Month,
  type Setup,
  type Unit,
} from './model'
import { Ext } from './parts'
import { loadBills, loadSetup, removeBill, saveSetup, upsertBill, upsertMany } from './store'

const digits = (s: string) => s.replace(/\D/g, '').slice(0, 9)
/** 사용량: 소수점 하나, 아래 두 자리까지 (고지서가 250.5 처럼 적힌다) */
const decimal = (s: string) => {
  const [a, ...rest] = s.replace(/[^\d.]/g, '').split('.')
  return a.slice(0, 7) + (rest.length ? `.${rest.join('').slice(0, 2)}` : '')
}
const groupDec = (s: string) => {
  const [a, d] = s.split('.')
  return `${a ? Number(a).toLocaleString('ko-KR') : d === undefined ? '' : '0'}${d === undefined ? '' : `.${d}`}`
}
const group = (s: string) => (s ? Number(s).toLocaleString('ko-KR') : '')

const Chips = ({ children }: { children: ReactNode }) => <div className="opts">{children}</div>
const Pill = ({ on, sm, onClick, children }: { on: boolean; sm?: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" className={`pill${sm ? ' sm' : ''}${on ? ' on' : ''}`} onClick={onClick}>
    {children}
  </button>
)

// ---- SH-SETUP ----
type Dw = 'apt' | 'other' | null
const DW: { id: 'apt' | 'other'; label: string }[] = [
  { id: 'apt', label: '아파트' },
  { id: 'other', label: '빌라 · 원룸 · 주택' },
]
const CONTRACTS: Contract[] = ['low', 'high', 'unknown']
const CONTRACT_PILL: Record<Contract, string> = { low: '저압 (대부분)', high: '고압', unknown: '모름' }

function SetupSheet({ onClose }: { onClose: () => void }) {
  const home = useHome()
  const [dw, setDw] = useState<Dw>(home.dwelling)
  const [s, setS] = useState<Setup>(loadSetup)
  const active = activeKinds(s)
  const hidden = (k: Kind) => s.on.includes('mgmt') && ((k === 'elec' && s.included.includes('elec')) || (k === 'water' && s.included.includes('water')))

  const pickDw = (d: 'apt' | 'other') => {
    setDw(d)
    setS((p) => (d === 'apt' ? { ...p, on: KINDS.filter((k) => k === 'mgmt' || p.on.includes(k)) } : { ...p, on: p.on.filter((k) => k !== 'mgmt'), included: [] }))
  }
  const flip = (k: Kind) =>
    setS((p) => {
      const on = p.on.includes(k) ? p.on.filter((x) => x !== k) : KINDS.filter((x) => x === k || p.on.includes(x))
      const next = { ...p, on, included: on.includes('mgmt') ? p.included : [] }
      return activeKinds(next).length ? next : p
    })
  const flipIncluded = (i: Included) =>
    setS((p) => {
      const included = INCLUDED_ORDER.filter((x) => (x === i ? !p.included.includes(i) : p.included.includes(x)))
      const next = { ...p, included }
      return activeKinds(next).length ? next : p
    })

  return (
    <Sheet
      title="항목 구성"
      onClose={onClose}
      foot={
        <Btn
          kind="pri"
          dis={active.length === 0}
          onClick={() => {
            saveSetup({ ...s, created: s.created || todayStr() }, dw)
            onClose()
          }}
        >
          저장
        </Btn>
      }
    >
      <div className="sv">
      <Field label="사는 집">
        <Chips>
          {DW.map((o) => (
            <Pill key={o.id} on={dw === o.id} onClick={() => pickDw(o.id)}>
              {o.label}
            </Pill>
          ))}
        </Chips>
      </Field>
      <div className="grp">내는 항목</div>
      <div className="tl">
        {KINDS.map((k) => {
          const off = hidden(k)
          const sub = k === 'mgmt' && s.on.includes('mgmt') ? '관리비 고지서' : off ? '관리비에 포함' : ''
          return (
            <div key={k} className="lr" style={{ minHeight: 52, paddingTop: 8, paddingBottom: 8 }}>
              <div className="tx">
                <div className="t1">{KIND_LABEL[k]}</div>
                {sub && <div className="t2">{sub}</div>}
              </div>
              <Toggle on={s.on.includes(k) && !off} lock={off} label={`${KIND_LABEL[k]} 항목`} onChange={() => flip(k)} />
            </div>
          )
        })}
      </div>
      {s.on.includes('mgmt') && (
        <>
          <div className="grp">관리비 안에 든 것</div>
          <Chips>
            {INCLUDED_ORDER.map((i) => (
              <Pill key={i} sm on={s.included.includes(i)} onClick={() => flipIncluded(i)}>
                {INCLUDED_LABEL[i]}
              </Pill>
            ))}
          </Chips>
          <p className="note tight">든 항목은 따로 받지 않음, 관리비 하나로만</p>
        </>
      )}
      <Field label="전기 계약">
        <Chips>
          {CONTRACTS.map((c) => (
            <Pill key={c} on={s.contract === c} onClick={() => setS((p) => ({ ...p, contract: c }))}>
              {CONTRACT_PILL[c]}
            </Pill>
          ))}
        </Chips>
      </Field>
      <p className="note tight">모름이면 누진 칸 숨김</p>
      {active.length === 0 && <Callout>내는 항목을 하나는 켜 두기</Callout>}
    </div>
    </Sheet>
  )
}

// ---- SH-TIER ----
export interface TierOpts {
  month: Month
  kwh: number
}

function TierSheet({ month, kwh, onClose }: TierOpts & { onClose: () => void }) {
  const [season, setSeason] = useState<Season>(seasonOf(month))
  const setup = loadSetup()
  const look = tariffLookup(setup.contract)
  const [c1, c2] = TIER_CUTS[season]
  const pos = tierPos(kwh, season)
  const w1 = (c1 / TIER_SPAN) * 100
  const w2 = ((c2 - c1) / TIER_SPAN) * 100
  const w = [w1, w2, 100 - w1 - w2]
  const label = season === 'summer' ? '하계' : '기타 계절'
  const bands = [`${c1}kWh 이하`, `${c1 + 1}~${c2}`, `${c2} 초과`]
  const names = [`1단계 ${c1}kWh 이하`, `2단계 ${c1 + 1}~${c2}kWh`, `3단계 ${c2}kWh 초과`]
  return (
    <Sheet
      title="전기 누진 구간"
      onClose={onClose}
      foot={
        <Ext href={TARIFF_META.url} className="btn">
          한전 요금표 ↗
        </Ext>
      }
    >
    <div className="sv">
      <Pills items={['기타 계절', '하계 7~8월']} on={season === 'summer' ? '하계 7~8월' : '기타 계절'} onPick={(t) => setSeason(t === '기타 계절' ? 'base' : 'summer')} />
      <div className="t1" style={{ fontSize: 16, fontWeight: 700 }}>
        {label} {pos.stage}단계{pos.toNext === null ? ', 가장 높은 구간' : `, 다음 구간까지 ${pos.toNext.toLocaleString('ko-KR')} kWh`}
      </div>
      <div className="tier">
        <div className="pin" style={{ left: `${pos.pin}%` }}>
          {kwh.toLocaleString('ko-KR')} kWh
        </div>
        <div className="band">
          {w.map((x, i) => (
            <i key={i} style={{ width: `${x}%` }} className={pos.stage === i + 1 ? 'on' : undefined} />
          ))}
        </div>
        <div className="bl">
          {w.map((x, i) => (
            <div key={i} style={{ width: `${x}%` }}>
              <b>{i + 1}단계</b>
              {bands[i]}
            </div>
          ))}
        </div>
      </div>
      {look.status === 'ok' ? (
        <>
          <div className="tl" style={{ marginTop: 12 }}>
            <div className="yr t3 h">
              <span>구간</span>
              <span>기본요금(원)</span>
              <span>kWh당(원)</span>
            </div>
            {names.map((n, i) => (
              <div key={n} className={`yr t3${pos.stage === i + 1 ? ' cur' : ''}`}>
                <span>{n}</span>
                <span>{look.data.fees[i].toLocaleString('ko-KR')}</span>
                <span>{fmtRate(look.data.rates[i])}</span>
              </div>
            ))}
          </div>
          <p className="note tight">
            1,000kWh 초과 {fmtRate(look.data.over1000)}원, 하계 · 12~2월 · {CONTRACT_LABEL[setup.contract]} 기준
          </p>
          {look.data.estimate && (
            <Callout style={{ marginTop: 10 }}>고압 표는 원문 제목이 깨져 추정한 값, 한전 요금표에서 확인</Callout>
          )}
        </>
      ) : (
        <Empty line title="자료 없음" sub="전기 계약을 모르면 요금표를 고를 수 없음" />
      )}
      <Callout style={{ marginTop: 10 }}>요금 계산 아님, 구간 위치만</Callout>
      <Src>
        한전 요금표 시행일 {TARIFF_META.effective} · 확인 {TARIFF_META.checked}
      </Src>
    </div>
    </Sheet>
  )
}

// ---- SH-ENTRY ----
export interface EntryOpts {
  kind?: Kind
  month?: Month
  /** 있는 기록을 고치는 길(월 줄에서). 중복 안내 없이 값을 채워 열고 지우기를 둔다 */
  edit?: boolean
}

const withKind = (kinds: Kind[], k?: Kind): Kind[] => (k ? KINDS.filter((x) => x === k || kinds.includes(x)) : kinds)

function EntrySheet({ kind: kind0, month: month0, edit, now, onClose, onTier }: EntryOpts & { now: Month; onClose: () => void; onTier: (o: TierOpts) => void }) {
  const setup = loadSetup()
  // 꺼 둔 항목의 상세에서 열면 그 항목도 넣고 고칠 수 있어야 한다 (없으면 다른 항목이 열린다)
  const kinds = withKind(activeKinds(setup), kind0)
  const startMonth = month0 ?? now
  const [kind, setKind] = useState<Kind>(kind0 && kinds.includes(kind0) ? kind0 : (nextEmpty(loadBills(), kinds, startMonth) ?? kinds[0]))
  const [month, setMonth] = useState<Month>(startMonth)
  const seed = edit ? billOf(loadBills(), kind, month) : undefined
  const [amount, setAmount] = useState(seed ? String(seed.amount) : '')
  const [usage, setUsage] = useState(seed?.usage !== undefined ? String(seed.usage) : '')
  const [unit, setUnit] = useState<Unit>(seed?.unit ?? UNITS[kind][0] ?? '㎥')
  const [memo, setMemo] = useState(seed?.memo ?? '')
  const [ask, setAsk] = useState(false)

  const dirty = amount !== (seed ? String(seed.amount) : '') || usage !== (seed?.usage !== undefined ? String(seed.usage) : '') || memo !== (seed?.memo ?? '')
  const exists = billOf(loadBills(), kind, month)
  const dup = !!exists && !edit
  const units = UNITS[kind]
  const use = usage && Number.isFinite(Number(usage)) ? Number(usage) : null
  const kwh = kind === 'elec' ? use : null
  const others = kinds.some((k) => k !== kind && !billOf(loadBills(), k, month))
  const tier = kwh !== null && tierShown(setup) ? tierPos(kwh, seasonOf(month)) : null

  const reset = (k: Kind, m: Month) => {
    setKind(k)
    setMonth(m)
    setAmount('')
    setUsage('')
    setMemo('')
    setUnit(UNITS[k][0] ?? '㎥')
  }
  /** 항목 · 달을 잘못 골라 바꿀 때. 적은 금액은 두고, 단위가 다른 사용량만 비운다 */
  const move = (k: Kind, m: Month) => {
    if (!UNITS[k].includes(unit) || !UNITS[kind].length) setUsage('')
    if (!UNITS[k].includes(unit)) setUnit(UNITS[k][0] ?? '㎥')
    setKind(k)
    setMonth(m)
  }
  // 바꾸기에서 비워 둔 사용량 · 메모는 있던 값을 지킨다
  const keep = dup ? exists : undefined
  const make = (): Bill => ({
    id: `${kind}:${month}`,
    kind,
    month,
    amount: Number(amount),
    ...(use !== null && units.length ? { usage: use, unit: units.length === 1 ? units[0] : unit } : keep?.usage !== undefined ? { usage: keep.usage, unit: keep.unit } : {}),
    ...(memo.trim() ? { memo: memo.trim() } : keep?.memo ? { memo: keep.memo } : {}),
    from: exists?.from ?? 'direct',
    at: exists?.at ?? todayStr(),
    ...(exists ? { edited: todayStr() } : {}),
  })
  const save = () => upsertBill(make())
  const next = () => {
    if (amount) save()
    const after = nextEmpty(loadBills(), kinds, month, kind)
    if (!after || (after === kind && amount)) return onClose()
    reset(after, month)
  }

  const foot = dup ? (
    <>
      <Btn onClick={onClose}>취소</Btn>
      <Btn
        kind="pri"
        dis={!amount}
        onClick={() => {
          save()
          onClose()
        }}
      >
        바꾸기
      </Btn>
    </>
  ) : (
    <>
      {!edit && others && <Btn onClick={next}>다음 항목</Btn>}
      <Btn
        kind="pri"
        dis={!amount}
        onClick={() => {
          save()
          onClose()
        }}
      >
        저장
      </Btn>
    </>
  )

  return (
    <>
      <Sheet title={edit ? '기록 고치기' : '금액 넣기'} dirty={dirty} onClose={onClose} foot={foot}>
      <div className="sv">
        <Field label="항목">
          <Chips>
            {(edit ? [kind] : kinds).map((k) => (
              <Pill key={k} on={k === kind} onClick={() => !edit && move(k, month)}>
                {KIND_LABEL[k]}
              </Pill>
            ))}
          </Chips>
        </Field>
        <Field label="쓴 달">
          <div className="inp val" style={{ justifyContent: 'space-between' }}>
            {!edit && (
              <button type="button" className="sv-step" aria-label="이전 달" onClick={() => move(kind, addMonths(month, -1))}>
                ‹
              </button>
            )}
            {monthLabel(month)}
            {!edit && (
              <button type="button" className="sv-step" aria-label="다음 달" disabled={month >= now} onClick={() => move(kind, addMonths(month, 1))}>
                ›
              </button>
            )}
          </div>
          <p className="note tight">고지서 온 달 아님, 쓴 달</p>
        </Field>
        {dup && exists && (
          <Callout style={{ marginTop: 12 }}>
            이미 {won(exists.amount)} 있음, 새 금액으로 바꾸기
          </Callout>
        )}
        <Field label="금액">
          <div className="num">
            <input className="inp val" inputMode="numeric" aria-label="금액" placeholder="0" value={group(amount)} onChange={(e) => setAmount(digits(e.target.value))} />
            <span className="u">원</span>
          </div>
        </Field>
        {units.length > 0 && (
          <Field label="사용량 (선택)">
            <div className="num">
              <input className="inp val" inputMode="decimal" aria-label="사용량" placeholder="사용량" value={groupDec(usage)} onChange={(e) => setUsage(decimal(e.target.value))} />
              {units.length === 1 ? (
                <span className="u">{units[0]}</span>
              ) : (
                <Chips>
                  {units.map((u) => (
                    <Pill key={u} sm on={unit === u} onClick={() => setUnit(u)}>
                      {u}
                    </Pill>
                  ))}
                </Chips>
              )}
            </div>
          </Field>
        )}
        {tier && kwh !== null && (
          <div style={{ marginTop: 10 }}>
            <button type="button" className="tag pt sv-tagbtn" onClick={() => onTier({ month, kwh })}>
              {seasonOf(month) === 'summer' ? '하계' : '기타 계절'} {tier.stage}단계
            </button>
          </div>
        )}
        <Field label="메모 (선택)">
          <input className="inp val" aria-label="메모" maxLength={40} value={memo} onChange={(e) => setMemo(e.target.value)} />
        </Field>
        {!edit && !dup && (
          <div className="pad">
            <Btn dis block>
              고지서 사진으로 넣기 · 나중
            </Btn>
          </div>
        )}
        {edit && exists && (
          <div className="pad">
            <Btn kind="danger" block onClick={() => setAsk(true)}>
              이 달 기록 지우기
            </Btn>
          </div>
        )}
      </div>
      </Sheet>
      {ask && exists && (
        <Dialog title="기록 지우기" text={`${monthLabel(month)} ${KIND_LABEL[kind]} ${won(exists.amount)} 기록을 지움`} onClose={() => setAsk(false)}>
          <Btn onClick={() => setAsk(false)}>취소</Btn>
          <Btn
            kind="danger"
            onClick={() => {
              removeBill(exists.id)
              onClose()
            }}
          >
            지우기
          </Btn>
        </Dialog>
      )}
    </>
  )
}

// ---- SH-PAST ----
function PastSheet({ kind: kind0, now, onClose }: { kind?: Kind; now: Month; onClose: () => void }) {
  const kinds = withKind(activeKinds(loadSetup()), kind0)
  // 비교가 바로 시작되는 작년 같은 달을 맨 위에 둔다 (아래에 두면 스크롤에 가린다)
  const yoy = addMonths(now, -12)
  const months = [yoy, ...monthsEndingAt(addMonths(now, -1), 11).reverse()]
  const [kind, setKind] = useState<Kind>(kind0 && kinds.includes(kind0) ? kind0 : kinds[0])
  const [vals, setVals] = useState<Record<string, string>>({})
  const dirty = useChanged(vals)
  const bills = loadBills()
  const shown = (m: Month) => vals[`${kind}:${m}`] ?? String(billOf(bills, kind, m)?.amount ?? '')
  /** 있던 금액을 비운 줄 */
  const drop = bills.filter((b) => vals[b.id] === '').map((b) => b.id)
  const save = () => {
    const list: Bill[] = []
    for (const m of months) {
      const v = vals[`${kind}:${m}`]
      if (v === undefined || v === '') continue
      const old = billOf(bills, kind, m)
      if (old?.amount === Number(v)) continue
      list.push({ ...(old ?? { id: `${kind}:${m}`, kind, month: m, from: 'bulk' as const, at: todayStr() }), amount: Number(v), ...(old ? { edited: todayStr() } : {}) })
    }
    if (list.length || drop.length) upsertMany(list, drop)
    onClose()
  }
  return (
    <Sheet
      title="지난 달 몰아 넣기"
      dirty={dirty}
      onClose={onClose}
      foot={
        <Btn kind="pri" onClick={save}>
          저장
        </Btn>
      }
    >
    <div className="sv">
      <Chips>
        {kinds.map((k) => (
          <Pill key={k} sm on={k === kind} onClick={() => setKind(k)}>
            {KIND_LABEL[k]}
          </Pill>
        ))}
      </Chips>
      <p className="note tight" style={{ marginBottom: 6 }}>
        작년 같은 달 하나만 넣어도 비교 시작, 빈 칸 가능
      </p>
      <div className="tl sv-past">
        {months.map((m) => (
          <div key={m} className="prow">
            <span>
              {monthLabel(m)}
              {m === yoy && (
                <>
                  {' '}
                  <span className="tag pt">작년 같은 달</span>
                </>
              )}
            </span>
            <input
              className="inp sm val"
              inputMode="numeric"
              aria-label={`${monthLabel(m)} 금액`}
              placeholder="빈 칸"
              value={group(shown(m))}
              onChange={(e) => setVals((p) => ({ ...p, [`${kind}:${m}`]: digits(e.target.value) }))}
            />
          </div>
        ))}
      </div>
      {drop.length > 0 && <Callout style={{ marginTop: 10 }}>비운 기록 {drop.length}개는 저장하면 지워짐</Callout>}
    </div>
    </Sheet>
  )
}

// ---- 시트 모음: 화면마다 node 를 그려 넣는다 ----
type Open = { t: 'setup' } | { t: 'entry'; o: EntryOpts } | { t: 'past'; kind?: Kind } | { t: 'tier'; o: TierOpts }

export interface Sheets {
  node: ReactNode
  setup: () => void
  entry: (o?: EntryOpts) => void
  past: (kind?: Kind) => void
  tier: (o: TierOpts) => void
}

export function useSheets(now: Month): Sheets {
  const [open, setOpen] = useState<Open | null>(null)
  const [tierOn, setTierOn] = useState<TierOpts | null>(null)
  const [key, setKey] = useState(0)
  const close = () => setOpen(null)
  const go = (o: Open) => {
    setKey((k) => k + 1)
    setOpen(o)
  }
  return {
    setup: () => go({ t: 'setup' }),
    entry: (o = {}) => go({ t: 'entry', o }),
    past: (kind) => go({ t: 'past', kind }),
    tier: (o) => setTierOn(o),
    node: (
      <>
        {open?.t === 'setup' && <SetupSheet key={key} onClose={close} />}
        {open?.t === 'entry' && <EntrySheet key={key} {...open.o} now={now} onClose={close} onTier={setTierOn} />}
        {open?.t === 'past' && <PastSheet key={key} kind={open.kind} now={now} onClose={close} />}
        {tierOn && <TierSheet {...tierOn} onClose={() => setTierOn(null)} />}
      </>
    ),
  }
}
