// 사진 IndexedDB 공용 도우미. 사진은 기기 안에만 두고, 백업 파일에는 담지 않으며(BOM-IA 4-1), 기록 지우기에서는 지운다.
// 봄마다 DB 이름이 달라(옛 저장 호환) 이름만 받아 열어 준다
export const PHOTO_DBS = ['bom-fix', 'bom-care', 'bom-move'] as const
type PhotoDb = (typeof PHOTO_DBS)[number]
const STORE = 'photos'
const opened = new Map<PhotoDb, Promise<IDBDatabase>>()

function open(db: PhotoDb): Promise<IDBDatabase> {
  let p = opened.get(db)
  if (!p) {
    p = new Promise((ok, no) => {
      const r = indexedDB.open(db, 1)
      r.onupgradeneeded = () => void r.result.createObjectStore(STORE)
      r.onsuccess = () => ok(r.result)
      r.onerror = () => {
        opened.delete(db)
        no(r.error)
      }
    })
    opened.set(db, p)
  }
  return p
}

async function run<T>(db: PhotoDb, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open(db)
  return new Promise((ok, no) => {
    const t = d.transaction(STORE, mode)
    const q = f(t.objectStore(STORE))
    t.oncomplete = () => ok(q.result)
    t.onerror = () => no(t.error)
  })
}

/** 한 봄의 사진 저장소. 키는 봄 안에서 정한 글 */
export function photoStore(db: PhotoDb) {
  return {
    put: (key: string, b: Blob) => run(db, 'readwrite', (s) => s.put(b, key)),
    get: async (key: string): Promise<Blob | null> => (await run<Blob | undefined>(db, 'readonly', (s) => s.get(key))) ?? null,
    del: (key: string) => run(db, 'readwrite', (s) => s.delete(key)),
  }
}

/** 기록 지우기: 세 사진 DB 를 모두 지운다. 열려 있는 연결은 먼저 닫는다 */
export async function dropAllPhotos(): Promise<void> {
  for (const db of PHOTO_DBS) {
    const p = opened.get(db)
    opened.delete(db)
    if (p) (await p.catch(() => null))?.close()
    await new Promise<void>((done) => {
      const r = indexedDB.deleteDatabase(db)
      r.onsuccess = r.onerror = r.onblocked = () => done()
    })
  }
}

/** 긴 변을 max 로 줄여 JPEG 로 */
export async function shrink(file: Blob, max = 1000, quality = 0.8): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('사진 변환 실패'))), 'image/jpeg', quality))
}
