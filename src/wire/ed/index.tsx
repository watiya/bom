import type { WireScreen } from '../registry'
import { Btn, Cap, Head, Reg, Tabs, TAB_ALL, Toggle, Wire } from '../mn/Parts'
import './ed.css'

export const ED_STATES = [
  { key: 'all', label: 'F2-2 켠 봄 넷, 숨긴 봄 없음' },
  { key: 'hidden', label: 'F2-3 켠 봄 셋, 숨긴 봄 하나, 탭 미리보기' },
  { key: 'last', label: 'F2-2 켠 봄 하나, 토글 잠김' },
]

const SUB: Record<string, string> = {
  이사: '가격 확인, 후보, 이사 할 일',
  고장: '증상 고르기부터 기록까지',
  장보기: '단위 가격 비교, 내 목록',
  관리: '점검 · 만기 · 공과금 일정',
}

function Row({ name, locked }: { name: string; locked?: boolean }) {
  return (
    <div className="ed-row">
      <span className={`ed-handle${locked ? ' dim' : ''}`} aria-label="순서 바꾸기">&#8942;&#8942;</span>
      <div className="ed-name">
        <b>{name}</b>
        <small>{SUB[name]}</small>
      </div>
      <span className={`ed-arrows${locked ? ' dim' : ''}`}>
        <Btn small>&#9650;</Btn>
        <Btn small>&#9660;</Btn>
      </span>
      <Toggle on locked={locked} />
    </div>
  )
}

function Page({ state }: { state: string }) {
  const on = state === 'all' ? ['이사', '고장', '장보기', '관리'] : state === 'last' ? ['관리'] : ['고장', '장보기', '관리']
  const off = state === 'all' || state === 'last' ? (state === 'last' ? ['이사', '고장', '장보기'] : []) : ['이사']
  const last = state === 'last'
  const item = ED_STATES.find((s) => s.key === state) ?? ED_STATES[0]!
  return (
    <Wire code="ED 봄 편집" id="ed" state={state} label={item.label}>
      <Head
        title="봄 편집"
        left={<Btn small>&lsaquo; 뒤로</Btn>}
        right={<Btn small strong>완료</Btn>}
      />
      <Reg>
        <span className="ed-note" style={{ display: 'block', margin: 0 }}>켠 봄만 메인과 아래 탭에 보임. 끌어서 순서 바꾸기</span>
      </Reg>
      <h3 className="wf-sec">켠 봄 {on.length}</h3>
      <Reg className="ed-list">
        {on.map((n) => (
          <Row key={n} name={n} locked={last} />
        ))}
      </Reg>
      <p className="wf-capt" style={{ padding: '0 4px 10px' }}>
        {last ? '마지막 봄은 끌 수 없음' : '켠 봄이 하나뿐이면 끌 수 없음'}
      </p>
      <h3 className="wf-sec">숨긴 봄 {off.length}</h3>
      <Reg className="ed-list" dashed>
        {off.length === 0 && <Cap>숨긴 봄 없음</Cap>}
        {off.map((n) => (
          <div key={n} className="ed-row off">
            <div className="ed-name">
              <b>{n}</b>
              <small>{SUB[n]}</small>
            </div>
            <Btn>다시 켜기</Btn>
          </div>
        ))}
      </Reg>
      <Reg className="ed-preview">
        <p className="wf-lbl">아래 탭 미리보기</p>
        <Tabs names={['메인', ...TAB_ALL.slice(1).filter((t) => on.includes(t))]} on="" />
      </Reg>
    </Wire>
  )
}

export const screen: WireScreen = { id: 'ed', title: 'ED 봄 편집', states: ED_STATES, Page }
