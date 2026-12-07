import type { ReactNode } from 'react'
import type { WireScreen } from '../registry'
import { Btn, Cap, Chip, Ex, Head, Line, Reg, TAB_ALL, Wire } from './Parts'
import './mn.css'

export const MN_STATES = [
  { key: 'first', label: 'F1-1 처음 (블록은 빈 상태, 제안 자리 비어 있음)' },
  { key: 'full', label: 'IA 5절 값이 찬 블록 넷' },
  { key: 'suggest', label: 'F3-1 숨기기 제안 줄 보임' },
  { key: 'fewer', label: 'F3-3 봄을 숨겨 블록과 탭이 줄어든 상태' },
]

type Spring = '이사' | '고장' | '장보기' | '관리'

function Block({ name, children }: { name: Spring; children: ReactNode }) {
  return (
    <Reg className="mn-block">
      <div className="wf-bhead">
        <b>{name}</b>
        <Btn small>전체 보기 &rsaquo;</Btn>
      </div>
      {children}
    </Reg>
  )
}

function Mv({ full }: { full: boolean }) {
  return (
    <Block name="이사">
      {full ? (
        <>
          <div className="wf-row">
            <Btn grow>가격 확인<small>건물 검색부터</small></Btn>
          </div>
          <div className="wf-row">
            <Btn grow>후보 3곳 <Ex /></Btn>
            <Btn grow>이사 D-30 <Ex /></Btn>
          </div>
        </>
      ) : (
        <>
          <div className="wf-row">
            <Btn grow>가격 확인부터<small>건물 검색부터</small></Btn>
          </div>
          <Cap>처음엔 입구 하나만 보임</Cap>
        </>
      )}
    </Block>
  )
}

function Fx() {
  return (
    <Block name="고장">
      <div className="wf-row">
        <span className="wf-btn grow search">증상 검색</span>
      </div>
      <p className="wf-lbl">자주 찾는 증상 <Ex /></p>
      <div className="wf-row">
        <Chip>변기 막힘</Chip>
        <Chip>물 샘</Chip>
        <Chip>보일러 꺼짐</Chip>
      </div>
      <div className="wf-row">
        <Chip dark>물</Chip>
        <Chip dark>전기</Chip>
        <Chip dark>난방</Chip>
      </div>
    </Block>
  )
}

function Sp({ full }: { full: boolean }) {
  return (
    <Block name="장보기">
      <div className="wf-row">
        <span className="wf-btn grow search">생필품 검색</span>
      </div>
      <div className="wf-row">
        <Chip>화장지</Chip>
        <Chip>세제</Chip>
        <Chip>주방용품</Chip>
      </div>
      {full && (
        <div className="wf-row">
          <Btn grow>내 목록 12개 <Ex /></Btn>
        </div>
      )}
    </Block>
  )
}

function Cr({ full }: { full: boolean }) {
  return (
    <Block name="관리">
      {full ? (
        <>
          <Line a="휴지 다시 살 때" b={<>3일 뒤 <Ex /></>} />
          <Line a="보일러 점검" b={<>다음 달 <Ex /></>} />
        </>
      ) : (
        <div className="mn-ghost wf-row" style={{ display: 'block' }}>우리 집 넣으면 알려 드림</div>
      )}
      <div className="wf-row">
        <Btn grow>일정 추가</Btn>
        <Btn grow>점검 목록</Btn>
      </div>
    </Block>
  )
}

function Page({ state }: { state: string }) {
  const full = state !== 'first'
  const fewer = state === 'fewer'
  const tabs = fewer ? TAB_ALL.filter((t) => t !== '이사') : TAB_ALL
  const item = MN_STATES.find((s) => s.key === state) ?? MN_STATES[0]!
  return (
    <Wire code="MN 메인" id="mn" state={state} label={item.label} tabs={tabs} on="메인">
      <Head title="봄" right={<Btn small>우리 집</Btn>} />
      <Reg className="mn-hint">
        <span className="t">필요한 봄만 남기고 순서도 바꿀 수 있음</span>
        <Btn small>편집</Btn>
      </Reg>
      {state === 'suggest' && (
        <Reg dashed>
          <span className="wf-slot">숨기기 제안 (조건이 될 때만 한 줄)</span>
          <Line
            a={<>이사 봄 숨길까요 <Ex /></>}
            b={
              <span style={{ display: 'flex', gap: 4 }}>
                <Btn small>숨기기</Btn>
                <Btn small>그대로</Btn>
              </span>
            }
          />
        </Reg>
      )}
      {!fewer && <Mv full={full} />}
      <Fx />
      <Sp full={full} />
      <Cr full={full} />
    </Wire>
  )
}

export const screen: WireScreen = { id: 'mn', title: 'MN 메인', states: MN_STATES, Page }
