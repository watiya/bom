// FX-EQ 우리 집 설비: 수도 밸브 · 차단기 · 보일러 위치와 사진 (시안 fix/FX-EQ.html)
import { cut } from '../../lib/text'
import { useLayoutEffect, useRef, useState } from 'react'
import { dropQuery } from '../../router'
import { BomFrame } from '../shared'
import { AskLeave, Btn, Callout, Dialog, Field, Input, Sheet, Src } from '../../ui'
import { notifyChange, useStoreVersion } from '../../lib/store'
import { SPOTS, emptySpot, loadEquipment, saveEquipment, spotFilled, spotSub, type Spot, type SpotId } from './equipment'
import { Camera, FxNav, PhotoField, Spacer, useBlobUrl, useStoredPhoto, type PhotoDraft } from './parts'
import { deletePhoto, putPhoto, shrink, spotPhotoKey } from './photos'

const label = (id: SpotId) => SPOTS.find((s) => s.id === id)!.label

function write(id: SpotId, spot: Spot) {
  saveEquipment({ ...loadEquipment(), [id]: spot })
  notifyChange()
}

function SpotCard({ id, onOpen }: { id: SpotId; onOpen: () => void }) {
  const s = loadEquipment()[id]
  // 사진을 새로 넣으면 저장소를 다시 읽지 않고 고른 것을 바로 보여 줌
  const [fresh, setFresh] = useState<Blob | null>(null)
  const [err, setErr] = useState(false)
  const stored = useStoredPhoto(spotPhotoKey(id), s.hasPhoto)
  const url = useBlobUrl(s.hasPhoto ? (fresh ?? stored) : null)
  const file = useRef<HTMLInputElement>(null)
  const pick = async (f: File | undefined) => {
    if (!f) return
    setErr(false)
    try {
      const b = await shrink(f)
      await putPhoto(spotPhotoKey(id), b)
      setFresh(b)
      write(id, { ...loadEquipment()[id], hasPhoto: true })
    } catch {
      setErr(true)
    }
  }
  const filled = spotFilled(s)
  return (
    <>
      <div className="card spot-card">
        <button type="button" className={`art photo${s.hasPhoto ? ' has' : ''}`} aria-label={`${label(id)} 사진 ${s.hasPhoto ? '보기' : '넣기'}`} onClick={() => (s.hasPhoto ? onOpen() : file.current?.click())}>
          {url ? (
            <img src={url} alt="" />
          ) : (
            <>
              <Camera />
              {s.hasPhoto ? '사진' : '사진 넣기'}
            </>
          )}
        </button>
        <button type="button" className="main" onClick={onOpen}>
          <span className="tx">
            <span className="t1">{label(id)}</span>
            <span className={`t2${filled ? ' pre' : ''}`}>{filled ? spotSub(id, s) : id === 'boiler' ? '위치, 제조사, 모델 없음' : '위치 없음'}</span>
          </span>
          {filled ? <span className="go">›</span> : <span className="act fill">넣기</span>}
        </button>
        <input ref={file} type="file" accept="image/*" hidden aria-label={`${label(id)} 사진 파일`} onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ''))} />
      </div>
      {err && (
        <p className="src err" role="alert">
          {label(id)} 사진을 저장하지 못함. 다른 사진 고르기
        </p>
      )}
    </>
  )
}

