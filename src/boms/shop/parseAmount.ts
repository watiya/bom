import type { Unit } from './unitPrice.ts'

export interface Amount {
  /** 한 팩당 양 (롤은 항상 1) */
  amountPerPack: number
  /** 묶음 수 */
  packCount: number
  unit: Unit
}

const COUNT_UNIT = '(?:개입|봉지|묶음|[개입팩병봉통캔포]|세트|박스|ea|pcs)입?'
const CONTENT_RE = /(?<![\d.a-wyz])(\d+(?:\.\d+)?)\s*(kg|ml|l|g|매|장|롤)(?![a-wyz])/g
const COUNT_RE = new RegExp(`(?<![\\d.])(\\d+)(?:\\s*\\+\\s*(\\d+))?\\s*${COUNT_UNIT}(?![가-힣a-z])`, 'g')
const SAME_UNIT_PLUS = new RegExp(`(?<![\\d.])(\\d+)\\s*(${COUNT_UNIT}|판|줄)\\s*\\+\\s*(\\d+)\\s*\\2(?![가-힣a-z])`, 'g')
/** 더하는 두 쪽의 단위가 다른 꼴 「2팩+1개」. 덤이 무엇인지 몰라 읽지 않는다 */
const MIXED_PLUS = /\d\s*[가-힣a-z]+\s*\+\s*\d/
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
  ml: [0.1, 200],
  g: [0.3, 500],
  // 두꺼운 배변패드 · 50L 넘는 봉투는 한 장이 100원을 넘는다
  매: [1, 600],
  롤: [100, 10000],
  // 면봉 · 종이컵은 한 개가 10원이 안 된다
  개: [1, 100_000],
}

function normalize(title: string): string {
  return title
    .normalize('NFKC') // 전각 글자 「１００매」, 한 글자 단위 「㎖ · ㎏ · ℓ」
    .toLowerCase()
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/밀리리터/g, 'ml')
    .replace(/리터|ℓ/g, 'l')
    .replace(/킬로그램|킬로/g, 'kg')
    .replace(/그램/g, 'g')
    .replace(/[×✕*]/g, 'x')
    // 「2.7L+2.7L」 「30롤+30롤」 처럼 같은 것을 더한 꼴은 두 묶음
    .replace(/(?<![\d.])(\d+(?:\.\d+)?\s*(?:ml|l|kg|g|매|롤))\s*\+\s*\1(?![\d.a-z가-힣])/g, '$1 x 2')
    // 「2개+1개」 「10팩+1팩」 처럼 덤을 따로 적은 꼴은 더한 수
    .replace(SAME_UNIT_PLUS, '$1+$3$2')
}

function toBase(value: number, u: string): { unit: Unit; value: number } {
  if (u === 'kg') return { unit: 'g', value: value * 1000 }
  if (u === 'l') return { unit: 'ml', value: value * 1000 }
  if (u === '장') return { unit: '매', value: value }
  return { unit: u as Unit, value }
}

const blank = (s: string, from: number, to: number) => s.slice(0, from) + ' '.repeat(to - from) + s.slice(to)

/** 낱개를 세는 말. 마스크 50매 · 계란 30구 · 커피믹스 180T 는 모두 낱개 수다 */
const PIECE_UNIT = '(?:개입|스틱|캡슐|켤레|봉지|[개입구알매장병캔봉포]|ea|pcs|p|t)입?'
/** 낱개를 담은 바깥 묶음. 이것만 있으면 몇 개인지 알 수 없다 */
const OUTER_UNIT = '(?:팩|박스|box|세트|묶음|통|판|줄|롤)'
const PIECE_RE = new RegExp(
  `(?<![\\d.a-wyz])(\\d+)(?:\\s*\\+\\s*(\\d+))?\\s*(?:(${PIECE_UNIT})|${OUTER_UNIT})(?![가-힣a-wyz])(?:\\s*x\\s*(\\d+)(?!\\s*[\\d.a-z가-힣%]))?`,
  'g',
)

