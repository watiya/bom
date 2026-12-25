import { parseAmount, plausibleUnitPrice } from './parseAmount'
import type { Mall, Offer, Unit } from './unitPrice'

/** 사용자가 직접 넣은 상품. 가격은 링크에서 읽지 않고 입력값만 쓴다 */
export interface ManualProduct {
  id: string
  categoryId: string
  title: string
  link: string
  price: number
  shipping: number
  packCount: number
  amountPerPack: number
  /** 넣은 날 (YYYY-MM-DD). 가격 기준일로 보인다 */
  addedAt?: string
}

export interface ManualForm {
  link: string
  title: string
  price: string
  shipping: string
  amountPerPack: string
  packCount: string
}

export type ManualResult = { ok: true; value: Omit<ManualProduct, 'id' | 'categoryId'> } | { ok: false; errors: Partial<Record<keyof ManualForm, string>> }

export const LIMITS = { price: 10_000_000, shipping: 100_000, amount: 1_000_000, pack: 1000 }
const KEY = 'bom:shop-products:v1'
const MAX = 300

type Store = Pick<Storage, 'getItem' | 'setItem'>

const defaultStore = (): Store | null => {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** 링크가 없거나 네이버 도메인이면 네이버, 쿠팡 도메인이면 쿠팡, 다른 도메인이면 기타 */
export function mallFromLink(link: string): Mall {
  const t = link.trim()
  if (!t) return 'naver'
  try {
    const host = new URL(t).hostname.toLowerCase()
    if (host === 'naver.com' || host.endsWith('.naver.com') || host === 'naver.me') return 'naver'
    if (host === 'coupang.com' || host.endsWith('.coupang.com') || host === 'link.coupang.com') return 'coupang'
    if (host === '11st.co.kr' || host.endsWith('.11st.co.kr')) return '11st'
    return 'other'
  } catch {
    return 'naver'
  }
}

export const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/[,\s]|원$/g, '')))

/** 쇼핑 앱의 공유 글 「상품명 https://...」 에서 주소만, 「www.」 처럼 앞이 빠진 주소는 https 를 붙인다 */
export function cleanLink(s: string): string {
  const t = s.trim()
  const found = /https?:\/\/\S+/i.exec(t)
  if (found) return found[0]
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t) ? `https://${t}` : t
}

/**
 * 입력값 검사. 링크는 비어 있거나 http(s) 주소만.
 * 고칠 때(prev)는 손대지 않은 양 · 가격을 다시 따지지 않는다(전에 저장된 상품의 이름만 고치려다 막히지 않게)
 */
export function validateManual(f: ManualForm, unit: Unit, prev?: Pick<ManualProduct, 'price' | 'amountPerPack' | 'packCount'>): ManualResult {
  const errors: Partial<Record<keyof ManualForm, string>> = {}
  const title = f.title.trim()
  if (!title) errors.title = '상품명 필요'
  else if (title.length > 100) errors.title = '상품명 100자 이내'

  const link = cleanLink(f.link)
  if (link) {
    let ok = false
    try {
      const u = new URL(link)
      ok = (u.protocol === 'https:' || u.protocol === 'http:') && link.length <= 500
    } catch {
      ok = false
    }
    if (!ok) errors.link = '상품 주소(https://)만 가능'
  }

  const price = num(f.price)
  if (!Number.isInteger(price) || price < 1 || price > LIMITS.price) errors.price = '1원 이상 1천만원 이하의 정수'
  const shipping = f.shipping.trim() === '' ? 0 : num(f.shipping)
  if (!Number.isInteger(shipping) || shipping < 0 || shipping > LIMITS.shipping) errors.shipping = '0원 이상 10만원 이하의 정수'
  const amountPerPack = num(f.amountPerPack)
  if (!(amountPerPack > 0) || amountPerPack > LIMITS.amount) errors.amountPerPack = '0보다 크고 100만 이하'
  else if ((unit === '매' || unit === '롤' || unit === '개') && !Number.isInteger(amountPerPack) && amountPerPack !== prev?.amountPerPack) errors.amountPerPack = `${unit} 수는 정수`
  const packCount = num(f.packCount)
  if (!Number.isInteger(packCount) || packCount < 1 || packCount > LIMITS.pack) errors.packCount = '1 이상 1000 이하의 정수'

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  const same = !!prev && price === prev.price && amountPerPack === prev.amountPerPack && packCount === prev.packCount
  if (!same && !plausibleUnitPrice(price, { packCount, amountPerPack, unit })) {
    return { ok: false, errors: { price: '용량에 비해 가격이 지나치게 낮거나 높음. 가격과 양 확인' } }
  }
  return { ok: true, value: { title, link, price, shipping, packCount, amountPerPack } }
}

/** 상품명에서 용량을 읽어 입력칸 값으로. 못 읽으면 null */
export function guessAmount(title: string, unit: Unit): Pick<ManualForm, 'amountPerPack' | 'packCount'> | null {
  const a = parseAmount(title, unit)
  if (!a) return null
  // 롤 · 개는 총 개수로 읽힌다. 「한 팩 1개, 묶음 40」 보다 「한 팩 40개, 묶음 1」 이 상품명과 맞다
  if (a.amountPerPack === 1) return { amountPerPack: String(a.packCount), packCount: '1' }
  return { amountPerPack: String(a.amountPerPack), packCount: String(a.packCount) }
}

export function toOffer(m: ManualProduct, unit: Unit): Offer {
  return {
    id: `m:${m.id}`,
    categoryId: m.categoryId,
    mall: mallFromLink(m.link),
    title: m.title,
    seller: '직접 추가',
    price: m.price,
    shipping: m.shipping,
    packCount: m.packCount,
    amountPerPack: m.amountPerPack,
    unit,
    isAd: false,
    link: m.link || undefined,
    manual: true,
  }
}

export function loadManual(store: Store | null = defaultStore()): ManualProduct[] {
  try {
    const raw = store?.getItem(KEY)
    const data: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(data)) return []
    return data.filter(
      (x): x is ManualProduct =>
        !!x &&
        typeof x.id === 'string' && typeof x.categoryId === 'string' && typeof x.title === 'string' && typeof x.link === 'string' &&
        [x.price, x.shipping, x.packCount, x.amountPerPack].every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0),
    )
  } catch {
    return []
  }
}

export function saveManual(list: ManualProduct[], store: Store | null = defaultStore()): void {
  try {
    store?.setItem(KEY, JSON.stringify(list))
  } catch {
    // 저장 공간이 막혀 있으면 이번 화면에서만 유지
  }
}

/** id 가 있으면 고치고, 없으면 맨 앞에 넣는다 */
export function upsertManual(list: ManualProduct[], item: ManualProduct): ManualProduct[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list].slice(0, MAX)
}

export const removeManual = (list: ManualProduct[], id: string) => list.filter((x) => x.id !== id)
