import type { WireScreen } from '../registry'
import { CmpBody } from './Cmp'
import { Head, Page, Phone, Seg } from './Parts'
import { Ex } from './Parts'
import './sp.css'

export const SP_STATES = [
  { key: 'cmp', label: 'SP-CMP 1위 강조(근거 펼침), 2위부터 근거 접힘' },
  { key: 'cmp-none', label: 'SP-CMP 검색 결과 없음 · 분류 보기' },
  { key: 'cmp-added', label: 'SP-CMP 담은 뒤 줄 「담김 ✓」' },
  { key: 'list-empty', label: 'SP-LIST 담은 것 없음' },
  { key: 'list', label: 'SP-LIST 품목 · 마지막 산 날 · 다시 살 때' },
]

const ITEMS: [string, string, string][] = [
  ['휴지', '11월 20일', '6주'],
  ['세제', '11월 3일', '8주'],
  ['주방 세제', '10월 28일', '주기 없음'],
]

function List({ filled }: { filled: boolean }) {
  return (
    <Phone tab="장보기">
      <Head title="장보기" />
      <Seg items={['비교', '내 목록']} on="내 목록" />
      {filled ? (
        <>
          {ITEMS.map(([n, last, cyc]) => (
            <div key={n} className="sp-item">
              <div className="sp-irow">
                <span className="sp-thumb" aria-hidden />
                <div className="sp-iname">
                  <b>{n}</b>
                  <small>
                    마지막 산 날 {last}
                    <Ex />
                  </small>
                </div>
                <div className="sp-unit">
                  다시 살 때
                  <small>
                    {cyc}
                    <Ex />
                  </small>
                </div>
              </div>
              <div className="sp-acts" style={{ marginTop: 8 }}>
                <span className="sp-btn sm">다시 비교</span>
                <span className="sp-btn sm">주기 고치기</span>
              </div>
            </div>
          ))}
          <p className="sp-cap">다시 살 때는 관리의 「다가오는 일」에도 보임</p>
        </>
      ) : (
        <div className="sp-reg soft">
          <div className="sp-empty">
            <span className="sp-thumb" style={{ width: 56, height: 56 }} />
            <b>담은 것 없음</b>
            <span className="sp-cap">비교에서 「내 목록에 담기」로 쌓임</span>
            <span className="sp-btn strong">비교로 가기</span>
          </div>
        </div>
      )}
    </Phone>
  )
}

function Cmp({ mode }: { mode: 'full' | 'none' | 'added' }) {
  return (
    <Phone tab="장보기" cut={mode === 'none' ? undefined : 'bottom'}>
      <CmpBody mode={mode} />
    </Phone>
  )
}

function Page_({ state }: { state: string }) {
  let body
  switch (state) {
    case 'cmp-none':
      body = <Cmp mode="none" />
      break
    case 'cmp-added':
      body = <Cmp mode="added" />
      break
    case 'list-empty':
      body = <List filled={false} />
      break
    case 'list':
      body = <List filled />
      break
    default:
      body = <Cmp mode="full" />
  }
  return <Page>{body}</Page>
}

export const screen: WireScreen = { id: 'sp', title: '장보기', states: SP_STATES, Page: Page_ }
