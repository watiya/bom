// 봄 모듈이 가져다 쓰는 공유 조각. 2단계에서 봄 폴더 안 화면은 이것과 src/ui 만 부르면 된다
import { useEffect, type ReactNode } from 'react'
import { navigate } from '../router'
import { Btn, Dot, Empty, Screen, SubHeader, Tab, pressKey } from '../ui'
import { SERVICES, enable, tabIds, todayStr, touch, type ServiceId } from '../lib/services'
import { getServices, setServices, useServices } from '../lib/store'
import type { BomModule } from './types'

/** 봄 안 화면의 틀: 머리줄 + 하단 탭 + 봄 강조색. 탭 밖 봄이면 알약 없음. 열 때마다 「마지막으로 연 날」을 적는다 */
export function BomFrame({ bom, title, back = '메인', backTo, right, noTab, children }: { bom: ServiceId; title?: string; back?: string; backTo?: string; right?: ReactNode; noTab?: boolean; children: ReactNode }) {
  const s = useServices()
  useEffect(() => {
    const cur = getServices()
    setServices(touch({ ...cur, created: cur.created ?? todayStr() }, bom, todayStr()))
  }, [bom])
  const keys = tabIds(s)
  return (
    <Screen accent={bom} noTab={noTab}>
      <SubHeader back={back} backTo={backTo} title={title ?? SERVICES[bom].name} icon={bom} right={right} />
      <div className="body">{children}</div>
      {!noTab && <Tab keys={keys} active={keys.includes(bom) ? bom : null} />}
    </Screen>
  )
}

/** 꺼진 봄으로 가는 입구 줄(빈 점 + 「<봄> 켜고 보기」). 누르면 켠 뒤(켠 봄 맨 아래로) 이동한다 (결정 15 · 구조 7). 켜져 있으면 그냥 이동 */
export function OffEntry({ bom, children, to }: { bom: ServiceId; children?: ReactNode; to?: string }) {
  const s = useServices()
  const on = !s.off.includes(bom)
  const go = () => {
    if (!on) setServices(enable(getServices(), bom))
    navigate(to ?? SERVICES[bom].path)
  }
  return (
    <div
      className="off-l"
      role="link"
      tabIndex={0}
      onKeyDown={pressKey(go)}
      onClick={(e) => {
        e.stopPropagation()
        go()
      }}
    >
      <Dot bom={bom} off={!on} />
      {children}
      {!on && ` · ${SERVICES[bom].name} 켜고 보기`}
    </div>
  )
}

/** 자리 모듈(준비 중). 1단계에서 일곱 봄을 이걸로 채우고, 2단계가 폴더 안에서 갈아 끼운다 */
export function placeholderModule(id: ServiceId, firstLine: string): BomModule {
  return {
    id,
    routes: [
      {
        path: SERVICES[id].path,
        Page: () => (
          <BomFrame bom={id}>
            <Empty line title="준비 중" sub={firstLine} action={<Btn sm to="/">메인으로</Btn>} />
          </BomFrame>
        ),
      },
    ],
    Block: ({ first }) => <div className="m">{first ? firstLine : '준비 중'}</div>,
    today: () => [],
    used: () => false,
  }
}

// 봄 안에서 「우리 집 넣기」 시트를 띄울 때 (SH-HOME)
export { HomeSheet } from '../screens/HomeForm'
