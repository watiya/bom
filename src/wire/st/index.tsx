import type { WireScreen } from '../registry'
import { Btn, Cap, Entry, Head, Reg, Wire } from '../mn/Parts'
import './st.css'

// 문서의 상태 key 는 `st` 하나라 접두사 뒤가 없다. 캡처 이름 규칙(<id>-<상태>)에 맞추려 state 를 main 으로 둔다
export const ST_STATES = [{ key: 'main', label: 'F14-1 설정 (봄 편집 · 백업 · 복원 · 정보 · 출처)' }]

function Page({ state }: { state: string }) {
  return (
    <Wire code="ST 설정" id="st" state={state} label={ST_STATES[0]!.label}>
      <Head title="설정" left={<Btn small>&lsaquo; 뒤로</Btn>} />
      <Reg>
        <Entry title="봄 편집" sub="켤 봄과 순서 정하기" />
        <Entry title="백업 · 복원" sub="파일로 옮기기, 둘이 쓰는 집도 이걸로" />
        <Entry title="정보 · 출처" sub="실거래 · 가격 · 시세 자료의 출처" />
      </Reg>
      <Reg dashed className="st-note">
        <Cap>출처 내용은 자료 연결 때 채움 (자리)</Cap>
      </Reg>
    </Wire>
  )
}

export const screen: WireScreen = { id: 'st', title: 'ST 설정', states: ST_STATES, Page }
