// FX-LOG 고친 기록: 올해 수리비 · 기록 목록 · 내보내기 · 재점검 일정 · 버리는 법 (시안 fix/FX-LOG.html)
import { cut, enc } from '../../lib/text'
import { useLayoutEffect, useState } from 'react'
import { dropQuery, navigate } from '../../router'
import { BomFrame } from '../shared'
import { Act, AskLeave, Btn, Dialog, Empty, Field, Input, Opts, Sheet } from '../../ui'
import { enable, todayStr } from '../../lib/services'
import { getServices, notifyChange, setServices, useHome, useServices, useStoreVersion } from '../../lib/store'
import { symptoms } from './data'
import { METHOD_LABEL, PAYER_LABEL, addEntry, loadLog, newId, parseNewParam, removeEntry, saveLog, toCsv, updateEntry, won, yearSummary, type LogEntry, type LogInput, type Method, type Payer } from './log'
import { searchItems } from '../discard/logic'
import { discardHref } from './logic'
import { FxNav, PhotoField, Spacer, useBlobUrl, useStoredPhoto, type PhotoDraft } from './parts'
import { deletePhoto, logPhotoKey, putPhoto } from './photos'

const CUSTOM = '__custom'
const methodItems = (Object.keys(METHOD_LABEL) as Method[]).map((id) => ({ id, label: METHOD_LABEL[id] }))
const payerItems = (Object.keys(PAYER_LABEL) as Payer[]).map((id) => ({ id, label: PAYER_LABEL[id] }))
const dot = (d: string) => d.replaceAll('-', '.')

interface Draft {
  id: string | null
  date: string
  pick: string
  custom: string
  method: Method
  cost: string
  payer: Payer
  vendor: string
  phone: string
  memo: string
  hadPhoto: boolean
}

const blank = (symptomId?: string | null): Draft => ({
  id: null,
  date: todayStr(),
  pick: symptoms.some((s) => s.id === symptomId) ? symptomId! : '',
  custom: '',
  method: 'self',
  cost: '',
  payer: 'me',
  vendor: '',
  phone: '',
  memo: '',
  hadPhoto: false,
})

function fromEntry(e: LogEntry): Draft {
  const known = !!e.symptomId && symptoms.some((s) => s.id === e.symptomId)
  return { id: e.id, date: e.date, pick: known ? e.symptomId! : CUSTOM, custom: known ? '' : e.title, method: e.method, cost: e.cost ? String(e.cost) : '', payer: e.payer, vendor: e.vendor, phone: e.phone, memo: e.memo, hadPhoto: e.hasPhoto }
}

