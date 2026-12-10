import { categories } from './catalog'
import type { Category } from './unitPrice'

export interface CatalogHit {
  category: Category
  /** 이름·별칭이 여러 품목에 걸릴 때(예: 세제) 고를 수 있는 품목들 */
  choices?: Category[]
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '')

/** 이름, 검색어, 별칭을 붙여 쓴 꼴로 */
const termsOf = (c: Category) => [c.name, c.query ?? '', ...(c.aliases ?? [])].map(norm).filter(Boolean)

/** 품목 이름 · 별칭으로 찾는다. 없으면 null */
export function searchCatalog(q: string): CatalogHit | null {
  const n = norm(q)
  if (!n) return null

  const exact = categories.find((c) => termsOf(c).includes(n))
  if (exact) return { category: exact }

  if (n.length >= 2) {
    // 검색어가 품목 말을 품은 경우(물티슈 100매)는 가장 긴 말이 맞은 품목만
    const longer = categories
      .map((c) => ({ c, len: Math.max(0, ...termsOf(c).filter((t) => t.length >= 2 && n.includes(t)).map((t) => t.length)) }))
      .filter((x) => x.len > 0)
    const top = Math.max(0, ...longer.map((x) => x.len))
    const matched = top > 0 ? longer.filter((x) => x.len === top).map((x) => x.c) : categories.filter((c) => termsOf(c).some((t) => t.includes(n)))
    if (matched.length > 0) return { category: matched[0], choices: matched.length > 1 ? matched : undefined }
  }
  return null
}
