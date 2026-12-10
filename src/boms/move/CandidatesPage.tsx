// MV-CD: 후보 목록과 나란히 비교
import { useEffect, useState } from 'react'
import { BomFrame, HomeSheet } from '../shared'
import { navigate } from '../../router'
import { Btn, Card, Empty, Field, Sheet, Src } from '../../ui'
import { setHome } from '../../lib/store'
import { todayStr } from '../../lib/services'
import { MoveTabs } from './MoveTabs'
import { comparable, MEMO_MAX, pastOnes, PHOTO_MAX, priceText, type Candidate } from './candidates'
import { DEAL_LABEL, TYPE_LABEL, won } from './rent'
import { signed } from './price'
import { deletePhoto, getPhoto, photoKey, putPhoto, shrink } from './photos'
import { loadContract, loadCandidates, newId, saveCandidates, saveContract } from './store'
import { useMove } from './state'

function Thumb({ cid, n, onDel }: { cid: string; n: string; onDel: () => void }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let u = ''
    getPhoto(photoKey(cid, n)).then((b) => {
      if (b) setUrl((u = URL.createObjectURL(b)))
    })
    return () => (u ? URL.revokeObjectURL(u) : undefined)
  }, [cid, n])
  return (
    <div className="th" style={url ? { backgroundImage: `url(${url})` } : undefined}>
      <button type="button" aria-label="사진 빼기" onClick={onDel}>×</button>
    </div>
  )
}

function CandidateSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const cur = loadCandidates().find((c) => c.id === id)
  const [floor, setFloor] = useState(cur?.floor ?? '')
  const [memo, setMemo] = useState(cur?.memo ?? '')
  const [photos, setPhotos] = useState<string[]>(cur?.photos ?? [])
  if (!cur) return null
  const patch = (p: Partial<Candidate>) => saveCandidates(loadCandidates().map((c) => (c.id === id ? { ...c, ...p } : c)))
  const addPhoto = async (f: File | undefined) => {
    if (!f || photos.length >= PHOTO_MAX) return
    const n = newId()
    await putPhoto(photoKey(id, n), await shrink(f))
    const next = [...photos, n]
    setPhotos(next)
    patch({ photos: next })
  }
  const delPhoto = async (n: string) => {
    await deletePhoto(photoKey(id, n))
    const next = photos.filter((x) => x !== n)
    setPhotos(next)
    patch({ photos: next })
  }
  const remove = async () => {
    await Promise.all(photos.map((n) => deletePhoto(photoKey(id, n))))
    saveCandidates(loadCandidates().filter((c) => c.id !== id))
    onClose()
  }
  return (
    <Sheet
      title={cur.name}
      onClose={onClose}
      closeLabel={null}
      foot={
        <>
          <button type="button" className="btn" onClick={remove}>후보 빼기</button>
          <button type="button" className="btn pri" onClick={() => { patch({ floor: floor.trim(), memo: memo.slice(0, MEMO_MAX) }); onClose() }}>저장</button>
        </>
      }
    >
      <p className="note" style={{ marginTop: 2 }}>{DEAL_LABEL[cur.deal]} {priceText(cur, won)} · {TYPE_LABEL[cur.type]}{cur.area ? ` · ${cur.area}㎡` : ''}</p>
      <Field label="층">
        <input className="inp" aria-label="층" placeholder="예: 5층" value={floor} onChange={(e) => setFloor(e.target.value)} />
      </Field>
      <Field label="현장 메모">
        <textarea className="inp" aria-label="현장 메모" placeholder="채광 · 소음 · 곰팡이 · 수압" maxLength={MEMO_MAX} value={memo} onChange={(e) => setMemo(e.target.value)} />
      </Field>
      <Field label={`사진 ${photos.length}/${PHOTO_MAX}`}>
        <div className="ph-grid">
          {photos.map((n) => <Thumb key={n} cid={id} n={n} onDel={() => delPhoto(n)} />)}
          {photos.length < PHOTO_MAX && (
            <label className="btn sm">
              사진 추가
              <input type="file" accept="image/*" hidden onChange={(e) => { addPhoto(e.target.files?.[0]); e.target.value = '' }} />
            </label>
          )}
        </div>
      </Field>
    </Sheet>
  )
}

