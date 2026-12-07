import { lazy, Suspense } from 'react'
import { usePath } from './router'
import { Home } from './Home'

// 설계 판(/design)과 와이어(/wire)는 개발 서버에서만 연다. 운영 번들에는 들어가지 않는다
const DevRoutes = import.meta.env.DEV ? lazy(() => import('./DevRoutes')) : null

export function App() {
  const path = usePath().replace(/\/+$/, '') || '/'
  if (DevRoutes && /^\/(design|wire)(\/|$)/.test(path))
    return (
      <Suspense fallback={null}>
        <DevRoutes path={path} />
      </Suspense>
    )
  return <Home />
}
