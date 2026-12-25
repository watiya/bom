// 관리 봄 화면 공용 조각: 틀 · 줄 · 묶음
import type { MouseEvent, ReactNode } from 'react'
import { BomFrame } from '../shared'
import { Btn, Icon, Src } from '../../ui'
import { Link, navigate } from '../../router'
import { fmtDate, leftLabel, BUCKET_LABEL, type Bucket, type CareRow } from './model'
import './care.css'

export const TABS = [
  ['다가오는 일', '/care'],
  ['우리 집 물건', '/care/items'],
  ['지난 기록', '/care/log'],
] as const

export const AddBtn = () => (
  <Btn sm to="/care/add">
    <Icon name="plus" />
    추가
  </Btn>
)

/** 관리 첫 화면 세 탭의 틀: 머리줄 + 하위 탭 + 본문 */
export function CareFrame({ on, right = <AddBtn />, children }: { on: (typeof TABS)[number][0]; right?: ReactNode; children: ReactNode }) {
  return (
    <BomFrame bom="care" title="관리" right={right}>
      <div className="chiprow tight">
        {TABS.map(([t, to]) => (
          <button key={t} type="button" className={`pill${t === on ? ' on' : ''}`} onClick={() => t !== on && navigate(to, true)}>
            {t}
          </button>
        ))}
      </div>
      {children}
    </BomFrame>
  )
}

/** 처리 칸. 누를 수 있으면 44px 단추, 아니면 그림만 */
export const Chk = ({ on, dash, onClick, label }: { on?: boolean; dash?: boolean; onClick?: (e: MouseEvent<HTMLButtonElement>) => void; label?: string }) => (
  onClick ? (
    <button type="button" className="slot" role="checkbox" aria-checked={!!on} aria-label={label} onClick={onClick}>
      <Mark on={on} />
    </button>
  ) : (
    <span className="slot" aria-hidden="true">
      <Mark on={on} dash={dash} />
    </span>
  )
)

const Mark = ({ on, dash }: { on?: boolean; dash?: boolean }) => <span className={`chk${on ? ' on' : ''}${dash ? ' dash' : ''}`}>{on && <Icon name="check" />}</span>

export interface RowOpts {
  row: CareRow
  today: string
  /** 받는 점검(도시가스): 체크 대신 점선 원 + 「받았음」 */
  rcv?: boolean
  /** 계약 만기일(만기 줄에 보임) */
  expiry?: string
  onOpen: () => void
  onCheck: () => void
  onReceived: () => void
}

/** 다가오는 일 줄 한 줄 */
export function UpRow({ row, today, rcv, expiry, onOpen, onCheck, onReceived }: RowOpts) {
  const lease = row.kind === 'lease'
  const shop = row.kind === 'shop'
  const left = leftLabel(row.days)
  const when = row.done ? (row.next ? `다음 ${fmtDate(row.next, today)}` : '') : lease && row.days === 0 ? '지금' : left
  return (
    <div className={`tr${row.done ? ' dn' : ''}`} onClick={onOpen} style={{ cursor: 'pointer' }}>
      {lease || shop ? (
        <span className="slot">
          <span className="ibadge" style={{ ['--bg-i' as string]: 'var(--point-soft)', ['--ci' as string]: 'var(--point-ink)' }}>
            <Icon name={shop ? 'sp' : 'home'} />
          </span>
        </span>
      ) : (
        <Chk on={row.done} dash={rcv && !row.done} label={row.done ? `${row.title} 되돌리기` : `${row.title} 했음`} onClick={rcv && !row.done ? undefined : stop(onCheck)} />
      )}
      <button type="button" className="tx" onClick={stop(onOpen)}>
        <div className="t1">{row.title}</div>
        <div className="tags">
          {row.tag && <span className="tag">{row.tag}</span>}
          {lease && expiry && <span className="tag">만기일 {fmtDate(expiry, today)}</span>}
          {rcv && !row.done && <span className={row.days < 0 ? 'late' : 'tag'}>{left}</span>}
        </div>
      </button>
      {lease || shop ? (
        <>
          <span className={shop && row.days < 0 ? 'late' : 'when'}>{when}</span>
          <span className="go">›</span>
        </>
      ) : rcv && !row.done ? (
        <button type="button" className="act" onClick={stop(onReceived)}>
          받았음
        </button>
      ) : !row.done && row.bucket === 'late' ? (
        <span className="late">{when}</span>
      ) : (
        <span className="when">{when}</span>
      )}
    </div>
  )
}

const stop = (f: () => void) => (e: { stopPropagation: () => void }) => {
  e.stopPropagation()
  f()
}

export function Group({ bucket, count, children }: { bucket: Bucket; count: number; children: ReactNode }) {
  return (
    <>
      <div className={`grp${bucket === 'late' ? ' lt' : ''}`}>
        {BUCKET_LABEL[bucket]} <i>{count}</i>
      </div>
      <div className="tl">{children}</div>
    </>
  )
}

export { Link, Src }
