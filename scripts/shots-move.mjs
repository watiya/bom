// 이사 화면을 시안 캡처와 나란히 비교한다. `node scripts/shots-move.mjs [이름]`
// 앱 -> docs/shots/app/move-<이름>.png, 비교 -> docs/shots/compare/move-<이름>.png (왼쪽 시안, 오른쪽 앱). 개발 서버는 5301
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'

const PORT = Number(process.env.PORT ?? 5301)
const BASE = `http://localhost:${PORT}`
const MOCK = decodeURIComponent(new URL('../../../lab/app-ideas/bom-screens/move', import.meta.url).pathname)
const APP_DIR = 'docs/shots/app'
const CMP_DIR = 'docs/shots/compare'
await mkdir(APP_DIR, { recursive: true })
await mkdir(CMP_DIR, { recursive: true })

const day = (fwd) => {
  const d = new Date(Date.now() + fwd * 86400000)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const home = (moveDate) => ({ 'bom:home:v1': JSON.stringify({ address: '해든빌 302호', contract: 'monthly', dwelling: 'other', moveDate, expiry: '', landlord: '', mgmt: '' }) })
const cand = (id, name, dep, rent, area, floor, vs, memo, photos) => ({ id, name, deal: 'wolse', type: 'villa', dep, rent, area, floor, vs, memo, photos: photos ?? [], addedAt: day(-3), past: false })
const CANDS = { 'bom:move-candidates:v1': JSON.stringify([cand('a', '해든빌 302호', 1000, 65, 33, '3', -4, '볕이 잘 듦', []), cand('b', '새솔하우스 5층', 2000, 55, 36, '5', 3, '', []), cand('c', '푸른빌라 2층', 500, 70, 30, '2', null, '', [])]) }
const CONTRACT = { 'bom:move-contract:v1': JSON.stringify({ candidateId: 'a', at: day(-1), checks: {}, stage: null }) }

const STATES = {
  'mv-find-empty': { mock: 'MV-NOW-mv-find-empty.png', path: '/move' },
  'mv-find': { mock: 'MV-NOW-mv-find.png', path: '/move', seed: CANDS },
  'mv-before': { mock: 'MV-NOW-mv-before.png', path: '/move', seed: { ...CANDS, ...CONTRACT, ...home(day(40)) } },
  'mv-week': { mock: 'MV-NOW-mv-week.png', path: '/move', seed: { ...CANDS, ...CONTRACT, ...home(day(5)) } },
  'mv-after': { mock: 'MV-NOW-mv-after.png', path: '/move', seed: { ...CANDS, ...CONTRACT, ...home(day(-10)) } },
  'mv-pr-search': { mock: 'MV-PR-mv-pr-search.png', path: '/move/price', seed: { 'bom:move-prices:v1': JSON.stringify({ place: '해든빌', deal: 'wolse', type: 'villa', dep: '1000', rent: '65', area: '33' }) } },
  'mv-pr-result': { mock: 'MV-PR-mv-pr-result.png', path: '/move/price', seed: { 'bom:move-prices:v1': JSON.stringify({ place: '해든빌', deal: 'wolse', type: 'villa', dep: '1000', rent: '65', area: '33' }) }, act: (p) => p.locator('.btn.pri.block').click() },
  'mv-cd-list': { mock: 'MV-CD-mv-cd-list.png', path: '/move/candidates', seed: CANDS },
  'mv-cd-compare': { mock: 'MV-CD-mv-cd-compare.png', path: '/move/candidates/compare', seed: CANDS },
  'mv-ct-check': { mock: 'MV-CT-mv-ct-check.png', path: '/move/contract', seed: { ...CANDS, ...CONTRACT, ...home(day(40)) } },
  'mv-td-list': { mock: 'MV-TD-mv-td-list.png', path: '/move/todo', seed: { ...CANDS, ...CONTRACT, ...home(day(5)), 'bom:move-todo:v1': JSON.stringify({}) } },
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
    await page.screenshot({ path: `${APP_DIR}/move-${name}.png` })
    const [a, b] = await Promise.all([readFile(`${MOCK}/${s.mock}`), readFile(`${APP_DIR}/move-${name}.png`)])
    await cmp.setViewportSize({ width: 24 + 2 * 414, height: 910 })
    await cmp.setContent(
      `<style>body{margin:0;background:#cfcfcf;display:flex;gap:24px;padding:24px;font:600 13px sans-serif}figure{margin:0}figcaption{margin-bottom:6px;color:#222}img{width:390px;height:844px;display:block}</style>` +
        `<figure><figcaption>시안 ${name}</figcaption><img src="data:image/png;base64,${a.toString('base64')}"></figure>` +
        `<figure><figcaption>앱 ${name}</figcaption><img src="data:image/png;base64,${b.toString('base64')}"></figure>`,
    )
    await cmp.screenshot({ path: `${CMP_DIR}/move-${name}.png` })
    console.log('shot', name)
  }
} finally {
  await browser.close()
  server.kill()
}
if (errors.length) console.log('pageerrors', errors)
