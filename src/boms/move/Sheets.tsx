// 이사 시트: 단계 바꾸기 · 이사 봄 숨기기(SH-HIDE) · 할 일 보기
import { navigate } from '../../router'
import { Btn, Callout, Sheet } from '../../ui'
import { disable, keepAsIs } from '../../lib/services'
import { getServices, setServices } from '../../lib/store'
import { PHASES, type Phase } from './phase'
import { archiveCurrentMove, loadContract, saveContract } from './store'
import { shortDate, type Item } from './tasks'
import type { MoveState } from './state'

/** 단계 바꾸기: 자동 판정이 틀릴 때 직접 고름. 「자동」을 누르면 우리 집 정보로 돌아감 */
export function StageSheet({ m, auto, onClose }: { m: MoveState; auto: Phase; onClose: () => void }) {
  const set = (stage: Phase | null) => {
    saveContract({ ...loadContract(), stage })
    onClose()
  }
  return (
    <Sheet title="단계 바꾸기" onClose={onClose}>
      <p className="note" style={{ marginTop: 2 }}>
        계약과 이사일로 정해짐. 다른 곳에서 이미 계약했거나 단계가 틀리면 직접 고르기
      </p>
      <div className="opts" style={{ marginTop: 10 }}>
        {PHASES.map((p) => (
          <button key={p.id} type="button" className={`pill${m.contract.stage === p.id ? ' on' : ''}`} onClick={() => set(p.id)}>
            {p.label}
          </button>
        ))}
      </div>
      <div style={{ marginTop: 14 }}>
        <Btn block dis={m.contract.stage == null} onClick={() => set(null)}>
          자동으로 두기 · {PHASES.find((p) => p.id === auto)!.label}
        </Btn>
      </div>
    </Sheet>
  )
}

/** SH-HIDE: 이사 봄 숨기기 확인. 숨기면 한 이사를 접는다 */
export function HideSheet({ today, onClose }: { today: string; onClose: () => void }) {
  const hide = () => {
    archiveCurrentMove()
    setServices(disable(getServices(), 'move'))
    onClose()
    navigate('/')
  }
  const asIs = () => {
    setServices(keepAsIs(getServices(), 'move', today))
    onClose()
  }
  return (
    <Sheet
      title="이사 봄 숨기기"
      closeLabel={null}
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn" onClick={asIs}>
            그대로
          </button>
          <button type="button" className="btn ink" onClick={hide}>
            숨기기
          </button>
        </>
      }
    >
      <p className="note" style={{ marginTop: 4 }}>
        메인과 아래 탭에서 빠짐. 다시 켜면 후보는 지난 이사로 접히고 단계는 집 찾기부터
      </p>
      <Callout>그대로 두면 30일 동안 다시 묻지 않음</Callout>
    </Sheet>
  )
}

/** 할 일 하나 보기: 이유와 기관 링크, 처리 취소 */
export function TaskSheet({ item, onDone, onUndo, onClose }: { item: Item; onDone: () => void; onUndo: () => void; onClose: () => void }) {
  const { task } = item
  return (
    <Sheet title={task.title} onClose={onClose} foot={item.done ? <Btn onClick={onUndo}>처리 취소</Btn> : <Btn kind="pri" onClick={onDone}>했음</Btn>}>
      <p className="note" style={{ marginTop: 2 }}>
        기한 {shortDate(item.due)}
        {item.done ? ` · ${shortDate(item.done)} 처리` : ''}
      </p>
      <div className="callout">{task.why}</div>
      {task.links && (
        <div className="links">
          {task.links.map((l) => (
            <a key={l.url} className="act q" href={l.url} target="_blank" rel="noreferrer">
              {l.label} ↗
            </a>
          ))}
        </div>
      )}
      <p className="src">법 · 기한은 바뀔 수 있음. 기관에서 확인</p>
    </Sheet>
  )
}

/** 할 일 줄의 글 부분. 누르면 이유와 링크 */
export function TaskLine({ i, today, onOpen }: { i: Item; today: string; onOpen: () => void }) {
  return (
    <button type="button" className="rb" onClick={onOpen}>
      <span className="tx">
        <span className="t1">{i.task.title}</span>
        <span className="t2">{i.done ? `${shortDate(i.done)} 처리` : i.due < today ? <b>기한 {shortDate(i.due)} 지남</b> : `기한 ${shortDate(i.due)}`}</span>
      </span>
    </button>
  )
}
