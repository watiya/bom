import { lazy, Suspense } from 'react'
import { usePath } from './router'
import { findBomRoute } from './boms/registry'
import { Main } from './screens/Main'
import { Edit } from './screens/Edit'
import { HomeForm } from './screens/HomeForm'
import { Settings } from './screens/Settings'
import { NotFound } from './screens/NotFound'

// 설계 판(/design)과 와이어(/wire)는 개발 서버에서만 연다. 운영 번들에는 들어가지 않는다
const DevRoutes = import.meta.env.DEV ? lazy(() => import('./DevRoutes')) : null
const DevSheets = import.meta.env.DEV ? lazy(() => import('./dev/Sheets')) : null

export function App() {
  const path = usePath().replace(/\/+$/, '') || '/'
  if (DevRoutes && /^\/(design|wire)(\/|$)/.test(path))
    return (
      <Suspense fallback={null}>
        <DevRoutes path={path} />
      </Suspense>
    )
  if (DevSheets && path === '/dev/sheets')
    return (
      <Suspense fallback={null}>
        <DevSheets />
      </Suspense>
    )
  if (path === '/') return <Main />
  if (path === '/edit') return <Edit />
  if (path === '/home') return <HomeForm />
  if (path === '/settings') return <Settings />
  const hit = findBomRoute(path)
  if (hit) return <hit.route.Page params={hit.params} />
  return <NotFound />
}
