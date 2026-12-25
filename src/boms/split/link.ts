// 함께 보기 링크 (BOM-IA 4-4). 서버 없이 주소 # 뒤에 압축 데이터를 싣는다. 계좌 메모 · 다른 달 · 고정비 설정은 담지 않는다
import { CATEGORIES, peopleInMonth, personRows, type Category, type House, type MonthRec, type Spend, type Transfer } from './calc'

export const LINK_LIMIT = 8000
export const STALE_DAYS = 7

/** 링크에 실리는 정산 한 달 */
export interface LinkData {
  v: 1
  /** YYYY-MM */
  m: string
  /** 만든 때(ms) */
  t: number
  /** 사람 이름 */
  n: string[]
  /** 송금 줄: [보내는 사람 번호, 받는 사람 번호, 원, 만든 때 이미 보냄으로 표시했으면 1] */
  tr: [number, number, number, 1?][]
  /** 사람별 [낸 돈, 몫, 지난달에서 넘어온 돈] */
  pp: [number, number, number?][]
  /** 쓴 돈: [날짜, 무엇, 분류 번호, 원, 낸 사람 번호, 고정비면 1]. 길면 빠진다 */
  sp?: [string, string, number, number, number, 0 | 1][]
}

export interface SpendRow {
  date: string
  what: string
  category: Category
  amount: number
  payer: number
  fixed: boolean
}

export const rowsOf = (d: LinkData): SpendRow[] =>
  (d.sp ?? []).map(([date, what, c, amount, payer, fx]) => ({ date, what, category: CATEGORIES[c] ?? '그 밖', amount, payer, fixed: fx === 1 }))

export function packSpends(list: SpendRow[]): NonNullable<LinkData['sp']> {
  return list.map((s) => [s.date, s.what, Math.max(0, CATEGORIES.indexOf(s.category)), s.amount, s.payer, s.fixed ? 1 : 0])
}

/**
 * 지금 달을 링크에 실을 모양으로. lines 는 정산 화면에 보이는 그 송금 줄(모으기 · 차액 · 보낸 줄 포함).
 * 계좌 메모 · 다른 달 · 고정비 설정은 담지 않는다. ids 는 사람 번호 순서(글에 계좌 메모를 붙일 때 쓴다)
 */
export function linkDataOf(month: string, house: House, spends: Spend[], rec: Pick<MonthRec, 'carry' | 'sent'>, lines: (Transfer & { sent?: boolean })[], now = Date.now()): { data: LinkData; ids: string[] } {
  const ids = peopleInMonth(house, spends, rec)
  const idx = (id: string) => ids.indexOf(id)
  const sorted = [...spends].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  return {
    ids,
    data: {
      v: 1,
      m: month,
      t: now,
      n: ids.map((id) => house.people.find((p) => p.id === id)!.name),
      tr: lines.filter((t) => idx(t.from) >= 0 && idx(t.to) >= 0).map((t) => (t.sent ? [idx(t.from), idx(t.to), t.amount, 1] : [idx(t.from), idx(t.to), t.amount])),
      pp: personRows(ids, spends, rec.carry).map((r) => (r.carry ? [r.paid, r.share, r.carry] : [r.paid, r.share])),
      sp: packSpends(sorted.filter((s) => idx(s.payer) >= 0).map((s) => ({ date: s.date, what: s.what, category: s.category, amount: s.amount, payer: idx(s.payer), fixed: !!s.fixedId }))),
    },
  }
}

// ---------- 바이트 <-> 글자 ----------

const toB64 = (bytes: Uint8Array) => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64 = (t: string) => {
  const s = atob(t.replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const w = stream.writable.getWriter()
  void w.write(bytes as BufferSource).catch(() => undefined)
  void w.close().catch(() => undefined)
  return new Uint8Array(await new Response(stream.readable).arrayBuffer())
}

const hasStreams = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function'

/** 앞 글자 z = gzip, j = 압축 없음(브라우저가 압축을 못 할 때) */
export async function pack(data: LinkData): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(data))
  if (!hasStreams()) return 'j' + toB64(raw)
  return 'z' + toB64(await pipe(raw, new CompressionStream('gzip')))
}

