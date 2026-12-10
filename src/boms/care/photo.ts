// 물건 사진 1장: 기기 안 IndexedDB(`bom-care`). 서버로 보내지 않는다. 키 `care-item:<id>`
const DB = 'bom-care'
const STORE = 'photos'

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((res, rej) => {
    const q = f(db.transaction(STORE, mode).objectStore(STORE))
    q.onsuccess = () => res(q.result)
    q.onerror = () => rej(q.error)
  })
}

const key = (id: string) => `care-item:${id}`
export const getPhoto = (id: string) => run<Blob | undefined>('readonly', (s) => s.get(key(id)))
export const putPhoto = (id: string, b: Blob) => run('readwrite', (s) => s.put(b, key(id)))
export const delPhoto = (id: string) => run('readwrite', (s) => s.delete(key(id)))

/** 긴 변 1024 로 줄여 jpeg 로 */
export async function shrink(file: File, max = 1024): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('사진 변환 실패'))), 'image/jpeg', 0.82))
}
