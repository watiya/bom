// SP-CMP 장보기 · 비교 (첫 칸). sp-cmp · sp-cmp-none · sp-cmp-added 상태와 SH-CYC 시트
import { useEffect, useRef, useState } from 'react'
import { BomFrame } from '../shared'
import { Btn, Empty, Icon, Pills, Search, Src } from '../../ui'
import { navigate } from '../../router'
import { categories, groups } from './catalog'
import { useList, useManual } from './data'
import { fetchOffers } from './source'
import { norm, searchCatalog } from './search'
import { toOffer, type ManualProduct } from './manual'
import { baseLabel, formatWon as won, formula, rankOffers, type Category, type Mall, type RankedOffer } from './unitPrice'
import { CycleSheet } from './CycleSheet'
import { AddSheet } from './AddSheet'
import { TabSwitch } from './TabSwitch'
import { Art, Tiles } from './Tiles'
import './shop.css'

const MALL: Record<Mall, string> = { coupang: '쿠팡', naver: '네이버', '11st': '11번가', other: '다른 쇼핑몰' }
const mallOf = (o: RankedOffer) => (o.manual && !o.link ? '직접 추가' : MALL[o.mall])
const qty = (o: RankedOffer) => `${o.totalAmount.toLocaleString('ko-KR')}${o.unit}`

function readCat(): string | null {
  const c = new URLSearchParams(window.location.search).get('c')
  return c && categories.some((x) => x.id === c) ? c : null
}

/** 고른 품목은 주소(?c=)에 둔다. 브라우저 뒤로 가기가 품목 목록으로 돌아오고, 새로고침해도 남는다 */
function useCatId(): string | null {
  const [id, setId] = useState(readCat)
  useEffect(() => {
    const on = () => setId(readCat())
    window.addEventListener('popstate', on)
    window.addEventListener('bom:navigate', on)
    return () => {
      window.removeEventListener('popstate', on)
      window.removeEventListener('bom:navigate', on)
    }
  }, [])
  return id
}

function Basis({ o, base }: { o: RankedOffer; base: number }) {
  return (
    <>
      <div><span>상품 가격</span>{won(o.price)}</div>
      <div><span>배송비</span>{o.shipping === 0 ? '무료' : won(o.shipping)}</div>
      <div><span>총액</span>{won(o.totalPrice)}</div>
      <div><span>총 수량</span>{qty(o)}</div>
      <div className="fx"><span>단위 가격</span>{formula(o, base, true)}</div>
    </>
  )
}

const Mall = ({ o, cls }: { o: RankedOffer; cls: string }) =>
  o.link ? (
    <a className={cls} href={o.link} target="_blank" rel="noopener noreferrer">
      쇼핑몰로 이동 ↗
    </a>
  ) : null

