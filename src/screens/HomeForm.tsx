// HO 우리 집 · SH-HOME 우리 집 묻기. 시안 common/HO.html · SH.html (BOM-IA 3-4, 4-1)
import { useState, type MouseEvent } from 'react'
import { Link, goBack, useLeaveGuard } from '../router'
import { Btn, Callout, Field, Opts, Screen, Sheet, Src, SubHeader, Tab, useChanged } from '../ui'
import { tabIds } from '../lib/services'
import { setHome, useHome, useServices } from '../lib/store'
import { CONTRACT_LABEL, CONTRACT_ORDER, DWELLING_LABEL, DWELLING_ORDER, cleanHome, isEmptyHome, showsLease, type HomeData } from '../lib/home'

const contractItems = CONTRACT_ORDER.map((id) => ({ id, label: CONTRACT_LABEL[id] }))
const dwellingItems = DWELLING_ORDER.map((id) => ({ id, label: DWELLING_LABEL[id] }))

type Key = 'address' | 'moveDate' | 'expiry' | 'landlord' | 'mgmt'

/** 줄 목록 한 줄: 이름 + 오른쪽 입력 + 꺾쇠 (시안 .lr). 비면 「넣기」. 빈 날짜 칸은 mm/dd/yyyy 대신 「넣기」를 얹는다 */
function Line({ label, type = 'text', value, onChange }: { label: string; type?: string; value: string; onChange: (v: string) => void }) {
  const date = type === 'date'
  const openPicker = (e: MouseEvent<HTMLInputElement>) => {
    try {
      e.currentTarget.showPicker?.()
    } catch {
      /* 달력을 못 띄우는 브라우저는 칸에 직접 넣기 */
    }
  }
  return (
    <label className="lr in">
      <div className="tx">
        <div className="t1">{label}</div>
      </div>
      <div className="fi">
        <input
          type={type}
          className={date && !value ? 'none' : undefined}
          value={value}
          max={date ? '2099-12-31' : undefined}
          placeholder="넣기"
          aria-label={label}
          onClick={date ? openPicker : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
        {date && !value && (
          <span className="put" aria-hidden="true">
            넣기
          </span>
        )}
      </div>
      <span className="go">›</span>
    </label>
  )
}

function useDraft(start?: HomeData) {
  const saved = useHome()
  const [d, setD] = useState<HomeData>(start ?? saved)
  const set = <K extends keyof HomeData>(k: K, v: HomeData[K]) => setD((x) => ({ ...x, [k]: v }))
  return { d, set, saved }
}

export function HomeForm() {
  const s = useServices()
  const { d, set, saved } = useDraft()
  // 고친 것이 있을 때만 저장. 모두 비운 것도 고친 것이라 저장할 수 있다
  const dirty = JSON.stringify(cleanHome(d)) !== JSON.stringify(cleanHome(saved))
  useLeaveGuard(dirty, '저장하지 않은 값이 있음. 저장하지 않고 나가기')
  const lines = (keys: Key[]) => keys.map((k) => ({ k, ...LINES[k] }))
  const rows = lines(showsLease(d) ? ['address', 'moveDate', 'expiry', 'landlord', 'mgmt'] : ['address', 'moveDate', 'mgmt'])
  const save = () => {
    setHome(cleanHome(d))
    goBack(true)
  }
  return (
    <Screen>
      <SubHeader back="뒤로" title="우리 집" right={<Btn kind="ink" sm dis={!dirty} onClick={save}>저장</Btn>} />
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
            이사 단계, 수리비 낼 사람, 관리의 만기 일정, 버리기의 동네와 기한, 아끼기 항목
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
 * title · note 는 연 자리에 맞춘 제목과 안내. start 를 주면 저장된 값 대신 그 값을 채워 연다(저장을 눌러야 우리 집에 남음).
 * newAddress 를 주면 적어 둔 주소를 새 집으로 바꿀지 묻는다.
 * lease = 주소 · 계약 유형 · 이사일 · 계약 만기일(계약 확인), dwelling = 사는 집(아끼기 항목 구성)
 */
export function HomeSheet({ fields, title, note, start, newAddress, onClose, onSaved }: { fields: 'lease' | 'dwelling'; title?: string; note?: string; start?: HomeData; newAddress?: string; onClose: () => void; onSaved?: () => void }) {
  const { d, set } = useDraft(start)
  const dirty = useChanged(d)
  const lease = fields === 'lease'
  const [oldAddress] = useState(d.address)
  const asks = !!newAddress && !!oldAddress && oldAddress !== newAddress
  const save = () => {
    setHome(cleanHome(d))
    onSaved?.()
    onClose()
  }
  return (
    <Sheet
      title={title ?? (lease ? '우리 집 넣기' : '사는 집')}
      dirty={dirty}
      onClose={onClose}
      foot={
        <Btn kind="ink" onClick={save}>
          저장
        </Btn>
      }
    >
      <p className="note" style={{ marginTop: 2 }}>
        {note ?? (lease ? '이사 단계와 계약 확인에 쓰는 값' : '아끼기 항목 구성에 쓰는 값')}
      </p>
      {lease ? (
        <>
          <div className="tl">
            <Line label="주소" value={d.address} onChange={(v) => set('address', v)} />
          </div>
          {asks && (
            <Field label="우리 집 주소 바꾸기">
              <Opts
                items={[
                  { id: 'keep', label: '지금 주소 그대로' },
                  { id: 'new', label: '새 집으로' },
                ]}
                on={d.address === oldAddress ? 'keep' : 'new'}
                onPick={(v) => v && set('address', v === 'keep' ? oldAddress : newAddress)}
              />
              <Src>새 집은 후보 이름으로 채움. 구 이름까지 적으면 버리기의 동네에도 쓰임</Src>
            </Field>
          )}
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
