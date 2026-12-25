// 버리기 화면을 390x844 @2 로 찍고 시안(lab/app-ideas/bom-screens/discard)과 나란히 붙인다. `node scripts/shots-discard.mjs [이름]`
// 앱 -> docs/shots/app/discard-<이름>.png, 비교 -> docs/shots/compare/discard-<이름>.png (왼쪽 시안, 오른쪽 앱)
// 값 표 · 배출 요일 표는 아직 못 받았으니, 화면 점검용 가짜 표를 `bom:dev:discard-tables` 로 넣는다(개발 서버 전용, 이 스크립트에만 있는 값)
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'

const PORT = 5205
const BASE = `http://localhost:${PORT}`
const MOCK = decodeURIComponent(new URL('../../../lab/app-ideas/bom-screens/discard', import.meta.url).pathname)
const APP_DIR = 'docs/shots/app'
const CMP_DIR = 'docs/shots/compare'
await mkdir(APP_DIR, { recursive: true })
await mkdir(CMP_DIR, { recursive: true })

const day = (fwd) => {
  const d = new Date(Date.now() + fwd * 86400000)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const j = (o) => JSON.stringify(o)
const ALL = ['move', 'fix', 'shop', 'care', 'discard', 'save', 'split']
const SERVICES = { 'bom:services:v1': j({ order: ['discard', 'care', 'fix', 'save', 'split', 'move', 'shop'], off: ['move', 'shop'], created: day(-3), lastOpen: Object.fromEntries(ALL.map((i) => [i, day(-1)])), keep: {} }) }
const AREA = { 'bom:discard-area:v1': j({ sido: '서울', sigungu: '강남구', at: day(0), fromHome: false }) }
const FEE = { asOf: '2026-12-01', org: '강남구청', rows: [
  { name: '소파', spec: '3인용', fee: 8000 }, { name: '소파', spec: '1인용', fee: 4000 },
  { name: '장롱', spec: '폭 1m 이상', fee: 10000 }, { name: '장롱', spec: '폭 1m 미만', fee: 6000 },
  { name: '세탁기', spec: '일반', fee: 5000 },
] }
const DAY1 = { asOf: '2026-12-01', dept: '청소행정과', contact: '02-0000-0000', zones: [{ name: '전체', rows: [{ label: '생활(종량제)', when: '월 · 목 저녁' }, { label: '음식물', when: '매일 저녁' }, { label: '재활용', when: '수요일 저녁' }, { label: '미수거일', when: '12-25' }] }] }
const DAYZ = { asOf: '2026-12-01', dept: '청소행정과', zones: [{ name: 'A구역', rows: [{ label: '생활(종량제)', when: '월 · 목' }] }, { label: '', name: 'B구역', rows: [{ label: '생활(종량제)', when: '화 · 금' }] }] }
const TABLES = { 'bom:dev:discard-tables': j({ fee: { '서울|강남구': FEE }, day: { '서울|강남구': DAY1 } }) }
const TABLES_Z = { 'bom:dev:discard-tables': j({ fee: { '서울|강남구': FEE }, day: { '서울|강남구': DAYZ } }) }
const line = (o) => ({ id: Math.random().toString(36).slice(2, 8), itemId: '', name: '', road: 'large', spec: '', qty: 1, area: '서울|강남구', done: {}, from: 'direct', added: day(0), ...o })
const LINES = [
  line({ itemId: 'washer', name: '세탁기', road: 'free' }),
  line({ itemId: 'sofa', name: '소파', spec: '3인용', done: { report: true }, seen: { area: '서울|강남구', fee: 8000 } }),
  line({ itemId: 'wardrobe', name: '장롱', spec: '폭 1m 이상', seen: { area: '서울|강남구', fee: 10000 } }),
  line({ itemId: 'fluorescent', name: '형광등', road: 'box', qty: 2 }),
]
const L = (lines) => ({ 'bom:discard-list:v1': j(lines) })
const HOME = (moveDate) => ({ 'bom:home:v1': j({ address: '', contract: 'monthly', dwelling: 'apt', moveDate, expiry: '', landlord: '', mgmt: '' }) })
const done = (l) => ({ ...l, done: { report: true, reserve: true, out: true } })

const typeQ = (q) => (p) => p.getByPlaceholder(/버릴 물건/).fill(q)
const STATES = {
  'ds-fd-first': { mock: 'DS-FD-ds-fd-first.png', path: '/discard' },
  'ds-fd': { mock: 'DS-FD-ds-fd.png', path: '/discard', seed: { ...AREA, 'bom:discard-recent:v1': j(['sofa', 'washer', 'fluorescent']) } },
  'ds-fd-result': { mock: 'DS-FD-ds-fd-result.png', path: '/discard', seed: { ...AREA }, act: typeQ('냉') },
  'ds-fd-none': { mock: 'DS-FD-ds-fd-none.png', path: '/discard', seed: { ...AREA }, act: typeQ('없는물건') },
  'ds-cd-large': { mock: 'DS-CD-ds-cd-large.png', path: '/discard/item/sofa', seed: { ...AREA, ...TABLES } },
  'ds-cd-large-noarea': { mock: 'DS-CD-ds-cd-large-noarea.png', path: '/discard/item/sofa' },
  'ds-cd-large-nodata': { mock: 'DS-CD-ds-cd-large-nodata.png', path: '/discard/item/sofa', seed: { ...AREA } },
  'ds-cd-free': { mock: 'DS-CD-ds-cd-free.png', path: '/discard/item/washer', seed: { ...AREA, ...TABLES } },
  'ds-cd-mixed': { mock: 'DS-CD-ds-cd-mixed.png', path: '/discard/item/battery', seed: { ...AREA } },
  'ds-cd-box': { mock: 'DS-CD-ds-cd-box.png', path: '/discard/item/fluorescent', seed: { ...AREA } },
  'ds-cd-added': {
    mock: 'DS-CD-ds-cd-added.png', path: '/discard/item/sofa', seed: { ...AREA, ...TABLES },
    act: async (p) => { await p.getByText('버릴 목록에 담기').click(); await p.locator('.sheet').getByText('3인용').first().click(); await p.locator('.sheet').getByText('담기', { exact: true }).last().click() },
  },
  'ds-nb-empty': { mock: 'DS-NB-ds-nb-empty.png', path: '/discard/area' },
  'ds-nb': { mock: 'DS-NB-ds-nb.png', path: '/discard/area', seed: { ...AREA, ...TABLES } },
  'ds-nb-zone': { mock: 'DS-NB-ds-nb-zone.png', path: '/discard/area', seed: { ...AREA, ...TABLES_Z } },
  'ds-nb-nodata': { mock: 'DS-NB-ds-nb-nodata.png', path: '/discard/area', seed: { ...AREA } },
  'ds-ls-empty': { mock: 'DS-LS-ds-ls-empty.png', path: '/discard/list' },
  'ds-ls': { mock: 'DS-LS-ds-ls.png', path: '/discard/list', seed: { ...AREA, ...TABLES, ...L(LINES) } },
  'ds-ls-due': { mock: 'DS-LS-ds-ls-due.png', path: '/discard/list', seed: { ...AREA, ...TABLES, ...HOME(day(5)), ...L(LINES.slice(1)) } },
  'ds-ls-novalue': { mock: 'DS-LS-ds-ls-novalue.png', path: '/discard/list', seed: L(LINES.slice(1).map((l) => ({ ...l, seen: undefined }))) },
  'ds-ls-changed': { mock: 'DS-LS-ds-ls-changed.png', path: '/discard/list', seed: { ...AREA, ...TABLES, ...L(LINES.slice(1).map((l) => (l.itemId === 'sofa' ? { ...l, seen: { area: '서울|강남구', fee: 6000 } } : l))) } },
  'ds-ls-done': { mock: 'DS-LS-ds-ls-done.png', path: '/discard/list', seed: { ...AREA, ...TABLES, ...L(LINES.map(done)) } },
  'sh-area-sgg': { mock: 'SH-AREA-sh-area-sgg.png', path: '/discard', act: (p) => p.getByText('동네 고르기').first().click() },
  'sh-area-zone': { mock: 'SH-AREA-sh-area-zone.png', path: '/discard/area', seed: { ...AREA, ...TABLES_Z }, act: (p) => p.getByText('고르기', { exact: true }).first().click() },
  'sh-size': { mock: 'SH-SIZE-sh-size.png', path: '/discard/item/sofa', seed: { ...AREA, ...TABLES }, act: (p) => p.getByText('버릴 목록에 담기').click() },
  'sh-size-pick': { mock: 'SH-SIZE-sh-size-pick.png', path: '/discard/list', seed: { ...AREA, ...TABLES, ...L([line({ itemId: 'sofa', name: '소파' })]) }, act: (p) => p.getByText('규격 고르기').first().click() },
  'sh-free': { mock: 'SH-FREE-sh-free.png', path: '/discard/item/washer', seed: { ...AREA }, act: (p) => p.getByText('예약 방법').click() },
}

const only = process.argv[2]
const server = spawn('pnpm', ['exec', 'vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] })
const errors = []
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE)).ok) break } catch { await new Promise((r) => setTimeout(r, 500)) }
  }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(String(e)))
  const cmp = await ctx.newPage()
  for (const [name, s] of Object.entries(STATES)) {
    if (only && only !== name) continue
    await page.goto(`${BASE}/__seed`, { waitUntil: 'domcontentloaded' })
    await page.evaluate((seed) => { localStorage.clear(); for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v) }, { ...SERVICES, ...(s.seed ?? {}) })
    await page.goto(`${BASE}${s.path}`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    try { if (s.act) await s.act(page) } catch (e) { errors.push(`${name}: ${String(e).split('\n')[0]}`) }
    await page.waitForTimeout(350)
    await page.screenshot({ path: `${APP_DIR}/discard-${name}.png` })
    const [a, b] = await Promise.all([readFile(`${MOCK}/${s.mock}`), readFile(`${APP_DIR}/discard-${name}.png`)])
    await cmp.setViewportSize({ width: 24 + 2 * 414, height: 910 })
    await cmp.setContent(
      `<style>body{margin:0;background:#cfcfcf;display:flex;gap:24px;padding:24px;font:600 13px sans-serif}figure{margin:0}figcaption{margin-bottom:6px;color:#222}img{width:390px;height:844px;display:block}</style>` +
        `<figure><figcaption>시안 ${name}</figcaption><img src="data:image/png;base64,${a.toString('base64')}"></figure>` +
        `<figure><figcaption>앱 ${name}</figcaption><img src="data:image/png;base64,${b.toString('base64')}"></figure>`,
    )
    await cmp.screenshot({ path: `${CMP_DIR}/discard-${name}.png` })
    console.log('shot', name)
  }
} finally {
  await browser.close()
  server.kill()
}
if (errors.length) console.log('errors', errors)