function Form({ initial, own, onSave, onDelete, onClose }: { initial: Draft; own: boolean; onSave: (d: Draft, photo: PhotoDraft) => void; onDelete?: () => void; onClose: () => void }) {
  const [d, setD] = useState(initial)
  const [photo, setPhoto] = useState<PhotoDraft>({ blob: null, drop: false })
  const [ask, setAsk] = useState<'del' | 'leave' | null>(null)
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }))
  const title = d.pick === CUSTOM || !d.pick ? d.custom.trim() : (symptoms.find((s) => s.id === d.pick)?.title ?? '')
  const today = todayStr()
  const future = d.date > today
  const valid = title.length > 0 && !!d.date && !future
  const dirty = !!photo.blob || (photo.drop && d.hadPhoto) || (Object.keys(d) as (keyof Draft)[]).some((k) => d[k] !== initial[k])
  const save = () => {
    if (!valid || busy) return
    setBusy(true) // 두 번 눌러 두 건이 되지 않게
    onSave(d, photo)
  }
  return (
    <>
      <Sheet
        title={d.id ? '기록 고치기' : '기록 추가'}
        onClose={() => (dirty ? setAsk('leave') : onClose())}
        foot={
          <Btn kind="pri" dis={!valid || busy} onClick={save}>
            저장
          </Btn>
        }
      >
        <div className="fxform">
          <Field label="날짜">
            <input className="inp val" aria-label="날짜" type="date" max={today} value={d.date} onChange={(e) => set('date', e.target.value)} />
            {future && (
              <p className="src err" role="alert">
                오늘까지만 넣을 수 있음
              </p>
            )}
          </Field>
          <Field label="증상">
            <select className="inp val" aria-label="증상" value={d.pick} onChange={(e) => set('pick', e.target.value)}>
              <option value="" disabled>
                증상 고르기
              </option>
              {symptoms.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
              <option value={CUSTOM}>직접 입력</option>
            </select>
          </Field>
          {d.pick === CUSTOM && (
            <Field label="증상 이름">
              <Input label="증상 이름" value={d.custom} onChange={(v) => set('custom', cut(v, 40))} placeholder="예: 방문 손잡이 헐거움" />
            </Field>
          )}
          <Field label="고친 방법">
            <Opts items={methodItems} on={d.method} onPick={(v) => v && set('method', v)} />
          </Field>
          <Field label="비용(원)">
            <Input label="비용(원)" value={d.cost ? Number(d.cost).toLocaleString('ko-KR') : ''} onChange={(v) => set('cost', v.replace(/\D/g, '').slice(0, 9))} placeholder="0" />
          </Field>
          {/* 자가는 낼 사람이 나뿐. 예전에 다르게 적은 기록은 그대로 보여 줌 */}
          {(!own || initial.payer !== 'me') && (
            <Field label="낸 사람">
              <Opts items={payerItems} on={d.payer} onPick={(v) => v && set('payer', v)} />
            </Field>
          )}
          {d.method === 'pro' && (
            <>
              <Field label="업체 이름">
                <Input label="업체 이름" value={d.vendor} onChange={(v) => set('vendor', cut(v, 30))} />
              </Field>
              <Field label="업체 전화">
                <Input label="업체 전화" type="tel" value={d.phone} onChange={(v) => set('phone', v.slice(0, 20))} />
              </Field>
            </>
          )}
          <Field label="메모">
            <textarea className="inp val" aria-label="메모" rows={3} value={d.memo} maxLength={500} placeholder="원인, 부품, 다음에 볼 것" onChange={(e) => set('memo', e.target.value)} />
          </Field>
          <PhotoField storeKey={d.id ? logPhotoKey(d.id) : ''} had={d.hadPhoto} value={photo} onChange={setPhoto} />
          {onDelete && (
            <>
              <Spacer />
              <Btn kind="danger" block onClick={() => setAsk('del')}>
                이 기록 지우기
              </Btn>
            </>
          )}
        </div>
      </Sheet>
      {ask === 'leave' && <AskLeave onStay={() => setAsk(null)} onLeave={onClose} />}
      {ask === 'del' && onDelete && (
        <Dialog
          title="기록 지우기"
          text="지우면 되돌릴 수 없음"
          onClose={() => setAsk(null)}
        >
          <Btn onClick={() => setAsk(null)}>취소</Btn>
          <Btn kind="danger" onClick={onDelete}>
            지우기
          </Btn>
        </Dialog>
      )}
    </>
  )
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 재점검 일정: 관리의 직접 일로(「고장에서」). 관리가 꺼져 있으면 켠 뒤 간다 */
function recheck(title: string) {
  setServices(enable(getServices(), 'care'))
  navigate(`/care/add?from=fix&title=${enc(`${title} 재점검`)}`)
}

const inDiscard = (q: string) => searchItems(q).length > 0

function Row({ e, own, onOpen, discardOn }: { e: LogEntry; own: boolean; onOpen: () => void; discardOn: boolean }) {
  const url = useBlobUrl(useStoredPhoto(logPhotoKey(e.id), e.hasPhoto))
  return (
    <div className="entry">
      <button type="button" className="tr" onClick={onOpen}>
        {url && <img className="thumb" src={url} alt="사진 있음" />}
        <span className="tx">
          <span className="t1">{e.title}</span>
          <span className="t2">
            {dot(e.date)} · {METHOD_LABEL[e.method]}
            {e.vendor ? ` · ${e.vendor}` : ''}
          </span>
        </span>
        <span className="v">
          {e.cost ? <b>{won(e.cost)}</b> : '비용 없음'}
          {e.cost > 0 && !(own && e.payer === 'me') && <span>{PAYER_LABEL[e.payer]} 부담</span>}
        </span>
      </button>
      <div className="acts">
        <Act onClick={() => recheck(e.title)}>재점검 일정</Act>
        {discardOn && <Act onClick={() => navigate(discardHref(e, inDiscard))}>버리는 법</Act>}
      </div>
    </div>
  )
}

export function Log() {
  useStoreVersion()
  const services = useServices()
  const own = useHome().contract === 'own'
  const [failed, setFailed] = useState(false)
  const list = loadLog()
  const [draft, setDraft] = useState<Draft | null>(() => {
    const id = parseNewParam(window.location.search)
    return id ? blank(id) : null
  })
  useLayoutEffect(dropQuery, []) // 열어 준 꼬리표는 한 번만
  // 사진을 바꾸면 목록의 작은 그림도 다시 읽게 함
  const [rev, setRev] = useState(0)
  const year = new Date().getFullYear()
  const sum = yearSummary(list, year)
  const discardOn = !services.off.includes('discard')

  const close = () => {
    setDraft(null)
  }
  const commit = (next: LogEntry[]) => {
    setRev((n) => n + 1)
    saveLog(next)
    notifyChange()
  }
  const onSave = async (d: Draft, photo: PhotoDraft) => {
    const title = d.pick === CUSTOM || !d.pick ? d.custom.trim() : symptoms.find((s) => s.id === d.pick)!.title
    const id = d.id ?? newId()
    let hasPhoto = d.hadPhoto
    let photoFailed = false
    try {
      if (photo.blob) {
        await putPhoto(logPhotoKey(id), photo.blob)
        hasPhoto = true
      } else if (photo.drop && d.hadPhoto) {
        await deletePhoto(logPhotoKey(id))
        hasPhoto = false
      }
    } catch {
      photoFailed = true // 사진만 빠지고 기록은 저장
    }
    setFailed(photoFailed)
    const input: LogInput = {
      date: d.date,
      title,
      symptomId: d.pick && d.pick !== CUSTOM ? d.pick : undefined,
      method: d.method,
      cost: Number(d.cost) || 0,
      payer: d.payer,
      vendor: d.method === 'pro' ? d.vendor.trim() : '',
      phone: d.method === 'pro' ? d.phone.trim() : '',
      memo: d.memo.trim(),
      hasPhoto,
    }
    commit(d.id ? updateEntry(list, d.id, input) : addEntry(list, input, id))
    close()
  }
  const onDelete = async () => {
    if (!draft?.id) return
    try {
      await deletePhoto(logPhotoKey(draft.id))
    } catch {
      /* 없어도 됨 */
    }
    commit(removeEntry(list, draft.id))
    close()
  }

  return (
    <BomFrame bom="fix">
      <FxNav on="고친 기록" />
      <div className="sum">
        <div className="k">올해 내가 낸 수리비</div>
        <div className="n">
          {sum.me.toLocaleString('ko-KR')}
          <small>원</small>
        </div>
        <div className="c">
          {[`기록 ${sum.count}건`, sum.landlord > 0 && `집주인 ${won(sum.landlord)}`, sum.split > 0 && `나눔 ${won(sum.split)}`].filter(Boolean).join(' · ')}
        </div>
      </div>
      <div className="btnrow">
        <Btn kind="pri" onClick={() => setDraft(blank())}>
          기록 추가
        </Btn>
        <Btn dis={list.length === 0} onClick={() => download(`고친기록-${todayStr()}.csv`, toCsv(list))}>
          내보내기
        </Btn>
      </div>
      {failed && (
        <p className="src err" role="alert">
          사진은 저장하지 못함. 기록만 저장함
        </p>
      )}
      {list.length === 0 ? (
        <>
          <Spacer />
          <Empty title="아직 고친 기록 없음" sub="고치거나 업체를 부른 날 남겨 두면, 이사 나갈 때 비용과 업체를 그대로 넘겨줄 수 있음" />
        </>
      ) : (
        <>
          <div className="sec">
            <h2>기록</h2>
            <span className="cnt">{list.length}건</span>
          </div>
          <div className="tl">
            {list.map((e) => (
              <Row key={e.id + (e.hasPhoto ? rev : '')} e={e} own={own} discardOn={discardOn} onOpen={() => setDraft(fromEntry(e))} />
            ))}
          </div>
          {!discardOn && <p className="src">버리는 법은 버리기 봄이 켜져 있을 때만 보임</p>}
        </>
      )}
      {draft && <Form key={draft.id ?? 'new'} initial={draft} own={own} onSave={onSave} onDelete={draft.id ? onDelete : undefined} onClose={close} />}
    </BomFrame>
  )
}
