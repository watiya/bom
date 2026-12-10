// HO 우리 집 · SH-HOME 우리 집 묻기. 시안 common/HO.html · SH.html (BOM-IA 3-4, 4-1)
import { useState } from 'react'
import { Link, navigate } from '../router'
import { Btn, Callout, Field, Opts, Screen, Sheet, Src, SubHeader, Tab } from '../ui'
import { tabIds } from '../lib/services'
import { setHome, useHome, useServices } from '../lib/store'
import { CONTRACT_LABEL, CONTRACT_ORDER, DWELLING_LABEL, DWELLING_ORDER, cleanHome, isEmptyHome, showsLease, type HomeData } from '../lib/home'

const contractItems = CONTRACT_ORDER.map((id) => ({ id, label: CONTRACT_LABEL[id] }))
const dwellingItems = DWELLING_ORDER.map((id) => ({ id, label: DWELLING_LABEL[id] }))

type Key = 'address' | 'moveDate' | 'expiry' | 'landlord' | 'mgmt'

/** 줄 목록 한 줄: 이름 + 오른쪽 입력 + 꺾쇠 (시안 .lr). 비면 「넣기」 */
function Line({ label, type = 'text', value, onChange }: { label: string; type?: string; value: string; onChange: (v: string) => void }) {
  // 비어 있는 날짜 칸은 글 칸으로 두었다가 눌렀을 때 날짜 고르기로 바꾼다 (mm/dd/yyyy 가 보이지 않게)
  const [focus, setFocus] = useState(false)
  const shown = type === 'date' && !value && !focus ? 'text' : type
  return (
    <label className="lr">
      <div className="tx">
        <div className="t1">{label}</div>
      </div>
      <input type={shown} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} value={value} placeholder="넣기" aria-label={label} onChange={(e) => onChange(e.target.value)} />
      <span className="go">›</span>
    </label>
  )
}

function useDraft() {
  const saved = useHome()
  const [d, setD] = useState<HomeData>(saved)
  const set = <K extends keyof HomeData>(k: K, v: HomeData[K]) => setD((x) => ({ ...x, [k]: v }))
  return { d, set, saved }
}

export function HomeForm() {
  const s = useServices()
  const { d, set, saved } = useDraft()
  const empty = isEmptyHome(d)
  const lines = (keys: Key[]) => keys.map((k) => ({ k, ...LINES[k] }))
  const rows = lines(showsLease(d) ? ['address', 'moveDate', 'expiry', 'landlord', 'mgmt'] : ['address', 'moveDate', 'mgmt'])
  const save = () => {
    setHome(cleanHome(d))
    if (window.history.length > 1) window.history.back()
    else navigate('/')
  }
  return (
    <Screen>
      <SubHeader back="뒤로" title="우리 집" right={<Btn kind="ink" sm dis={empty} onClick={save}>저장</Btn>} />
      <div className="body">
        <p className="note">{isEmptyHome(saved) ? '한 번 넣으면 모든 봄이 씀' : '넣은 값을 모든 봄이 씀'}</p>
        <Field label="계약 유형">
          <Opts items={contractItems} on={d.contract} onPick={(v) => set('contract', v)} />
        </Field>
        <Field label="사는 집">
          <Opts items={dwellingItems} on={d.dwelling} onPick={(v) => set('dwelling', v)} />
        </Field>
        <div className="tl" style={{ marginTop: 18 }}>
          {rows.map((r) => (
            <Line key={r.k} label={r.label} type={r.type} value={d[r.k]} onChange={(v) => set(r.k, v)} />
          ))}
        </div>
        {!showsLease(d) && <Src>자가는 만기일과 집주인 칸 없음</Src>}
        {!isEmptyHome(saved) && showsLease(saved) && (
          <Callout style={{ marginTop: 14 }}>
            <b>바로 바뀌는 곳</b>
            <br />
            이사 단계, 누가 내나, 관리 만기 줄, 버리기 동네 처음 값, 버릴 목록 기한, 아끼기 항목 구성
          </Callout>
        )}
        <div className="tl" style={{ marginTop: 14 }}>
          <Link to="/settings" className="lr">
            <div className="tx">
              <div className="t1">설정</div>
            </div>
            <span className="go">›</span>
          </Link>
        </div>
      </div>
      <Tab keys={tabIds(s)} active={null} />
    </Screen>
  )
}

const LINES: Record<Key, { label: string; type?: string }> = {
  address: { label: '주소' },
  moveDate: { label: '이사일', type: 'date' },
  expiry: { label: '계약 만기일', type: 'date' },
  landlord: { label: '집주인 연락처', type: 'tel' },
  mgmt: { label: '관리실 번호', type: 'tel' },
}

/**
 * SH-HOME: 그 순간에 필요한 칸만 묻는 시트. 봄 화면에서 `<HomeSheet fields="lease" onClose=.. />` 로 부른다.
 * lease = 주소 · 계약 유형 · 이사일 · 계약 만기일(계약 확인), dwelling = 사는 집(아끼기 항목 구성)
 */
export function HomeSheet({ fields, onClose, onSaved }: { fields: 'lease' | 'dwelling'; onClose: () => void; onSaved?: () => void }) {
  const { d, set } = useDraft()
  const lease = fields === 'lease'
  const save = () => {
    setHome(cleanHome(d))
    onSaved?.()
    onClose()
  }
  return (
    <Sheet
      title={lease ? '우리 집 넣기' : '사는 집'}
      onClose={onClose}
      foot={
        <Btn kind="ink" onClick={save}>
          저장
        </Btn>
      }
    >
      <p className="note" style={{ marginTop: 2 }}>
        {lease ? '계약 확인에 필요한 칸만 묻는 중' : '아끼기 항목 구성에 필요한 칸만 묻는 중'}
      </p>
      {lease ? (
        <>
          <div className="tl">
            <Line label="주소" value={d.address} onChange={(v) => set('address', v)} />
          </div>
          <Field label="계약 유형">
            <Opts items={contractItems} on={d.contract} onPick={(v) => set('contract', v)} />
          </Field>
          <div className="tl" style={{ marginTop: 16 }}>
            <Line label="이사일" type="date" value={d.moveDate} onChange={(v) => set('moveDate', v)} />
            {showsLease(d) && <Line label="계약 만기일" type="date" value={d.expiry} onChange={(v) => set('expiry', v)} />}
          </div>
        </>
      ) : (
        <Field label="사는 집">
          <Opts items={dwellingItems} on={d.dwelling} onPick={(v) => set('dwelling', v)} />
        </Field>
      )}
    </Sheet>
  )
}
