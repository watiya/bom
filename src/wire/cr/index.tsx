import type { ReactNode } from 'react'
import type { WireScreen } from '../registry'
import { Ex, Head, Page, Phone, Seg } from './Parts'
import './cr.css'

export const CR_STATES = [
  { key: 'up', label: 'CR-UP 이번 주 · 이번 달 · 나중 묶음, 다른 봄에서 온 줄 섞임' },
  { key: 'up-done', label: 'CR-UP 처리된 줄(흐림 · 취소선)' },
  { key: 'up-nohome', label: 'CR-UP 우리 집 빔: 안내 · 우리 집 넣기' },
  { key: 'add', label: 'CR-ADD 종류, 주기, 알림 시점' },
  { key: 'chk', label: 'CR-CHK 계절 점검 기본 목록, 켜고 끄기' },
  { key: 'ct-nohome', label: 'CR-CT 만기일 없음' },
  { key: 'ct', label: 'CR-CT 갱신 알림' },
  { key: 'ct-near', label: 'CR-CT 만기 가까움: 이사 봄 다시 켜기 제안' },
]

const SEG = ['다가오는 일', '점검 목록', '계약']

function Item({ t, kind, from, when, done }: { t: string; kind: string; from: string; when: string; done?: boolean }) {
  return (
    <div className={`cr-it${done ? ' done' : ''}`}>
      <span className="cr-ck" aria-label={done ? '처리됨' : '처리 전'}>
        {done ? '✓' : ''}
      </span>
      <div className="cr-mid">
        <b>{t}</b>
        <div className="cr-tags">
          <span className="cr-tag k">{kind}</span>
          <span className="cr-tag">{from}</span>
        </div>
      </div>
      <div className="cr-when">
        {when}
        <Ex />
      </div>
    </div>
  )
}

function Group({ title, n, children }: { title: string; n: number; children: ReactNode }) {
  return (
    <section className="cr-reg">
      <div className="cr-gh">
        <span>{title}</span>
        <small>{n}건</small>
      </div>
      {children}
    </section>
  )
}

function CrHead() {
  return <Head title="관리" right={<span className="cr-btn sm strong">일정 추가</span>} />
}

function Up({ done }: { done?: boolean }) {
  return (
    <Phone tab="관리" cut="bottom">
      <CrHead />
      <Seg items={SEG} on="다가오는 일" />
      <Group title="이번 주" n={4}>
        <Item t="화장실 배관 재점검" kind="점검" from="고장에서" when="내일" />
        <Item t="휴지 다시 살 때" kind="소모품" from="장보기에서" when="3일 뒤" />
        <Item t="관리비 납부" kind="납부" from="관리" when="5일 뒤" />
        <Item t="가스 점검 확인" kind="점검" from="관리" when={done ? '방금 처리' : '어제 처리'} done />
      </Group>
      <Group title="이번 달" n={2}>
        <Item t="보일러 점검 (겨울 전)" kind="점검" from="점검 목록" when="다음 주" />
        <Item t="세제 다시 살 때" kind="소모품" from="장보기에서" when="3주 뒤" />
      </Group>
      <Group title="나중" n={2}>
        <Item t="에어컨 필터 점검" kind="점검" from="점검 목록" when="다음 분기" />
        <Item t="계약 만기 알림 (6개월 전)" kind="만기" from="계약" when="D-200" />
      </Group>
    </Phone>
  )
}

function NoHome() {
  return (
    <Phone tab="관리">
      <CrHead />
      <Seg items={SEG} on="다가오는 일" />
      <section className="cr-reg">
        <div className="cr-empty">
          <span className="cr-thumb" style={{ width: 56, height: 56 }} />
          <b>우리 집 넣으면 만기 · 점검 일정이 생김</b>
          <span className="cr-cap" style={{ margin: 0 }}>주소와 계약 유형, 만기일만 있으면 됨</span>
          <span className="cr-btn strong">우리 집 넣기</span>
        </div>
        <p className="cr-cap">「일정 추가」로 직접 넣은 일은 우리 집 없이도 목록에 쌓임</p>
      </section>
      <section className="cr-reg soft">
        <p className="cr-lbl">우리 집 없이도 보이는 것</p>
        <Item t="휴지 다시 살 때" kind="소모품" from="장보기에서" when="3일 뒤" />
        <p className="cr-cap">다른 봄에서 온 일은 우리 집과 무관하게 표시. 없으면 이 칸 자체가 없음</p>
      </section>
    </Phone>
  )
}

function Chips({ items, on }: { items: string[]; on: string }) {
  return (
    <div className="cr-row">
      {items.map((t) => (
        <span key={t} className={`cr-chip${t === on ? ' on' : ''}`}>
          {t}
        </span>
      ))}
    </div>
  )
}

