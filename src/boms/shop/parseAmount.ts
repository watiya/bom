import type { Unit } from './unitPrice.ts'

export interface Amount {
  /** 한 팩당 양 (롤은 항상 1) */
  amountPerPack: number
  /** 묶음 수 */
  packCount: number
  unit: Unit
}

const COUNT_UNIT = '(?:개입|[개입팩병봉통캔포]|세트|박스|ea|pcs)입?'
const CONTENT_RE = /(?<![\d.a-wyz])(\d+(?:\.\d+)?)\s*(kg|ml|l|g|매|장|롤)(?![a-wyz])/g
const COUNT_RE = new RegExp(`(?<![\\d.])(\\d+)(?:\\s*\\+\\s*(\\d+))?\\s*${COUNT_UNIT}(?![가-힣a-z])`, 'g')
const TIMES_RE = new RegExp(`^\\s*(?:${COUNT_UNIT})?\\s*x\\s*(\\d+)(?:\\s*${COUNT_UNIT})?(?![\\d.a-z가-힣])`)

/** [하한, 상한]. 한 팩당 양과 총량 */
const LIMITS: Record<Unit, { per: [number, number]; total: [number, number] }> = {
  ml: { per: [10, 20000], total: [10, 60000] },
  g: { per: [1, 10000], total: [1, 30000] },
  매: { per: [1, 1000], total: [1, 10000] },
  롤: { per: [1, 1], total: [1, 200] },
  개: { per: [1, 1], total: [1, 5000] },
}

/** 1 단위당 가격(원)의 상식 범위. 넘으면 용량을 잘못 읽은 것으로 본다 */
const PRICE_PER_UNIT: Record<Unit, [number, number]> = {
  ml: [0.1, 50],
  g: [0.3, 200],
  매: [1, 100],
  롤: [100, 10000],
  개: [10, 5_000_000],
}

function normalize(title: string): string {
  return title
    .toLowerCase()
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/밀리리터/g, 'ml')
    .replace(/리터|ℓ/g, 'l')
    .replace(/[×✕*]/g, 'x')
}

function toBase(value: number, u: string): { unit: Unit; value: number } {
  if (u === 'kg') return { unit: 'g', value: value * 1000 }
  if (u === 'l') return { unit: 'ml', value: value * 1000 }
  if (u === '장') return { unit: '매', value: value }
  return { unit: u as Unit, value }
}

const blank = (s: string, from: number, to: number) => s.slice(0, from) + ' '.repeat(to - from) + s.slice(to)

/** 상품명에서 양을 읽는다. 읽을 수 없거나 모호하면 null */
export function parseAmount(title: string, unit: Unit): Amount | null {
  let text = normalize(title)
  // 괄호 안 묶음 풀이 「(20병x2팩)」「(6병x2)」는 총 개수를 다시 쓴 것이라 지운다
  text = text.replace(new RegExp(`\\(\\s*\\d+\\s*(?:${COUNT_UNIT})?\\s*x\\s*\\d+\\s*(?:${COUNT_UNIT})?\\s*\\)`, 'g'), (m) => ' '.repeat(m.length))
  // 매 단위(키친타월·티슈)에서 「6롤」은 묶음 수다. 길이가 같은 글자로 바꿔 위치를 지킨다
  if (unit === '매') text = text.replace(/(\d\s*)롤/g, '$1팩')

  const contents: { value: number; end: number }[] = []
  for (const m of text.matchAll(CONTENT_RE)) {
    const b = toBase(Number(m[1]), m[2])
    if (b.unit === unit) contents.push({ value: b.value, end: m.index + m[0].length })
  }
  if (unit !== '개' && contents.length === 0) return null

  // 「x 10」 꼴. 첫 용량 바로 뒤에 붙은 것만 본다
  let times: number | null = null
  let timesSpan: [number, number] | null = null
  if (contents.length > 0) {
    const rest = text.slice(contents[0].end)
    const m = TIMES_RE.exec(rest)
    if (m) {
      times = Number(m[1])
      timesSpan = [contents[0].end, contents[0].end + m[0].length]
    }
  }

  let masked = text
  const counts = new Set<number>()
  for (const m of text.matchAll(COUNT_RE)) {
    const from = m.index
    const to = from + m[0].length
    masked = blank(masked, from, to)
    if (timesSpan && from >= timesSpan[0] && to <= timesSpan[1]) continue
    counts.add(Number(m[1]) + (m[2] ? Number(m[2]) : 0))
  }
  // 단위 없는 「1+1」 같은 덧셈은 몇 개인지 알 수 없다
  if (/\d\s*\+\s*\d/.test(masked)) return null

  let multiplier: number
  if (times !== null) {
    if (counts.size > 0) return null
    multiplier = times
  } else if (counts.size === 0) {
    if (unit === '개') return null
    multiplier = 1
  } else if (counts.size === 1) {
    multiplier = [...counts][0]
  } else if (unit === '개' && counts.size === 2) {
    // 「18개입 4팩」「50개입 x 2박스」: 개수끼리 겹친 묶음은 곱한다
    multiplier = [...counts].reduce((a, b) => a * b, 1)
  } else return null

  let per: number
  let packCount: number
  if (unit === '개') {
    per = 1
    packCount = multiplier
  } else {
    const first = contents[0].value
    const total = first * multiplier
    // 총량을 함께 적은 상품명은 허용, 다른 값이 섞이면 모호
    for (const c of contents.slice(1)) {
      if (Math.abs(c.value - first) > 1e-9 && Math.abs(c.value - total) > 1e-6) return null
    }
    per = unit === '롤' ? 1 : Math.round(first * 100) / 100
    packCount = unit === '롤' ? total : multiplier
  }
  if (!Number.isInteger(packCount) || packCount < 1) return null

  const lim = LIMITS[unit]
  const sum = per * packCount
  if (per < lim.per[0] || per > lim.per[1] || sum < lim.total[0] || sum > lim.total[1]) return null
  return { amountPerPack: per, packCount, unit }
}

/** 제목들에서 가장 많이 읽히는 단위. 하나도 못 읽으면 개 */
export function detectUnit(titles: string[]): Unit {
  const order: Unit[] = ['ml', 'g', '매', '롤']
  let best: Unit = '개'
  let bestN = 0
  for (const u of order) {
    const n = titles.filter((t) => parseAmount(t, u)).length
    if (n > bestN) {
      best = u
      bestN = n
    }
  }
  return best
}

export function plausibleUnitPrice(price: number, a: Amount): boolean {
  const per = price / (a.amountPerPack * a.packCount)
  const [lo, hi] = PRICE_PER_UNIT[a.unit]
  return per >= lo && per <= hi
}

/** 단위별 기준량 (100ml당, 1롤당 ...) */
export const BASE_AMOUNT: Record<Unit, number> = { ml: 100, g: 100, 매: 100, 롤: 1, 개: 1 }
