// FX-EQ 우리 집 설비: 수도 밸브 · 차단기 · 보일러 위치와 사진 (시안 fix/FX-EQ.html)
import { useState } from 'react'
import { BomFrame } from '../shared'
import { Btn, Callout, Field, Input, Sheet, Src } from '../../ui'
import { notifyChange, useStoreVersion } from '../../lib/store'
import { SPOTS, emptySpot, loadEquipment, saveEquipment, spotFilled, spotSub, type SpotId } from './equipment'
import { FxNav, PhotoField, Spacer, useBlobUrl, useStoredPhoto, type PhotoDraft } from './parts'
import { deletePhoto, putPhoto, spotPhotoKey } from './photos'

const label = (id: SpotId) => SPOTS.find((s) => s.id === id)!.label

function SpotCard({ id, onOpen }: { id: SpotId; onOpen: () => void }) {
  const s = loadEquipment()[id]
  const url = useBlobUrl(useStoredPhoto(spotPhotoKey(id), s.hasPhoto))
  return (
    <div className="card" role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => e.key === 'Enter' && onOpen()}>
      <div className="art photo">{url ? <img src={url} alt="" /> : s.hasPhoto ? '사진' : ''}</div>
      <div className="tx">
        <div className="t1">{label(id)}</div>
        <div className={`t2${spotFilled(s) ? ' pre' : ''}`}>{spotSub(id, s)}</div>
      </div>
      {spotFilled(s) ? <span className="go">›</span> : <span className="act fill">넣기</span>}
    </div>
  )
}

function SpotSheet({ id, onClose }: { id: SpotId; onClose: () => void }) {
  const saved = loadEquipment()[id]
  const [d, setD] = useState({ note: saved.note, maker: saved.maker, model: saved.model })
  const [photo, setPhoto] = useState<PhotoDraft>({ blob: null, drop: false })
  const key = spotPhotoKey(id)
  const commit = async (next: typeof saved | null) => {
    try {
      if (next === null || photo.drop) await deletePhoto(key)
      if (next && photo.blob) await putPhoto(key, photo.blob)
    } catch {
      /* 사진 저장 실패는 글 저장을 막지 않음 */
    }
    const hasPhoto = next ? (photo.blob ? true : photo.drop ? false : saved.hasPhoto) : false
    const all = loadEquipment()
    all[id] = next ? { ...next, hasPhoto } : emptySpot()
    saveEquipment(all)
    notifyChange()
    onClose()
  }
  return (
    <Sheet
      title={label(id)}
      onClose={onClose}
      foot={
        <>
          {spotFilled(saved) && (
            <Btn kind="danger" onClick={() => commit(null)}>
              지우기
            </Btn>
          )}
          <Btn kind="pri" onClick={() => commit({ note: d.note.trim(), maker: id === 'boiler' ? d.maker.trim() : '', model: id === 'boiler' ? d.model.trim() : '', hasPhoto: false })}>
            저장
          </Btn>
        </>
      }
    >
      <div className="fxform">
        <Field label="위치 메모">
          <Input label="위치 메모" value={d.note} onChange={(v) => setD({ ...d, note: v })} placeholder="예: 싱크대 아래 문 안쪽" />
        </Field>
        {id === 'boiler' && (
          <>
            <Field label="제조사">
              <Input label="제조사" value={d.maker} onChange={(v) => setD({ ...d, maker: v })} placeholder="넣기" />
            </Field>
            <Field label="모델">
              <Input label="모델" value={d.model} onChange={(v) => setD({ ...d, model: v })} placeholder="넣기" />
            </Field>
          </>
        )}
        <PhotoField storeKey={key} had={saved.hasPhoto} value={photo} onChange={setPhoto} />
      </div>
    </Sheet>
  )
}

export function Eq() {
  useStoreVersion()
  const [open, setOpen] = useState<SpotId | null>(null)
  const used = SPOTS.some((s) => spotFilled(loadEquipment()[s.id]))
  return (
    <BomFrame bom="fix">
      <FxNav on="우리 집 설비" />
      <Callout>물이 새거나 전기가 나갔을 때 찾는 곳. 글 한 줄과 사진 한 장씩 미리 남겨 두기</Callout>
      <Spacer />
      {SPOTS.map((s) => (
        <SpotCard key={s.id} id={s.id} onOpen={() => setOpen(s.id)} />
      ))}
      <Src>{used ? '보일러 제조사와 모델은 관리의 보일러 물건과 같은 값. 관리실 번호는 우리 집에서 넣기' : '관리실 번호는 우리 집에서 넣기'}</Src>
      {open && <SpotSheet id={open} onClose={() => setOpen(null)} />}
    </BomFrame>
  )
}
