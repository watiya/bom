// FX-CARD 증상 카드 (위험 상태 포함) + FX-PAY 누가 내나(카드 안 칸). 시안 fix/FX-CARD.html · FX-PAY.html
import { useState, type ReactNode } from 'react'
import { Link, navigate } from '../../router'
import { BomFrame } from '../shared'
import { Act, Btn, Callout, Empty, Opts, Src } from '../../ui'
import { CONTRACT_LABEL, CONTRACT_ORDER, showsLease, type Contract, type HomeData } from '../../lib/home'
import { setHome, useHome } from '../../lib/store'
import { symptoms, type Symptom } from './data'
import { EQUIPMENT_HINT, GROUP_LABEL, payMode, priceText, signalOf, smsHref, startsInDanger, telHref, vendorSearchHref } from './logic'
import { Spacer, Steps, artSrc } from './parts'

const contractItems = CONTRACT_ORDER.map((id) => ({ id, label: CONTRACT_LABEL[id] }))

/** 번호가 있으면 「전화」 단추, 없으면 우리 집으로 가는 「넣기」 단추 */
function CallAct({ phone, noLabel }: { phone: string; noLabel: string }) {
  const href = telHref(phone)
  return href ? (
    <a className="act fill" href={href}>
      전화
    </a>
  ) : (
    <Act fill onClick={() => navigate('/home')}>
      {noLabel}
    </Act>
  )
}

function Intro({ s }: { s: Symptom }) {
  return (
    <>
      <div className="card">
        <div className="art img">
          <img src={artSrc(s.id)} alt="" />
        </div>
        <div className="tx">
          <div className="t1">{s.summary}</div>
        </div>
      </div>
      <Spacer />
    </>
  )
}

/** 위험 상태: 전화 안내만 (관리실 · 119 · 집주인) */
function Danger({ s, home, onSafe }: { s: Symptom; home: HomeData; onSafe: () => void }) {
  const call = (label: string, phone: string, noLabel: string) => {
    const href = telHref(phone)
    return href ? (
      <a className="btn" href={href}>
        {label} <small>{phone}</small>
      </a>
    ) : (
      <button type="button" className="btn" onClick={() => navigate('/home')}>
        {label} <small>{noLabel}</small>
      </button>
    )
  }
  return (
    <>
      <div className="hero dk" role="alert">
        <span className="k">이럴 땐 바로 전화</span>
        <div className="t">{signalOf(s)}</div>
        <div className="calls">
          {call('관리실', home.mgmt, '번호 넣기')}
          <a className="btn" href="tel:119">
            119 화재·구조 <small>전화</small>
          </a>
          {showsLease(home) && call('집주인', home.landlord, '번호 넣기')}
        </div>
      </div>
      <Spacer />
      <Btn kind="line" block onClick={onSafe}>
        위험 아님, 일반 안내로
      </Btn>
      <Src>위험 해소 전까지 아래 안내는 숨김</Src>
    </>
  )
}

function Section({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <div id={id}>
      <div className="sec">
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  )
}

/** FX-PAY 누가 내나. 계약 유형은 우리 집에 저장 (결정 3 · 32) */
function Pay({ s, home }: { s: Symptom; home: HomeData }) {
  const [skipped, setSkipped] = useState(false)
  const [changing, setChanging] = useState(false)
  const mode = changing ? 'ask' : payMode(home.contract, skipped)
  if (mode === 'own') return null
  const choose = (c: Contract | null) => {
    if (!c) return
    setHome({ ...home, contract: c })
    setChanging(false)
  }
  if (mode === 'ask')
    return (
      <Section title="누가 내나" id="pay">
        <Callout>
          <b>계약 유형 고르기</b>
          <br />
          유형에 맞춰 부담 기준을 보여 줌
        </Callout>
        <Spacer />
        <Opts items={contractItems} on={changing ? home.contract : null} onPick={choose} />
        <Spacer />
        <Btn block onClick={() => (setSkipped(true), setChanging(false))}>
          건너뛰기
        </Btn>
        <Src>고른 유형은 우리 집에 저장</Src>
      </Section>
    )
  return (
    <Section title="누가 내나" id="pay">
      <div className="tl">
        <div className="tr">
          <div className="tx">
            <div className="t1">계약 유형</div>
            <div className="t2">{home.contract ? '우리 집에 저장된 값' : '고르지 않음'}</div>
          </div>
          {home.contract && <span className="tag pt">{CONTRACT_LABEL[home.contract]}</span>}
          <Act q onClick={() => setChanging(true)}>
            {home.contract ? '유형 바꾸기' : '유형 고르기'}
          </Act>
        </div>
      </div>
      <Spacer />
      <Callout>
        <b>일반 기준</b>
        <br />
        {s.payer.rule}
      </Callout>
      <Spacer />
      <div className="tl wrap">
        <div className="lr">
          <div className="tx">
            <div className="t1">세입자 부담이 흔한 경우</div>
            <div className="t2">{s.payer.tenant}</div>
          </div>
        </div>
        <div className="lr">
          <div className="tx">
            <div className="t1">집주인 부담이 흔한 경우</div>
            <div className="t2">{s.payer.landlord}</div>
          </div>
        </div>
      </div>
      <div className="sub-k">집주인 문자 초안</div>
      <div className="quote">{s.payer.message}</div>
      <Spacer />
      <a className="btn pri block" href={smsHref(home.landlord, s.payer.message)}>
        문자 보내기
      </a>
    </Section>
  )
}