function valid(d: unknown): d is LinkData {
  if (!d || typeof d !== 'object') return false
  const x = d as LinkData
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
  if (x.v !== 1 || typeof x.m !== 'string' || !/^\d{4}-\d{2}$/.test(x.m) || !num(x.t)) return false
  if (!Array.isArray(x.n) || x.n.length < 1 || x.n.length > 12 || !x.n.every((s) => typeof s === 'string')) return false
  if (!Array.isArray(x.pp) || x.pp.length !== x.n.length || !x.pp.every((p) => Array.isArray(p) && num(p[0]) && num(p[1]) && (p[2] === undefined || num(p[2])))) return false
  if (!Array.isArray(x.tr) || !x.tr.every((t) => Array.isArray(t) && (t.length === 3 || (t.length === 4 && t[3] === 1)) && t.every(num) && t[0] >= 0 && t[0] < x.n.length && t[1] >= 0 && t[1] < x.n.length && t[2] > 0)) return false
  if (x.sp !== undefined) {
    if (!Array.isArray(x.sp)) return false
    if (!x.sp.every((s) => Array.isArray(s) && typeof s[0] === 'string' && typeof s[1] === 'string' && num(s[2]) && num(s[3]) && num(s[4]) && s[4] >= 0 && s[4] < x.n.length)) return false
  }
  return true
}

/** 열 수 없는 링크면 null */
export async function unpack(fragment: string): Promise<LinkData | null> {
  try {
    const t = fragment.replace(/^#/, '').trim()
    if (t.length < 2) return null
    const body = fromB64(t.slice(1))
    let raw: Uint8Array
    if (t[0] === 'z') {
      if (!hasStreams()) return null
      raw = await pipe(body, new DecompressionStream('gzip'))
    } else if (t[0] === 'j') raw = body
    else return null
    const d: unknown = JSON.parse(new TextDecoder().decode(raw))
    return valid(d) ? d : null
  } catch {
    return null
  }
}

export interface Built {
  fragment: string
  /** 쓴 돈 목록이 빠지고 요약만 실렸나 */
  summary: boolean
}

/** 목표 길이 안에 맞춘다. 쓴 돈 목록을 빼도 길면 null(글 복사로 안내) */
export async function build(data: LinkData, limit = LINK_LIMIT): Promise<Built | null> {
  const full = await pack(data)
  if (full.length <= limit) return { fragment: full, summary: data.sp === undefined }
  if (data.sp === undefined) return null
  const { sp: _sp, ...rest } = data
  void _sp
  const small = await pack(rest as LinkData)
  return small.length <= limit ? { fragment: small, summary: true } : null
}

export const linkUrl = (origin: string, fragment: string) => `${origin}/split/v#${fragment}`

/** 만든 지 며칠 */
export const ageDays = (t: number, now: number) => Math.floor((now - t) / 86400000)
export const isStale = (t: number, now: number) => ageDays(t, now) >= STALE_DAYS

/** 만든 때 글자: 12월 18일 오후 8:30 */
export function madeAt(t: number): string {
  const d = new Date(t)
  const h = d.getHours()
  const ap = h < 12 ? '오전' : '오후'
  const hh = h % 12 === 0 ? 12 : h % 12
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${ap} ${hh}:${String(d.getMinutes()).padStart(2, '0')}`
}

// ---------- 글 복사 ----------

const fmt = (n: number) => n.toLocaleString('en-US')

/** 카톡에 붙일 글. memos 는 사람 번호 → 계좌 메모(켠 사람만) */
export function shareText(d: LinkData, url: string, memos?: Record<number, string>): string {
  const lines = [`${Number(d.m.slice(5, 7))}월 정산`]
  for (const [f, t, a, sent] of d.tr) lines.push(`${d.n[f]} → ${d.n[t]} ${fmt(a)}원${sent ? ' (보냄)' : ''}`)
  if (!d.tr.length) lines.push('보낼 돈 없음')
  const total = d.pp.reduce((a, p) => a + p[0], 0)
  lines.push(`합계 ${fmt(total)}원`)
  const m = Object.entries(memos ?? {}).filter(([, v]) => v.trim())
  for (const [i, v] of m) lines.push(`${d.n[Number(i)]} 계좌 ${v.trim()}`)
  if (url) lines.push(url)
  return lines.join('\n')
}
