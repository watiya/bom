// 관리 화면을 시안 캡처와 나란히 비교한다. `node scripts/shots-care.mjs [이름]`
// 앱 -> docs/shots/app/care-<이름>.png, 비교 -> docs/shots/compare/care-<이름>.png (왼쪽 시안, 오른쪽 앱). 개발 서버는 5204
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'

const PORT = Number(process.env.PORT ?? 5204)
const BASE = `http://localhost:${PORT}`
const MOCK = decodeURIComponent(new URL('../../../lab/app-ideas/bom-screens/care', import.meta.url).pathname)
const APP_DIR = 'docs/shots/app'
const CMP_DIR = 'docs/shots/compare'
await mkdir(APP_DIR, { recursive: true })
await mkdir(CMP_DIR, { recursive: true })

const p2 = (n) => String(n).padStart(2, '0')
const fmt = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
const day = (off) => fmt(new Date(new Date().setDate(new Date().getDate() + off)))
/** 오늘 + off 일이 다음 때가 되도록, 주기(개월)만큼 거슬러 마지막 날을 잡는다 */
const lastFor = (off, months) => {
  const d = new Date(day(off) + 'T00:00:00')
  d.setMonth(d.getMonth() - months)
  return fmt(d)
}
const it = (id, preset, name, off, months, extra = {}) => ({ version: 1, id, preset, name, cycle: { n: months, unit: 'month' }, last: lastFor(off, months), lead: 7, hasPhoto: false, on: true, ...extra })
const ITEMS = (...l) => ({ 'bom:care-items:v1': JSON.stringify(l) })
const HOME = (expiry, contract = 'jeonse') => ({ 'bom:home:v1': JSON.stringify({ address: '', contract, dwelling: null, moveDate: '', expiry, landlord: '', mgmt: '' }) })
const FAR = HOME('', 'own')

const water = (off) => it('w', 'water', '정수기 필터', off, 6, { maker: 'lg' })
const boiler = it('b', 'boiler', '보일러 점검', 20, 12)
const purifier = it('p', 'purifier', '공기청정기 필터', 5, 12)
const gas = it('g', 'citygas', '도시가스 안전점검', 75, 6)
const ext = it('e', 'extinguisher', '소화기', 100, 12)
const alarm = it('a', 'alarm', '화재경보기', 30, 12)
const BASE_ITEMS = [purifier, boiler, gas, ext]
const LOGS = [
  { id: 'l1', date: day(-20), itemId: 'w', title: '정수기 필터 교체', method: 'pro', cost: 35000, vendor: '필터샵', memo: '' },
  { id: 'l2', date: day(-45), itemId: 'p', title: '공기청정기 필터 교체', method: 'self', cost: 28000, vendor: '', memo: '' },
  { id: 'l3', date: day(-80), itemId: 'b', title: '보일러 점검', method: 'pro', cost: 50000, vendor: '보일러집', memo: '' },
  { id: 'l4', date: day(-200), itemId: 'w', title: '정수기 필터 교체', method: 'self', cost: 0, vendor: '', memo: '' },
]
const LOG = { 'bom:care-log:v1': JSON.stringify(LOGS) }
const doneToday = { ...water(-3), last: day(0), undo: { date: day(0), was: day(-3), last: lastFor(-3, 6), logId: 'l1' } }
const ac = it('ac', 'ac', '에어컨 먼지 필터', 20, 1, { maker: 'samsung', cycle: { n: 4, unit: 'week' }, last: day(-8), months: [6, 7, 8, 9], lead: 0 })
const rental = { ...water(15), rental: true }
const nocycle = { ...water(0), maker: 'etc', cycle: null, last: '', lead: 7 }
const clickRow = (t) => (p) => p.locator('.tr', { hasText: t }).first().click()

