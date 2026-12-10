// MV-CT: 계약 확인. 계약 전에 볼 것 다섯 가지 (참고용, 안전 여부는 판정하지 않음)
import { useState } from 'react'
import { BomFrame } from '../shared'
import { Btn, Callout, Empty, Icon, Sheet } from '../../ui'
import { CONTRACT_LABEL } from '../../lib/home'
import { CHECKS, checkedCount, type Check } from './contract'
import { loadContract, saveContract } from './store'
import { useMove } from './state'

function DetailSheet({ c, on, onToggle, onClose }: { c: Check; on: boolean; onToggle: () => void; onClose: () => void }) {
  return (
    <Sheet title={c.title} onClose={onClose} foot={<Btn kind={on ? undefined : 'pri'} onClick={() => { onToggle(); onClose() }}>{on ? '확인 취소' : '확인했음'}</Btn>}>
      <div className="callout">{c.why}</div>
      {c.how && <p className="note" style={{ marginTop: 10 }}>{c.how}</p>}
      {c.copy?.map((t) => <div key={t} className="copy">{t}</div>)}
      {c.links && (
        <div className="links">
          {c.links.map((l) => <a key={l.url} className="act q" href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}
        </div>
      )}
    </Sheet>
  )
}

function FieldMode({ checks, onToggle, onClose }: { checks: Record<string, boolean>; onToggle: (id: string) => void; onClose: () => void }) {
  return (
    <Sheet title="현장 확인" onClose={onClose}>
      {CHECKS.map((c) => (
        <div key={c.id} className="big-row" onClick={() => onToggle(c.id)}>
          <button type="button" className={`chk${checks[c.id] ? ' on' : ''}`} aria-label={c.title}>{checks[c.id] && <Icon name="check" />}</button>
          <div className="tx">
            <div className="t1">{c.title}</div>
            <div className="t2">{c.short}</div>
          </div>
        </div>
      ))}
    </Sheet>
  )
}

export default function ContractPage() {
  const m = useMove()
  const [detail, setDetail] = useState<Check | null>(null)
  const [field, setField] = useState(false)
  const checks = m.contract.checks
  const toggle = (id: string) => saveContract({ ...loadContract(), checks: { ...loadContract().checks, [id]: !loadContract().checks[id] } })
  return (
    <BomFrame bom="move" title="계약 확인" back="후보" backTo="/move/candidates">
      <h1>
        <span>계약 전에</span>볼 것 확인
      </h1>
      {!m.contracted ? (
        <Empty line title="계약할 집 먼저 고르기" sub="후보 비교에서 이 집으로 계약을 누르면 열림" action={<Btn sm to="/move/candidates">후보 보기</Btn>} />
      ) : (
        <>
          <p className="note">{m.picked?.name ?? m.home.address}{m.home.contract ? ` · ${CONTRACT_LABEL[m.home.contract]}` : ''} · {checkedCount(checks)}/{CHECKS.length} 확인</p>
          <div className="tl">
            {CHECKS.map((c) => (
              <div key={c.id} className="tr hit" onClick={() => setDetail(c)}>
                <button type="button" className={`chk${checks[c.id] ? ' on' : ''}`} aria-label={`${c.title} 확인`} onClick={(e) => { e.stopPropagation(); toggle(c.id) }}>
                  {checks[c.id] && <Icon name="check" />}
                </button>
                <div className="tx">
                  <div className="t1">{c.title}</div>
                  <div className="t2">{c.short}</div>
                </div>
                <span className="go">›</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14 }}>
            <Btn block onClick={() => setField(true)}><Icon name="file" /> 현장에서 크게 보여 주기</Btn>
          </div>
          <div style={{ marginTop: 12 }}>
            <Callout>확인 항목은 참고용. 최종 판단은 공식 기관과 전문가에게</Callout>
          </div>
          <div style={{ marginTop: 14 }}>
            <Btn kind="pri" block to="/move/todo">다음 · 이사 할 일</Btn>
          </div>
        </>
      )}
      {detail && <DetailSheet c={detail} on={!!checks[detail.id]} onToggle={() => toggle(detail.id)} onClose={() => setDetail(null)} />}
      {field && <FieldMode checks={checks} onToggle={toggle} onClose={() => setField(false)} />}
    </BomFrame>
  )
}
