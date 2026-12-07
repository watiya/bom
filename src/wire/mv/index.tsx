import type { ReactNode } from 'react'
import type { WireScreen } from '../registry'
import { Btn, Cap, Entry, Ex, Head, Line, Reg, Seg, TAB_ALL, Wire } from '../mn/Parts'
import './mv.css'

export const MV_STATES = [
  { key: 'find-empty', label: 'F4-1 집 찾기, 후보 없음 (가격 확인부터 한 줄만)' },
  { key: 'find', label: 'F4-6 집 찾기, 후보 3곳' },
  { key: 'before', label: 'F5-4 계약 앞 (계약 확인 입구가 열림)' },
  { key: 'week', label: 'F5-7 이사 주간 (이사 할 일이 위로)' },
  { key: 'after', label: 'F5-8 이사 뒤 (숨기기 제안 줄)' },
  { key: 'pr-search', label: 'F4-2 가격 확인, 건물 검색과 가격 입력' },
  { key: 'pr-result', label: 'F4-4 가격 확인, 실거래 비교 결과와 후보에 담기' },
  { key: 'cd-list', label: 'F5-1 후보, 담은 집 목록' },
  { key: 'cd-compare', label: 'F5-2 후보, 두세 곳 나란히' },
  { key: 'ct-check', label: 'F5-5 계약 확인, 볼 것 체크와 크게 보기' },
  { key: 'td-list', label: 'F5-6 이사 할 일, D-day 목록' },
]

const STEPS = ['집 찾기', '계약 앞', '이사 주간', '이사 뒤']
const STEP_OF: Record<string, number> = { 'find-empty': 0, find: 0, before: 1, week: 2, after: 3 }

function Steps({ now }: { now: number }) {
  return (
    <div className="mv-steps">
      {STEPS.map((s, i) => (
        <div key={s} className={`mv-step${i === now ? ' now' : i < now ? ' done' : ''}`}>
          <i>{i + 1}</i>
          {s}
        </div>
      ))}
    </div>
  )
}

function Cands({ n }: { n: number }) {
  const rows = [
    ['후보 1', '메모 있음'],
    ['후보 2', '사진 2장'],
    ['후보 3', '메모 없음'],
  ].slice(0, n)
  return (
    <>
      {rows.map(([a, b]) => (
        <Line key={a} a={<>{a} <Ex /></>} b={b} />
      ))}
    </>
  )
}

