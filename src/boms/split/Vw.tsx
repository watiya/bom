// SL-VW 받은 정산 보기: 링크 # 뒤를 읽어 그리기만. 이 기기의 기록과 섞지 않고, 쓰는 건 고른 내 이름뿐
import { useEffect, useState } from 'react'
import { Btn, Callout, Empty, Src } from '../../ui'
import { Screen } from '../../ui'
import { fmt, signed, won, type Transfer } from './calc'
import { isStale, madeAt, rowsOf, unpack, type LinkData } from './link'
import { loadMe, saveMe } from './store'
import { PaySheet } from './Sheets'
import { Dots, LineList, LineRow, Sec, Who, monthLabel, press } from './parts'
import './split.css'

type State = { t: 'load' } | { t: 'bad' } | { t: 'ok'; data: LinkData; now: number }

function Head() {
  return (
    <header className="hd">
      <div className="logo" role="img" aria-label="봄">
        <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="16" cy="16" r="14" fill="#171717" />
          <ellipse cx="11.2" cy="14" rx="2" ry="2.5" fill="#fff" />
          <ellipse cx="20.8" cy="14" rx="2" ry="2.5" fill="#fff" />
          <path d="M12.5 19.6q3.5 3.2 7 0" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
        <span>봄</span>
      </div>
      <span className="tag" style={{ height: 30, padding: '0 12px', fontSize: 13, fontWeight: 600, background: '#fff', boxShadow: 'var(--sh-line)', color: 'var(--ink)' }}>
        읽기 전용
      </span>
    </header>
  )
}