/** 낱개 품목(단위 「개」)의 총 개수. 「5개입 x 8」 「30구 x 2판」 「64매 3팩」 */
function parsePieces(source: string): Amount | null {
  let text = source
  const total = /총\s*(\d+)\s*(?:개입|[개입구알매장])/.exec(text)
  if (total) text = blank(text, total.index, total.index + total[0].length)
  // 「12개+4개」 는 더한 수
  text = text.replace(new RegExp(`(\\d+)\\s*(${PIECE_UNIT})\\s*\\+\\s*(\\d+)\\s*\\2(?![가-힣a-z])`, 'g'), '$1+$3$2')
  if (MIXED_PLUS.test(text)) return null

  const nums: number[] = []
  let pieces = 0
  let masked = text
  for (const m of text.matchAll(PIECE_RE)) {
    masked = blank(masked, m.index, m.index + m[0].length)
    nums.push(Number(m[1]) + (m[2] ? Number(m[2]) : 0))
    if (m[4]) nums.push(Number(m[4]))
    if (m[3]) pieces++
  }
  if (/\d\s*\+\s*\d/.test(masked)) return null
  // 낱개 수가 없고 「3팩」 만 있으면 한 팩에 몇 개인지 모른다. 「총 60개」 만 있으면 그 수를 쓴다
  if (pieces === 0) return total && nums.length === 0 ? { amountPerPack: 1, packCount: Number(total[1]), unit: '개' } : null
  const many = nums.filter((n) => n !== 1)
  // 같은 수가 두 번이면 묶음인지 다시 쓴 것인지 알 수 없고, 셋이 넘으면 모호
  if (many.length > 2 || (many.length === 2 && many[0] === many[1])) return null
  const count = many.reduce((a, b) => a * b, 1)
  if (total && Number(total[1]) !== count) return null
  return { amountPerPack: 1, packCount: count, unit: '개' }
}

/** 상품명에서 양을 읽는다. 읽을 수 없거나 모호하면 null */
export function parseAmount(title: string, unit: Unit): Amount | null {
  let text = normalize(title)
  // 괄호 안 묶음 풀이 「(20병x2팩)」「(6병x2)」는 총 개수를 다시 쓴 것이라 지운다
  text = text.replace(new RegExp(`\\(\\s*\\d+\\s*(?:${COUNT_UNIT})?\\s*x\\s*\\d+\\s*(?:${COUNT_UNIT})?\\s*\\)`, 'g'), (m) => ' '.repeat(m.length))
  if (unit === '개') {
    const a = parsePieces(text)
    const [lo, hi] = LIMITS.개.total
    return a && a.packCount >= lo && a.packCount <= hi ? a : null
  }
  if (MIXED_PLUS.test(text)) return null
  // 매 단위(키친타월·티슈)에서 「6롤」은 묶음 수다. 길이가 같은 글자로 바꿔 위치를 지킨다
  if (unit === '매') text = text.replace(/(\d\s*)롤/g, '$1팩')

  const contents: { value: number; end: number }[] = []
  for (const m of text.matchAll(CONTENT_RE)) {
    const b = toBase(Number(m[1]), m[2])
    if (b.unit === unit) contents.push({ value: b.value, end: m.index + m[0].length })
  }
  if (contents.length === 0) return null

  // 「x 10」 꼴. 첫 용량 바로 뒤에 붙은 것만 본다
  let times: number | null = null
  let timesSpan: [number, number] | null = null
  const m = TIMES_RE.exec(text.slice(contents[0].end))
  if (m) {
    times = Number(m[1])
    timesSpan = [contents[0].end, contents[0].end + m[0].length]
  }

  let masked = text
  const counts = new Set<number>()
  for (const m of text.matchAll(COUNT_RE)) {
    const from = m.index
    const to = from + m[0].length
    masked = blank(masked, from, to)
    if (timesSpan && from >= timesSpan[0] && to <= timesSpan[1]) continue
    const n = Number(m[1]) + (m[2] ? Number(m[2]) : 0)
    // 「3개입 x 2」: 묶음 뒤에 붙은 단위 없는 곱
    const again = /^\s*x\s*(\d+)(?!\s*[\d.a-z가-힣%])/.exec(text.slice(to))
    counts.add(again ? n * Number(again[1]) : n)
  }
  // 단위 없는 「1+1」 같은 덧셈은 몇 개인지 알 수 없다
  if (/\d\s*\+\s*\d/.test(masked)) return null

  // 「6개, 1팩」 의 1 은 셈에 영향이 없다
  if (counts.size > 1 || times !== null) counts.delete(1)

  let multiplier: number
  if (times !== null) {
    if (counts.size > 0) return null
    multiplier = times
  } else if (counts.size === 0) {
    multiplier = 1
  } else if (counts.size === 1) {
    multiplier = [...counts][0]
  } else return null

  const first = contents[0].value
  const total = first * multiplier
  // 총량을 함께 적은 상품명은 허용, 다른 값이 섞이면 모호
  for (const c of contents.slice(1)) {
    if (Math.abs(c.value - first) > 1e-9 && Math.abs(c.value - total) > 1e-6) return null
  }
  const per = unit === '롤' ? 1 : Math.round(first * 100) / 100
  const packCount = unit === '롤' ? total : multiplier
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
