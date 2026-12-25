// ST 설정 · SH-BAK 백업 · 복원 · 기록 지우기. 시안 common/ST.html · SH.html (BOM-IA 3-4)
import { useRef, useState, type ReactNode } from 'react'
import { Link } from '../router'
import { Btn, Callout, Dialog, Dot, Icon, Screen, Sheet, SubHeader, Tab } from '../ui'
import { ALL_IDS, SERVICES, tabIds, todayStr, type ServiceId } from '../lib/services'
import { dropAllPhotos } from '../lib/photos'
import { resetCache, useHome, useServices } from '../lib/store'
import { applyBackup, backupFileName, clearBom, countByBom, makeBackup, parseBackup, serializeBackup, type BackupFile } from '../lib/backup'
import { HOME_KEY, normalizeHome, isEmptyHome } from '../lib/home'
import { careEvents } from '../boms/care/ics'
import { exportCareIcs } from '../boms/care/items'
import { useItems } from '../boms/care/store'
import { SOURCES } from './sources'

const INFO_ORDER = ['move', 'shop', 'fix', 'care', 'discard', 'save', 'split'] as const

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  // 바로 거두면 받기가 끊기는 브라우저가 있다
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

/** 파일에 우리 집 값이 있나 */
function hasHome(b: BackupFile): boolean {
  try {
    return !isEmptyHome(normalizeHome(JSON.parse(b.keys[HOME_KEY] ?? 'null')))
  } catch {
    return false
  }
}

/** 한 줄 안쪽: 이름 + 설명 */
const Tx = ({ t1, t2 }: { t1: ReactNode; t2?: ReactNode }) => (
  <div className="tx">
    <div className="t1">{t1}</div>
    {t2 && <div className="t2">{t2}</div>}
  </div>
)

