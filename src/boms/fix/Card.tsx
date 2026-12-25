// FX-CARD 증상 카드 (위험 상태 포함) + FX-PAY 누가 내나(카드 안 칸). 시안 fix/FX-CARD.html · FX-PAY.html
import { enc } from '../../lib/text'
import { useState, type ReactNode } from 'react'
import { Link, navigate } from '../../router'
import { BomFrame } from '../shared'
import { Act, Btn, Callout, Empty, Opts, Src } from '../../ui'
import { CONTRACT_LABEL, CONTRACT_ORDER, showsLease, type Contract, type HomeData } from '../../lib/home'
import { setHome, useHome, useStoreVersion } from '../../lib/store'
import { symptoms, type Symptom } from './data'
import { CONTRACT_NOTE, GROUP_LABEL, dangerCalls, payMode, priceText, signalOf, smsHref, spotFor, startsInDanger, telHref, vendorSearchHref } from './logic'
import { SPOTS, loadEquipment, spotFilled, spotSub } from './equipment'
import { Spacer, Steps, artSrc, keep, kept } from './parts'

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

/** 위험 상태: 전화 안내만 (관리실 · 자료의 긴급 번호 · 집주인). 번호가 없는 줄은 아래로 */
function Danger({ s, home, onSafe }: { s: Symptom; home: HomeData; onSafe: () => void }) {
  const rows = [
    { label: '관리실', phone: home.mgmt },
    ...dangerCalls(s).map((c) => ({ label: c.label.replace(/\(.*\)$/, ''), phone: c.tel })),
    ...(showsLease(home) ? [{ label: '집주인', phone: home.landlord }] : []),
  ]
  const ready = rows.filter((x) => telHref(x.phone))
  const missing = rows.filter((x) => !telHref(x.phone))
  return (
    <>
      <div className="hero dk" role="alert">
        <span className="k">이럴 땐 바로 전화</span>
        <div className="t">{signalOf(s)}</div>
        <div className="calls">
          {ready.map((x) => (
            <a className="btn" key={x.label} href={telHref(x.phone)}>
              {x.label} <small>{x.label.includes(x.phone) ? '전화' : x.phone}</small>
            </a>
          ))}
          {missing.map((x) => (
            <button type="button" className="btn" key={x.label} onClick={() => navigate('/home')}>
              {x.label} <small>번호 넣기</small>
            </button>
          ))}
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

/** 이 증상에서 볼 설비 한 줄. 남겨 둔 위치를 바로 보여 줌 */
function SpotRow({ s }: { s: Symptom }) {
  const id = spotFor(s)
  if (!id) return null
  const spot = loadEquipment()[id]
  const name = SPOTS.find((x) => x.id === id)!.label
  const on = spotFilled(spot)
  return (
    <Link to={`/fix/equipment?spot=${id}`} className="tr nav spot">
      <div className="tx">
        <div className="t1">우리 집 {name}</div>
        <div className={`t2${on ? ' pre' : ''}`}>{on ? spotSub(id, spot) + (spot.hasPhoto && spotSub(id, spot) !== '사진만 있음' ? ' · 사진 있음' : '') : '남겨 둔 위치 없음'}</div>
      </div>
      {on ? <span className="go">›</span> : <span className="act">넣기</span>}
    </Link>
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
  const [pickedOwn, setPickedOwn] = useState(false)
  const [copied, setCopied] = useState<'ok' | 'no' | null>(null)
  const mode = changing ? 'ask' : payMode(home.contract, skipped)
  // 자가는 칸 전체 숨김. 여기서 막 고른 때만 왜 사라졌는지 한 줄
  if (mode === 'own')
    return pickedOwn ? (
      <p className="src" role="status">
        자가로 저장해 「누가 내나」 숨김. 바꾸기는 우리 집에서
      </p>
    ) : null
  const choose = (c: Contract | null) => {
    if (c) setHome({ ...home, contract: c })
    setPickedOwn(c === 'own')
    setChanging(false)
  }
  const copy = () =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(s.payer.message))
      .then(() => setCopied('ok'))
      .catch(() => setCopied('no'))
  const note = home.contract ? CONTRACT_NOTE[home.contract] : undefined
  if (mode === 'ask')
    return (
      <Section title="누가 내나" id="pay">
        <Callout>
          <b>계약 유형 고르기</b>
          <br />
          세입자면 부담 기준과 집주인 문자 초안을 보여 줌. 자가면 이 칸을 숨김
        </Callout>
        <Spacer />
        <Opts items={contractItems} on={changing ? home.contract : null} onPick={choose} />
        <Spacer />
        <Btn block onClick={() => (changing ? setChanging(false) : setSkipped(true))}>
          {changing ? '그대로 두기' : '건너뛰기'}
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
        {note && (
          <>
            <br />
            <br />
            <b>전세권 등기를 한 집</b>
            <br />
            {note.text}
          </>
        )}
      </Callout>
      {note && (
        <p className="src">
          <a href={note.url} target="_blank" rel="noreferrer">
            {note.label}
          </a>{' '}
          · 확인 {note.checkedAt}
        </p>
      )}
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
      <div className="btnrow">
        <a className="btn pri" href={smsHref(home.landlord, s.payer.message)}>
          문자 보내기
        </a>
        <Btn onClick={copy}>{copied === 'ok' ? '복사함' : '복사'}</Btn>
      </div>
      <p className="src" role="status">
        {copied === 'no' ? '복사하지 못함. 초안을 길게 눌러 복사' : telHref(home.landlord) ? '○○호는 우리 집 호수로 고쳐 보내기' : '집주인 번호 없음. 문자 화면에서 받는 사람 고르기'}
      </p>
    </Section>
  )
}

function CardBody({ s }: { s: Symptom }) {
  const home = useHome()
  useStoreVersion()
  // 새로 열면 위험 상태로 시작, 설비를 보고 뒤로 온 때는 고른 상태 그대로
  const [danger, setDangerState] = useState(kept<boolean>('danger') ?? startsInDanger(s))
  const [stopped, setStopped] = useState(false)
  const setDanger = (v: boolean) => {
    setDangerState(v)
    keep({ danger: v })
    window.scrollTo(0, 0)
  }
  const stop = () => {
    setStopped(!stopped)
    if (!stopped) document.getElementById('call')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' })
  }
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
              <SpotRow s={s} />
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
              해당하면 누르기. 부를 사람과 시세로 이동
            </p>
            <div className="tl wrap">
              <button type="button" className="tr btn-row" role="checkbox" aria-checked={stopped} onClick={stop}>
                <span className={`ck${stopped ? ' on' : ''}`} />
                <span className="tx t1">{s.diy.stopIf}</span>
              </button>
            </div>
          </Section>
          <Section title="부를 사람 · 시세" id="call">
            <div className="tl">
              <div className="tr">
                <div className="tx">
                  <div className="t1">관리실</div>
                  <div className="t2">{telHref(home.mgmt) ? home.mgmt : '번호 없음'}</div>
                </div>
                <CallAct phone={home.mgmt} noLabel="번호 넣기" />
              </div>
              {showsLease(home) && (
                <div className="tr">
                  <div className="tx">
                    <div className="t1">집주인</div>
                    <div className="t2">{telHref(home.landlord) ? home.landlord : '번호 없음'}</div>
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
            {s.pro.ask.length > 0 && (
              <>
                <div className="sub-k">견적 받을 때 물어볼 것</div>
                <ul className="tl asks">
                  {s.pro.ask.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
          </Section>
          <Pay s={s} home={home} />
          <Spacer />
          <Btn kind="line" block to={`/fix/log?new=${enc(s.id)}`}>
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
