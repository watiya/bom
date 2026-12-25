// 장보기 화면을 시안 캡처와 나란히 비교한다. `node scripts/shots-shop.mjs [이름]`
// 앱 -> docs/shots/app/shop-<이름>.png, 비교 -> docs/shots/compare/shop-<이름>.png (왼쪽 시안, 오른쪽 앱). 개발 서버는 5302 (5202 는 다른 프로그램이 쓰고 있었음)
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'

const PORT = Number(process.env.PORT ?? 5302)
const BASE = `http://localhost:${PORT}`
const MOCK = decodeURIComponent(new URL('../../../lab/app-ideas/bom-screens/shop', import.meta.url).pathname)
const APP_DIR = 'docs/shots/app'
const CMP_DIR = 'docs/shots/compare'
await mkdir(APP_DIR, { recursive: true })
await mkdir(CMP_DIR, { recursive: true })

const day = (back) => {
  const d = new Date(Date.now() - back * 86400000)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const prod = (id, title, price, shipping, pack, per) => ({ id, categoryId: 'tissue', title, link: id === 'a' ? 'https://www.coupang.com/vp/products/1' : '', price, shipping, packCount: pack, amountPerPack: per, addedAt: day(0) })
const MANUAL = { 'bom:shop-products:v1': JSON.stringify([prod('a', '무형광 3겹 두루마리 휴지 30롤', 18900, 0, 1, 30), prod('b', '순한 데코 화장지 24롤', 17500, 3000, 1, 24), prod('c', '도톰 롤화장지 20롤 2팩', 24000, 0, 2, 20)]) }
const LIST = (late) => ({
  'bom:shop-list:v1': JSON.stringify([
    { id: 'tissue', categoryId: 'tissue', name: '두루마리 휴지', lastBought: day(late ? 50 : 10), cycleWeeks: 6, onMain: true },
    { id: 'dish', categoryId: 'dish', name: '주방세제', lastBought: day(5), cycleWeeks: 8, onMain: true },
    { id: 'wipes', categoryId: 'wipes', name: '물티슈', lastBought: day(20), cycleWeeks: 4, onMain: true },
  ]),
})

const STATES = {
  'sp-cmp': { mock: 'SP-CMP-sp-cmp.png', path: '/shop?c=tissue', seed: MANUAL },
  'sp-cmp-none': { mock: 'SP-CMP-sp-cmp-none.png', path: '/shop', act: (p) => p.getByPlaceholder('생필품 검색').fill('자동차') },
  'sp-cmp-added': { mock: 'SP-CMP-sp-cmp-added.png', path: '/shop?c=tissue', seed: { ...MANUAL, ...LIST(false) } },
  'sh-cyc': { mock: 'SH-CYC-sh-cyc.png', path: '/shop?c=tissue', seed: MANUAL, act: async (p) => { await p.getByText('내 목록에 담기').first().click(); await p.getByRole('button', { name: '6주' }).click() } },
  'sp-list-empty': { mock: 'SP-LIST-sp-list-empty.png', path: '/shop/list' },
  'sp-list': { mock: 'SP-LIST-sp-list.png', path: '/shop/list', seed: LIST(true) },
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
    await page.screenshot({ path: `${APP_DIR}/shop-${name}.png` })
    const [a, b] = await Promise.all([readFile(`${MOCK}/${s.mock}`), readFile(`${APP_DIR}/shop-${name}.png`)])
    await cmp.setViewportSize({ width: 24 + 2 * 414, height: 910 })
    await cmp.setContent(
      `<style>body{margin:0;background:#cfcfcf;display:flex;gap:24px;padding:24px;font:600 13px sans-serif}figure{margin:0}figcaption{margin-bottom:6px;color:#222}img{width:390px;height:844px;display:block}</style>` +
        `<figure><figcaption>시안 ${name}</figcaption><img src="data:image/png;base64,${a.toString('base64')}"></figure>` +
        `<figure><figcaption>앱 ${name}</figcaption><img src="data:image/png;base64,${b.toString('base64')}"></figure>`,
    )
    await cmp.screenshot({ path: `${CMP_DIR}/shop-${name}.png` })
    console.log('shot', name)
  }
} finally {
  await browser.close()
  server.kill()
}
if (errors.length) console.log('pageerrors', errors)
