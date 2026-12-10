// 물건 사진 1장. 저장은 lib/photos 의 `bom-care`. 키 `care-item:<id>`
import { photoStore, shrink as shrinkPhoto } from '../../lib/photos'

const store = photoStore('bom-care')
const key = (id: string) => `care-item:${id}`
export const getPhoto = async (id: string) => (await store.get(key(id))) ?? undefined
export const putPhoto = (id: string, b: Blob) => store.put(key(id), b)
export const delPhoto = (id: string) => store.del(key(id))
export const shrink = (file: File, max = 1024) => shrinkPhoto(file, max, 0.82)
