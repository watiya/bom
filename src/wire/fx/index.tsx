import type { WireScreen } from '../registry'
import { Ex, Head, Page, Phone, Seg } from './Parts'
import './fx.css'

export const FX_STATES = [
  { key: 'sy', label: 'FX-SY 검색 · 그룹 · 자주 찾는 증상' },
  { key: 'sy-group', label: 'FX-SY 그룹 하나를 눌러 그 그룹 증상만' },
  { key: 'sy-none', label: 'FX-SY 검색 결과 없음 · 그룹 보기' },
  { key: 'card', label: 'FX-CARD 일반 안내(지금 할 일부터 기록까지)' },
  { key: 'danger', label: 'FX-CARD 위험 신호: 전화 안내만' },
  { key: 'card-nonum', label: 'FX-CARD 관리실 번호 없음' },
  { key: 'pay-ask', label: 'FX-PAY 계약 유형 없음: 전세 · 월세 · 자가 · 건너뛰기' },
  { key: 'pay-set', label: 'FX-PAY 유형 고른 뒤: 기준 · 문자 초안' },
  { key: 'pay-own', label: 'FX-PAY 자가: 칸 숨김' },
  { key: 'eq-empty', label: 'FX-EQ 우리 집 설비 비어 있음' },
  { key: 'eq', label: 'FX-EQ 위치와 사진 있음' },
  { key: 'log-empty', label: 'FX-LOG 고친 기록 없음' },
  { key: 'log', label: 'FX-LOG 고친 기록 목록' },
]

const SEG = ['증상', '우리 집 설비', '고친 기록']
const SYMS: [string, string][] = [
  ['변기 막힘', '물'],
  ['싱크대 물 안 내려감', '물'],
  ['물 샘', '물'],
  ['차단기 내려감', '전기'],
  ['콘센트 안 됨', '전기'],
  ['보일러 꺼짐', '난방'],
  ['온수 안 나옴', '난방'],
]

function Sym({ n, g }: { n: string; g: string }) {
  return (
    <div className="fxw-sym">
      <span>
        {n}
        <small>{g}</small>
      </span>
      <span aria-hidden>&rsaquo;</span>
    </div>
  )
}

function Groups({ on }: { on?: string }) {
  return (
    <div className="fxw-row">
      {['물', '전기', '난방'].map((g) => (
        <span key={g} className={`fxw-gbtn${g === on ? ' on' : ''}`}>
          {g}
        </span>
      ))}
    </div>
  )
}

function Sy({ mode }: { mode: 'all' | 'group' | 'none' }) {
  const list = mode === 'group' ? SYMS.filter(([, g]) => g === '물') : SYMS
  return (
    <Phone tab="고장" cut={mode === 'none' ? undefined : 'bottom'}>
      <Head title="고장" />
      <Seg items={SEG} on="증상" />
      <div className="fxw-reg">
        <span className={`fxw-btn fxw-search${mode === 'none' ? ' typed' : ''}`}>{mode === 'none' ? '검색어 자리' : '증상 검색 (예: 변기, 물 샘)'}</span>
      </div>
      <div className="fxw-reg">
        <p className="fxw-lbl">그룹</p>
        <Groups on={mode === 'group' ? '물' : undefined} />
      </div>
      {mode === 'none' ? (
        <div className="fxw-reg soft">
          <div className="fxw-line">
            <span>찾는 증상 없음</span>
            <span className="fxw-btn sm">그룹 보기</span>
          </div>
          <p className="fxw-cap">물 · 전기 · 난방 그룹에서 다시 찾기</p>
        </div>
      ) : (
        <div className="fxw-reg">
          <p className="fxw-lbl">
            {mode === 'group' ? '물 증상' : '자주 찾는 증상'}
            <Ex />
          </p>
          {list.map(([n, g]) => (
            <Sym key={n} n={n} g={g} />
          ))}
          {mode === 'all' && <p className="fxw-cap">그룹을 누르면 그 그룹의 증상만 목록에 보임</p>}
        </div>
      )}
    </Phone>
  )
}

function CardHead() {
  return <Head back title="변기 막힘" right={<span className="fxw-chip mute">물</span>} />
}

function Steps({ items, stop }: { items: string[]; stop?: boolean }) {
  return (
    <>
      {items.map((t, i) => (
        <div key={t} className={`fxw-step${stop ? ' stop' : ''}`}>
          {!stop && <b>{i + 1}</b>}
          <span>{t}</span>
        </div>
      ))}
    </>
  )
}