function SpotSheet({ id, onClose }: { id: SpotId; onClose: (photoFailed?: boolean) => void }) {
  const [saved] = useState(() => loadEquipment()[id])
  const [d, setD] = useState({ note: saved.note, maker: saved.maker, model: saved.model })
  const [photo, setPhoto] = useState<PhotoDraft>({ blob: null, drop: false })
  const [ask, setAsk] = useState<'leave' | 'del' | null>(null)
  const key = spotPhotoKey(id)
  const dirty = d.note !== saved.note || d.maker !== saved.maker || d.model !== saved.model || !!photo.blob || (photo.drop && saved.hasPhoto)
  const save = async () => {
    let hasPhoto = saved.hasPhoto
    let failed = false
    try {
      if (photo.blob) {
        await putPhoto(key, photo.blob)
        hasPhoto = true
      } else if (photo.drop) {
        await deletePhoto(key)
        hasPhoto = false
      }
    } catch {
      failed = true // 사진만 빠지고 글은 저장
    }
    const boiler = id === 'boiler'
    write(id, { note: d.note.trim(), maker: boiler ? d.maker.trim() : '', model: boiler ? d.model.trim() : '', hasPhoto })
    onClose(failed)
  }
  const clear = async () => {
    await deletePhoto(key).catch(() => {})
    write(id, emptySpot())
    onClose()
  }
  return (
    <>
      <Sheet
        title={label(id)}
        onClose={() => (dirty ? setAsk('leave') : onClose())}
        foot={
          <>
            {spotFilled(saved) && (
              <Btn kind="danger" onClick={() => setAsk('del')}>
                지우기
              </Btn>
            )}
            <Btn kind="pri" dis={!dirty} onClick={save}>
              저장
            </Btn>
          </>
        }
      >
        <div className="fxform">
          <Field label="위치 메모">
            <Input label="위치 메모" value={d.note} onChange={(v) => setD({ ...d, note: cut(v, 80) })} placeholder="예: 싱크대 아래 문 안쪽" />
          </Field>
          {id === 'boiler' && (
            <>
              <Field label="제조사">
                <Input label="제조사" value={d.maker} onChange={(v) => setD({ ...d, maker: cut(v, 30) })} placeholder="보일러 앞면 상표" />
              </Field>
              <Field label="모델">
                <Input label="모델" value={d.model} onChange={(v) => setD({ ...d, model: cut(v, 40) })} placeholder="보일러 앞면이나 옆면 스티커" />
              </Field>
            </>
          )}
          <PhotoField storeKey={key} had={saved.hasPhoto} value={photo} onChange={setPhoto} />
        </div>
      </Sheet>
      {ask === 'leave' && <AskLeave onStay={() => setAsk(null)} onLeave={() => onClose()} />}
      {ask === 'del' && (
        <Dialog title={`${label(id)} 지우기`} text="메모와 사진을 지우면 되돌릴 수 없음" onClose={() => setAsk(null)}>
          <Btn onClick={() => setAsk(null)}>취소</Btn>
          <Btn kind="danger" onClick={clear}>
            지우기
          </Btn>
        </Dialog>
      )}
    </>
  )
}

export function Eq() {
  useStoreVersion()
  const [open, setOpen] = useState<SpotId | null>(() => SPOTS.find((s) => s.id === new URLSearchParams(window.location.search).get('spot'))?.id ?? null)
  useLayoutEffect(dropQuery, []) // 열어 준 꼬리표는 한 번만
  const [failed, setFailed] = useState(false)
  // 시트에서 사진을 바꾸면 카드가 새 사진을 다시 읽게 함
  const [rev, setRev] = useState(0)
  const close = (photoFailed = false) => {
    setOpen(null)
    setFailed(photoFailed)
    setRev((n) => n + 1)
  }
  return (
    <BomFrame bom="fix">
      <FxNav on="우리 집 설비" />
      <Callout>물이 새거나 전기가 나갔을 때 찾는 곳. 글 한 줄과 사진 한 장씩 미리 남겨 두기</Callout>
      <Spacer />
      {failed && (
        <p className="src err" role="alert">
          사진은 저장하지 못함. 글만 저장함
        </p>
      )}
      {SPOTS.map((s) => (
        <SpotCard key={`${s.id}${rev}`} id={s.id} onOpen={() => setOpen(s.id)} />
      ))}
      <Src>사진은 이 기기에만 저장. 관리실 번호는 우리 집에서 넣기</Src>
      {open && <SpotSheet id={open} onClose={close} />}
    </BomFrame>
  )
}