export default function Compare() {
  const catId = useCatId()
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState('전체')
  const [open, setOpen] = useState<string | null>(null)
  const [cycle, setCycle] = useState(false)
  const [add, setAdd] = useState<ManualProduct | true | null>(null)
  const chips = useRef<HTMLDivElement>(null)
  const list = useList()
  const manual = useManual()

  // 한글을 치는 도중 낱자만 있을 때(ㅎ)는 아직 찾지 않는다
  const asked = !catId && !!norm(q)
  const hit = asked ? searchCatalog(q) : null
  const cat: Category | null = catId ? (categories.find((c) => c.id === catId) ?? null) : hit && !hit.choices ? hit.category : null
  const none = asked && !hit

  const rank = (c: Category) => {
    const src = fetchOffers(c)
    return rankOffers([...(src?.offers ?? []), ...manual.filter((m) => m.categoryId === c.id).map((m) => toOffer(m, c.unit))], c, true)
  }
  const src = cat ? fetchOffers(cat) : null
  const ranked = cat ? rank(cat) : []
  const added = !!cat && list.some((x) => x.categoryId === cat.id)
  const best = ranked[0]
  const own = (o: RankedOffer) => manual.find((m) => `m:${m.id}` === o.id)
  const dateOf = (o: RankedOffer) => (o.manual ? own(o)?.addedAt : src?.updatedAt)

  const group = cat ? (groups.find((g) => g.id === cat.group)?.name ?? '전체') : picked
  // 고른 분류 칩이 가로로 밀려 안 보이면 보이는 자리로
  useEffect(() => {
    const on = chips.current?.querySelector<HTMLElement>('.pill.on')
    const row = on?.parentElement
    if (on && row) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2
  }, [group])

  const pickGroup = (g: string) => {
    setPicked(g)
    setQ('')
    if (catId) navigate('/shop')
  }
  const type = (v: string) => {
    setQ(v)
    if (catId) navigate('/shop', true)
  }
  const pick = (c: Category) => navigate(`/shop?c=${c.id}`)

  const tiles = (items: Category[]) => (
    <Tiles
      items={items}
      low={(c) => {
        const top = rank(c)[0]
        return top ? won(top.unitPrice) : null
      }}
      listed={(c) => list.some((x) => x.categoryId === c.id)}
      onPick={pick}
    />
  )
  const byGroup = (gs: typeof groups) =>
    gs.map((g) => (
      <section key={g.id} aria-label={g.name}>
        <div className="sec"><h2>{g.name}</h2></div>
        {tiles(categories.filter((c) => c.group === g.id))}
      </section>
    ))

  return (
    <BomFrame bom="shop" back={catId ? '뒤로' : undefined}>
      <TabSwitch on="비교" />
      <Search placeholder="생필품 검색 (예: 휴지, 세제)" value={catId ? '' : q} onChange={type} />
      <div ref={chips}>
        <Pills items={['전체', ...groups.map((g) => g.name)]} on={asked && !cat ? '' : group} onPick={pickGroup} />
      </div>

      {!none && !cat && !hit?.choices && <p className="note" style={{ margin: '10px 0 0' }}>본 값을 직접 넣으면 단위 가격으로 비교</p>}

      {none && (
        <>
          <Empty title="검색 결과 없음" sub="다른 이름으로 검색하거나 아래에서 고르기" />
          {byGroup(groups)}
        </>
      )}

      {!none && !cat && hit?.choices && (
        <>
          <div className="sec"><h2>품목 고르기</h2></div>
          {tiles(hit.choices)}
        </>
      )}

      {!none && !cat && !hit?.choices && byGroup(picked === '전체' ? groups : groups.filter((g) => g.name === picked))}

      {cat && (
        <>
          <div className="who">
            <Art id={cat.id} size={64} />
            <div>
              <h2>{cat.name}</h2>
              <p>{baseLabel(cat)} 가격 낮은 순, 배송비 포함</p>
            </div>
            {best && <b>{ranked.length}개</b>}
          </div>
          {!best && (
            <Empty
              title="넣은 상품 없음"
              sub={`쇼핑몰이나 마트에서 본 값을 넣으면 ${baseLabel(cat)} 가격으로 비교. 쇼핑몰 가격 자동 표시는 없음`}
              action={
                <div className="two">
                  <Btn kind="pri" onClick={() => setAdd(true)}>상품 직접 넣기</Btn>
                  <Btn onClick={() => setCycle(true)}>
                    {added && <Icon name="check" />}
                    {added ? '담김' : '내 목록에 담기'}
                  </Btn>
                </div>
              }
            />
          )}
          {best && (
            <div className="hero">
              <div className="hh">
                <span className="rk">{ranked.length > 1 ? '최저 단가 · 1위' : '넣은 상품 1개'}</span>
                <span className="k">{mallOf(best)}</span>
              </div>
              <div className="t">{best.title}</div>
              <div className="u">
                {baseLabel(cat)} <b>{won(best.unitPrice)}</b>
              </div>
              <div className="basis">
                <Basis o={best} base={cat.baseAmount} />
                {dateOf(best) && <em className="ts">{best.manual ? '가격 입력' : '가격 갱신'} {dateOf(best)}</em>}
              </div>
              <div className="acts">
                <button type="button" className={`btn${added ? ' got' : ''}`} onClick={() => setCycle(true)}>
                  {added && <Icon name="check" />}
                  {added ? '담김' : '내 목록에 담기'}
                </button>
                {own(best) && (
                  <button type="button" className="btn ghost" aria-label={`${best.title} 고치기`} onClick={() => setAdd(own(best)!)}>
                    고치기
                  </button>
                )}
                <Mall o={best} cls="btn ghost" />
              </div>
            </div>
          )}
          {ranked.slice(1).map((o, i) => {
            const gap = Math.round(o.unitPrice) - Math.round(best.unitPrice)
            return (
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
                    <b>{won(o.unitPrice)}</b>
                    {gap > 0 ? `1위보다 +${won(gap)}` : '1위와 같음'}
                  </div>
                </div>
                {open === o.id && (
                  <div className="calc">
                    <Basis o={o} base={cat.baseAmount} />
                    {dateOf(o) && <div><span>{o.manual ? '가격 입력' : '가격 갱신'}</span>{dateOf(o)}</div>}
                  </div>
                )}
                <div className="bt">
                  <button type="button" className="act" aria-expanded={open === o.id} onClick={() => setOpen(open === o.id ? null : o.id)}>
                    계산 근거
                    <Icon name={open === o.id ? 'up' : 'down'} />
                  </button>
                  {own(o) && (
                    <button type="button" className="act" aria-label={`${o.title} 고치기`} onClick={() => setAdd(own(o)!)}>
                      고치기
                    </button>
                  )}
                  <Mall o={o} cls="act" />
                </div>
              </div>
            )
          })}
          {best && (
            <>
              <div className="more-add">
                <Btn block onClick={() => setAdd(true)}>
                  <Icon name="plus" />
                  {ranked.length > 1 ? '상품 직접 넣기' : '비교할 상품 하나 더 넣기'}
                </Btn>
              </div>
              <Src>{ranked.every((o) => o.manual) ? '가격 출처: 직접 입력한 값. 넣은 뒤 바뀐 가격은 반영되지 않음' : `가격 출처: 쇼핑몰 표시 가격과 직접 입력한 값${src ? `, 기준일 ${src.updatedAt.slice(0, 10)}` : ''}`}</Src>
            </>
          )}
        </>
      )}
      {cycle && cat && <CycleSheet category={cat} onClose={() => setCycle(false)} />}
      {add && cat && <AddSheet category={cat} edit={add === true ? undefined : add} onClose={() => setAdd(null)} />}
    </BomFrame>
  )
}
