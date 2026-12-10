// 아이콘 17개. 24px 격자, 선 1.75. .f = 채움 대상(활성 · fill 에서 칠함), .c = 채움 속 무늬(채울 때 구멍색). 시안 kit.js 에서 옮김
import type { ReactNode } from 'react'

export type IconName = 'main' | 'home' | 'mv' | 'fx' | 'sp' | 'cr' | 'ds' | 'sv' | 'sl' | 'back' | 'chev' | 'check' | 'up' | 'down' | 'plus' | 'search' | 'file'

const P: Record<IconName, ReactNode> = {
  main: (
    <>
      <rect className="f" x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect className="f" x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect className="f" x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect className="f" x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  home: (
    <>
      <path className="f" d="M4 10.6 12 4l8 6.6V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
      <path className="c" d="M10 20v-4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V20" />
    </>
  ),
  mv: (
    <>
      <path className="f" d="M4.5 9h15v9.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5z" />
      <rect className="f" x="3" y="4.5" width="18" height="4.5" rx="1.4" />
      <path className="c" d="M10 13.2h4" />
    </>
  ),
  fx: (
    <>
      <path className="f" d="M14.6 6.1a4.2 4.2 0 0 0-5.3 5.4L4.2 16.6a1.9 1.9 0 0 0 2.7 2.7l5.1-5.1a4.2 4.2 0 0 0 5.4-5.3l-2.6 2.6-2.4-.7-.7-2.4z" />
      <circle className="c" cx="5.6" cy="17.9" r=".6" />
    </>
  ),
  sp: (
    <>
      <path d="M8.5 10 11 4.8M15.5 10 13 4.8" />
      <path className="f" d="M3.5 10h17l-1.7 8.1a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6z" />
      <path className="c" d="M9.8 13.2v3.6M14.2 13.2v3.6" />
    </>
  ),
  cr: (
    <>
      <path d="M8 3.5v3M16 3.5v3" />
      <rect className="f" x="4" y="5.5" width="16" height="14.5" rx="2.6" />
      <path className="c" d="M4 10.2h16M9 15l2.2 2.2L15.4 13" />
    </>
  ),
  ds: (
    <>
      <path d="M4.5 7h15M9.4 7V5.2a1 1 0 0 1 1-1h3.2a1 1 0 0 1 1 1V7" />
      <path className="f" d="M6.4 7l.8 11.6a1.6 1.6 0 0 0 1.6 1.4h6.4a1.6 1.6 0 0 0 1.6-1.4L17.6 7" />
      <path className="c" d="M10 11v5.2M14 11v5.2" />
    </>
  ),
  sv: (
    <>
      <circle className="f" cx="12" cy="12" r="8.5" />
      <path className="c" d="M8.6 15.2v-2M12 15.2V9.8M15.4 15.2v-4" />
    </>
  ),
  sl: (
    <>
      <path className="f" d="M10.8 3.8a8.2 8.2 0 0 0 0 16.4z" />
      <path className="f" d="M13.2 3.8a8.2 8.2 0 0 1 0 16.4z" />
    </>
  ),
  back: <path d="M14.5 6 8.5 12l6 6" />,
  chev: <path d="M9.5 6l6 6-6 6" />,
  check: <path d="M5.5 12.5l4.2 4.2L18.5 8" />,
  up: <path d="M6.5 14.5 12 9l5.5 5.5" />,
  down: <path d="M6.5 9.5 12 15l5.5-5.5" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </>
  ),
  file: (
    <>
      <path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z" />
      <path d="M13.5 3.8V8h4.2" />
    </>
  ),
}

/** <Icon name="cr" /> 선, fill 이면 채움 변형. 색은 부모의 currentColor */
export function Icon({ name, fill, className }: { name: IconName; fill?: boolean; className?: string }) {
  return (
    <svg className={`i${fill ? ' fill' : ''}${className ? ' ' + className : ''}`} viewBox="0 0 24 24" aria-hidden="true">
      {P[name]}
    </svg>
  )
}
