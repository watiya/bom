// 고장 봄 안에서 같이 쓰는 조각: 전환 칩 · 증상 줄 · 단계 · 사진 칸
import { useEffect, useRef, useState } from 'react'
import { Link, navigate } from '../../router'
import { Act, Pills } from '../../ui'
import type { Step, Symptom } from './data'
import { GROUP_LABEL } from './logic'
import { getPhoto, shrink } from './photos'

export const artSrc = (id: string) => `/fix/art/${id}.webp`

const NAV: Record<string, string> = { 증상: '/fix', '우리 집 설비': '/fix/equipment', '고친 기록': '/fix/log' }

/** 봄 안 전환: 증상 · 우리 집 설비 · 고친 기록 */
export const FxNav = ({ on }: { on: keyof typeof NAV }) => <Pills items={Object.keys(NAV)} on={on} onPick={(t) => navigate(NAV[t])} />

export const Spacer = () => <div className="spacer" />

/** 증상 목록 한 줄 */
export const SymptomRow = ({ s }: { s: Symptom }) => (
  <Link to={`/fix/${s.id}`} className="card">
    <div className="art img">
      <img src={artSrc(s.id)} alt="" />
    </div>
    <div className="tx">
      <div className="t1 row">
        {s.title}
        {s.danger && <span className="tag warn">주의</span>}
        <span className="tag">{GROUP_LABEL[s.group]}</span>
      </div>
      <div className="t2">{s.summary}</div>
    </div>
    <span className="go">›</span>
  </Link>
)

/** 번호 달린 단계 줄 (카드 안) */
export const Steps = ({ steps }: { steps: Step[] }) => (
  <>
    {steps.map((s, i) => (
      <div className="tr" key={i}>
        <span className="sn">{i + 1}</span>
        <div className="tx">
          <div className="t1">{s.text}</div>
          {s.tip && <div className="t2">{s.tip}</div>}
        </div>
      </div>
    ))}
  </>
)

/** Blob 을 화면에 보일 주소로 */
export function useBlobUrl(blob: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!blob) return setUrl(null)
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}

/** 저장된 사진 하나를 읽어 온다 (없으면 null) */
export function useStoredPhoto(key: string, has: boolean): Blob | null {
  const [blob, setBlob] = useState<Blob | null>(null)
  useEffect(() => {
    if (!has) return setBlob(null)
    let live = true
    getPhoto(key).then((b) => live && setBlob(b)).catch(() => {})
    return () => {
      live = false
    }
  }, [key, has])
  return blob
}

export interface PhotoDraft {
  /** 새로 고른 사진 */
  blob: Blob | null
  /** 저장된 사진을 뺄지 */
  drop: boolean
}

/** 시트 안 사진 한 장 칸: 넣기 · 바꾸기 · 빼기 */
export function PhotoField({ storeKey, had, value, onChange }: { storeKey: string; had: boolean; value: PhotoDraft; onChange: (v: PhotoDraft) => void }) {
  const stored = useStoredPhoto(storeKey, had)
  const [err, setErr] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const shown = value.blob ?? (value.drop ? null : stored)
  const url = useBlobUrl(shown)
  const pick = async (f: File | undefined) => {
    if (!f) return
    setErr(false)
    try {
      onChange({ blob: await shrink(f), drop: false })
    } catch {
      setErr(true)
    }
  }
  return (
    <div className="field">
      <label>사진 한 장</label>
      {url && <img className="photo-prev" src={url} alt="" />}
      <div className="row2">
        <Act onClick={() => file.current?.click()}>{url ? '사진 바꾸기' : '사진 넣기'}</Act>
        {url && (
          <Act q onClick={() => onChange({ blob: null, drop: true })}>
            사진 빼기
          </Act>
        )}
      </div>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ''))} />
      {err && <p className="src">사진을 읽지 못함</p>}
    </div>
  )
}
