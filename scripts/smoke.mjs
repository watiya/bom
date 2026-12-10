// 전체 점검: 개발 서버(5310)를 띄워 모든 경로를 빈 저장 · 시드 저장으로 열어 콘솔 오류 0, 하단 탭 이동, 봄 끄기, 오늘 줄을 확인한다. `pnpm smoke`
// 화면 몇 장은 docs/shots/app/final-*.png 로 남긴다
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'

const PORT = 5310
const BASE = `http://localhost:${PORT}`
await mkdir('docs/shots/app', { recursive: true })

const ROUTES = [
  '/', '/edit', '/home', '/settings',
  '/move', '/move/price', '/move/candidates', '/move/candidates/compare', '/move/contract', '/move/todo',
  '/fix', '/fix/toilet-clog', '/fix/equipment', '/fix/log',
  '/shop', '/shop/list',
  '/care', '/care/add', '/care/add?from=fix&title=%EC%9E%AC%EC%A0%90%EA%B2%80', '/care/add?pick=boiler', '/care/items', '/care/items/c1', '/care/log',
  '/discard', '/discard?q=%EC%86%8C%ED%8C%8C', '/discard/area', '/discard/list', '/discard/table', '/discard/item/battery',
  '/save', '/save/trend', '/save/cut', '/save/elec',
  '/split', '/split/ex', '/split/ex?add=%ED%9C%B4%EC%A7%80', '/split/fix', '/split/ppl', '/split/v',
]
const NAMES = { move: '이사', fix: '고장', shop: '장보기', care: '관리', discard: '버리기', save: '아끼기', split: '나누기' }

const server = spawn('pnpm', ['exec', 'vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] })
const fails = []
const ok = (cond, msg) => cond || fails.push(msg)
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
  let errs = []
  page.on('pageerror', (e) => errs.push(`pageerror ${e}`))
  page.on('console', (m) => m.type() === 'error' && errs.push(`console ${m.text()}`))
  const open = async (path) => {
    errs = []
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(120)
  }
  const reset = async (seed) => {
    await page.goto(`${BASE}/__seed`, { waitUntil: 'domcontentloaded' })
    await page.evaluate(() => localStorage.clear())
    if (seed) {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
      await page.evaluate(() => window.__bomSeed())
    }
  }

  for (const [label, seeded] of [['빈 저장', false], ['시드 저장', true]]) {
    await reset(seeded)
    for (const r of ROUTES) {
      await open(r)
      ok(errs.length === 0, `[${label}] ${r}: ${errs.join(' | ')}`)
      ok((await page.locator('#root').innerHTML()).length > 50, `[${label}] ${r}: 화면 비어 있음`)
    }
    console.log(`${label}: 경로 ${ROUTES.length}개 확인`)
  }

  // 시드 상태: 오늘 줄 · 했음 · 탭 · 봄 끄기
  await reset(true)
  await open('/')
  await page.screenshot({ path: 'docs/shots/app/final-main-seed.png' })
  const body = await page.locator('body').innerText()
  ok(body.includes('오늘 챙길 일'), '오늘 줄 제목이 없음')
  ok(/모두 보기 \d+/.test(body), '「모두 보기 n」 가 없음')
  ok((await page.locator('.tr').filter({ has: page.locator('button.act') }).count()) <= 3, '오늘 줄이 3줄을 넘음')
  // 장보기 줄: 늦음 순서, 3줄, 했음 -> 저장값이 오늘로 바뀌고 줄이 사라짐
  const rowOf = (t) => page.getByText(t, { exact: true }).first()
  ok((await rowOf('휴지 다시 살 때').count()) === 1, '휴지 줄이 오늘 줄에 없음')
  const rebuy = page.locator('.tr').filter({ hasText: '휴지 다시 살 때' }).first()
  await rebuy.getByRole('button', { name: /했음/ }).click()
  await page.waitForTimeout(250)
  const last = await page.evaluate(() => JSON.parse(localStorage.getItem('bom:shop-list:v1'))[0].lastBought)
  const t = new Date()
  const today = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
  ok(last === today, `했음 뒤 장보기 저장값 ${last} (기대 ${today})`)
  ok((await page.getByText('휴지 다시 살 때', { exact: true }).count()) === 0, '했음 뒤에도 휴지 줄이 남음')
  // 모두 보기 시트
  await page.getByText(/모두 보기/).first().click()
  await page.waitForTimeout(250)
  await page.screenshot({ path: 'docs/shots/app/final-today-all.png' })
  ok(await page.locator('.sheet').count() > 0, '모두 보기 시트가 안 열림')
  await page.keyboard.press('Escape')

  // 하단 탭 이동
  await open('/')
  for (const n of ['이사', '고장', '장보기', '관리']) {
    const tab = page.locator('nav').getByText(n, { exact: true }).first()
    if (await tab.count()) {
      await tab.click()
      await page.waitForTimeout(150)
      ok(page.url().includes(`/${{ 이사: 'move', 고장: 'fix', 장보기: 'shop', 관리: 'care' }[n]}`), `탭 ${n} 이동 실패 ${page.url()}`)
    }
  }

  // 봄 끄기 -> 탭과 블록에서 빠짐
  await reset(true)
  await page.evaluate(() => localStorage.setItem('bom:services:v1', JSON.stringify({ order: ['move', 'fix', 'shop', 'care', 'discard', 'save', 'split'], off: ['move'], lastOpen: {}, keep: {} })))
  await open('/')
  ok((await page.locator('nav').getByText('이사', { exact: true }).count()) === 0, '꺼진 이사가 탭에 남음')
  ok((await page.getByText('전체 보기').count()) === 6, `봄 하나를 끄면 블록이 6칸이어야 함: ${await page.getByText('전체 보기').count()}`)
  ok(!(await page.locator('.tr').filter({ hasText: '이사 · ' }).count()), '꺼진 이사 줄이 오늘 줄에 남음')

  // 사진 DB: 세 DB 에 한 장씩 넣고 기록 지우기용 도우미로 지우면 모두 사라진다
  await open('/')
  const left = await page.evaluate(async () => {
    const m = await import('/src/lib/photos.ts')
    for (const db of m.PHOTO_DBS) await m.photoStore(db).put('k', new Blob(['x']))
    await m.dropAllPhotos()
    return (await indexedDB.databases()).map((d) => d.name).filter((n) => m.PHOTO_DBS.includes(n))
  })
  ok(left.length === 0, `기록 지우기 뒤에도 사진 DB 가 남음: ${left}`)

  // 최종 화면 캡처
  await reset(true)
  const SHOTS = { 'final-move': '/move', 'final-fix': '/fix', 'final-shop': '/shop', 'final-care': '/care', 'final-discard': '/discard', 'final-save': '/save', 'final-split': '/split' }
  for (const [name, path] of Object.entries(SHOTS)) {
    await open(path)
    await page.screenshot({ path: `docs/shots/app/${name}.png` })
  }
  void NAMES
} finally {
  await browser.close()
  server.kill()
}
if (fails.length) {
  console.log('실패', fails.length)
  for (const f of fails) console.log(' -', f)
  process.exit(1)
}
console.log('smoke 통과')