export function Settings() {
  const s = useServices()
  const [layer, setLayer] = useState<'bak' | 'import' | 'clear' | null>(null)
  const [info, setInfo] = useState<ServiceId | null>(null)
  const [file, setFile] = useState<BackupFile | null>(null)
  const [msg, setMsg] = useState('')
  const events = careEvents(useItems(), useHome(), todayStr())
  const [made, setMade] = useState<number | null>(null)
  const pick = useRef<HTMLInputElement>(null)

  const onFile = async (f?: File) => {
    if (!f) return
    const b = parseBackup(await f.text().catch(() => ''))
    if (!b) return setMsg('봄 백업 파일이 아님. 이 기기의 기록은 그대로')
    if (!Object.keys(b.keys).length) return setMsg('담긴 기록이 없는 파일. 이 기기의 기록은 그대로')
    setMsg('')
    setFile(b)
    setLayer('import')
  }
  const overwrite = () => {
    if (!file) return
    try {
      applyBackup(file, localStorage)
    } catch {
      setMsg('저장 공간이 모자라 가져오지 못함. 이 기기의 기록은 그대로')
      return setLayer('bak')
    }
    resetCache()
    window.location.assign('/')
  }
  const openBak = () => {
    setMsg('')
    setLayer('bak')
  }
  const wipe = async () => {
    clearBom(localStorage)
    await dropAllPhotos()
    resetCache()
    window.location.assign('/')
  }
  const counts = file ? countByBom(file) : null

  return (
    <Screen>
      <SubHeader back="뒤로" title="설정" />
      <div className="body">
        <div className="tl" style={{ marginTop: 6 }}>
          <Link to="/edit" className="lr">
            <div className="tx">
              <div className="t1">봄 편집</div>
            </div>
            <span className="go">›</span>
          </Link>
          <button type="button" className="lr" onClick={openBak}>
            <div className="tx">
              <div className="t1">백업 · 복원</div>
            </div>
            <span className="go">›</span>
          </button>
          {events.length > 0 ? (
            <button type="button" className="lr" onClick={() => setMade(exportCareIcs())}>
              <Tx t1="일정 캘린더로 내보내기" t2={<span role="status">{made === null ? `관리 다가오는 일 ${events.length}개 · .ics 파일` : made ? `일정 ${made}개를 파일로 만듦` : '담을 일정이 없음'}</span>} />
              <span className="go">›</span>
            </button>
          ) : (
            <Link to="/care" className="lr">
              <Tx t1="일정 캘린더로 내보내기" t2="담을 일정이 없음 · 관리에서 넣기" />
              <span className="go">›</span>
            </Link>
          )}
        </div>
        <div className="sec">
          <h2>정보 · 출처</h2>
        </div>
        <div className="tl">
          {INFO_ORDER.map((id) => (
            <button key={id} type="button" className="lr" style={{ minHeight: 52, paddingTop: 8, paddingBottom: 8 }} onClick={() => setInfo(id)}>
              <span style={{ color: `var(--ink-${SERVICES[id].short})`, display: 'flex' }}>
                <Icon name={SERVICES[id].short} />
              </span>
              <div className="tx">
                <div className="t1" style={{ fontSize: 15 }}>
                  {SERVICES[id].name}
                </div>
              </div>
              <span className="v">{SOURCES[id].name}</span>
              <span className="go">›</span>
            </button>
          ))}
        </div>
        <div className="tl" style={{ marginTop: 14 }}>
          <button type="button" className="lr" onClick={() => setLayer('clear')}>
            <div className="tx">
              <div className="t1" style={{ color: '#c4271c' }}>
                기록 지우기
              </div>
            </div>
            <span className="go">›</span>
          </button>
        </div>
      </div>
      <Tab keys={tabIds(s)} active={null} />
      <input ref={pick} type="file" accept="application/json,.json" hidden onChange={(e) => (onFile(e.target.files?.[0]), (e.target.value = ''))} />

      {layer === 'bak' && (
        <Sheet title="백업 · 복원" onClose={() => setLayer(null)}>
          <p className="note" style={{ marginTop: 2 }}>
            파일 하나에 봄 일곱의 기록과 우리 집 값이 담김. 사진은 안 담김
          </p>
          <div className="tl">
            <button type="button" className="lr" onClick={() => download(backupFileName(), serializeBackup(makeBackup(localStorage)), 'application/json')}>
              <span style={{ display: 'flex' }}>
                <Icon name="file" />
              </span>
              <div className="tx">
                <div className="t1">파일로 내보내기</div>
              </div>
              <span className="go">›</span>
            </button>
            <button type="button" className="lr" onClick={() => pick.current?.click()}>
              <span style={{ display: 'flex' }}>
                <Icon name="file" />
              </span>
              <div className="tx">
                <div className="t1">파일 가져오기</div>
                <div className="t2">덮어쓰기 전 확인 한 번</div>
              </div>
              <span className="go">›</span>
            </button>
          </div>
          <div role="status">{msg && <Callout style={{ marginTop: 12 }}>{msg}</Callout>}</div>
        </Sheet>
      )}
      {layer === 'import' && file && counts && (
        <Sheet
          title="가져올 내용 확인"
          onClose={() => setLayer(null)}
          foot={
            <>
              <Btn onClick={() => setLayer(null)}>취소</Btn>
              <Btn kind="ink" onClick={overwrite}>
                덮어쓰기
              </Btn>
            </>
          }
        >
          <p className="note" style={{ marginTop: 2 }}>
            {file.at && !Number.isNaN(Date.parse(file.at)) ? `${todayStr(new Date(file.at))} 백업 · ` : ''}
            {hasHome(file) ? '우리 집 값 있음' : '우리 집 값 없음'}
          </p>
          <div className="tl">
            {ALL_IDS.map((id) => (
              <div key={id} className="tr" style={{ minHeight: 44, paddingTop: 6, paddingBottom: 6 }}>
                <Dot bom={id} />
                <div className="tx">
                  <div className="t1" style={{ fontSize: 15 }}>
                    {SERVICES[id].name}
                  </div>
                </div>
                <span className="v">{counts[id]}건</span>
              </div>
            ))}
          </div>
          <Callout style={{ marginTop: 12 }}>가져오면 이 기기의 기록을 덮어씀. 되돌릴 수 없음</Callout>
        </Sheet>
      )}
      {info && (
        <Sheet title={`${SERVICES[info].name} · ${SOURCES[info].name}`} onClose={() => setInfo(null)}>
          <p className="note" style={{ marginTop: 2 }}>
            {SOURCES[info].note}
          </p>
          <div className="tl">
            {SOURCES[info].rows.map((r, i) =>
              r.url ? (
                <a key={i} href={r.url} target="_blank" rel="noreferrer" className="lr" aria-label={`${r.title} 새 창으로 열기`}>
                  <Tx t1={r.title} t2={r.sub} />
                  <span className="go">›</span>
                </a>
              ) : (
                <div key={i} className="lr">
                  <Tx t1={r.title} t2={r.sub} />
                </div>
              ),
            )}
          </div>
        </Sheet>
      )}
      {layer === 'clear' && (
        <Dialog title="기록 지우기" text="봄 일곱의 기록과 우리 집 값, 사진이 이 기기에서 지워짐. 되돌릴 수 없음" onClose={() => setLayer(null)}>
          <button type="button" className="btn" onClick={() => setLayer(null)}>
            취소
          </button>
          <button type="button" className="btn ink" style={{ background: '#c4271c' }} onClick={wipe}>
            지우기
          </button>
        </Dialog>
      )}
    </Screen>
  )
}
