// 아끼기 24 상태를 390x844 @2 로 찍어 시안 캡처와 나란히 붙인다. `node scripts/shots-save.mjs [상태]`
// 앱 캡처 -> docs/shots/app/save-<상태>.png, 비교 -> docs/shots/compare/save-<상태>.png (왼쪽 시안, 오른쪽 앱)
// 저장값(bom:save-*)은 오늘 달을 기준으로 만든다(시안은 12월 기준, 달 숫자만 다를 수 있음)
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'

const PORT = 5206
const BASE = `http://localhost:${PORT}`
const MOCK = decodeURIComponent(new URL('../../../lab/app-ideas/bom-screens/save', import.meta.url).pathname)
const APP_DIR = 'docs/shots/app'
const CMP_DIR = 'docs/shots/compare'
await mkdir(APP_DIR, { recursive: true })
await mkdir(CMP_DIR, { recursive: true })

const p2 = (n) => String(n).padStart(2, '0')
const now = new Date()
const addM = (back) => {
  const d = new Date(now.getFullYear(), now.getMonth() - back, 1)
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`
}
const today = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`
const bill = (kind, back, amount, usage, unit) => ({ id: `${kind}:${addM(back)}`, kind, month: addM(back), amount, ...(usage ? { usage, unit } : {}), from: 'direct', at: today })
const bills = (...l) => ({ 'bom:save-bills:v1': JSON.stringify(l.flat()) })
const series = (kind, amounts, usage, unit) => amounts.map((a, i) => bill(kind, i, a, usage?.[i], unit))
const setup = (on, o = {}) => ({ 'bom:save-setup:v1': JSON.stringify({ on, included: [], contract: 'low', created: today, ...o }) })
const home = (dwelling) => ({ 'bom:home:v1': JSON.stringify({ address: '', contract: 'monthly', dwelling, moveDate: '', expiry: '', landlord: '', mgmt: '' }) })
const SVC = { 'bom:services:v1': JSON.stringify({ order: ['save', 'care', 'discard', 'fix', 'move', 'shop', 'split'], off: [], created: today, lastOpen: {}, keep: {} }) }
const OTHER = { ...SVC, ...home('other'), ...setup(['elec', 'gas', 'water']) }
const APT = { ...SVC, ...home('apt'), ...setup(['mgmt', 'elec', 'gas', 'water'], { included: ['elec', 'water'] }) }
const SPLIT = { 'bom:split-fixed:v1': JSON.stringify([{ id: 'f1', name: '관리비', pair: 'mgmt' }]) }

const GAS = [60000, 52000, 30000, 20000, 14000, 12000, 11000, 11000, 15000, 24000, 41000, 55000, 48000]
const ELEC = [31000, 33000, 36000, 29000, 28000, 34000, 52000, 56000, 33000, 27000, 29000, 35000, 38000]
const WAT = [15000, 16000, 14000, 14000, 13000, 14000, 15000, 15000, 14000, 13000, 14000, 14000, 14000]

const MON_PARTIAL = bills(series('elec', [30000, 35000], null).concat([bill('elec', 12, 40000)]), [bill('gas', 0, 60000), bill('gas', 1, 70000), bill('gas', 12, 58000)])
const MON_ONE = bills(bill('elec', 0, 30000), bill('gas', 0, 60000), bill('water', 0, 15000))
const MON_UP = bills([bill('elec', 0, 30000), bill('elec', 1, 35000), bill('elec', 12, 40000), bill('gas', 0, 60000), bill('gas', 1, 52000), bill('gas', 12, 48000), bill('water', 0, 15000), bill('water', 1, 16000), bill('water', 12, 14000)])
const MON_FULL = bills([bill('elec', 0, 30000), bill('elec', 1, 35000), bill('elec', 12, 40000), bill('gas', 0, 60000), bill('gas', 1, 70000), bill('gas', 12, 58000), bill('water', 0, 15000), bill('water', 1, 14000), bill('water', 12, 14000)])
const MON_PAST = bills([bill('elec', 1, 30000), bill('elec', 2, 35000), bill('elec', 13, 40000), bill('gas', 1, 50000), bill('gas', 2, 60000), bill('gas', 13, 42000), bill('water', 1, 15000), bill('water', 2, 14000), bill('water', 13, 16000)])
const IT_GAS = bills(series('gas', GAS))
const IT_GAS_USAGE = bills(series('gas', GAS, [104, 90, 60, 40, 30, 25, 20, 20, 30, 50, 80, 100, 100], '㎥'))
const IT_ELEC = bills(series('elec', ELEC, [250, 260, 280, 230, 220, 270, 400, 420, 260, 210, 230, 280, 200], 'kWh'))
const IT_MGMT = bills(series('mgmt', [128000, 121000, 96000, 90000, 84000, 82000, 85000, 86000, 88000, 94000, 108000, 122000, 120000]))
const TR_MAIN = bills(series('gas', GAS.slice(0, 12)), series('elec', ELEC.slice(0, 12)), series('water', WAT.slice(0, 12)))
const TR_YOY = bills(series('gas', GAS), series('elec', ELEC), series('water', WAT))
const CUT_SEASON = bills([bill('gas', 0, 55000, 100, '㎥'), bill('gas', 1, 54000), bill('gas', 12, 54000, 110, '㎥'), bill('elec', 0, 30000), bill('elec', 12, 31000)])

const click = (t, o = {}) => (p) => p.getByText(t, { exact: true, ...o }).first().click()
const scrollTo = (t) => (p) => p.getByText(t, { exact: true }).first().evaluate((el) => el.scrollIntoView({ block: 'start' }))
const seq = (...fs) => async (p) => {
  for (const f of fs) await f(p)
}

const STATES = {
  'sv-mon-first': { mock: 'SV-MON-sv-mon-first.png', path: '/save', seed: OTHER },
  'sv-mon-partial': { mock: 'SV-MON-sv-mon-partial.png', path: '/save', seed: { ...OTHER, ...MON_PARTIAL } },
  'sv-mon-one': { mock: 'SV-MON-sv-mon-one.png', path: '/save', seed: { ...OTHER, ...MON_ONE } },
  'sv-mon': { mock: 'SV-MON-sv-mon.png', path: '/save', seed: { ...OTHER, ...MON_FULL, ...SPLIT } },
  'sv-mon-up': { mock: 'SV-MON-sv-mon-up.png', path: '/save', seed: { ...OTHER, ...MON_UP } },
  'sv-mon-past': { mock: 'SV-MON-sv-mon-past.png', path: '/save', seed: { ...OTHER, ...MON_PAST }, act: (p) => p.getByLabel('이전 달').click() },
  'sv-it': { mock: 'SV-IT-sv-it.png', path: '/save/gas', seed: { ...OTHER, ...IT_GAS } },
  'sv-it-usage': { mock: 'SV-IT-sv-it-usage.png', path: '/save/gas', seed: { ...OTHER, ...IT_GAS_USAGE } },
  'sv-it-elec': { mock: 'SV-IT-sv-it-elec.png', path: '/save/elec', seed: { ...OTHER, ...IT_ELEC } },
  'sv-it-mgmt': { mock: 'SV-IT-sv-it-mgmt.png', path: '/save/mgmt', seed: { ...APT, ...IT_MGMT } },
  'sv-it-thin': { mock: 'SV-IT-sv-it-thin.png', path: '/save/water', seed: { ...OTHER, ...bills(bill('water', 0, 15000)) } },
  'sv-tr-empty': { mock: 'SV-TR-sv-tr-empty.png', path: '/save/trend', seed: OTHER },
  'sv-tr': { mock: 'SV-TR-sv-tr.png', path: '/save/trend', seed: { ...OTHER, ...TR_MAIN } },
  'sv-tr-yoy': { mock: 'SV-TR-sv-tr-yoy.png', path: '/save/trend', seed: { ...OTHER, ...TR_YOY }, act: scrollTo('작년 같은 달 비교') },
  'sv-cut-up': { mock: 'SV-CUT-sv-cut-up.png', path: '/save/cut', seed: { ...OTHER, ...MON_UP } },
  'sv-cut-season': { mock: 'SV-CUT-sv-cut-season.png', path: '/save/cut', seed: { ...OTHER, ...CUT_SEASON } },
  'sv-cut-rebate': { mock: 'SV-CUT-sv-cut-rebate.png', path: '/save/cut', seed: { ...OTHER, ...CUT_SEASON }, act: scrollTo('받을 수 있는 돈') },
  'sh-setup': { mock: 'SH-SETUP-sh-setup.png', path: '/save', seed: OTHER, act: click('항목 구성') },
  'sh-setup-apt': { mock: 'SH-SETUP-sh-setup-apt.png', path: '/save', seed: APT, act: click('항목 구성') },
  'sh-entry': {
    mock: 'SH-ENTRY-sh-entry.png',
    path: '/save',
    seed: OTHER,
    act: async (p) => {
      await p.locator('.hero').getByText('금액 넣기', { exact: true }).click()
      await p.getByLabel('금액', { exact: true }).fill('45000')
      await p.getByLabel('사용량', { exact: true }).fill('250')
    },
  },
  'sh-entry-dup': {
    mock: 'SH-ENTRY-sh-entry-dup.png',
    path: '/save',
    seed: { ...OTHER, ...MON_PARTIAL },
    act: async (p) => {
      await p.getByText('금액 넣기', { exact: true }).last().click()
      await p.locator('.sheet').getByText('전기', { exact: true }).click()
      await p.getByLabel('금액', { exact: true }).fill('32000')
    },
  },
  'sh-past': {
    mock: 'SH-PAST-sh-past.png',
    path: '/save',
    seed: { ...OTHER, ...MON_ONE },
    act: async (p) => {
      await p.getByText('몰아 넣기', { exact: true }).click()
      await p.locator('.sheet').getByText('가스', { exact: true }).click()
      const ins = p.locator('.sheet input.inp')
      await ins.nth(0).fill('54000')
      await ins.nth(1).fill('36000')
      await ins.nth(2).fill('21000')
      await ins.nth(11).fill('48000')
    },
  },
  'sh-tier': { mock: 'SH-TIER-sh-tier.png', path: '/save/elec', seed: { ...OTHER, ...bills(series('elec', [31000, 33000, 36000], [300, 260, 280], 'kWh')) }, act: click('누진 구간 보기') },
  'sh-tier-summer': {
    mock: 'SH-TIER-sh-tier-summer.png',
    path: '/save/elec',
    seed: { ...OTHER, ...bills(series('elec', [31000, 33000, 36000], [350, 260, 280], 'kWh')) },
    act: seq(click('누진 구간 보기'), click('하계 7~8월')),
  },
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
    await page.waitForTimeout(350)
    await page.screenshot({ path: `${APP_DIR}/save-${name}.png` })
    const [a, b] = await Promise.all([readFile(`${MOCK}/${s.mock}`), readFile(`${APP_DIR}/save-${name}.png`)])
    await cmp.setViewportSize({ width: 24 + 2 * 414, height: 910 })
    await cmp.setContent(
      `<style>body{margin:0;background:#cfcfcf;display:flex;gap:24px;padding:24px;font:600 13px sans-serif}figure{margin:0}figcaption{margin-bottom:6px;color:#222}img{width:390px;height:844px;display:block}</style>` +
        `<figure><figcaption>시안 ${name}</figcaption><img src="data:image/png;base64,${a.toString('base64')}"></figure>` +
        `<figure><figcaption>앱 ${name}</figcaption><img src="data:image/png;base64,${b.toString('base64')}"></figure>`,
    )
    await cmp.screenshot({ path: `${CMP_DIR}/save-${name}.png` })
    console.log('shot', name)
  }
} finally {
  await browser.close()
  server.kill()
}
if (errors.length) console.log('pageerrors', errors)