function Add() {
  return (
    <Phone tab="관리">
      <Head back title="일정 추가" />
      <section className="cr-reg">
        <p className="cr-h">
          <span className="cr-step">1</span>종류
        </p>
        <Chips items={['점검', '납부', '만기', '직접 입력']} on="점검" />
      </section>
      <section className="cr-reg">
        <p className="cr-h">
          <span className="cr-step">2</span>주기
          <Ex />
        </p>
        <Chips items={['한 번', '매달', '3개월', '6개월', '매년']} on="6개월" />
      </section>
      <section className="cr-reg">
        <p className="cr-h">
          <span className="cr-step">3</span>알림 시점
          <Ex />
        </p>
        <Chips items={['당일', '1일 전', '3일 전', '1주 전']} on="3일 전" />
        <p className="cr-cap">알림은 메인 표시만, 실제 푸시는 나중</p>
      </section>
      <section className="cr-reg">
        <p className="cr-lbl">제목 · 날짜</p>
        <div className="cr-field" style={{ marginBottom: 6 }}>
          <span>제목 입력</span>
        </div>
        <div className="cr-field">
          <span>날짜 고르기</span>
          <span aria-hidden>&rsaquo;</span>
        </div>
      </section>
      <span className="cr-btn strong wide">저장</span>
    </Phone>
  )
}

function Chk() {
  const rows: [string, string, boolean][] = [
    ['보일러 점검', '겨울 전', true],
    ['에어컨 필터 점검', '여름 전', true],
    ['동파 대비', '겨울 전', false],
  ]
  return (
    <Phone tab="관리">
      <CrHead />
      <Seg items={SEG} on="점검 목록" />
      <section className="cr-reg">
        <p className="cr-lbl">계절 점검 기본 목록</p>
        {rows.map(([n, when, on]) => (
          <div key={n} className="cr-it">
            <div className="cr-mid">
              <b>{n}</b>
              <div className="cr-tags">
                <span className="cr-tag k">{when}</span>
              </div>
            </div>
            <span className={`cr-toggle${on ? ' on' : ''}`} role="switch" aria-checked={on} aria-label={n} />
          </div>
        ))}
        <p className="cr-cap">켠 점검은 때가 되면 「다가오는 일」에 생김</p>
      </section>
      <span className="cr-btn wide">점검 직접 추가</span>
    </Phone>
  )
}

function Ct({ mode }: { mode: 'nohome' | 'set' | 'near' }) {
  const tabs = mode === 'near' ? ['메인', '고장', '장보기', '관리'] : undefined
  return (
    <Phone tab="관리" tabs={tabs}>
      <CrHead />
      <Seg items={SEG} on="계약" />
      {mode === 'nohome' ? (
        <section className="cr-reg soft">
          <div className="cr-empty">
            <b>만기일 없음</b>
            <span className="cr-cap" style={{ margin: 0 }}>우리 집에 계약 유형과 만기일이 있으면 갱신 알림이 생김</span>
            <span className="cr-btn strong">우리 집 넣기</span>
          </div>
        </section>
      ) : (
        <>
          <section className="cr-reg">
            <p className="cr-lbl">우리 집 계약</p>
            <div className="cr-line">
              <span>계약 유형</span>
              <b>
                월세<Ex />
              </b>
            </div>
            <div className="cr-line">
              <span>만기일</span>
              <b>
                {mode === 'near' ? '만기일 자리 (D-n)' : '만기일 자리'}
                <Ex />
              </b>
            </div>
          </section>
          <section className="cr-reg">
            <p className="cr-h">갱신 알림</p>
            <p className="cr-cap" style={{ margin: 0 }}>만기 6~2개월 전</p>
            <div className="cr-tl">
              <span className={mode === 'near' ? '' : 'on'}>6개월 전</span>
              <span>4개월 전</span>
              <span className={mode === 'near' ? 'on' : ''}>2개월 전</span>
            </div>
          </section>
          {mode === 'near' && (
            <section className="cr-reg">
              <p className="cr-h">갱신 · 이사 고민이면</p>
              <div className="cr-line">
                <span>이사 봄 다시 켜기</span>
                <span className="cr-row">
                  <span className="cr-btn sm strong">켜기</span>
                  <span className="cr-btn sm">그대로</span>
                </span>
              </div>
              <p className="cr-cap">켜면 이사 탭이 돌아옴</p>
            </section>
          )}
        </>
      )}
    </Phone>
  )
}

function Page_({ state }: { state: string }) {
  let body
  switch (state) {
    case 'up-done':
      body = <Up done />
      break
    case 'up-nohome':
      body = <NoHome />
      break
    case 'add':
      body = <Add />
      break
    case 'chk':
      body = <Chk />
      break
    case 'ct-nohome':
      body = <Ct mode="nohome" />
      break
    case 'ct':
      body = <Ct mode="set" />
      break
    case 'ct-near':
      body = <Ct mode="near" />
      break
    default:
      body = <Up />
  }
  return <Page>{body}</Page>
}

export const screen: WireScreen = { id: 'cr', title: '관리', states: CR_STATES, Page: Page_ }
