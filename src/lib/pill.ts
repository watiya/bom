import { useLayoutEffect, type RefObject } from 'react'

// 고른 칸 뒤의 알약 하나를 미끄러뜨린다 (또쿠오카 core/pill.ts 에서 옮김).
// 알약은 줄 왼쪽 안쪽 끝(left 0)에 두고 transform 만으로 옮긴다. 살짝 넘쳤다 돌아오는 스프링, 가운데쯤 가로로 늘었다가 도착하면 제 폭.
// 이사해봄은 하위 화면에서 탭 바가 사라졌다 다시 그려져서, 직전 칸 번호를 memo 에 들고 있다가 새 화면에서 그 자리부터 미끄러진다.
// 줄인 움직임이면 미끄러지지 않고 살짝 나타나기만 한다

export interface PillOpts {
  /** 알약 크기 = 칸 크기 × wide (미끄러지는 축 쪽) */
  wide: number
  /** 알약 두께 = 줄 두께 × tall (축과 직각인 쪽). 없으면 칸 두께 그대로(칸 위치에 맞춘다) */
  tall?: number
  /** 바 끝에서 이만큼 안쪽까지만 (움직이는 중 안전선) */
  edge: number
  /** 미끄러지는 축. 세로 레일은 'y'. 없으면 가로 (기존 동작) */
  axis?: 'x' | 'y'
}

interface Geo {
  /** 첫 칸 가운데(줄 안쪽 시작 끝 기준), 칸 사이 거리 */
  c0: number
  step: number
  w: number
  h: number
  /** 축과 직각인 쪽 치우침. 가로 축은 top, 세로 축은 left */
  off: number
  lo: number
  hi: number
  y: boolean
}

/** 미끄러지는 축 쪽 알약 크기 */
const along = (g: Geo) => (g.y ? g.h : g.w)

// offset* 는 정수로 잘려 끝 칸에서 1px 어긋난다. 소수점까지 잰다
function measure(row: HTMLElement, item: string, o: PillOpts): Geo | null {
  const els = row.querySelectorAll<HTMLElement>(item)
  if (els.length < 2) return null
  const b = row.getBoundingClientRect()
  const a = els[0].getBoundingClientRect()
  const a2 = els[1].getBoundingClientRect()
  if (o.axis === 'y') {
    const w = o.tall ? b.width * o.tall : a.width
    const off = o.tall ? (b.width - w) / 2 - row.clientLeft : a.left - b.left - row.clientLeft
    return { c0: a.top - b.top - row.clientTop + row.scrollTop + a.height / 2, step: a2.top - a.top, w, h: a.height * o.wide, off, lo: o.edge, hi: row.scrollHeight - o.edge, y: true }
  }
  const h = o.tall ? b.height * o.tall : a.height
  const off = o.tall ? (b.height - h) / 2 - row.clientTop : a.top - b.top - row.clientTop
  return { c0: a.left - b.left - row.clientLeft + row.scrollLeft + a.width / 2, step: a2.left - a.left, w: a.width * o.wide, h, off, lo: o.edge, hi: row.scrollWidth - o.edge, y: false }
}

// 칸 번호 p(소수 가능) 자리의 transform. 늘어나거나 넘칠 때 줄 안쪽 여백을 넘는 부분만 잘라 낸다
function frame(g: Geo, p: number, stretch = 1): string {
  const c = g.c0 + p * g.step
  const size = along(g)
  const half = (size * stretch) / 2
  const L = Math.max(c - half, g.lo)
  const R = Math.min(c + half, g.hi)
  const d = ((L + R) / 2 - size / 2).toFixed(2)
  const s = (Math.max(R - L, 0) / size).toFixed(4)
  return g.y ? `translateY(${d}px) scaleY(${s})` : `translateX(${d}px) scaleX(${s})`
}

// 움직이는 중에 다시 누르면 지금 보이는 자리에서 이어 간다
function current(pill: HTMLElement, g: Geo): number | null {
  if (!pill.getAnimations().length || g.step <= 0) return null
  const m = new DOMMatrixReadOnly(getComputedStyle(pill).transform)
  return ((g.y ? m.m42 : m.m41) + along(g) / 2 - g.c0) / g.step
}

// 감쇠 0.72 스프링. 넘침은 칸의 8% 까지만
function springFrames(from: number, to: number): [number, number][] {
  const d = to - from
  const zeta = 0.72
  const w = 14.5
  const wd = w * Math.sqrt(1 - zeta * zeta)
  const stretch = Math.min(0.32, 0.1 + Math.abs(d) * 0.06)
  const out: [number, number][] = []
  const N = 24
  for (let k = 0; k <= N; k++) {
    const t = (k / N) * 0.38
    let p = k === N ? 1 : 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t))
    if (p > 1) p = 1 + Math.min(p - 1, 0.08 / Math.abs(d))
    const s = 1 + stretch * Math.sin(Math.PI * Math.min(t / 0.2, 1))
    out.push([from + d * p, s])
  }
  return out
}

/**
 * row 안의 item 칸들 중 index 번째 뒤로 pill 을 옮긴다. memo.v 는 직전 칸 번호(화면이 바뀌어도 남는다).
 * 미끄러지기 시작하면 onMove 를 부른다(아이콘 톡 튀기 등)
 */
export function useSlidePill(row: RefObject<HTMLElement | null>, pill: RefObject<HTMLElement | null>, index: number, memo: { v: number | null }, item: string, o: PillOpts, onMove?: () => void) {
  useLayoutEffect(() => {
    const nav = row.current
    const el = pill.current
    if (!nav || !el || index < 0) return
    let g = measure(nav, item, o)
    if (!g) return
    // 축과 직각인 쪽만 정해 주고, 축 쪽 시작점은 0 으로 두고 transform 으로 옮긴다
    const place = (geo: Geo) => {
      el.style.width = `${geo.w}px`
      el.style.height = `${geo.h}px`
      el.style.top = geo.y ? '0px' : `${geo.off}px`
      el.style.left = geo.y ? `${geo.off}px` : ''
    }
    place(g)
    const from = current(el, g) ?? memo.v
    memo.v = index
    el.getAnimations().forEach((a) => a.cancel())
    el.style.transform = frame(g, index)
    let slide: Animation | null = null
    const run = (geo: Geo, f: number) => el.animate(springFrames(f, index).map(([p, s]) => ({ transform: frame(geo, p, s) })), { duration: 380, easing: 'linear' })
    if (from !== null && Math.abs(from - index) > 0.001) {
      onMove?.()
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
      else slide = run(g, from)
    }
    // 줄 크기가 바뀌면(접힘·펴짐·회전) 다시 재고, 미끄러지는 중이면 같은 시점에서 새 크기로 이어 간다
    const ro = new ResizeObserver(() => {
      const next = measure(nav, item, o)
      if (!next || (next.w === g!.w && next.h === g!.h && next.c0 === g!.c0 && next.hi === g!.hi && next.off === g!.off)) return
      g = next
      place(g)
      el.style.transform = frame(g, index)
      if (slide && slide.playState === 'running' && from !== null) {
        const t = slide.currentTime
        slide.cancel()
        slide = run(g, from)
        slide.currentTime = t
      }
    })
    ro.observe(nav)
    return () => ro.disconnect()
    // o 와 onMove 는 부르는 쪽에서 매번 새로 만들지만 값은 그대로라 뺀다. 축만 바뀔 수 있어 따로 본다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, o.axis])
}
