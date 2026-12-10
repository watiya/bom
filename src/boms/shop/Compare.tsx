// SP-CMP 장보기 · 비교 (첫 칸). sp-cmp · sp-cmp-none · sp-cmp-added 상태와 SH-CYC 시트
import { useState } from 'react'
import { BomFrame } from '../shared'
import { Btn, Card, Empty, Icon, Pills, Search, Src } from '../../ui'
import { todayStr } from '../../lib/services'
import { categories, groups } from './catalog'
import { useList, useManual } from './data'
import { fetchOffers } from './source'
import { searchCatalog } from './search'
import { toOffer } from './manual'
import { baseLabel, formula, rankOffers, type Category, type Mall, type RankedOffer } from './unitPrice'
import { CycleSheet } from './CycleSheet'
import { AddSheet } from './AddSheet'
import { TabSwitch } from './TabSwitch'
import './shop.css'

const MALL: Record<Mall, string> = { coupang: '쿠팡', naver: '네이버', '11st': '11번가', other: '기타' }
const mallOf = (o: RankedOffer) => (o.manual && !o.link ? '직접 추가' : MALL[o.mall])
const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`
const qty = (o: RankedOffer) => `${o.totalAmount.toLocaleString('ko-KR')}${o.unit}`

function initialCat(): string | null {
  const c = new URLSearchParams(window.location.search).get('c')
  return c && categories.some((x) => x.id === c) ? c : null
}

function Basis({ o }: { o: RankedOffer }) {
  return (
    <>
      <div><span>상품 가격</span>{won(o.price)}</div>
      <div><span>배송비</span>{o.shipping === 0 ? '무료' : won(o.shipping)}</div>
      <div><span>총액</span>{won(o.totalPrice)}</div>
      <div><span>총 수량</span>{qty(o)}</div>
    </>
  )
}

export default function Compare() {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('전체')
  const [catId, setCatId] = useState<string | null>(initialCat)
  const [open, setOpen] = useState<string | null>(null)
  const [cycle, setCycle] = useState(false)
  const [add, setAdd] = useState(false)
  const list = useList()
  const manual = useManual()

  const hit = q.trim() ? searchCatalog(q) : null
  const cat: Category | null = catId ? (categories.find((c) => c.id === catId) ?? null) : hit && !hit.choices ? hit.category : null
  const none = !!q.trim() && !hit

  const src = cat ? fetchOffers(cat) : null
  const mine = cat ? manual.filter((m) => m.categoryId === cat.id) : []
  const ranked = cat ? rankOffers([...(src?.offers ?? []), ...mine.map((m) => toOffer(m, cat.unit))], cat, true) : []
  const added = !!cat && list.some((x) => x.categoryId === cat.id)
  const best = ranked[0]
  const newest = mine.map((m) => m.addedAt).filter(Boolean).sort().pop()

  const reset = (g: string) => {
    setGroup(g)
    setCatId(null)
    setQ('')
  }

  const shown = group === '전체' ? categories : categories.filter((c) => groups.find((g) => g.id === c.group)?.name === group)

  const goto = (url: string) => window.open(url, '_blank', 'noopener,noreferrer')

  return (
    <BomFrame bom="shop">
      <TabSwitch on="비교" />
      <Search placeholder={none ? '검색어' : '생필품 검색 (예: 휴지, 세제)'} value={q} onChange={(v) => { setQ(v); setCatId(null) }} />
      <Pills items={['전체', ...groups.map((g) => g.name)]} on={group} onPick={reset} />

      {none && (
        <>
          <Empty title="검색 결과 없음" sub="다른 이름으로 검색하거나 분류에서 찾기" action={<Btn kind="pri" onClick={() => reset('전체')}>분류 보기</Btn>} />
          <div className="sec"><h2>분류</h2></div>
          {groups.map((g) => (
            <Card key={g.id} title={g.name} sub={`품목 ${categories.filter((c) => c.group === g.id).length}개`} onClick={() => reset(g.name)} />
          ))}
        </>
      )}

      {!none && !cat && hit?.choices && (
        <>
          <div className="sec"><h2>품목 고르기</h2></div>
          {hit.choices.map((c) => (
            <Card key={c.id} title={c.name} sub={`${baseLabel(c)} 단위 가격`} onClick={() => setCatId(c.id)} />
          ))}
        </>
      )}

      {!none && !cat && !hit?.choices && (
        <>
          <div className="sec"><h2>{group === '전체' ? '품목' : group}</h2></div>
          {shown.map((c) => (
            <Card key={c.id} title={c.name} sub={`${baseLabel(c)} 단위 가격`} onClick={() => setCatId(c.id)} />
          ))}
        </>
      )}

      {cat && (
        <>
          <div className="hint">
            <span>단위 가격 낮은 순, 배송비 포함</span>
            <b>{ranked.length}개</b>
          </div>
          {!best && (
            <Empty
              line
              title="가격 자료 준비 중"
              sub={`${cat.name}의 쇼핑몰 가격은 아직 연결 전. 본 상품은 직접 넣어 비교`}
              action={<Btn kind="pri" onClick={() => setAdd(true)}>상품 직접 넣기</Btn>}
            />
          )}
          {best && (
            <div className="hero">
              <div className="hh">
                <span className="rk">최저 단가 · 1위</span>
                <span className="k">{mallOf(best)}</span>
              </div>
              <div className="t">{best.title}</div>
              <div className="u">
                {baseLabel(cat)} <b>{won(best.unitPrice)}</b>
              </div>
              <div className="basis">
                <Basis o={best} />
                <em className="ts">{best.manual ? `가격 입력 ${newest ?? todayStr()}` : `가격 갱신 ${src?.updatedAt ?? ''}`}</em>
              </div>
              <div className="acts">
                <button type="button" className={`btn${added ? ' got' : ''}`} onClick={() => setCycle(true)}>
                  {added && <Icon name="check" />}
                  {added ? '담김' : '내 목록에 담기'}
                </button>
                {best.link && (
                  <button type="button" className="btn ghost" onClick={() => goto(best.link!)}>
                    쇼핑몰로 이동 ↗
                  </button>
                )}
              </div>
            </div>
          )}
          {ranked.length > 1 && <div style={{ height: 10 }} />}
          {ranked.slice(1).map((o, i) => (
            <div className="rw" key={o.id}>
              <div className="top">
                <span className="no">{i + 2}</span>
                <div className="tx">
                  <div className="t1">{o.title}</div>
                  <div className="t2">
                    {mallOf(o)} · 총 {qty(o)}
                  </div>
                </div>
                <div className="pr">
                  {baseLabel(cat)}
                  <b>{won(o.unitPrice)}</b>1위 대비 +{won(o.unitPrice - best.unitPrice)}
                </div>
              </div>
              <button type="button" className="more" onClick={() => setOpen(open === o.id ? null : o.id)}>
                계산 근거 보기
                <Icon name={open === o.id ? 'up' : 'down'} />
              </button>
              {open === o.id && (
                <div className="calc">
                  <Basis o={o} />
                  <div>
                    <span>단위 가격</span>
                    {formula(o, cat.baseAmount, true)}
                  </div>
                </div>
              )}
              <div className="bt">
                {o.link && (
                  <button type="button" className="act" onClick={() => goto(o.link!)}>
                    쇼핑몰로 이동 ↗
                  </button>
                )}
                <button type="button" className={`act${added ? ' on' : ''}`} onClick={() => setCycle(true)}>
                  {added ? (
                    <>
                      <Icon name="check" />담김
                    </>
                  ) : (
                    '내 목록에 담기'
                  )}
                </button>
              </div>
            </div>
          ))}
          {best && (
            <>
              <div style={{ height: 6 }} />
              <button type="button" className="act" onClick={() => setAdd(true)} style={{ marginTop: 10 }}>
                상품 직접 넣기
              </button>
              <Src>
                {best.manual ? `가격 출처 · 직접 입력 · 기준일 ${newest ?? todayStr()} · 쇼핑몰 표시 가격` : `가격 출처 · 기준일 ${src?.updatedAt.slice(0, 10) ?? ''} · 쇼핑몰 표시 가격`}
              </Src>
            </>
          )}
        </>
      )}
      {cycle && cat && <CycleSheet category={cat} onClose={() => setCycle(false)} />}
      {add && cat && (
        <AddSheet category={cat} onClose={() => setAdd(false)} />
      )}
    </BomFrame>
  )
}
