import { Ex } from './Parts'

export function Item({ rank, open, added }: { rank: number; open?: boolean; added?: boolean }) {
  return (
    <div className={`sp-item${rank === 1 ? ' top' : ''}`}>
      <div className="sp-irow">
        <span className="sp-thumb" aria-hidden />
        <div className="sp-iname">
          <span>
            <span className="sp-rank">{rank}</span>
            <b>상품명 자리</b>
          </span>
          <small>쇼핑몰 이름 자리 / 규격 자리</small>
        </div>
        <div className="sp-unit">
          단위 가격 자리
          <small>배송비 포함</small>
        </div>
      </div>
      <div className="sp-fold">
        <span>{open ? '접기 ▲' : '계산 근거 보기 ▼'}</span>
        <span>가격 갱신 시각 자리</span>
      </div>
      {open && (
        <div className="sp-calc">
          <div><span>상품 가격</span><span>가격 자리</span></div>
          <div><span>배송비</span><span>배송비 자리</span></div>
          <div><span>총액</span><span>총액 자리</span></div>
          <div><span>총 수량</span><span>수량 자리</span></div>
          <div className="sum"><span>단위 가격 = 총액 / 총 수량</span><span>단위 가격 자리</span></div>
        </div>
      )}
      <div className="sp-acts">
        <span className={`sp-btn${rank === 1 ? ' strong' : ''}`}>쇼핑몰로 이동 &#8599;</span>
        {added ? <span className="sp-btn">담김 &#10003;</span> : <span className="sp-btn">내 목록에 담기</span>}
      </div>
    </div>
  )
}

export type CmpMode = 'full' | 'none' | 'added'

/** 장보기 비교 화면 본문(머리 ~ 줄). 시트 아래 바닥 화면으로도 쓴다 */
export function CmpBody({ mode }: { mode: CmpMode }) {
  return (
    <>
      <header className="sp-head">
        <h1>장보기</h1>
      </header>
      <div className="sp-seg" role="tablist">
        <span role="tab" aria-selected className="on">비교</span>
        <span role="tab" aria-selected={false}>내 목록</span>
      </div>
      <div className="sp-reg">
        <span className={`sp-btn sp-search${mode === 'none' ? ' typed' : ''}`}>{mode === 'none' ? '검색어 자리' : '생필품 검색'}</span>
        <p className="sp-lbl" style={{ marginTop: 8 }}>분류</p>
        <div className="sp-row">
          <span className={`sp-chip${mode === 'none' ? '' : ' on'}`}>전체</span>
          <span className="sp-chip">화장지</span>
          <span className="sp-chip">세제</span>
          <span className="sp-chip">주방용품</span>
        </div>
      </div>
      {mode === 'none' ? (
        <div className="sp-reg soft">
          <div className="sp-line">
            <span>검색 결과 없음</span>
            <span className="sp-btn sm">분류 보기</span>
          </div>
          <p className="sp-cap">분류 칩으로 다시 찾기</p>
        </div>
      ) : (
        <>
          <div className="sp-line" style={{ background: 'transparent', border: 0, padding: '0 2px' }}>
            <span style={{ fontSize: 12, color: 'var(--text-2)' }}>
              단위 가격 낮은 순, 배송비 포함<Ex />
            </span>
          </div>
          <Item rank={1} open />
          <Item rank={2} added={mode === 'added'} />
          <Item rank={3} />
          <Item rank={4} />
        </>
      )}
    </>
  )
}
