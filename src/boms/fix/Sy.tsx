// FX-SY 고장 · 증상: 검색 + 묶음 + 자주 찾는 증상 (시안 fix/FX-SY.html)
import { useMemo, useState } from 'react'
import { BomFrame } from '../shared'
import { Empty, Pills, Search } from '../../ui'
import { symptoms, type Group } from './data'
import { FREQUENT_IDS, GROUP_LABEL, GROUP_ORDER, filterSymptoms } from './logic'
import { FxNav, SymptomRow } from './parts'

const ALL = '전체'

export function Sy() {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<Group | null>(null)
  const list = useMemo(() => filterSymptoms(symptoms, q, group), [q, group])
  const browsing = !q.trim() && !group
  const frequent = FREQUENT_IDS.map((id) => symptoms.find((s) => s.id === id)!)
  const pick = (t: string) => setGroup(GROUP_ORDER.find((g) => GROUP_LABEL[g] === t) ?? null)
  return (
    <BomFrame bom="fix">
      <FxNav on="증상" />
      <Search placeholder="증상 검색 (예: 변기, 차단기)" value={q} onChange={setQ} />
      <div className="grp-row">
        <Pills items={[ALL, ...GROUP_ORDER.map((g) => GROUP_LABEL[g])]} on={group ? GROUP_LABEL[group] : ALL} onPick={pick} />
      </div>
      {list.length === 0 ? (
        <>
          <Empty title="찾는 증상 없음" sub="다른 말로 찾거나 묶음에서 고르기" />
          <div className="sec">
            <h2>묶음 보기</h2>
          </div>
          <div className="opts">
            {GROUP_ORDER.map((g) => (
              <button
                key={g}
                type="button"
                className="pill"
                onClick={() => {
                  setQ('')
                  setGroup(g)
                }}
              >
                {GROUP_LABEL[g]}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="sec">
            <h2>{browsing ? '자주 찾는 증상' : group ? GROUP_LABEL[group] : '검색 결과'}</h2>
            {!browsing && <span className="cnt">증상 {list.length}</span>}
          </div>
          {(browsing ? frequent : list).map((s) => (
            <SymptomRow key={s.id} s={s} />
          ))}
        </>
      )}
    </BomFrame>
  )
}
