// 고장 봄 사진(우리 집 설비 · 고친 기록). 저장은 lib/photos 의 `bom-fix`. 키 `fix-equipment:<자리>` · `fix-log:<id>` (BOM-IA 4-1)
import { photoStore, shrink as shrinkPhoto } from '../../lib/photos'

const store = photoStore('bom-fix')
export const spotPhotoKey = (id: string) => `fix-equipment:${id}`
export const logPhotoKey = (id: string) => `fix-log:${id}`

export const putPhoto = store.put
export const getPhoto = store.get
export const deletePhoto = store.del
export const shrink = (file: Blob, max = 1000) => shrinkPhoto(file, max)
