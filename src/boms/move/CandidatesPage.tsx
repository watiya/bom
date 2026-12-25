// MV-CD: 후보 목록과 나란히 비교
import { cut } from '../../lib/text'
import { useEffect, useState } from 'react'
import { BomFrame, HomeSheet } from '../shared'
import { navigate } from '../../router'
import { Btn, Dialog, Empty, Field, Sheet, Src } from '../../ui'
import { todayStr } from '../../lib/services'
import { loadHome } from '../../lib/home'
import { useHome } from '../../lib/store'
import { MoveTabs } from './MoveTabs'
import { comparable, COMPARE_MAX, contractDraft, MEMO_MAX, pastOnes, PHOTO_MAX, priceText, toggleCompare, type Candidate } from './candidates'
import { cleanAmount, cleanArea, cleanRent, DEAL_LABEL, DEP_DIGITS, money, toNum, TYPE_LABEL } from './rent'
import { signed } from './price'
import { deletePhoto, getPhoto, photoKey, putPhoto, shrink } from './photos'
import { finishContract, loadCandidates, newId, saveCandidates, undoContract } from './store'
import { useMove } from './state'

/** 기기 안 사진 주소. 읽는 중이거나 사진이 없으면 빈 글 */
function usePhoto(cid: string, n: string | undefined): string {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!n) return setUrl('')
    let u = ''
    let gone = false
    getPhoto(photoKey(cid, n))
      .then((b) => {
        if (b && !gone) setUrl((u = URL.createObjectURL(b)))
      })
      .catch(() => {})
    return () => {
      gone = true
      if (u) URL.revokeObjectURL(u)
      setUrl('')
    }
  }, [cid, n])
  return url
}

function Thumb({ cid, n, onDel }: { cid: string; n: string; onDel: () => void }) {
  const url = usePhoto(cid, n)
  return (
    <div className="th" style={url ? { backgroundImage: `url(${url})` } : undefined}>
      <button type="button" aria-label="사진 빼기" onClick={onDel}>×</button>
    </div>
  )
}

/** 「이 집으로 계약」 뒤의 우리 집 시트. 저장을 눌러야 우리 집과 계약이 바뀜 */
function ContractHome({ c, onClose }: { c: Candidate; onClose: () => void }) {
  const [was] = useState(loadHome)
  return (
    <HomeSheet
      fields="lease"
      title="이 집으로 계약"
      note="저장하면 우리 집 값이 바뀜"
      newAddress={c.name}
      start={contractDraft(was, c, todayStr())}
      onClose={onClose}
      onSaved={() => {
        finishContract(c.id, was)
        navigate('/move/contract')
      }}
    />
  )
}

