import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'

// 가벼운 경로 라우터. 주소는 pathname, 이동은 history.pushState
const NAV = 'bom:navigate'
// 앱 안에서 넘어온 기록 칸이라는 표시. 「뒤로」가 앱 밖(검색 결과 · 빈 탭)으로 나가지 않게 한다
// bomFrom 은 바로 앞 화면 주소, bomAt 은 기록에서 몇 번째 칸인지(뒤로 · 앞으로 구분), bomBase · bomTop 은 아래 catchBack 의 받침 칸과 그 위 칸
type Mark = { bomIn?: boolean; bomFrom?: string; bomAt?: number; bomBase?: boolean; bomTop?: boolean }
const now = () => ((typeof window === 'undefined' ? null : window.history.state) ?? {}) as Mark
const cameFromApp = () => !!now().bomIn
let at = now().bomAt ?? 0

function push(state: object, to: string) {
  at += 1
  window.history.pushState({ ...state, bomIn: true, bomFrom: window.location.pathname, bomAt: at }, '', to)
}

// 떠 있는 시트 · 알림창. 뒤로 가기는 맨 위 것의 닫기로 보낸다
const layers: (() => void)[] = []
let leaving = false // goBack 으로 떠나는 중이면 시트가 막지 않게
let returning = false // 되돌려 놓는 이동은 화면에 알리지 않게

/**
 * 시트가 떠 있는 동안 뒤로 가기를 close 로 받는다. 옮겨진 칸은 곧바로 되돌아와 방문 기록이 그대로다.
 * 주소로 바로 연 첫 칸은 앞에 받을 칸이 없으므로, 같은 주소를 받침으로 한 번 깔아 둔다
 */
export function catchBack(close: () => void) {
  layers.push(close)
  if (at === 0 && !cameFromApp() && !now().bomTop) {
    const { bomBase: _, ...state } = now()
    window.history.replaceState({ ...state, bomAt: 0, bomBase: true }, '')
    at = 1
    window.history.pushState({ ...state, bomAt: 1, bomTop: true }, '')
  }
  return () => void layers.splice(layers.lastIndexOf(close), 1)
}

// 떠나기 전 확인: 저장 안 한 변경이 있는 화면이 문구를 걸어 두면, 앱 안 이동과 탭 닫기 때 묻는다
let leaveMessage: string | null = null
const mayLeave = () => !leaveMessage || window.confirm(leaveMessage)

/** 「뒤로」 단추: 앱 안에서 왔으면 앞 화면으로, 주소로 바로 열었으면 메인으로. force 는 저장 직후처럼 묻지 않을 때 */
export function goBack(force = false) {
  if (!force && !mayLeave()) return
  leaveMessage = null
  if (cameFromApp()) {
    leaving = true
    window.history.back()
  } else navigate('/', true)
}

/** 저장 · 지우기 뒤 to 로 돌아가기(묻지 않음). 바로 앞 화면이 to 면 되돌아가, 같은 화면이 두 칸 쌓이지 않게 한다 */
export function finish(to: string) {
  if (now().bomFrom === to) return goBack(true)
  leaveMessage = null
  navigate(to, true)
}

/** 한 번 쓰는 주소 꼬리표(?done= 같은)를 읽은 뒤 걷기. 새로고침이나 뒤로 가기로 다시 열리지 않게 하고, 기록 칸 표시는 지킨다 */
export function dropQuery() {
  if (window.location.search) window.history.replaceState(window.history.state, '', window.location.pathname)
}

/** 이미 그 주소인가. 켜져 있는 칩이나 탭을 다시 눌러도 방문 기록을 쌓지 않게 */
const isHere = (to: string) => to === window.location.pathname + window.location.search

/** active 인 동안 다른 화면으로 가거나 탭을 닫으려 하면 message 로 확인한다 */
export function useLeaveGuard(active: boolean, message: string) {
  useEffect(() => {
    if (!active) return
    leaveMessage = message
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onUnload)
    return () => {
      if (leaveMessage === message) leaveMessage = null
      window.removeEventListener('beforeunload', onUnload)
    }
  }, [active, message])
}

export function usePath(): string {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const on = () => setPath(window.location.pathname)
    // 뒤로 가기는 시트 닫기 → 떠나기 전 확인 → 화면 이동 순서. 이미 옮겨진 뒤라, 머물 때는 있던 칸으로 되돌린다
    const onPop = () => {
      const to = now().bomAt
      const gone = to === undefined ? 1 : at - to
      if (returning) {
        returning = false
        if (gone === 0 || to === undefined) return
      }
      const close = leaving ? undefined : layers.at(-1)
      leaving = false
      if (gone !== 0 && (close || !mayLeave())) {
        returning = true
        window.history.go(gone)
        close?.()
        return
      }
      leaveMessage = null
      at = to ?? Math.max(0, at - 1)
      on()
      // 받침 칸은 같은 화면이 한 번 더 있는 것이라 지나친다
      if (now().bomBase && gone > 0) window.history.back()
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener(NAV, on)
    // 자식 화면의 effect 가 먼저 이동을 끝냈을 수 있어(처음 진입 리다이렉트), 붙은 직후 한 번 맞춘다
    on()
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener(NAV, on)
    }
  }, [])
  return path
}

export function Link({ to, className, current, children }: { to: string; className?: string; current?: boolean; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    if (isHere(to)) return window.scrollTo(0, 0)
    if (!mayLeave()) return
    leaveMessage = null
    push({}, to)
    window.dispatchEvent(new Event(NAV))
    window.scrollTo(0, 0)
  }
  return (
    <a href={to} className={className} aria-current={current ? 'page' : undefined} onClick={onClick}>
      {children}
    </a>
  )
}

export function navigate(to: string, replace = false, state: object = {}) {
  if (!replace && isHere(to) && !Object.keys(state).length) return window.scrollTo(0, 0)
  if (!mayLeave()) return
  leaveMessage = null
  const { bomIn, bomFrom, bomTop } = now()
  if (replace) window.history.replaceState({ ...state, bomIn, bomFrom, bomTop, bomAt: at }, '', to)
  else push(state, to)
  window.dispatchEvent(new Event(NAV))
  window.scrollTo(0, 0)
}
