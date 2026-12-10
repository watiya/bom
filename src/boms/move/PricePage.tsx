// MV-PR: 가격 확인. 건물과 가격을 넣으면 같은 건물 실거래 안에서 내 가격 위치를 보여 줌
import { useState } from 'react'
import { BomFrame } from '../shared'
import { navigate } from '../../router'
import { Act, Btn, Callout, Empty, Field, Hero, Opts, Search, Src } from '../../ui'
import { todayStr } from '../../lib/services'
import { MoveTabs } from './MoveTabs'
import { lookupPrice } from './adapter'
import { addCandidate, CAND_MAX, type Candidate } from './candidates'
import { barPos, compareBuilding, mineOf, priceOf, signed, type Mine } from './price'
import { DEAL_LABEL, DEAL_ORDER, TYPE_LABEL, TYPE_ORDER, won, type Deal, type TypeKey } from './rent'
import { loadCandidates, loadDraft, newId, saveCandidates, saveDraft, type PriceDraft } from './store'

const toNum = (v: string) => {
  const n = Number(v.replace(/,/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

const ym = (v: string) => `${v.slice(0, 4)}.${v.slice(4, 6)}`

export default function PricePage() {
  const [d, setD] = useState<PriceDraft>(loadDraft)
  const [shown, setShown] = useState(false)
  const [err, setErr] = useState('')
  const set = (p: Partial<PriceDraft>) => {
    const next = { ...d, ...p }
    setD(next)
    saveDraft(next)
    setShown(false)
  }
  const wolse = d.deal === 'wolse'
  const mine: Mine = { deal: d.deal, dep: toNum(d.dep), rent: wolse ? toNum(d.rent) : 0, area: toNum(d.area) }
  const ready = d.place.trim() !== '' && mineOf(mine) > 0
  const data = shown ? lookupPrice({ place: d.place.trim(), deal: d.deal, type: d.type, area: mine.area }) : null
  const cmp = compareBuilding(data?.building ?? [], mine)

  const add = () => {
    const c: Candidate = {
      id: newId(),
      name: d.place.trim(),
      deal: d.deal,
      type: d.type,
      dep: mine.dep,
      rent: mine.rent,
      area: mine.area,
      floor: '',
      vs: cmp.vsMed,
      memo: '',
      photos: [],
      addedAt: todayStr(),
      past: false,
    }
    const next = addCandidate(loadCandidates(), c)
    if (!next) return setErr(`후보는 ${CAND_MAX}곳까지`)
    saveCandidates(next)
    navigate('/move/candidates')
  }

  return (
    <BomFrame bom="move" title="이사">
      <MoveTabs on="가격 확인" />
      {!shown ? (
        <>
          <h1>
            <span>집 보러 가기 전,</span>같은 건물 실거래 확인
          </h1>
          <Search placeholder="건물 검색 (예: 건물 이름 · 번지)" value={d.place} onChange={(v) => set({ place: v })} />
          <Field label="거래 유형">
            <Opts items={DEAL_ORDER.map((id) => ({ id, label: DEAL_LABEL[id] }))} on={d.deal} onPick={(id) => id && set({ deal: id as Deal })} />
          </Field>
          <Field label="건물 유형">
            <Opts items={TYPE_ORDER.map((id) => ({ id, label: TYPE_LABEL[id] }))} on={d.type} onPick={(id) => id && set({ type: id as TypeKey })} />
          </Field>
          <Field label="보증금">
            <div className="num">
              <input className="inp val" inputMode="numeric" aria-label="보증금 만원" value={d.dep} onChange={(e) => set({ dep: e.target.value })} />
              <span className="u">만원</span>
            </div>
          </Field>
          {wolse && (
            <Field label="월세">
              <div className="num">
                <input className="inp val" inputMode="numeric" aria-label="월세 만원" value={d.rent} onChange={(e) => set({ rent: e.target.value })} />
                <span className="u">만원</span>
              </div>
            </Field>
          )}
          <Field label="전용 면적">
            <div className="num">
              <input className="inp val" inputMode="decimal" aria-label="전용 면적 제곱미터" value={d.area} onChange={(e) => set({ area: e.target.value })} />
              <span className="u">㎡</span>
            </div>
          </Field>
          <div style={{ marginTop: 16 }}>
            <Btn kind="pri" block dis={!ready} onClick={() => setShown(true)}>가격 확인</Btn>
          </div>
        </>
      ) : (
        <>
          <Hero
            kicker={`${d.place.trim()} · ${DEAL_LABEL[d.deal]}`}
            title="같은 건물 실거래와 비교"
            sub={`내 가격 ${wolse ? `${won(mine.dep)} / 월 ${Math.round(mine.rent)}만` : won(mine.dep)}`}
            action={<Btn onClick={add}>후보에 담기</Btn>}
          />
          {err && <p className="err">{err}</p>}
          {data == null ? (
            <>
              <div style={{ marginTop: 14 }}>
                <Empty line title="실거래 자료 준비 중" sub="자료가 연결되면 같은 건물 거래와 내 가격 위치를 보여 줌" />
              </div>
              <Src>국토교통부 실거래 자료 · 연결 전</Src>
            </>
          ) : !cmp.enough || cmp.lo == null || cmp.hi == null || cmp.med == null ? (
            <>
              <div style={{ marginTop: 14 }}>
                <Empty line title="비교할 거래가 적음" sub={`같은 건물 거래 ${cmp.n}건 · 5건부터 위치를 보여 줌`} />
              </div>
              <Src>국토교통부 실거래 자료 · 기준일 {data.asOf}</Src>
            </>
          ) : (
            <>
              <div className="sec"><h2>가격 위치</h2></div>
              <Callout>
                <div className="bar">
                  <div className="rng" style={{ left: `${barPos(cmp.lo, cmp.hi, mineOf(mine)).rng[0]}%`, width: `${barPos(cmp.lo, cmp.hi, mineOf(mine)).rng[1]}%` }} />
                  <div className="me" style={{ left: `${barPos(cmp.lo, cmp.hi, mineOf(mine)).me}%` }} />
                </div>
                <div className="bar-l">
                  <span>{won(cmp.lo)}</span>
                  <span>{won(cmp.hi)}</span>
                </div>
                <p className="note">더 싼 거래 {cmp.lower}건 · 같은 값 {cmp.equal}건 · 더 비싼 거래 {cmp.higher}건</p>
              </Callout>
              <div className="sec"><h2>비교 기준</h2></div>
              <div className="card" style={{ display: 'block', padding: 0 }}>
                <div className="kv"><span>같은 건물 중앙값</span><b>{won(cmp.med)} ({cmp.vsMed != null ? signed(cmp.vsMed) : ''})</b></div>
                <div className="kv"><span>같은 동네 중앙값</span><b>{data.town.med != null ? `${won(data.town.med)} · ${data.town.n}건` : '자료 없음'}</b></div>
              </div>
              <Src>국토교통부 실거래 자료 · 기준일 {data.asOf} · 최근 3개월 {data.town.n}건</Src>
              <div className="sec"><h2>같은 건물 실거래</h2></div>
              <div className="tl">
                {cmp.rows.slice(0, 8).map((r, i) => (
                  <div key={i} className="tr">
                    <div className="tx">
                      <div className="t1">{won(priceOf(r, d.deal))}</div>
                      <div className="t2">{ym(r.ym)} · {Math.round(r.area)}㎡{r.floor != null ? ` · ${r.floor}층` : ''}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          <div style={{ marginTop: 14 }}>
            <Act q onClick={() => setShown(false)}>조건 바꾸기</Act>
          </div>
        </>
      )}
    </BomFrame>
  )
}