function Upper() {
  return (
    <Phone label="증상 카드 위쪽" cut="bottom">
      <CardHead />
      <div className="fxw-reg">
        <div className="fxw-line">
          <span>물이 넘치거나 전기 근처로 번짐</span>
          <span className="fxw-btn sm">위험 신호</span>
        </div>
      </div>
      <div className="fxw-reg">
        <p className="fxw-h">지금 할 일</p>
        <Steps items={['물 내리기 멈춤', '바닥에 수건 깔기', '변기 아래 밸브 잠그기 (위치는 우리 집 설비에서 확인)']} />
        <span className="fxw-btn sm">우리 집 설비 보기</span>
      </div>
      <div className="fxw-reg">
        <p className="fxw-h">직접 해 보기</p>
        <p className="fxw-lbl">준비물: 뚫어뻥, 고무장갑</p>
        <Steps items={['뚫어뻥을 구멍에 완전히 덮기', '천천히 누르고 세게 당기기, 반복', '물이 내려가면 물 한 번 내려 확인']} />
        <p className="fxw-cap">단계별 시간과 횟수는 본 문구 자리</p>
      </div>
      <div className="fxw-reg">
        <p className="fxw-h">멈출 때</p>
        <Steps stop items={['횟수를 채워도 그대로', '물이 계속 차오름', '바닥으로 물이 샘']} />
        <p className="fxw-cap">하나라도 해당하면 아래 부를 사람으로</p>
      </div>
    </Phone>
  )
}

function Call({ name, no, first, nonum, tel }: { name: string; no?: string; first?: boolean; nonum?: boolean; tel?: boolean }) {
  return (
    <div className={`fxw-call${first ? ' first' : ''}`}>
      <b>{name}</b>
      {nonum ? <span className="fxw-btn sm">관리실 번호 넣기</span> : tel ? <span className="fxw-btn sm">전화</span> : <span className="fxw-no">{no}</span>}
    </div>
  )
}

type PayMode = 'ask' | 'set' | 'own'

function Pay({ mode }: { mode: PayMode }) {
  if (mode === 'own') return <div className="fxw-note">누가 내나 칸 숨김 (계약 유형 자가)</div>
  return (
    <div className="fxw-reg">
      <p className="fxw-h">누가 내나</p>
      {mode === 'ask' ? (
        <>
          <p className="fxw-lbl">우리 집 계약 유형 (없을 때만 보임)</p>
          <div className="fxw-row" style={{ marginBottom: 8 }}>
            <span className="fxw-chip">전세</span>
            <span className="fxw-chip">월세</span>
            <span className="fxw-chip">자가</span>
            <span className="fxw-chip mute">건너뛰기</span>
          </div>
          <div className="fxw-ph" style={{ marginBottom: 6 }}>세입자 · 집주인 부담 일반 기준 문구 자리</div>
          <span className="fxw-btn wide">집주인 문자 초안</span>
        </>
      ) : (
        <>
          <div className="fxw-line">
            <span>
              계약 유형 <b>월세</b>
              <Ex />
            </span>
            <span className="fxw-btn sm">유형 바꾸기</span>
          </div>
          <div className="fxw-ph" style={{ margin: '6px 0' }}>세입자 · 집주인 부담 일반 기준 문구 자리</div>
          <p className="fxw-lbl">집주인 문자 초안</p>
          <div className="fxw-ph" style={{ marginBottom: 8, minHeight: 64 }}>문자 초안 자리</div>
          <span className="fxw-btn strong wide">문자 보내기</span>
        </>
      )}
    </div>
  )
}

function Lower({ pay, nonum, head, label }: { pay: PayMode; nonum?: boolean; head?: boolean; label?: string }) {
  return (
    <Phone tab="고장" cut={head ? 'top' : undefined} label={label}>
      {head && <CardHead />}
      <div className="fxw-reg" style={head ? { marginTop: 14 } : undefined}>
        <p className="fxw-h">부를 사람 · 시세</p>
        <Call name="관리실" first nonum={nonum} no="우리 집 설비의 번호 자리" />
        <Call name="집주인" no="우리 집의 연락처 자리" />
        <div className="fxw-call">
          <b>배관 업체</b>
          <span className="fxw-btn sm">업체 찾기</span>
        </div>
        <div className="fxw-ph" style={{ textAlign: 'center' }}>시세 범위 자리</div>
        {nonum && <p className="fxw-cap">번호는 우리 집에 넣음</p>}
      </div>
      <Pay mode={pay} />
      <div className="fxw-reg">
        <span className="fxw-btn strong wide">고친 기록에 남기기</span>
        <p className="fxw-cap" style={{ textAlign: 'center' }}>날짜 · 증상 · 비용 · 사진</p>
      </div>
    </Phone>
  )
}

