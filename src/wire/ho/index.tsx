import type { WireScreen } from '../registry'
import { Btn, Cap, Ex, Head, Reg, Wire } from '../mn/Parts'
import './ho.css'

export const HO_STATES = [
  { key: 'empty', label: 'F13-2 비어 있음' },
  { key: 'set', label: 'F13-3 채워짐 (예시 값)' },
]

function Field({ label, value, hint }: { label: string; value?: string; hint: string }) {
  return (
    <label className="ho-f">
      <span>{label}</span>
      <div className={`ho-in${value ? '' : ' empty'}`}>
        {value ? (
          <>
            {value} <Ex />
          </>
        ) : (
          hint
        )}
      </div>
    </label>
  )
}

function Page({ state }: { state: string }) {
  const set = state === 'set'
  const item = HO_STATES.find((s) => s.key === state) ?? HO_STATES[0]!
  return (
    <Wire code="HO 우리 집" id="ho" state={state} label={item.label}>
      <Head title="우리 집" left={<Btn small>&lsaquo; 뒤로</Btn>} right={<Btn small strong>저장</Btn>} />
      <Reg>
        <Cap>{set ? '한 번 넣으면 모든 봄이 씀' : '처음엔 비어 있음. 한 번 넣으면 모든 봄이 씀'}</Cap>
      </Reg>
      <Reg>
        <Field label="주소" value={set ? '주소 입력값' : undefined} hint="주소 넣기" />
        <label className="ho-f">
          <span>계약 유형</span>
          <div className="ho-seg">
            <i className={set ? 'on' : ''}>전세</i>
            <i>월세</i>
            <i>자가</i>
          </div>
        </label>
        <Field label="이사일" value={set ? '이사일 입력값' : undefined} hint="날짜 고르기" />
        <Field label="계약 만기일" value={set ? '만기일 입력값' : undefined} hint="날짜 고르기" />
        <Field label="집주인 연락처" value={set ? '연락처 입력값' : undefined} hint="전화번호 넣기" />
        <Field label="관리실 번호" value={set ? '관리실 번호 입력값' : undefined} hint="전화번호 넣기" />
      </Reg>
      {set && (
        <Reg dashed className="ho-set">
          <Cap>저장하면 이사 단계 · 누가 내나 · 계약 만기가 바로 바뀜</Cap>
        </Reg>
      )}
      <Reg>
        <div className="wf-line" style={{ margin: 0 }}>
          <span>설정</span>
          <span className="wf-r">&rsaquo;</span>
        </div>
      </Reg>
    </Wire>
  )
}

export const screen: WireScreen = { id: 'ho', title: 'HO 우리 집', states: HO_STATES, Page }