function CandidateSheet({ id, contracted, onContract, onClose }: { id: string; contracted: boolean; onContract: (c: Candidate) => void; onClose: () => void }) {
  const [cur] = useState(() => loadCandidates().find((c) => c.id === id))
  const [f, setF] = useState(() => ({ dep: String(cur?.dep ?? ''), rent: String(cur?.rent ?? ''), area: cur?.area ? String(cur.area) : '', floor: cur?.floor ?? '', memo: cur?.memo ?? '' }))
  const [photos, setPhotos] = useState<string[]>(cur?.photos ?? [])
  const [err, setErr] = useState('')
  const [ask, setAsk] = useState<'remove' | 'undo' | null>(null)
  if (!cur) return null
  const wolse = cur.deal === 'wolse'
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p })
  const patch = (p: Partial<Candidate>) => saveCandidates(loadCandidates().map((c) => (c.id === id ? { ...c, ...p } : c)))
  const dep = toNum(f.dep)
  const rent = wolse ? toNum(f.rent) : 0
  const priceOk = (wolse ? rent : dep) > 0
  // 바깥을 눌러 닫아도 적은 것은 남긴다. 가격이 비면 가격만 전 값 그대로
  const keep = () => {
    const price = priceOk ? { dep, rent, vs: dep === cur.dep && rent === cur.rent ? cur.vs : null } : {}
    patch({ ...price, area: toNum(f.area), floor: f.floor.trim(), memo: cut(f.memo, MEMO_MAX) })
  }
  const close = () => {
    keep()
    onClose()
  }
  const addPhoto = async (file: File | undefined) => {
    if (!file || photos.length >= PHOTO_MAX) return
    setErr('')
    try {
      const n = newId()
      await putPhoto(photoKey(id, n), await shrink(file))
      const next = [...photos, n]
      setPhotos(next)
      patch({ photos: next })
    } catch {
      setErr('사진을 읽지 못함. 다른 사진으로 다시 추가')
    }
  }
  const delPhoto = async (n: string) => {
    await deletePhoto(photoKey(id, n)).catch(() => {})
    const next = photos.filter((x) => x !== n)
    setPhotos(next)
    patch({ photos: next })
  }
  const remove = async () => {
    await Promise.all(photos.map((n) => deletePhoto(photoKey(id, n)))).catch(() => {})
    saveCandidates(loadCandidates().filter((c) => c.id !== id))
    onClose()
  }
  return (
    <>
      <Sheet
        title={cur.name}
        onClose={close}
        closeLabel={null}
        foot={
          <>
            {contracted ? <Btn onClick={() => setAsk('undo')}>계약 취소</Btn> : <Btn onClick={() => setAsk('remove')}>후보 빼기</Btn>}
            <Btn kind={cur.past ? 'pri' : undefined} onClick={close}>저장</Btn>
          </>
        }
      >
        <p className="note" style={{ margin: '2px 0 0' }}>{DEAL_LABEL[cur.deal]} · {TYPE_LABEL[cur.type]}</p>
        <div className="two">
          <Field label="보증금 (만원)">
            <input className="inp val" inputMode="numeric" aria-label="보증금 만원" value={f.dep} onChange={(e) => set({ dep: cleanAmount(e.target.value, DEP_DIGITS) })} />
          </Field>
          {wolse && (
            <Field label="월세 (만원)">
              <input className="inp val" inputMode="decimal" aria-label="월세 만원" value={f.rent} onChange={(e) => set({ rent: cleanRent(e.target.value) })} />
            </Field>
          )}
          <Field label="전용 면적 (㎡)">
            <input className="inp val" inputMode="decimal" aria-label="전용 면적 제곱미터" value={f.area} onChange={(e) => set({ area: cleanArea(e.target.value) })} />
          </Field>
          <Field label="층">
            <input className="inp val" aria-label="층" placeholder="예: 5층" maxLength={8} value={f.floor} onChange={(e) => set({ floor: e.target.value })} />
          </Field>
        </div>
        {!priceOk && <p className="err">{wolse ? '월세' : '보증금'}가 비어 있으면 전 값 그대로 둠</p>}
        <Field label="현장 메모">
          <textarea className="inp" aria-label="현장 메모" placeholder="채광 · 소음 · 곰팡이 · 수압" maxLength={MEMO_MAX} value={f.memo} onChange={(e) => set({ memo: e.target.value })} />
        </Field>
        <Field label={`사진 ${photos.length}/${PHOTO_MAX}`}>
          <div className="ph-grid">
            {photos.map((n) => <Thumb key={n} cid={id} n={n} onDel={() => delPhoto(n)} />)}
            {photos.length < PHOTO_MAX && (
              <label className="btn sm add">
                사진 추가
                <input type="file" accept="image/*" className="file" onChange={(e) => { addPhoto(e.target.files?.[0]); e.target.value = '' }} />
              </label>
            )}
          </div>
          {err && <p className="err" role="alert">{err}</p>}
        </Field>
        {!cur.past && (
          <div style={{ marginTop: 18 }}>
            {contracted ? (
              <Btn kind="pri" block onClick={() => { keep(); navigate('/move/contract') }}>계약 확인 열기</Btn>
            ) : (
              <Btn kind="pri" block onClick={() => { keep(); onContract(cur) }}>이 집으로 계약</Btn>
            )}
          </div>
        )}
      </Sheet>
      {ask === 'remove' && (
        <Dialog title="후보 빼기" text="적은 메모와 사진도 지워짐. 되돌릴 수 없음" onClose={() => setAsk(null)}>
          <Btn onClick={() => setAsk(null)}>그대로</Btn>
          <Btn kind="ink" onClick={remove}>빼기</Btn>
        </Dialog>
      )}
      {ask === 'undo' && (
        <Dialog title="계약 취소" text="계약 확인 체크를 지우고 집 찾기 단계로 돌아감. 후보는 남음" onClose={() => setAsk(null)}>
          <Btn onClick={() => setAsk(null)}>그대로</Btn>
          <Btn kind="ink" onClick={() => { keep(); undoContract(); onClose() }}>계약 취소</Btn>
        </Dialog>
      )}
    </>
  )
}