function Danger() {
  return (
    <Phone tab="고장">
      <CardHead />
      <div className="fxw-danger">
        <b>직접 하지 말고 전화</b>
        물이 전기 시설 근처로 번지는 중<Ex />
      </div>
      <Call name="관리실" first tel />
      <Call name="긴급 전화 119" tel />
      <Call name="집주인" tel />
      <p className="fxw-link">위험 아님, 일반 안내로</p>
      <p className="fxw-cap" style={{ textAlign: 'center' }}>지금 할 일 이하 칸은 숨김</p>
    </Phone>
  )
}

function Eq({ filled }: { filled: boolean }) {
  const rows: [string, string][] = [
    ['수도 밸브', '싱크대 아래 왼쪽'],
    ['차단기', '현관 옆 벽장'],
    ['보일러', '베란다'],
  ]
  return (
    <Phone tab="고장">
      <Head title="고장" />
      <Seg items={SEG} on="우리 집 설비" />
      {rows.map(([n, where]) => (
        <div key={n} className="fxw-reg">
          <div className="fxw-line" style={{ marginBottom: 6 }}>
            <b>{n}</b>
            {filled ? <span className="fxw-btn sm">고치기</span> : <span className="fxw-btn sm">위치 넣기</span>}
          </div>
          <div className="fxw-row" style={{ flexWrap: 'nowrap' }}>
            <div className="fxw-ph" style={{ flex: 1 }}>
              {filled ? (
                <>
                  {where}
                  <Ex />
                </>
              ) : (
                '위치 없음'
              )}
            </div>
            <div className={`fxw-photo${filled ? '' : ' empty'}`} style={{ width: 84 }}>
              {filled ? '사진 자리' : '사진 없음'}
            </div>
          </div>
        </div>
      ))}
      <p className="fxw-cap">관리실 번호는 우리 집에서 넣음</p>
    </Phone>
  )
}

function Log({ filled }: { filled: boolean }) {
  return (
    <Phone tab="고장">
      <Head title="고장" right={filled ? <span className="fxw-btn sm">내보내기</span> : undefined} />
      <Seg items={SEG} on="고친 기록" />
      {filled ? (
        <>
          {[
            ['변기 막힘', '12월 3일', '사진 2장'],
            ['싱크대 물 안 내려감', '11월 18일', '사진 1장'],
          ].map(([s, d, ph]) => (
            <div key={s} className="fxw-log">
              <span className="fxw-thumb" />
              <div className="mid">
                <b>{s}</b>
                <small>
                  {d}
                  <Ex /> · 비용 자리 · {ph}
                </small>
              </div>
              <span aria-hidden>&rsaquo;</span>
            </div>
          ))}
          <div className="fxw-reg soft" style={{ marginTop: 10 }}>
            <p className="fxw-lbl">재점검 일정</p>
            <div className="fxw-line">
              <span>화장실 배관 재점검</span>
              <span className="fxw-btn sm">관리에서 보기</span>
            </div>
          </div>
        </>
      ) : (
        <div className="fxw-reg soft">
          <div className="fxw-empty">
            <span className="fxw-thumb" />
            <b>고친 기록 없음</b>
            <span className="fxw-cap">증상 카드의 「고친 기록에 남기기」로 쌓임</span>
          </div>
        </div>
      )}
    </Phone>
  )
}

function Page_({ state }: { state: string }) {
  let body
  switch (state) {
    case 'sy-group':
      body = <Sy mode="group" />
      break
    case 'sy-none':
      body = <Sy mode="none" />
      break
    case 'card':
      body = (
        <>
          <Upper />
          <Lower pay="ask" label="증상 카드 아래쪽" />
        </>
      )
      break
    case 'danger':
      body = <Danger />
      break
    case 'card-nonum':
      body = <Lower pay="ask" nonum head label="증상 카드 아래쪽" />
      break
    case 'pay-ask':
      body = <Lower pay="ask" head label="증상 카드 아래쪽" />
      break
    case 'pay-set':
      body = <Lower pay="set" head label="증상 카드 아래쪽" />
      break
    case 'pay-own':
      body = <Lower pay="own" head label="증상 카드 아래쪽" />
      break
    case 'eq-empty':
      body = <Eq filled={false} />
      break
    case 'eq':
      body = <Eq filled />
      break
    case 'log-empty':
      body = <Log filled={false} />
      break
    case 'log':
      body = <Log filled />
      break
    default:
      body = <Sy mode="all" />
  }
  return <Page>{body}</Page>
}

export const screen: WireScreen = { id: 'fx', title: '고장', states: FX_STATES, Page: Page_ }
