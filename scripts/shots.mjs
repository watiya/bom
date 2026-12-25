// 메인·공통 화면을 390x844 @2 로 찍고, 같은 이름의 시안 캡처와 나란히 붙여 비교 그림을 만든다. `pnpm shots`
// 앱 캡처 -> docs/shots/app/<이름>.png, 비교 -> docs/shots/compare/<이름>.png (왼쪽 시안, 오른쪽 앱)
// 개발 서버 전용 샘플 값은 localStorage `bom:dev:fixture` 로 켠다(src/dev/fixture.ts)
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const PORT = 4182
const BASE = `http://localhost:${PORT}`
const MOCK = decodeURIComponent(new URL('../../../lab/app-ideas/bom-screens', import.meta.url).pathname)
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
const services = (o) => ({ 'bom:services:v1': JSON.stringify(o) })
const recent = Object.fromEntries(ALL.map((i) => [i, day(1)]))
const SUGGEST = services({ order: ['move', 'care', 'discard', 'fix', 'save', 'split', 'shop'], off: ['shop'], created: day(90), lastOpen: { ...recent, move: day(60) }, keep: {} })
const FULL = services({ order: ['care', 'discard', 'fix', 'save', 'split', 'move', 'shop'], off: ['move', 'shop'], created: day(3), lastOpen: recent, keep: {} })
const fx = (n) => ({ 'bom:dev:fixture': n })

// 이름: { mock: 시안 캡처 경로, seed: 저장값, path: 주소, act: 화면에서 할 동작 }
const STATES = {
  'mn-first': { mock: 'main/MN-mn-first.png', path: '/' },
  'mn-full': { mock: 'main/MN-mn-full.png', path: '/', seed: { ...FULL, ...fx('full3') } },
  'mn-suggest': { mock: 'main/MN-mn-suggest.png', path: '/', seed: { ...SUGGEST, ...fx('full3') } },
  'mn-fewer': {
    mock: 'main/MN-mn-fewer.png',
    path: '/',
    seed: { ...SUGGEST, ...fx('full3') },
    act: async (p) => {
      await p.locator('.sug').getByText('숨기기', { exact: true }).click()
      await p.locator('.sheet').getByText('숨기기', { exact: true }).last().click()
    },
  },
  'mn-today-many': { mock: 'main/MN-mn-today-many.png', path: '/', seed: { ...FULL, ...fx('many') } },
  'mn-today-none': { mock: 'main/MN-mn-today-none.png', path: '/', seed: { ...FULL, ...fx('none') } },
  'mn-off-open': { mock: 'main/MN-mn-off-open.png', path: '/', seed: { ...FULL, ...fx('full3') }, act: (p) => p.locator('.offrow .hdr').click() },
  'sh-today': { mock: 'main/MN-sh-today.png', path: '/', seed: { ...FULL, ...fx('many') }, act: (p) => p.getByText(/모두 보기/).click() },
  'sh-hide': { mock: 'common/SH-sh-hide.png', path: '/', seed: { ...SUGGEST, ...fx('full3') }, act: (p) => p.locator('.sug').getByText('숨기기', { exact: true }).click() },
  'ed-all': { mock: 'common/ED-ed-all.png', path: '/edit' },
  'ed-hidden': { mock: 'common/ED-ed-hidden.png', path: '/edit', seed: services({ order: ['care', 'discard', 'fix', 'save', 'split', 'move', 'shop'], off: ['move', 'shop'], lastOpen: {}, keep: {} }) },
  'ed-last': { mock: 'common/ED-ed-last.png', path: '/edit', seed: services({ order: ['care', 'discard', 'fix', 'save', 'split', 'move', 'shop'], off: ['discard', 'fix', 'save', 'split', 'move', 'shop'], lastOpen: {}, keep: {} }) },
  'ho-empty': { mock: 'common/HO-ho-empty.png', path: '/home' },
  'ho-set': { mock: 'common/HO-ho-set.png', path: '/home', seed: { 'bom:home:v1': JSON.stringify({ address: '', contract: 'monthly', dwelling: 'apt', moveDate: '', expiry: '', landlord: '', mgmt: '' }) } },
  'ho-own': { mock: 'common/HO-ho-own.png', path: '/home', seed: { 'bom:home:v1': JSON.stringify({ address: '', contract: 'own', dwelling: 'apt', moveDate: '', expiry: '', landlord: '', mgmt: '' }) } },
  st: { mock: 'common/ST-st.png', path: '/settings' },
  'sh-bak': { mock: 'common/SH-sh-bak.png', path: '/settings', act: (p) => p.getByText('백업 · 복원').first().click() },
  'sh-bak-import': {
    mock: 'common/SH-sh-bak-import.png',
    path: '/settings',
    act: async (p) => {
      await p.getByText('백업 · 복원').first().click()
      const backup = { app: 'bom', version: 1, at: '2026-12-10T00:00:00Z', keys: { 'bom:care-items:v1': JSON.stringify([1, 2, 3, 4]), 'bom:discard-list:v1': JSON.stringify([1, 2]), 'bom:save-month:v1': JSON.stringify({ a: 1 }) } }
      await p.locator('input[type=file]').setInputFiles({ name: 'bom-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) })
    },
  },
  'st-clear': { mock: 'common/ST-st-clear.png', path: '/settings', act: (p) => p.getByText('기록 지우기').first().click() },
  'tab-out': { mock: 'common/TAB-tab-out.png', path: '/discard', seed: services({ order: ['care', 'fix', 'shop', 'save', 'discard', 'move', 'split'], off: ['move', 'split'], lastOpen: {}, keep: {} }) },
  'sh-home': { mock: 'common/SH-sh-home.png', path: '/dev/sheets?state=sh-home' },
  'sh-home-setup': { mock: 'common/SH-sh-home-setup.png', path: '/dev/sheets?state=sh-home-setup' },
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
    }, s.seed)
    await page.goto(`${BASE}${s.path}`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    if (s.act) await s.act(page)
    await page.waitForTimeout(350)
    await page.screenshot({ path: `${APP_DIR}/${name}.png` })
    const [a, b] = await Promise.all([readFile(`${MOCK}/${s.mock}`), readFile(`${APP_DIR}/${name}.png`)])
    await cmp.setViewportSize({ width: 24 + 2 * 414, height: 910 })
    await cmp.setContent(
      `<style>body{margin:0;background:#cfcfcf;display:flex;gap:24px;padding:24px;font:600 13px sans-serif}figure{margin:0}figcaption{margin-bottom:6px;color:#222}img{width:390px;height:844px;display:block}</style>` +
        `<figure><figcaption>시안 ${name}</figcaption><img src="data:image/png;base64,${a.toString('base64')}"></figure>` +
        `<figure><figcaption>앱 ${name}</figcaption><img src="data:image/png;base64,${b.toString('base64')}"></figure>`,
    )
    await cmp.screenshot({ path: `${CMP_DIR}/${name}.png` })
    console.log('shot', name)
  }
} finally {
  await browser.close()
  server.kill()
}
if (errors.length) console.log('pageerrors', errors)
