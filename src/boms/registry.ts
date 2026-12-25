// 봄 일곱 모듈 모음. 2단계는 봄 폴더 안만 바꾸므로 이 파일은 고치지 않는다
import { ALL_IDS, type ServiceId } from '../lib/services'
import type { BomModule } from './types'
import move from './move'
import fix from './fix'
import shop from './shop'
import care from './care'
import discard from './discard'
import save from './save'
import split from './split'

export const BOMS: Record<ServiceId, BomModule> = { move, fix, shop, care, discard, save, split }
export const bomList = (): BomModule[] => ALL_IDS.map((id) => BOMS[id])

const SEG = /^:(\w+)$/

/** `/care/items/:id` 꼴 경로를 실제 주소에 맞춰 본다. 맞으면 :자리 값을, 아니면 null */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/').filter(Boolean)
  const b = path.split('/').filter(Boolean)
  if (a.length !== b.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < a.length; i++) {
    const m = a[i].match(SEG)
    if (m) {
      // 잘린 % 글자처럼 풀 수 없는 주소는 없는 화면으로
      try {
        params[m[1]] = decodeURIComponent(b[i])
      } catch {
        return null
      }
    } else if (a[i] !== b[i]) return null
  }
  return params
}

/** 봄 모듈 라우트에서 주소에 맞는 화면 찾기. 더 구체적인(고정 칸이 많은) 경로가 먼저 */
export function findBomRoute(path: string, mods: BomModule[] = bomList()) {
  const all = mods.flatMap((m) => m.routes).sort((x, y) => (x.path.match(/:/g)?.length ?? 0) - (y.path.match(/:/g)?.length ?? 0))
  for (const r of all) {
    const params = matchPath(r.path, path)
    if (params) return { route: r, params }
  }
  return null
}
