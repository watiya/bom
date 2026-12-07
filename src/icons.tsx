import type { ServiceId } from './lib/services'

// 탭 아이콘: 평소엔 가는 선, 선택되면 면을 채운다 (이사해봄 탭 결)
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function TabIcon({ name, on }: { name: 'home' | ServiceId; on: boolean }) {
  const f = on ? 'currentColor' : 'none'
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" {...P} aria-hidden="true">
      {name === 'home' && <path d="M3.5 10.6 12 3.5l8.5 7.1V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z" fill={f} />}
      {name === 'move' && (
        <>
          <path d="M3 17V8h11v9M14 11h4l3 3v3h-7" fill={f} />
          <circle cx="7" cy="18" r="2" fill={f} />
          <circle cx="17" cy="18" r="2" fill={f} />
        </>
      )}
      {name === 'fix' && <path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L4 16.8V20h3.2l5.3-5.3a4 4 0 0 0 5.2-5.4l-2.4 2.4-2.6-.6-.6-2.6z" fill={f} />}
      {name === 'shop' && <path d="M5 7h14l-1.2 11.2A2 2 0 0 1 15.8 20H8.2a2 2 0 0 1-2-1.8zM9 7a3 3 0 0 1 6 0" fill={f} />}
    </svg>
  )
}

export function Glyph({ d, size = 22 }: { d: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} {...P} strokeWidth={2} aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export const G = {
  up: 'm6 14 6-6 6 6',
  down: 'm6 10 6 6 6-6',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  close: 'M6 6l12 12M18 6 6 18',
  chev: 'm9 6 6 6-6 6',
}

export function Mark() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" {...P} strokeWidth={2.2} aria-hidden="true">
      <path d="M4 11 12 4l8 7" />
      <path d="M6 10v9h12v-9" />
      <path d="M10 14h.01M14 14h.01" />
    </svg>
  )
}