function CandCard({ c, contracted, onOpen }: { c: Candidate; contracted?: boolean; onOpen: () => void }) {
  const url = usePhoto(c.id, c.photos[0])
  const tags = [c.vs != null ? `실거래 대비 ${signed(c.vs)}` : '', c.photos.length ? `사진 ${c.photos.length}` : ''].filter(Boolean)
  return (
    <button type="button" className="card cd" onClick={onOpen}>
      {url && <span className="shot" style={{ backgroundImage: `url(${url})` }} />}
      <span className="tx">
        <span className="t1">{c.name}</span>
        <span className="t2">
          {c.deal === 'jeonse' ? '전세 ' : ''}{priceText(c, money)}
          {c.area ? ` · ${c.area}㎡` : ''}
          {c.floor ? ` · ${floorText(c.floor)}` : ''}
        </span>
        {c.memo && <span className="t2 memo">{c.memo}</span>}
        {(contracted || tags.length > 0) && (
          <span className="tags">
            {contracted && <span className="tag pt">계약한 집</span>}
            {tags.map((t) => <span key={t} className="tag">{t}</span>)}
          </span>
        )}
      </span>
      <span className="go" aria-hidden="true">›</span>
    </button>
  )
}

/** 숫자만 적은 층은 「5층」으로 */
const floorText = (v: string) => (/^\d+$/.test(v) ? `${v}층` : v)

