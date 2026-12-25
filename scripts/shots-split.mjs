// 나누기 화면을 390x844 @2 로 찍어 시안과 나란히 붙인다. `node scripts/shots-split.mjs [상태이름]`
// 앱 -> docs/shots/app/split-<이름>.png, 비교 -> docs/shots/compare/split-<이름>.png (왼쪽 시안, 오른쪽 앱)
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'

const PORT = 5207
const BASE = `http://localhost:${PORT}`
const MOCK = decodeURIComponent(new URL('../../../lab/app-ideas/bom-screens/split', import.meta.url).pathname)
const APP_DIR = 'docs/shots/app'
const CMP_DIR = 'docs/shots/compare'
await mkdir(APP_DIR, { recursive: true })
await mkdir(CMP_DIR, { recursive: true })

const p2 = (n) => String(n).padStart(2, '0')
const now = new Date()
const YM = `${now.getFullYear()}-${p2(now.getMonth() + 1)}`
const d = (n) => `${YM}-${p2(n)}`
const j = (v) => JSON.stringify(v)

const house = { people: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }, { id: 'p3', name: 'C' }], mode: 'equal', ratio: {}, created: d(1) }
const eq = (amount, payer) => {
  const q = Math.floor(amount / 3)
  return Object.fromEntries(['p1', 'p2', 'p3'].map((id) => [id, id === payer ? amount - q * 2 : q]))
}
const sp = (id, what, payer, amount, day, extra = {}) => ({ id, date: d(day), what, category: '그 밖', amount, payer, mode: { kind: 'default' }, shares: eq(amount, payer), origin: '직접', at: `${d(day)}T09:00:00`, ...extra })
const SPENDS = [
  sp('s1', '배달', 'p2', 21000, 3, { category: '배달' }),
  sp('s2', '장보기', 'p3', 45000, 4, { category: '장보기' }),
  sp('s3', '두부', 'p1', 30000, 5, { category: '생필품', origin: '장보기' }),
  sp('s4', '관리비', 'p2', 120000, 6, { category: '공과금', origin: '고정비', fixedId: 'f1' }),
  sp('s5', '월세', 'p1', 900000, 1, { category: '공과금', origin: '고정비', fixedId: 'f2' }),
]
const FIXED = [
  { id: 'f2', name: '월세', amountMode: 'same', amount: 900000, payer: 'p1', day: 1, mode: { kind: 'default' }, start: YM },
  { id: 'f1', name: '관리비', amountMode: 'var', amount: 0, payer: 'p2', day: 10, mode: { kind: 'default' }, start: YM, pair: 'mgmt' },
  { id: 'f3', name: '인터넷', amountMode: 'same', amount: 33000, payer: 'p3', day: 0, mode: { kind: 'default' }, start: YM },
]
const sent = (from, to, amount) => ({ from, to, amount, at: `${d(8)}T10:00:00` })
const S1 = sent('p3', 'p1', 327000)
const S2 = sent('p2', 'p1', 231000)
const SV = { 'bom:services:v1': j({ order: ['care', 'discard', 'fix', 'split', 'save', 'move', 'shop'], off: ['move', 'shop'], created: d(1), lastOpen: {}, keep: {} }) }
const base = (o = {}) => ({
  ...SV,
  'bom:split-house:v1': j(house),
  'bom:split-spend:v1': j(SPENDS),
  'bom:split-fixed:v1': j(FIXED),
  'bom:split-month:v1': j({ [YM]: { inserted: ['f1', 'f2', 'f3'], sent: [] } }),
  ...o,
})
const month = (rec) => ({ 'bom:split-month:v1': j({ [YM]: { inserted: ['f1', 'f2', 'f3'], sent: [], ...rec } }) })

const b64 = (s) => Buffer.from(s).toString('base64url')
const link = (data) => `/split/v#j${b64(j(data))}`
const LD = {
  v: 1,
  m: YM,
  t: Date.now() - 3600000,
  n: ['A', 'B', 'C'],
  tr: [[2, 0, 327000], [1, 0, 231000]],
  pp: [[930000, 372000], [141000, 372000], [45000, 372000]],
  sp: [[d(3), '배달', 2, 21000, 1, 0], [d(4), '장보기', 0, 45000, 2, 0], [d(5), '두부', 1, 30000, 0, 0], [d(6), '관리비', 3, 120000, 1, 1], [d(1), '월세', 3, 900000, 0, 1]],
}
const ME = { 'bom:split-me:v1': j('C') }