const STATES = {
  'cr-up': { mock: 'CR-UP-cr-up.png', path: '/care', seed: { ...ITEMS(...BASE_ITEMS), ...FAR } },
  'cr-up-late': { mock: 'CR-UP-cr-up-late.png', path: '/care', seed: { ...ITEMS(water(-3), it('b2', 'boiler', '보일러 점검', -12, 12), purifier, gas), ...FAR } },
  'cr-up-done': { mock: 'CR-UP-cr-up-done.png', path: '/care', seed: { ...ITEMS(doneToday, purifier, boiler, gas), ...LOG, ...FAR } },
  'cr-up-nohome': { mock: 'CR-UP-cr-up-nohome.png', path: '/care', seed: ITEMS(...BASE_ITEMS) },
  'cr-up-lease': { mock: 'CR-UP-cr-up-lease.png', path: '/care', seed: { ...ITEMS(purifier, boiler, gas), ...HOME(day(183)) } },
  'cr-up-empty': { mock: 'CR-UP-cr-up-empty.png', path: '/care', seed: FAR },
  'cr-add-pick': {
    mock: 'CR-ADD-cr-add-pick.png',
    path: '/care/add',
    act: async (p) => {
      for (const n of ['정수기 필터', '보일러 점검', '도시가스 안전점검']) await p.locator('.tr', { hasText: n }).first().click()
    },
  },
  'cr-add-custom': { mock: 'CR-ADD-cr-add-custom.png', path: '/care/add', act: (p) => p.getByRole('button', { name: '직접' }).click() },
  'cr-it': { mock: 'CR-IT-cr-it.png', path: '/care/items', seed: ITEMS(water(10), boiler, gas, purifier, ext, alarm) },
  'cr-it-off': { mock: 'CR-IT-cr-it-off.png', path: '/care/items', seed: ITEMS(water(10), boiler, gas, purifier, ext, { ...ac, on: false }) },
  'cr-itd': { mock: 'CR-ITD-cr-itd.png', path: '/care/items/ac', seed: { ...ITEMS(ac), ...LOG } },
  'cr-itd-nocycle': { mock: 'CR-ITD-cr-itd-nocycle.png', path: '/care/items/w', seed: ITEMS(nocycle) },
  'cr-itd-rental': { mock: 'CR-ITD-cr-itd-rental.png', path: '/care/items/w', seed: { ...ITEMS(rental), ...LOG } },
  'cr-lg': { mock: 'CR-LG-cr-lg.png', path: '/care/log', seed: { ...ITEMS(water(10), boiler, purifier), ...LOG } },
  'cr-lg-item': { mock: 'CR-LG-cr-lg-item.png', path: '/care/log?item=w', seed: { ...ITEMS(water(10), boiler, purifier), ...LOG } },
  'cr-lg-empty': { mock: 'CR-LG-cr-lg-empty.png', path: '/care/log', seed: ITEMS(water(10)) },
  'cr-dt': { mock: 'CR-DT-cr-dt.png', path: '/care', seed: { ...ITEMS(water(-3), boiler, purifier, gas), ...FAR }, act: clickRow('정수기 필터') },
  'cr-dt-lease': { mock: 'CR-DT-cr-dt-lease.png', path: '/care', seed: { ...ITEMS(purifier, gas), ...HOME(day(183)), 'bom:services:v1': JSON.stringify({ order: ['fix', 'shop', 'care', 'discard', 'save', 'split', 'move'], off: ['move'], lastOpen: {}, keep: {} }) }, act: clickRow('계약 만기 6개월 전') },
  'sh-done': { mock: 'SH-DONE-sh-done.png', path: '/care', seed: { ...ITEMS(water(-3), it('b2', 'boiler', '보일러 점검', -12, 12), purifier, gas), ...FAR }, act: (p) => p.locator('.chk').first().click() },
}

const only = process.argv[2]
const server = spawn('pnpm', ['exec', 'vite', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] })
const errors = []
try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      await new Promise((r) => setTimeout(r, 500))
    }
  }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(String(e)))
  const cmp = await ctx.newPage()
  for (const [name, s] of Object.entries(STATES)) {
    if (only && only !== name) continue
    await page.goto(`${BASE}/__seed`, { waitUntil: 'domcontentloaded' })
    await page.evaluate((seed) => {
      localStorage.clear()
      for (const [k, v] of Object.entries(seed ?? {})) localStorage.setItem(k, v)
    }, s.seed)
    await page.goto(`${BASE}${s.path}`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    if (s.act) await s.act(page)
    await page.waitForTimeout(450)
    await page.screenshot({ path: `${APP_DIR}/care-${name}.png` })
    const [a, b] = await Promise.all([readFile(`${MOCK}/${s.mock}`), readFile(`${APP_DIR}/care-${name}.png`)])
    await cmp.setViewportSize({ width: 24 + 2 * 414, height: 910 })
    await cmp.setContent(
      `<style>body{margin:0;background:#cfcfcf;display:flex;gap:24px;padding:24px;font:600 13px sans-serif}figure{margin:0}figcaption{margin-bottom:6px;color:#222}img{width:390px;height:844px;display:block}</style>` +
        `<figure><figcaption>시안 ${name}</figcaption><img src="data:image/png;base64,${a.toString('base64')}"></figure>` +
        `<figure><figcaption>앱 ${name}</figcaption><img src="data:image/png;base64,${b.toString('base64')}"></figure>`,
    )
    await cmp.screenshot({ path: `${CMP_DIR}/care-${name}.png` })
    console.log('shot', name)
  }
} finally {
  await browser.close()
  server.kill()
}
if (errors.length) console.log('pageerrors', errors)
