// FX-SY 고장 · 증상: 검색 + 묶음 + 자주 찾는 증상 + 그 밖의 증상 (시안 fix/FX-SY.html)
import { useMemo, useState } from 'react'
import { BomFrame } from '../shared'
import { Btn, Empty, Pills, Search } from '../../ui'
import { symptoms, type Group } from './data'
import { FREQUENT_IDS, GROUP_LABEL, GROUP_ORDER, filterSymptoms } from './logic'
import { FxNav, SymptomRow, keep, kept } from './parts'

const ALL = '전체'
const frequent = FREQUENT_IDS.map((id) => symptoms.find((s) => s.id === id)!)
const others = symptoms.filter((s) => !FREQUENT_IDS.includes(s.id))

export function Sy() {
  // 카드를 보고 뒤로 오면 찾던 말과 묶음이 그대로 있게 방문 기록에 둠
  const [q, setQ] = useState(() => kept<string>('q') ?? '')
  const [group, setGroup] = useState<Group | null>(() => kept<Group>('group') ?? null)
  const go = (nextQ: string, nextGroup: Group | null) => {
    setQ(nextQ)
    setGroup(nextGroup)
    keep({ q: nextQ, group: nextGroup })
  }
  const list = useMemo(() => filterSymptoms(symptoms, q, group), [q, group])
  const elsewhere = useMemo(() => (group && !list.length ? filterSymptoms(symptoms, q, null).length : 0), [q, group, list])
  const browsing = !q.trim() && !group
  const pick = (t: string) => go(q, GROUP_ORDER.find((g) => GROUP_LABEL[g] === t) ?? null)
  return (
    <BomFrame bom="fix">
      <FxNav on="증상" />
      <Search placeholder="증상 검색 (예: 물 새, 정전)" value={q} onChange={(v) => go(v, group)} />
      <div className="grp-row">
        <Pills items={[ALL, ...GROUP_ORDER.map((g) => GROUP_LABEL[g])]} on={group ? GROUP_LABEL[group] : ALL} onPick={pick} />
      </div>
      {list.length === 0 ? (
        elsewhere > 0 ? (
          <Empty
            title={`${GROUP_LABEL[group!]} 묶음에는 없음`}
            sub={`전체에서는 증상 ${elsewhere}개 찾음`}
            action={
              <Btn kind="pri" onClick={() => go(q, null)}>
                전체에서 보기
              </Btn>
            }
          />
        ) : (
          <>
            <Empty title="찾는 증상 없음" sub="다른 말로 찾거나 묶음에서 고르기" />
            <div className="sec">
              <h2>묶음 보기</h2>
            </div>
            <div className="opts">
              {GROUP_ORDER.map((g) => (
                <button key={g} type="button" className="pill" onClick={() => go('', g)}>
                  {GROUP_LABEL[g]}
                </button>
              ))}
            </div>
          </>
        )
      ) : (
        <>
          <div className="sec">
            <h2>{browsing ? '자주 찾는 증상' : q.trim() ? '검색 결과' : GROUP_LABEL[group!]}</h2>
            {!browsing && (
              <span className="cnt" role="status">
                증상 {list.length}개
              </span>
            )}
          </div>
          {(browsing ? frequent : list).map((s) => (
            <SymptomRow key={s.id} s={s} />
          ))}
          {browsing && (
            <>
              <div className="sec">
                <h2>그 밖의 증상</h2>
                <span className="cnt">{others.length}개</span>
              </div>
              {others.map((s) => (
                <SymptomRow key={s.id} s={s} />
              ))}
            </>
          )}
        </>
      )}
    </BomFrame>
  )
}
