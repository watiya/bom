// 후보 현장 사진. 저장은 lib/photos 의 `bom-move`. 키 `move-candidate:<후보 id>:<사진 번호>`
import { photoStore, shrink as shrinkPhoto } from '../../lib/photos'

const store = photoStore('bom-move')
export const photoKey = (id: string, n: string) => `move-candidate:${id}:${n}`
export const putPhoto = store.put
export const getPhoto = store.get
export const deletePhoto = store.del
export const shrink = (file: Blob, max = 1000) => shrinkPhoto(file, max)