const tagsOf = (c: Candidate) => [
  c.vs != null ? `실거래 대비 ${signed(c.vs)}` : null,
  c.memo ? '현장 메모' : null,
  c.photos.length ? `사진 ${c.photos.length}` : null,
].filter(Boolean) as string[]

function CandCard({ c, onOpen }: { c: Candidate; onOpen: () => void }) {
  const tags = tagsOf(c)
  return (
    <Card
      art
      title={c.name}
      onClick={onOpen}
      sub={
        <>
          {priceText(c, won)}{c.area ? ` · ${c.area}㎡` : ''}
          {tags.length > 0 && <div className="tags">{tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>}
        </>
      }
    />
  )
}

export function CandidatesPage() {
  const m = useMove()
  const [open, setOpen] = useState<string | null>(null)
  const past = pastOnes(m.all)
  return (
    <BomFrame bom="move" title="이사">
      <MoveTabs on="후보" dot={m.phase === 'week'} />
      <div className="sec">
        <h2>후보 {m.cands.length}</h2>
        {m.cands.length >= 2 && <Btn sm to="/move/candidates/compare">나란히 비교</Btn>}
      </div>
      {m.cands.length === 0 ? (
        <Empty line title="가격 확인 뒤 후보에 담기" action={<Btn sm to="/move/price">가격 확인</Btn>} />
      ) : (
        m.cands.slice().reverse().map((c) => <CandCard key={c.id} c={c} onOpen={() => setOpen(c.id)} />)
      )}
      <Src>후보는 가격 확인 결과에서 담음. 계약할 집은 비교에서 고름</Src>
      {past.length > 0 && (
        <details className="fold" style={{ display: 'block' }}>
          <summary>지난 이사 · {past.length}곳</summary>
          {past.map((c) => <CandCard key={c.id} c={c} onOpen={() => setOpen(c.id)} />)}
        </details>
      )}
      {open && <CandidateSheet id={open} onClose={() => setOpen(null)} />}
    </BomFrame>
  )
}

export function ComparePage() {
  const m = useMove()
  const list = comparable(m.all)
  const [at, setAt] = useState(0)
  const [home, setHomeOpen] = useState(false)
  const pick = list[Math.min(at, list.length - 1)]
  const rows: [string, (c: Candidate) => string][] = [
    ['건물', (c) => c.name],
    ['보증금', (c) => won(c.dep)],
    ['월세', (c) => (c.deal === 'wolse' ? `${Math.round(c.rent)}만` : '-')],
    ['전용 면적', (c) => (c.area ? `${c.area}㎡` : '-')],
    ['층', (c) => c.floor || '-'],
    ['실거래 대비', (c) => (c.vs != null ? signed(c.vs) : '-')],
    ['현장 메모', (c) => (c.memo ? c.memo.slice(0, 24) : '-')],
  ]
  const contract = () => {
    if (!pick) return
    if (!m.home.address) setHome({ ...m.home, address: pick.name })
    setHomeOpen(true)
  }
  return (
    <BomFrame bom="move" title="이사">
      <MoveTabs on="후보" />
      <div className="sec">
        <h2>나란히 비교</h2>
        <span className="note">두세 곳</span>
      </div>
      {list.length < 2 ? (
        <Empty line title="후보 두 곳부터 비교" sub="가격 확인에서 후보를 더 담기" action={<Btn sm to="/move/price">가격 확인</Btn>} />
      ) : (
        <>
          <div className="cmp">
            <div className="r h">
              <span />
              {list.map((c, i) => (
                <button key={c.id} type="button" className={`pill${i === at ? ' on' : ''}`} onClick={() => setAt(i)}>후보 {i + 1}</button>
              ))}
            </div>
            {rows.map(([label, f]) => (
              <div key={label} className="r">
                <span>{label}</span>
                {list.map((c) => <span key={c.id} className={label === '건물' ? 'nm' : undefined}>{f(c)}</span>)}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16 }}>
            <Btn kind="pri" block onClick={contract}>이 집으로 계약</Btn>
          </div>
          <Src>고른 후보 {at + 1} · 우리 집에 주소가 들어감</Src>
        </>
      )}
      {home && pick && (
        <HomeSheet
          fields="lease"
          onClose={() => setHomeOpen(false)}
          onSaved={() => {
            saveContract({ ...loadContract(), candidateId: pick.id, at: todayStr(), checks: {} })
            setHomeOpen(false)
            navigate('/move/contract')
          }}
        />
      )}
    </BomFrame>
  )
}
