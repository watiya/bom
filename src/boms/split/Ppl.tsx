// SL-PPL 같이 사는 사람: 처음 이름 적기 · 나중에 고치기(숨기기 · 계좌 메모 · 기본 나누는 법)
import { useEffect, useState } from 'react'
import { Act, Btn, Callout, Field, Icon, Src } from '../../ui'
import { navigate } from '../../router'
import { BomFrame } from '../shared'
import { MAX_PEOPLE, MIN_PEOPLE, type DefaultMode, type House, type Person } from './calc'
import { loadFixed, loadHouse, personId, saveHouse } from './store'
import { Who, useSplit } from './parts'
import { todayStr } from '../../lib/services'

const MODE_ITEMS: { id: DefaultMode; label: string }[] = [
  { id: 'equal', label: '똑같이' },
  { id: 'ratio', label: '비율' },
]

function ModeField({ mode, onPick }: { mode: DefaultMode; onPick: (m: DefaultMode) => void }) {
  return (
    <Field label="기본 나누는 법">
      <div className="opts s">
        {MODE_ITEMS.map((o) => (
          <button key={o.id} type="button" className={`pill${o.id === mode ? ' on' : ''}`} onClick={() => onPick(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </Field>
  )
}

const ratioNum = (v: string) => (/^\d+$/.test(v) ? Number(v) : 0)

/** 처음: 이름 2명부터 5명까지 */
function First() {
  const [names, setNames] = useState(['나', ''])
  const [mode, setMode] = useState<DefaultMode>('equal')
  const [ratio, setRatio] = useState<string[]>(['1', '1'])
  const filled = names.map((n, i) => ({ n: n.trim(), i })).filter((x) => x.n)
  const total = filled.reduce((a, x) => a + ratioNum(ratio[x.i] ?? '1'), 0)
  const ratioOk = mode === 'equal' || filled.every((x) => ratioNum(ratio[x.i] ?? '1') >= 1)
  const ok = filled.length >= MIN_PEOPLE && ratioOk
  const add = () => {
    if (names.length >= MAX_PEOPLE) return
    setNames([...names, ''])
    setRatio([...ratio, '1'])
  }
  const make = (list: { n: string; i: number }[]): House => {
    const people: Person[] = list.map((x, k) => ({ id: `p${k + 1}`, name: x.n }))
    return {
      people,
      mode,
      ratio: mode === 'ratio' ? Object.fromEntries(list.map((x, k) => [`p${k + 1}`, ratioNum(ratio[x.i] ?? '1')])) : {},
      created: todayStr(),
    }
  }
  const start = () => {
    if (!ok) return
    saveHouse(make(filled))
    navigate(loadFixed().length ? '/split' : '/split/fix', true)
  }
  const skip = () => {
    // 이름 없이 건너뛰면 「나」 한 사람으로 시작. 나중에 사람 · 나누는 법에서 더한다
    saveHouse(make([{ n: filled[0]?.n ?? '나', i: 0 }]))
    navigate('/split', true)
  }
  return (
    <>
      <h1>
        <span>같이 사는 사람</span>이름 적기
      </h1>
      <p className="note">2명부터 5명까지. 이 기기에만 저장, 다른 사람은 링크로 보기</p>
      <div style={{ marginTop: 14 }}>
        {names.map((n, i) => (
          <div key={i} className="nrow">
            <Who name={String(i + 1)} />
            <input className="inp val" aria-label={`${i + 1}번째 이름`} placeholder="이름" value={n} maxLength={10} onChange={(e) => setNames(names.map((x, k) => (k === i ? e.target.value : x)))} />
            {mode === 'ratio' && (
              <input className="inp val rt" inputMode="numeric" aria-label={`${i + 1}번째 몫`} value={ratio[i] ?? ''} onChange={(e) => setRatio(ratio.map((x, k) => (k === i ? e.target.value.replace(/\D/g, '').slice(0, 3) : x)))} />
            )}
          </div>
        ))}
      </div>
      {names.length < MAX_PEOPLE && (
        <button type="button" className="btn block" style={{ marginTop: 12 }} onClick={add}>
          <Icon name="plus" />
          사람 추가
        </button>
      )}
      <ModeField mode={mode} onPick={setMode} />
      {mode === 'ratio' && (
        <div className="tl" style={{ marginTop: 12 }}>
          <div className="lr">
            <div className="tx">
              <div className="t1">몫 합계</div>
              <div className="t2">0 은 넣을 수 없음</div>
            </div>
            <span className="v" style={{ color: 'var(--ink)', fontWeight: 700, fontSize: 16 }}>
              {total}
            </span>
          </div>
        </div>
      )}
      <Btn kind="pri" block dis={!ok} onClick={start}>
        시작
      </Btn>
      <button type="button" className="linkbtn" style={{ width: '100%', background: 'none', border: 0 }} onClick={skip}>
        건너뛰기
      </button>
    </>
  )
}

/** 나중에: 이름 · 계좌 메모 고치기, 숨기기, 사람 더하기, 기본 나누는 법. 바꾼 값은 바로 저장 */
function Edit({ house }: { house: House }) {
  const [draft, setDraft] = useState<House>(house)
  const act = draft.people.filter((p) => !p.hidden)
  const used = (id: string) => loadHouseUsed(id)
  const valid = draft.people.every((p) => p.name.trim()) && (draft.mode === 'equal' || act.every((p) => (draft.ratio[p.id] ?? 1) >= 1))
  useEffect(() => {
    if (valid) saveHouse({ ...draft, people: draft.people.map((p) => ({ ...p, name: p.name.trim() })) })
  }, [draft, valid])
  const set = (id: string, patch: Partial<Person>) => setDraft((d) => ({ ...d, people: d.people.map((p) => (p.id === id ? { ...p, ...patch } : p)) }))
  const total = act.reduce((a, p) => a + (draft.ratio[p.id] ?? 1), 0)
  void used
  return (
    <>
      <div className="tl" style={{ marginTop: 6 }}>
        {draft.people.map((p, i) => (
          <div key={p.id} className={`lr pr${p.hidden ? ' dim' : ''}`}>
            <Who name={p.name} me={i === 0} />
            <div className="tx">
              <div className="t1">
                <input className="nm" aria-label="이름" value={p.name} maxLength={10} onChange={(e) => set(p.id, { name: e.target.value })} style={{ width: i === 0 ? 'auto' : '100%', maxWidth: 'none' }} />
                {i === 0 && <span className="tag pt" style={{ marginLeft: 6 }}>나</span>}
              </div>
              <input className="memo" aria-label={`${p.name} 계좌 메모`} placeholder="받을 계좌 메모, 선택" value={p.memo ?? ''} onChange={(e) => set(p.id, { memo: e.target.value })} />
            </div>
            {draft.mode === 'ratio' && !p.hidden && (
              <input
                className="inp val rt"
                style={{ width: 56, height: 40, flex: 'none' }}
                inputMode="numeric"
                aria-label={`${p.name} 몫`}
                value={String(draft.ratio[p.id] ?? 1)}
                onChange={(e) => setDraft((d) => ({ ...d, ratio: { ...d.ratio, [p.id]: ratioNum(e.target.value.replace(/\D/g, '').slice(0, 3)) } }))}
              />
            )}
            {i > 0 && (
              <Act q onClick={() => set(p.id, { hidden: !p.hidden })}>
                {p.hidden ? '다시 보이기' : '숨기기'}
              </Act>
            )}
          </div>
        ))}
      </div>
      <Src>기록 있는 사람은 지우지 않고 숨기기만. 계좌 메모는 이 기기에만, 링크에는 안 담김</Src>
      {act.length < MAX_PEOPLE && (
        <button
          type="button"
          className="btn block"
          style={{ marginTop: 12 }}
          onClick={() => setDraft((d) => ({ ...d, people: [...d.people, { id: personId(d.people), name: '' }] }))}
        >
          <Icon name="plus" />
          사람 추가
        </button>
      )}
      <ModeField mode={draft.mode} onPick={(m) => setDraft((d) => ({ ...d, mode: m }))} />
      {draft.mode === 'ratio' && (
        <div className="tl" style={{ marginTop: 12 }}>
          <div className="lr">
            <div className="tx">
              <div className="t1">몫 합계</div>
              <div className="t2">0 은 넣을 수 없음</div>
            </div>
            <span className="v" style={{ color: 'var(--ink)', fontWeight: 700, fontSize: 16 }}>
              {total}
            </span>
          </div>
        </div>
      )}
      <Callout style={{ marginTop: 14 }}>
        <b>끝수</b>는 낸 사람 몫에 붙임
      </Callout>
      <Src>이 기기에만 저장. 다른 사람은 링크로 보기</Src>
    </>
  )
}

const loadHouseUsed = (id: string) => loadHouse()?.people.some((p) => p.id === id) ?? false

export default function Ppl() {
  const { house } = useSplit()
  // 처음 만들 때는 「나누기」 머리줄 그대로, 고칠 때는 뒤로
  return (
    <BomFrame bom="split" back={house ? '뒤로' : '메인'} backTo={house ? '/split' : undefined} title={house ? '같이 사는 사람' : undefined}>
      {house ? <Edit house={house} /> : <First />}
    </BomFrame>
  )
}