function CardBody({ s }: { s: Symptom }) {
  const home = useHome()
  const [danger, setDanger] = useState(startsInDanger(s))
  const [stopped, setStopped] = useState(false)
  return (
    <BomFrame bom="fix" back="뒤로" title={s.title} right={<span className="tag">{GROUP_LABEL[s.group]}</span>}>
      <Intro s={s} />
      {danger ? (
        <Danger s={s} home={home} onSafe={() => setDanger(false)} />
      ) : (
        <>
          <div className="tl">
            <div className="tr">
              <i className="dot warn" />
              <div className="tx">
                <div className="t1">위험 신호</div>
                <div className="t2">{signalOf(s)}</div>
              </div>
              <Act onClick={() => setDanger(true)}>해당함</Act>
            </div>
          </div>
          <Section title="지금 할 일">
            <div className="tl stp">
              <Steps steps={s.now} />
              <Link to="/fix/equipment" className="tr nav" >
                <div className="tx">
                  <div className="t1" style={{ fontWeight: 600 }}>
                    우리 집 설비 보기
                  </div>
                  <div className="t2">{EQUIPMENT_HINT[s.group]}</div>
                </div>
                <span className="go">›</span>
              </Link>
            </div>
          </Section>
          <Section title="직접 해 보기">
            <div className="tl stp">
              {s.diy.tools.length > 0 && (
                <div className="prep">
                  <div className="t2">준비물</div>
                  <div className="tags">
                    {s.diy.tools.map((t) => (
                      <span className="tag" key={t.name}>
                        {t.name}
                        {t.price ? ` ${t.price}` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <Steps steps={s.diy.steps} />
            </div>
          </Section>
          <Section title="멈출 때">
            <p className="note" style={{ marginTop: -4 }}>
              해당하면 아래 부를 사람으로
            </p>
            <div className="tl wrap">
              <div className="tr btn-row" role="checkbox" aria-checked={stopped} tabIndex={0} onClick={() => setStopped(!stopped)} onKeyDown={(e) => e.key === ' ' && setStopped(!stopped)}>
                <span className={`ck${stopped ? ' on' : ''}`} />
                <div className="tx">
                  <div className="t1">{s.diy.stopIf}</div>
                </div>
              </div>
            </div>
          </Section>
          <Section title="부를 사람 · 시세" id="call">
            <div className="tl">
              <div className="tr">
                <div className="tx">
                  <div className="t1">관리실</div>
                  <div className="t2">{home.mgmt || '번호 없음'}</div>
                </div>
                <CallAct phone={home.mgmt} noLabel="관리실 번호 넣기" />
              </div>
              {showsLease(home) && (
                <div className="tr">
                  <div className="tx">
                    <div className="t1">집주인</div>
                    <div className="t2">{home.landlord || '번호 없음'}</div>
                  </div>
                  <CallAct phone={home.landlord} noLabel="번호 넣기" />
                </div>
              )}
              <a className="tr nav" href={vendorSearchHref(s.pro.trade)} target="_blank" rel="noreferrer">
                <div className="tx">
                  <div className="t1">{s.pro.trade}</div>
                  <div className="t2">업체 찾기</div>
                </div>
                <span className="go">›</span>
              </a>
            </div>
            <div className="sub-k">시세 범위</div>
            <div className="tl wrap">
              {s.pro.prices.map((p) => (
                <div className="lr" key={p.label}>
                  <div className="tx">
                    <div className="t1">{p.label}</div>
                  </div>
                  <span className="v">{priceText(p)}</span>
                </div>
              ))}
            </div>
            <Src>업체마다 폭이 큼. 범위로만 참고</Src>
          </Section>
          <Pay s={s} home={home} />
          <Spacer />
          <Btn kind="line" block to={`/fix/log?new=${encodeURIComponent(s.id)}`}>
            고친 기록에 남기기
          </Btn>
          <div className="sub-k">출처 · 기준일</div>
          {s.sources.map((x) => (
            <p className="src" key={x.url + x.label}>
              <a href={x.url} target="_blank" rel="noreferrer">
                {x.label}
              </a>{' '}
              · 확인 {x.checkedAt}
            </p>
          ))}
        </>
      )}
    </BomFrame>
  )
}

export function Card({ params }: { params: Record<string, string> }) {
  const s = symptoms.find((x) => x.id === params.symptom)
  if (!s)
    return (
      <BomFrame bom="fix" back="뒤로" title="증상 카드">
        <Empty title="없는 증상 카드" action={<Btn sm to="/fix">증상 고르기</Btn>} />
      </BomFrame>
    )
  return <CardBody key={s.id} s={s} />
}
