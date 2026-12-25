// 고장 봄 화면을 390x844 @2 로 찍어 시안(lab/app-ideas/bom-screens/fix)과 나란히 붙인다. `node scripts/shots-fix.mjs [이름]`
// 앱 캡처 -> docs/shots/app/fix-<이름>.png, 비교 -> docs/shots/compare/fix-<이름>.png (왼쪽 시안, 오른쪽 앱)
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'

const PORT = 5203
const BASE = `http://localhost:${PORT}`
const MOCK = decodeURIComponent(new URL('../../../lab/app-ideas/bom-screens/fix', import.meta.url).pathname)
const APP_DIR = 'docs/shots/app'
const CMP_DIR = 'docs/shots/compare'
await mkdir(APP_DIR, { recursive: true })
await mkdir(CMP_DIR, { recursive: true })

const day = (back) => {
  const d = new Date(Date.now() - back * 86400000)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const ALL = ['move', 'fix', 'shop', 'care', 'discard', 'save', 'split']
const SERVICES = { 'bom:services:v1': JSON.stringify({ order: ['fix', 'care', 'discard', 'save', 'split', 'move', 'shop'], off: ['move', 'shop'], created: day(90), lastOpen: Object.fromEntries(ALL.map((i) => [i, day(1)])), keep: {} }) }
const home = (o) => ({ 'bom:home:v1': JSON.stringify({ address: '', contract: 'monthly', dwelling: 'apt', moveDate: '', expiry: '', landlord: '010-1234-5678', mgmt: '02-123-4567', ...o }) })
const entry = (id, title, symptomId, d, cost) => ({ id, date: day(d), symptomId, title, method: 'self', cost, payer: 'me', vendor: '', phone: '', memo: '', hasPhoto: false })
const LOG = { 'bom:fix-log:v1': JSON.stringify([entry('a', '변기 막힘', 'toilet-clog', 3, 15000), entry('b', '전등 깜빡임', 'light-flicker', 20, 0), entry('c', '수도꼭지 샘', 'faucet-leak', 40, 30000)]) }
const EQ = { 'bom:fix-equipment:v1': JSON.stringify({ water: { note: '싱크대 아래 문 안쪽', maker: '', model: '', hasPhoto: false }, breaker: { note: '현관 신발장 위', maker: '', model: '', hasPhoto: false }, boiler: { note: '베란다 보일러실', maker: '경동나비엔', model: 'NCB-500', hasPhoto: false } }) }
const scroll = (sel) => (p) => p.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'start' }), sel)

const STATES = {
  'fx-sy': { mock: 'FX-SY-fx-sy.png', path: '/fix' },
  'fx-sy-group': { mock: 'FX-SY-fx-sy-group.png', path: '/fix', act: (p) => p.locator('.grp-row').getByText('물', { exact: true }).click() },
  'fx-sy-none': { mock: 'FX-SY-fx-sy-none.png', path: '/fix', act: (p) => p.locator('input').first().fill('ㅋㅋㅋㅋ') },
  'fx-card': { mock: 'FX-CARD-fx-card.png', path: '/fix/toilet-clog', seed: home({}) },
  'fx-danger': { mock: 'FX-CARD-fx-danger.png', path: '/fix/breaker-trip', seed: home({}) },
  'fx-card-nonum': { mock: 'FX-CARD-fx-card-nonum.png', path: '/fix/toilet-clog', seed: home({ landlord: '', mgmt: '' }), act: scroll('#call') },
  'fx-pay-ask': { mock: 'FX-PAY-fx-pay-ask.png', path: '/fix/toilet-clog', seed: home({ contract: null }), act: scroll('#pay') },
  'fx-pay-set': { mock: 'FX-PAY-fx-pay-set.png', path: '/fix/toilet-clog', seed: home({}), act: scroll('#pay') },
  'fx-pay-own': { mock: 'FX-PAY-fx-pay-own.png', path: '/fix/toilet-clog', seed: home({ contract: 'own' }), act: scroll('#call') },
  'fx-eq-empty': { mock: 'FX-EQ-fx-eq-empty.png', path: '/fix/equipment' },
  'fx-eq': { mock: 'FX-EQ-fx-eq.png', path: '/fix/equipment', seed: EQ },
  'fx-log-empty': { mock: 'FX-LOG-fx-log-empty.png', path: '/fix/log' },
  'fx-log': { mock: 'FX-LOG-fx-log.png', path: '/fix/log', seed: LOG },
}

const only = process.argv[2]
const server = spawn('pnpm', ['exec', 'vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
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
    }, { ...SERVICES, ...(s.seed ?? {}) })
    await page.goto(`${BASE}${s.path}`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    if (s.act) await s.act(page)
    await page.waitForTimeout(350)
    await page.screenshot({ path: `${APP_DIR}/fix-${name}.png` })
    const [a, b] = await Promise.all([readFile(`${MOCK}/${s.mock}`), readFile(`${APP_DIR}/fix-${name}.png`)])
    await cmp.setViewportSize({ width: 24 + 2 * 414, height: 910 })
    await cmp.setContent(
      `<style>body{margin:0;background:#cfcfcf;display:flex;gap:24px;padding:24px;font:600 13px sans-serif}figure{margin:0}figcaption{margin-bottom:6px;color:#222}img{width:390px;height:844px;display:block}</style>` +
        `<figure><figcaption>시안 ${name}</figcaption><img src="data:image/png;base64,${a.toString('base64')}"></figure>` +
        `<figure><figcaption>앱 ${name}</figcaption><img src="data:image/png;base64,${b.toString('base64')}"></figure>`,
    )
    await cmp.screenshot({ path: `${CMP_DIR}/fix-${name}.png` })
    console.log('shot', name)
  }
} finally {
  await browser.close()
  server.kill()
}
if (errors.length) console.log('pageerrors', errors)
