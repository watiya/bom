// ST 설정 · SH-BAK 백업 · 복원 · 기록 지우기. 시안 common/ST.html · SH.html (BOM-IA 3-4)
import { useRef, useState } from 'react'
import { Link } from '../router'
import { Btn, Callout, Dialog, Dot, Icon, Screen, Sheet, SubHeader, Tab } from '../ui'
import { ALL_IDS, SERVICES, tabIds } from '../lib/services'
import { resetCache, useServices } from '../lib/store'
import { applyBackup, backupFileName, clearBom, countByBom, makeBackup, parseBackup, serializeBackup, type BackupFile } from '../lib/backup'

const INFO: Record<string, string> = { move: '실거래', shop: '가격', fix: '시세', care: '주기 출처', discard: '자료 기준일', save: '요금표 시행일', split: '계산 방법' }
const INFO_ORDER = ['move', 'shop', 'fix', 'care', 'discard', 'save', 'split'] as const

async function dropPhotos() {
  // 사진(IndexedDB `bom`)도 함께 비운다. 없으면 건너뜀
  await new Promise<void>((done) => {
    const r = indexedDB.deleteDatabase('bom')
    r.onsuccess = r.onerror = r.onblocked = () => done()
  })
}

function download(b: BackupFile) {
  const url = URL.createObjectURL(new Blob([serializeBackup(b)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = backupFileName()
  a.click()
  URL.revokeObjectURL(url)
}

export function Settings() {
  const s = useServices()
  const [layer, setLayer] = useState<'bak' | 'import' | 'clear' | null>(null)
  const [file, setFile] = useState<BackupFile | null>(null)
  const [bad, setBad] = useState(false)
  const pick = useRef<HTMLInputElement>(null)

  const onFile = async (f?: File) => {
    if (!f) return
    const b = parseBackup(await f.text())
    setBad(!b)
    if (b) {
      setFile(b)
      setLayer('import')
    }
  }
  const overwrite = () => {
    if (!file) return
    applyBackup(file, localStorage)
    resetCache()
    window.location.assign('/')
  }
  const wipe = async () => {
    clearBom(localStorage)
    await dropPhotos()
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
          <button type="button" className="lr" onClick={() => setLayer('bak')}>
            <div className="tx">
              <div className="t1">백업 · 복원</div>
            </div>
            <span className="go">›</span>
          </button>
          <div className="lr">
            <div className="tx">
              <div className="t1">일정 캘린더로 내보내기</div>
              <div className="t2">관리 다가오는 일 · .ics 파일</div>
            </div>
            <span className="v">준비 중</span>
          </div>
        </div>
        <div className="sec">
          <h2>정보 · 출처</h2>
        </div>
        <div className="tl">
          {INFO_ORDER.map((id) => (
            <div key={id} className="lr" style={{ minHeight: 52, paddingTop: 8, paddingBottom: 8 }}>
              <span style={{ color: `var(--ink-${SERVICES[id].short})`, display: 'flex' }}>
                <Icon name={SERVICES[id].short} />
              </span>
              <div className="tx">
                <div className="t1" style={{ fontSize: 15 }}>
                  {SERVICES[id].name}
                </div>
              </div>
              <span className="v">{INFO[id]}</span>
            </div>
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
            파일 하나에 봄 일곱 전부 담김. 둘이 쓰는 집도 이 파일로 옮기기
          </p>
          <div className="tl">
            <button type="button" className="lr" onClick={() => download(makeBackup(localStorage))}>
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
          {bad && <Callout style={{ marginTop: 12 }}>봄 백업 파일이 아님</Callout>}
        </Sheet>
      )}
      {layer === 'import' && counts && (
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
            봄별 건수 미리보기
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
          <Callout style={{ marginTop: 12 }}>가져오면 이 기기의 기록을 덮어씀</Callout>
        </Sheet>
      )}
      {layer === 'clear' && (
        <Dialog title="기록 지우기" text="봄 일곱의 기록이 이 기기에서 지워짐. 되돌릴 수 없음" onClose={() => setLayer(null)}>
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
