// 고장 봄 사진(우리 집 설비 · 고친 기록). 기기 안 IndexedDB 에만 둔다. 키 `fix-equipment:<자리>` · `fix-log:<id>` (BOM-IA 4-1)
const DB = 'bom-fix'
const STORE = 'photos'
let opening: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => void r.result.createObjectStore(STORE)
    r.onsuccess = () => ok(r.result)
    r.onerror = () => {
      opening = null
      no(r.error)
    }
  })
  return opening
}

async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((ok, no) => {
    const t = db.transaction(STORE, mode)
    const q = f(t.objectStore(STORE))
    t.oncomplete = () => ok(q.result)
    t.onerror = () => no(t.error)
  })
}

export const spotPhotoKey = (id: string) => `fix-equipment:${id}`
export const logPhotoKey = (id: string) => `fix-log:${id}`

export const putPhoto = (key: string, b: Blob) => run('readwrite', (s) => s.put(b, key))
export const getPhoto = async (key: string): Promise<Blob | null> => (await run<Blob | undefined>('readonly', (s) => s.get(key))) ?? null
export const deletePhoto = (key: string) => run('readwrite', (s) => s.delete(key))

/** 긴 변 1000px, JPEG 0.8 로 줄임 */
export async function shrink(file: Blob, max = 1000): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('shrink'))), 'image/jpeg', 0.8))
}
