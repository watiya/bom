import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './ui/tokens.css'
import './ui/ui.css'
import { App } from './App'

async function boot() {
  // 개발 서버에서만: 시안 비교용 샘플 값 (운영 번들에는 들어가지 않는다)
  if (import.meta.env.DEV) {
    ;(await import('./dev/fixture')).installFixture()
    ;(window as unknown as { __bomSeed: () => void }).__bomSeed = (await import('./dev/seed')).seedAll
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
boot()