function Now({ state }: { state: string }) {
  const now = STEP_OF[state] ?? 0
  const empty = state === 'find-empty'
  return (
    <>
      <Head title="이사" />
      <Seg on="지금 단계" />
      <Reg>
        <div className="wf-bhead">
          <b style={{ fontSize: 14 }}>지금 단계</b>
          <Btn small>단계 바꾸기</Btn>
        </div>
        <Steps now={now} />
        {now === 2 && <Line a={<b>이사 D-7 <Ex /></b>} b="이사일 기준" />}
        <Cap>{empty ? '우리 집 정보가 비어 있어 집 찾기로 시작' : '단계는 우리 집 정보(계약, 이사일)로 정해짐'}</Cap>
      </Reg>
      <Reg>
        {now === 0 && (
          <>
            <Entry main title="가격 확인" sub={empty ? '건물 검색부터' : '건물 검색부터. 보증금 · 월세 입력 후 실거래와 비교'} right="" />
            {!empty && <Entry title="후보" sub="담은 집 목록, 나란히 비교, 현장 메모" right={<>3곳 <Ex /></>} />}
          </>
        )}
        {now === 1 && (
          <>
            <Entry main title="계약 확인" sub="등기 · 특약 · 보증보험 볼 것 체크" right="" />
            <Entry title="후보" sub="계약할 집 한 곳" right="" />
            <Entry dim title="가격 확인" tag="지난 단계" />
          </>
        )}
        {now === 2 && (
          <>
            <Entry main title="이사 할 일" sub={<>전입신고, 잔금, 관리비 정산 <Ex /></>} right="" />
            <Entry title="계약 확인" sub="체크한 항목 다시 보기" right="" />
            <Entry dim title="가격 확인" sub="접힘" tag="지난 단계" />
            <Entry dim title="후보" sub="계약한 집 1곳만 남김" tag="지난 단계" />
          </>
        )}
        {now === 3 && (
          <>
            <Entry title="이사 할 일" sub="처리한 항목 보기" right="" />
            <Entry dim title="가격 확인" tag="지난 단계" />
            <Entry dim title="후보" tag="지난 단계" />
          </>
        )}
        {now === 0 && (
          <>
            <Entry dim title="계약 확인" sub="후보에서 한 곳을 정하면 열림" tag="계약 앞" />
            <Entry dim title="이사 할 일" sub="이사일을 넣으면 D-day 할 일이 생김" tag="이사 주간" />
          </>
        )}
      </Reg>
      {now === 0 && !empty && (
        <Reg>
          <div className="wf-bhead">
            <b style={{ fontSize: 14 }}>담은 후보</b>
            <Btn small>후보 전체 &rsaquo;</Btn>
          </div>
          <Cands n={3} />
        </Reg>
      )}
      {now === 3 && (
        <Reg dashed>
          <span className="wf-slot">숨기기 제안 (이사 뒤에서만 한 줄)</span>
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
    </>
  )
}

function Pr({ state }: { state: string }) {
  const result = state === 'pr-result'
  return (
    <>
      <Head title="이사" />
      <Seg on="가격 확인" />
      <Reg>
        <p className="wf-lbl">건물</p>
        <div className="mv-in search">건물 이름 또는 주소 검색</div>
        {result && <Line a="건물 선택됨" b="건물 정보 자리" />}
        <p className="wf-lbl">내가 본 가격</p>
        <div className="wf-row">
          <div className="mv-in" style={{ flex: 1, marginBottom: 0 }}>보증금</div>
          <div className="mv-in" style={{ flex: 1, marginBottom: 0 }}>월세</div>
        </div>
        {!result && <div style={{ marginTop: 8 }}><Btn strong>비교하기</Btn></div>}
      </Reg>
      {result && (
        <>
          <Reg>
            <div className="wf-bhead">
              <b style={{ fontSize: 14 }}>같은 건물 실거래</b>
              <Cap>그림은 자리</Cap>
            </div>
            <div className="mv-bar"><i style={{ left: '25%', width: '40%' }} /><b style={{ left: '48%' }} /></div>
            <Cap>범위 안에 내가 본 가격 표시 (예시 그림)</Cap>
          </Reg>
          <Reg>
            <div className="wf-bhead">
              <b style={{ fontSize: 14 }}>동네 실거래</b>
              <Cap>자료 출처는 연결 때 정함</Cap>
            </div>
            <div className="mv-bar"><i style={{ left: '15%', width: '55%' }} /><b style={{ left: '40%' }} /></div>
          </Reg>
          <Btn strong>후보에 담기</Btn>
        </>
      )}
    </>
  )
}

function Cd({ state }: { state: string }) {
  const cmp = state === 'cd-compare'
  return (
    <>
      <Head title="이사" />
      <Seg on="후보" />
      {!cmp ? (
        <>
          <p className="wf-sec">담은 집 3 · 두세 곳 고르면 나란히 비교</p>
          {['후보 1', '후보 2', '후보 3'].map((n, i) => (
            <div key={n} className={`mv-cand${i < 2 ? ' sel' : ''}`}>
              <span className="mv-photo" aria-hidden />
              <span className="t">
                <b>{n}</b> <Ex />
                <small>{i === 1 ? '사진 2장' : i === 0 ? '메모 있음' : '메모 없음'}</small>
              </span>
              <span className="wf-tg on" style={{ width: 26, height: 26, borderRadius: 5 }} aria-hidden>{i < 2 ? '✓' : ''}</span>
            </div>
          ))}
          <div className="wf-row" style={{ marginTop: 10 }}>
            <Btn grow>메모 · 사진 넣기</Btn>
            <Btn grow strong>나란히 비교</Btn>
          </div>
        </>
      ) : (
        <>
          <Reg>
            <div className="mv-cmp">
              <div className="h" />
              <div className="h">후보 1</div>
              <div className="h">후보 2</div>
              <div className="h">후보 3</div>
              <div className="l">보증금</div><div>입력값</div><div>입력값</div><div>입력값</div>
              <div className="l">월세</div><div>입력값</div><div>입력값</div><div>입력값</div>
              <div className="l">실거래 대비</div><div>자리</div><div>자리</div><div>자리</div>
              <div className="l">메모</div><div>있음</div><div>없음</div><div>있음</div>
            </div>
            <Cap>값 칸은 가격 확인 결과가 들어오는 자리</Cap>
          </Reg>
          <div className="wf-row">
            <Btn grow>한 곳 정하기</Btn>
            <Btn grow strong>이 집으로 계약</Btn>
          </div>
          <Cap>누르면 우리 집에 주소가 채워짐</Cap>
        </>
      )}
    </>
  )
}

function Ct() {
  const items = ['등기부 확인', '특약 확인', '보증보험 가입 가능 확인']
  return (
    <>
      <Head title="계약 확인" left={<Btn small>&lsaquo; 후보</Btn>} right={<Btn small>크게 보기</Btn>} />
      <Reg>
        <Cap>현장에서 하나씩 체크 · 켜면 글자가 커짐</Cap>
      </Reg>
      {items.map((t, i) => (
        <div key={t} className={`mv-chk big${i === 0 ? ' done' : ''}`}>
          <span className="bx">{i === 0 ? '✓' : ''}</span>
          <span>{t}</span>
        </div>
      ))}
      <div style={{ marginTop: 10 }}>
        <Btn strong>다음: 이사 할 일</Btn>
      </div>
    </>
  )
}

function Td() {
  const rows: { t: string; d: string; done?: boolean }[] = [
    { t: '전입신고', d: 'D-7', done: true },
    { t: '잔금 치르기', d: 'D-3' },
    { t: '관리비 정산', d: 'D-day' },
  ]
  return (
    <>
      <Head title="이사" />
      <Seg on="이사 할 일" />
      <Reg>
        <Line a={<b>이사 D-7 <Ex /></b>} b="이사일 기준" />
        <Cap>알림은 메인 이사 블록 표시만</Cap>
      </Reg>
      {rows.map((r) => (
        <div key={r.t} className={`mv-chk${r.done ? ' done' : ''}`}>
          <span className="bx">{r.done ? '✓' : ''}</span>
          <span style={{ flex: 1 }}>{r.t} <Ex /></span>
          <span className="wf-r">{r.d}</span>
        </div>
      ))}
      <Cap>누르면 처리 표시 · 다시 누르면 되돌림</Cap>
    </>
  )
}

function Page({ state }: { state: string }) {
  const item = MV_STATES.find((s) => s.key === state) ?? MV_STATES[0]!
  let body: ReactNode
  if (state in STEP_OF) body = <Now state={state} />
  else if (state.startsWith('pr-')) body = <Pr state={state} />
  else if (state.startsWith('cd-')) body = <Cd state={state} />
  else if (state === 'ct-check') body = <Ct />
  else body = <Td />
  return (
    <Wire code="MV 이사" id="mv" state={state} label={item.label} tabs={TAB_ALL} on="이사">
      {body}
    </Wire>
  )
}

export const screen: WireScreen = { id: 'mv', title: 'MV 이사', states: MV_STATES, Page }
