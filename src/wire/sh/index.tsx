import type { WireScreen } from '../registry'
import { CmpBody } from './Cmp'
import { Page, Phone } from './Parts'
import { Ex } from './Parts'
import './sh.css'

export const SH_STATES = [{ key: 'cyc', label: 'SH-CYC 다시 살 주기 시트, 비교 화면은 어둡게' }]

function Cyc() {
  return (
    <Phone tab="장보기">
      <CmpBody mode="full" />
      <div className="sh-dim" aria-hidden />
      <div className="sh-sheet" role="dialog" aria-label="다시 살 주기 정하기">
        <div className="sh-grab" aria-hidden />
        <b className="sh-title">다시 살 주기 정하기</b>
        <p className="sh-cap" style={{ margin: '4px 0 10px' }}>정한 주기가 되면 메인에 표시</p>
        <div className="sh-line">
          <span>상품명 자리</span>
          <span className="sh-cap" style={{ margin: 0 }}>담는 품목</span>
        </div>
        <p className="sh-lbl" style={{ marginTop: 10 }}>
          주기
          <Ex />
        </p>
        <div className="sh-row" style={{ marginBottom: 14 }}>
          <span className="sh-chip">2주</span>
          <span className="sh-chip">4주</span>
          <span className="sh-chip on">6주</span>
          <span className="sh-chip">8주</span>
          <span className="sh-chip">직접 입력</span>
        </div>
        <div className="sh-acts">
          <span className="sh-btn">주기 없이 담기</span>
          <span className="sh-btn strong">담기</span>
        </div>
        <p className="sh-cap" style={{ marginTop: 8, textAlign: 'center' }}>바깥을 누르면 담지 않고 닫힘</p>
      </div>
    </Phone>
  )
}

function Page_(_: { state: string }) {
  return (
    <Page>
      <Cyc />
    </Page>
  )
}

export const screen: WireScreen = { id: 'sh', title: '시트', states: SH_STATES, Page: Page_ }
