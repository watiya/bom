// 백업 · 복원: `bom:` 로 시작하는 저장 키 전부를 JSON 파일 하나로 (BOM-IA 4-1, SH-BAK). 사진(IndexedDB)은 담지 않는다
import { ALL_IDS, todayStr, type ServiceId } from './services'

export const BACKUP_APP = 'bom'
export const BACKUP_VERSION = 1

export interface BackupFile {
  app: typeof BACKUP_APP
  version: number
  /** 만든 때 ISO */
  at: string
  /** 저장 키 → 저장된 글(JSON 문자열 그대로) */
  keys: Record<string, string>
}

type Store = Pick<Storage, 'length' | 'key' | 'getItem'>

/** 백업 · 지우기 대상 키. 개발용 `bom:dev:` 는 뺀다 */
export const isBomKey = (k: string) => k.startsWith('bom:') && !k.startsWith('bom:dev:')

export function bomKeys(storage: Store): string[] {
  const out: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (k && isBomKey(k)) out.push(k)
  }
  return out.sort()
}

export function makeBackup(storage: Store, now = new Date()): BackupFile {
  const keys: Record<string, string> = {}
  for (const k of bomKeys(storage)) {
    const v = storage.getItem(k)
    if (v !== null) keys[k] = v
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, at: now.toISOString(), keys }
}

export const serializeBackup = (b: BackupFile) => JSON.stringify(b, null, 2)

/** 파일 글을 읽어 검사한다. 봄 백업이 아니거나 깨졌으면 null */
export function parseBackup(text: string): BackupFile | null {
  try {
    const r = JSON.parse(text) as Partial<BackupFile>
    if (!r || r.app !== BACKUP_APP || typeof r.version !== 'number' || r.version > BACKUP_VERSION) return null
    if (!r.keys || typeof r.keys !== 'object' || Array.isArray(r.keys)) return null
    const keys: Record<string, string> = {}
    for (const [k, v] of Object.entries(r.keys)) if (isBomKey(k) && typeof v === 'string') keys[k] = v
    return { app: BACKUP_APP, version: r.version, at: typeof r.at === 'string' ? r.at : '', keys }
  } catch {
    return null
  }
}

/** 최근 본 것처럼 사용자가 남긴 기록이 아닌 목록 */
const NOT_RECORDS = ['bom:discard-recent:v1']

/** 봄별 기록 건수 미리보기. 목록(배열)만 줄 수로 센다. 설정 묶음의 칸 수는 기록 수가 아니라서 세지 않는다 */
export function countByBom(b: BackupFile): Record<ServiceId, number> {
  const out = Object.fromEntries(ALL_IDS.map((id) => [id, 0])) as Record<ServiceId, number>
  for (const [k, v] of Object.entries(b.keys)) {
    const id = ALL_IDS.find((x) => k.startsWith(`bom:${x}-`))
    if (!id || NOT_RECORDS.includes(k)) continue
    try {
      const j: unknown = JSON.parse(v)
      if (Array.isArray(j)) out[id] += j.length
    } catch {
      /* 깨진 값은 세지 않음 */
    }
  }
  return out
}

type Writable = Store & Pick<Storage, 'setItem' | 'removeItem'>

/** 덮어쓰기: 이 기기의 봄 키를 모두 지우고 파일 것으로 채운다. 도중에 막히면(저장 공간 부족) 있던 기록을 되돌리고 던진다 */
export function applyBackup(b: BackupFile, storage: Writable) {
  const old = makeBackup(storage).keys
  const fill = (keys: Record<string, string>) => {
    clearBom(storage)
    for (const [k, v] of Object.entries(keys)) storage.setItem(k, v)
  }
  try {
    fill(b.keys)
  } catch (e) {
    fill(old)
    throw e
  }
}

/** 한 동작이 바꾼 키만 앞 값으로 되돌리는 함수를 만든다. 바뀐 것이 없으면 null (메인 「했음」 되돌리기) */
export function undoOf(act: () => void, storage: Writable): (() => void) | null {
  const old = makeBackup(storage).keys
  act()
  const now = makeBackup(storage).keys
  const changed = [...new Set([...Object.keys(old), ...Object.keys(now)])].filter((k) => old[k] !== now[k])
  if (!changed.length) return null
  return () => {
    for (const k of changed) {
      if (k in old) storage.setItem(k, old[k])
      else storage.removeItem(k)
    }
  }
}

/** 기록 지우기: 봄 키 전부 */
export function clearBom(storage: Store & Pick<Storage, 'removeItem'>) {
  for (const k of bomKeys(storage)) storage.removeItem(k)
}

/** 파일 이름의 날짜는 이 기기 날짜 (UTC 로 적으면 오전 9시 전에 하루 어긋남) */
export const backupFileName = (d = new Date()) => `bom-backup-${todayStr(d)}.json`
