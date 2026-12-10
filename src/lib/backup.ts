// 백업 · 복원: `bom:` 로 시작하는 저장 키 전부를 JSON 파일 하나로 (BOM-IA 4-1, SH-BAK). 사진(IndexedDB)은 담지 않는다
import { ALL_IDS, type ServiceId } from './services'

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

/** 봄별 건수 미리보기. 키 `bom:<봄>-<이름>:v1` 의 값이 배열이면 길이, 객체면 칸 수, 그 밖은 1 */
export function countByBom(b: BackupFile): Record<ServiceId, number> {
  const out = Object.fromEntries(ALL_IDS.map((id) => [id, 0])) as Record<ServiceId, number>
  for (const [k, v] of Object.entries(b.keys)) {
    const id = ALL_IDS.find((x) => k.startsWith(`bom:${x}-`))
    if (!id) continue
    try {
      const j: unknown = JSON.parse(v)
      out[id] += Array.isArray(j) ? j.length : j && typeof j === 'object' ? Object.keys(j).length : 1
    } catch {
      out[id] += 1
    }
  }
  return out
}

/** 덮어쓰기: 이 기기의 봄 키를 모두 지우고 파일 것으로 채운다 */
export function applyBackup(b: BackupFile, storage: Store & Pick<Storage, 'setItem' | 'removeItem'>) {
  clearBom(storage)
  for (const [k, v] of Object.entries(b.keys)) storage.setItem(k, v)
}

/** 기록 지우기: 봄 키 전부 */
export function clearBom(storage: Store & Pick<Storage, 'removeItem'>) {
  for (const k of bomKeys(storage)) storage.removeItem(k)
}

export const backupFileName = (d = new Date()) => `bom-backup-${d.toISOString().slice(0, 10)}.json`