export default function Vw() {
  const [st, setSt] = useState<State>({ t: 'load' })
  const [me, setMe] = useState(loadMe())
  const [pick, setPick] = useState(false)
  const [pay, setPay] = useState<Transfer | null>(null)
  useEffect(() => {
    let turn = 0
    // 같은 창에서 다른 링크를 열면 주소 # 뒤만 바뀐다
    const read = () => {
      const mine = ++turn
      void unpack(window.location.hash.replace(/^#/, '')).then((data) => {
        if (mine === turn) setSt(data ? { t: 'ok', data, now: Date.now() } : { t: 'bad' })
      })
    }
    read()
    window.addEventListener('hashchange', read)
    return () => {
      turn = -1
      window.removeEventListener('hashchange', read)
    }
  }, [])

  let body
  if (st.t === 'load') body = null
  else if (st.t === 'bad') {
    body = (
      <div className="body" style={{ paddingTop: 60 }}>
        <Empty title="열 수 없는 링크" sub="링크가 상했거나 너무 김. 보낸 사람에게 다시 받기" action={<Btn sm kind="pri" to="/">메인으로</Btn>} />
      </div>
    )
  } else {
    const d = st.data
    const meIdx = d.n.indexOf(me)
    const asking = meIdx < 0 || pick
    const rows = rowsOf(d)
    const tr: Transfer[] = d.tr.map(([f, t, a]) => ({ from: String(f), to: String(t), amount: a }))
    const nameOf = (id: string) => d.n[Number(id)] ?? '?'
    const stale = isStale(d.t, st.now)
    const head = (
      <>
        <h1>
          <span>받은 정산</span>
          {monthLabel(d.m)}
        </h1>
        <div className="hint" style={{ margin: '0 0 14px' }}>
          <span>만든 때 {madeAt(d.t)}</span>
        </div>
        {stale && (
          <Callout style={{ marginBottom: 12 }}>
            <b>지난 정산일 수 있음</b>
            <br />
            만든 지 7일 지남. 보낸 사람에게 새 링크 받기
          </Callout>
        )}
      </>
    )
    if (asking) {
      body = (
        <div className="body">
          {head}
          <h2 style={{ marginBottom: 8 }}>나는 누구?</h2>
          <div className="tl">
            {d.n.map((n, i) => (
              <div
                key={i}
                className="tr"
                style={{ cursor: 'pointer' }}
                {...press(() => {
                  saveMe(n)
                  setMe(n)
                  setPick(false)
                })}
              >
                <Who name={n} />
                <div className="tx">
                  <div className="t1">{n}</div>
                </div>
                <span className="go">›</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 8 }}>
            <Src>한 번 고르면 이 기기에 기억</Src>
          </div>
        </div>
      )
    } else {
      const meId = String(meIdx)
      const out = tr.filter((l) => l.from === meId)
      const inn = tr.filter((l) => l.to === meId)
      const sumOf = (l: Transfer[]) => l.reduce((a, x) => a + x.amount, 0)
      const pp = d.pp.map(([paid, share, carry], i) => {
        const diff = paid - share + (carry ?? 0)
        const id = String(i)
        // 보낸 뒤 금액이 바뀐 달은 남은 차액 줄만 실린다. 사람별 차액과의 차이가 이미 오간 돈
        const moved = sumOf(tr.filter((l) => l.to === id)) - sumOf(tr.filter((l) => l.from === id)) - diff
        return { i, paid, share, carry: carry ?? 0, diff, moved }
      })
      const month = Number(d.m.slice(5, 7))
      body = (
        <div className="body">
          {head}
          <div className="mine">
            {out.length > 1 ? (
              <>
                <div className="k">보낼 돈</div>
                <div className="big">{won(sumOf(out))}</div>
                <div className="rows">
                  {out.map((l, k) => (
                    <div key={k} className="lr" style={{ borderTop: k === 0 ? '1px solid var(--line)' : undefined, minHeight: 52 }}>
                      <Who name={nameOf(l.to)} />
                      <div className="tx">
                        <div className="t1" style={{ fontWeight: 500 }}>{nameOf(l.to)}에게</div>
                        <div className="t2">{won(l.amount)}</div>
                      </div>
                      <button type="button" className={`act${k === 0 ? ' go-now' : ''}`} onClick={() => setPay(l)}>
                        보내기
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : out.length > 0 ? (
              <>
                <div className="k">내가 {nameOf(out[0].to)}에게</div>
                <div className="big">{won(out[0].amount)}</div>
                <div className="s">
                  {me} · {month}월 정산
                </div>
                <Btn kind="pri" block onClick={() => setPay(out[0])}>
                  보내기
                </Btn>
              </>
            ) : inn.length > 0 ? (
              <>
                <div className="k">받을 돈</div>
                <div className="big">{won(sumOf(inn))}</div>
                <div className="rows">
                  {inn.map((l, k) => (
                    <div key={k} className="lr" style={{ borderTop: k === 0 ? '1px solid var(--line)' : undefined, minHeight: 48 }}>
                      <Who name={nameOf(l.from)} />
                      <div className="tx">
                        <div className="t1" style={{ fontWeight: 500 }}>
                          {nameOf(l.from)}에게서
                        </div>
                      </div>
                      <b className="amt" style={{ fontSize: 16 }}>
                        {won(l.amount)}
                      </b>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="k">{me}</div>
                <div className="big">정산 끝</div>
                <div className="s">{month}월에 주고받을 돈 없음</div>
              </>
            )}
          </div>
          {tr.length > 0 && (
            <>
              <Sec title="전체 송금 줄" />
              <LineList>
                {tr.map((l, i) => (
                  <LineRow key={i} line={l} nameOf={nameOf} meId={meId} plain />
                ))}
              </LineList>
            </>
          )}
          <Sec title="사람별" />
          <div className="tl">
            {pp.map((r) => (
              <div key={r.i} className="tr">
                <Who name={d.n[r.i] ?? '?'} me={r.i === meIdx} />
                <div className="tx">
                  <div className="t1">
                    {d.n[r.i]}
                    {r.i === meIdx && <span className="tag pt">나</span>}
                  </div>
                  <div className="t2">
                    <Dots items={[`낸 돈 ${fmt(r.paid)}`, `몫 ${fmt(r.share)}`, r.carry !== 0 && `이월 ${signed(r.carry)}`, r.moved !== 0 && `${r.moved > 0 ? '보낸 돈' : '받은 돈'} ${fmt(Math.abs(r.moved))}`]} />
                  </div>
                </div>
                <div className={`df${r.diff > 0 ? ' pos' : ''}`}>
                  <b>{signed(r.diff)}</b>
                  <small>{r.diff > 0 ? '받을 돈' : r.diff < 0 ? '보낼 돈' : '정산 끝'}</small>
                </div>
              </div>
            ))}
          </div>
          {rows.length > 0 ? (
            <>
              <Sec title="쓴 돈" sm="링크에 실린 만큼" />
              <div className="tl">
                {rows.map((r, i) => (
                  <div key={i} className="tr">
                    <div className="tx">
                      <div className="t1">
                        {r.what}
                        {r.fixed && <span className="tag pt">고정비</span>}
                      </div>
                      <div className="t2">
                        낸 사람 <b>{d.n[r.payer] ?? '?'}</b>
                      </div>
                    </div>
                    <b className="amt" style={{ fontSize: 16 }}>
                      {fmt(r.amount)}원
                    </b>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Callout style={{ marginTop: 20 }}>
              <b>요약만 실린 링크</b>
              <br />
              쓴 돈 목록은 길어서 빠짐. 자세한 내용은 보낸 사람에게
            </Callout>
          )}
          <div style={{ marginTop: 14 }}>
            <Src>받은 정산은 이 기기의 기록과 섞이지 않음</Src>
          </div>
          <button type="button" className="linkbtn" onClick={() => setPick(true)}>
            내 이름 다시 고르기
          </button>
        </div>
      )
      if (pay) {
        body = (
          <>
            {body}
            <PaySheet line={pay} nameOf={nameOf} view onClose={() => setPay(null)} />
          </>
        )
      }
    }
  }
  return (
    <Screen accent="split" noTab>
      <Head />
      {body}
    </Screen>
  )
}