export function CandidatesPage() {
  const m = useMove()
  const [open, setOpen] = useState<string | null>(null)
  const [deal, setDeal] = useState<Candidate | null>(null)
  const past = pastOnes(m.all)
  const n = m.cands.length
  return (
    <BomFrame bom="move" title="이사">
      <MoveTabs on="후보" />
      <div className="sec" style={{ marginTop: 8 }}>
        <h2>후보 {n}</h2>
        {n >= 2 && <Btn sm to="/move/candidates/compare">나란히 비교</Btn>}
      </div>
      {n === 0 ? (
        <Empty line title="담은 후보 없음" sub="본 집의 가격을 적고 후보에 담기" action={<Btn sm to="/move/price">가격 확인</Btn>} />
      ) : (
        <>
          {m.cands.slice().reverse().map((c) => <CandCard key={c.id} c={c} contracted={c.id === m.contract.candidateId} onOpen={() => setOpen(c.id)} />)}
          <Src>누르면 메모 · 사진 · 가격 고치기와 계약</Src>
          <div style={{ marginTop: 14 }}>
            <Btn block to="/move/price">후보 더 담기</Btn>
          </div>
        </>
      )}
      {past.length > 0 && (
        <details className="past">
          <summary>지난 이사 · {past.length}곳</summary>
          {past.map((c) => <CandCard key={c.id} c={c} onOpen={() => setOpen(c.id)} />)}
        </details>
      )}
      {open && (
        <CandidateSheet
          key={open}
          id={open}
          contracted={open === m.contract.candidateId}
          onContract={(c) => {
            setOpen(null)
            setDeal(c)
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {deal && <ContractHome c={deal} onClose={() => setDeal(null)} />}
    </BomFrame>
  )
}

export function ComparePage() {
  const m = useMove()
  const saved = useHome()
  const [ids, setIds] = useState(() => comparable(m.all).map((c) => c.id))
  const list = m.cands.filter((c) => ids.includes(c.id))
  const [at, setAt] = useState(m.contract.candidateId)
  const [home, setHomeOpen] = useState(false)
  const pick = list.find((c) => c.id === at) ?? list[0]
  const done = pick != null && pick.id === m.contract.candidateId
  const dash = '-'
  // 모두 비어 있는 줄은 비교에 도움이 되지 않아 뺀다
  const rows = (
    [
      ['거래', (c) => DEAL_LABEL[c.deal]],
      ['보증금', (c) => (c.dep ? money(c.dep) : '없음')],
      ['월세', (c) => (c.deal === 'wolse' ? money(c.rent) : list.some((x) => x.deal === 'wolse') ? '없음' : dash)],
      ['전용 면적', (c) => (c.area ? `${c.area}㎡` : dash)],
      ['층', (c) => (c.floor ? floorText(c.floor) : dash)],
      ['실거래 대비', (c) => (c.vs != null ? signed(c.vs) : dash)],
      ['현장 메모', (c) => c.memo || dash],
    ] as [string, (c: Candidate) => string][]
  ).filter(([, f]) => list.some((c) => f(c) !== dash))
  const lacks = list.some((c) => !c.area || !c.floor || !c.memo)
  return (
    <BomFrame bom="move" title="나란히 비교" back="후보" backTo="/move/candidates">
      <MoveTabs on="후보" />
      {list.length < 2 || !pick ? (
        <Empty line title="후보 두 곳부터 비교" sub={m.cands.length ? '한 곳이면 후보에서 바로 계약으로' : '본 집의 가격을 적고 후보에 담기'} action={<Btn sm to="/move/price">가격 확인</Btn>} />
      ) : (
        <>
          {m.cands.length > COMPARE_MAX && (
            <>
              <p className="note">담은 후보 {m.cands.length}곳 중 {COMPARE_MAX}곳까지</p>
              <div className="chiprow">
                {m.cands.map((c) => (
                  <button key={c.id} type="button" className={`pill nmp${ids.includes(c.id) ? ' on' : ''}`} aria-pressed={ids.includes(c.id)} onClick={() => setIds(toggleCompare(ids, c.id))}>
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="cmp" style={{ ['--n' as string]: list.length }}>
            <div className="r h" role="radiogroup" aria-label="계약할 집">
              <span />
              {list.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={c === pick} className={`who${c === pick ? ' on' : ''}`} onClick={() => setAt(c.id)}>
                  <i aria-hidden="true" />
                  <span className="nm">{c.name}</span>
                </button>
              ))}
            </div>
            {rows.map(([label, f]) => (
              <div key={label} className="r">
                <span>{label}</span>
                {list.map((c) => (
                  <span key={c.id} className={`${c === pick ? 'on ' : ''}${f(c) === dash ? 'nil ' : ''}${label === '현장 메모' ? 'mm' : ''}`}>{f(c)}</span>
                ))}
              </div>
            ))}
          </div>
          {lacks && <Src>면적 · 층 · 현장 메모는 후보를 눌러 적기</Src>}
          <div style={{ marginTop: 16 }}>
            {done ? (
              <Btn kind="pri" block to="/move/contract">계약 확인 열기</Btn>
            ) : (
              <Btn kind="pri" block onClick={() => setHomeOpen(true)}>이 집으로 계약</Btn>
            )}
          </div>
          <Src>{done ? `계약한 집 ${pick.name}` : `고른 집 ${pick.name} · ${saved.address ? '우리 집 주소는 다음 칸에서 확인' : '우리 집 주소에 들어감'}`}</Src>
        </>
      )}
      {home && pick && <ContractHome c={pick} onClose={() => setHomeOpen(false)} />}
    </BomFrame>
  )
}