const STATES = {
  'se': { mock: 'SL-SE-sl-se.png', path: '/split', seed: base() },
  'se-empty': { mock: 'SL-SE-sl-se-empty.png', path: '/split', seed: { ...SV, 'bom:split-house:v1': j(house) } },
  'se-partial': { mock: 'SL-SE-sl-se-partial.png', path: '/split', seed: base(month({ sent: [S2] })) },
  'se-done': { mock: 'SL-SE-sl-se-done.png', path: '/split', seed: base(month({ sent: [S1, S2] })) },
  'se-changed': { mock: 'SL-SE-sl-se-changed.png', path: '/split', seed: { ...base(month({ sent: [S1, S2] })), 'bom:split-spend:v1': j([...SPENDS, sp('s6', '세제', 'p1', 30000, 9, { category: '생필품' })]) } },
  'se-closed': { mock: 'SL-SE-sl-se-closed.png', path: '/split', seed: base(month({ sent: [S1, S2], closedAt: `${d(9)}T10:00:00` })) },
  'se-zero': { mock: 'SL-SE-sl-se-zero.png', path: '/split', seed: { ...base(month({ inserted: [] })), 'bom:split-spend:v1': j([sp('z1', '장보기', 'p1', 30000, 2), sp('z2', '장보기', 'p2', 30000, 3), sp('z3', '장보기', 'p3', 30000, 4)]) } },
  'se-fixed-due': { mock: 'SL-SE-sl-se-fixed-due.png', path: '/split', seed: base(month({ inserted: ['f2'] })) },
  'ex': { mock: 'SL-EX-sl-ex.png', path: '/split/ex', seed: base() },
  'ex-empty': { mock: 'SL-EX-sl-ex-empty.png', path: '/split/ex', seed: { ...SV, 'bom:split-house:v1': j(house) } },
  'ex-filter': { mock: 'SL-EX-sl-ex-filter.png', path: '/split/ex', seed: base(), act: (p) => p.locator('.chiprow .pill, .pills .pill').getByText('B', { exact: true }).first().click() },
  'ex-closed': { mock: 'SL-EX-sl-ex-closed.png', path: '/split/ex', seed: base(month({ sent: [S1, S2], closedAt: `${d(9)}T10:00:00` })) },
  'fix': { mock: 'SL-FIX-sl-fix.png', path: '/split/fix', seed: { ...base(month({ inserted: ['f2'] })), 'bom:split-spend:v1': j(SPENDS.filter((x) => x.id !== 's4')), 'bom:save-bills:v1': j([{ kind: 'mgmt', month: YM, amount: 120000 }]) } },
  'fix-empty': { mock: 'SL-FIX-sl-fix-empty.png', path: '/split/fix', seed: { ...SV, 'bom:split-house:v1': j(house) } },
  'ppl-first': { mock: 'SL-PPL-sl-ppl-first.png', path: '/split/ppl', seed: {} },
  'ppl-ratio': {
    mock: 'SL-PPL-sl-ppl-ratio.png',
    path: '/split/ppl',
    seed: {},
    act: async (p) => {
      await p.getByPlaceholder('이름').first().fill('A')
      await p.getByPlaceholder('이름').nth(1).fill('B')
      await p.getByText('사람 추가').click()
      await p.getByPlaceholder('이름').nth(2).fill('C')
      await p.getByText('비율', { exact: true }).click()
      await p.getByLabel('1번째 몫').fill('2')
      await p.getByLabel('2번째 몫').fill('2')
    },
  },
  'ppl': { mock: 'SL-PPL-sl-ppl.png', path: '/split/ppl', seed: base() },
  'vw': { mock: 'SL-VW-sl-vw.png', path: link(LD), seed: ME },
  'vw-pick': { mock: 'SL-VW-sl-vw-pick.png', path: link(LD), seed: {} },
  'vw-summary': { mock: 'SL-VW-sl-vw-summary.png', path: link({ ...LD, sp: undefined }), seed: { 'bom:split-me:v1': j('A') } },
  'vw-old': { mock: 'SL-VW-sl-vw-old.png', path: link({ ...LD, t: Date.now() - 9 * 86400000 }), seed: ME },
  'vw-bad': { mock: 'SL-VW-sl-vw-bad.png', path: '/split/v#jxxxx', seed: {} },
  'sh-spend': { mock: 'SH-SPEND-sh-spend.png', path: '/split', seed: base(), act: (p) => p.locator('header button').last().click() },
  'sh-pay': { mock: 'SH-PAY-sh-pay.png', path: '/split', seed: base(), act: (p) => p.locator('.ln').first().click() },
  'sh-pay-vw': { mock: 'SH-PAY-sh-pay-vw.png', path: link(LD), seed: ME, act: (p) => p.getByText('보내기', { exact: true }).first().click() },
  'sh-share': { mock: 'SH-SHARE-sh-share.png', path: '/split', seed: base(), act: (p) => p.getByText(/함께 보기|링크/).first().click() },
  'sh-fixed': { mock: 'SH-FIXED-sh-fixed.png', path: '/split/fix', seed: base(month({ inserted: ['f2'] })), act: (p) => p.getByText('고정비 추가').first().click() },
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
    try {
      await page.goto(`${BASE}/__seed`, { waitUntil: 'domcontentloaded' })
      await page.evaluate((seed) => {
        localStorage.clear()
        for (const [k, v] of Object.entries(seed ?? {})) localStorage.setItem(k, v)
      }, s.seed)
      await page.goto(`${BASE}${s.path}`, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      if (s.act) await s.act(page)
      await page.waitForTimeout(450)
      await page.screenshot({ path: `${APP_DIR}/split-${name}.png` })
      const [a, b] = await Promise.all([readFile(`${MOCK}/${s.mock}`), readFile(`${APP_DIR}/split-${name}.png`)])
      await cmp.setViewportSize({ width: 24 + 2 * 414, height: 910 })
      await cmp.setContent(
        `<style>body{margin:0;background:#cfcfcf;display:flex;gap:24px;padding:24px;font:600 13px sans-serif}figure{margin:0}figcaption{margin-bottom:6px;color:#222}img{width:390px;height:844px;display:block}</style>` +
          `<figure><figcaption>시안 ${name}</figcaption><img src="data:image/png;base64,${a.toString('base64')}"></figure>` +
          `<figure><figcaption>앱 ${name}</figcaption><img src="data:image/png;base64,${b.toString('base64')}"></figure>`,
      )
      await cmp.screenshot({ path: `${CMP_DIR}/split-${name}.png` })
      console.log('shot', name)
    } catch (e) {
      console.log('FAIL', name, String(e).split('\n')[0])
    }
  }
} finally {
  await browser.close()
  server.kill()
}
if (errors.length) console.log('pageerrors', errors)
