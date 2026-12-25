// 봄 모듈 계약. src/boms/<id>/index.tsx 마다 BomModule 하나를 default 로 내보낸다.
// 2단계에서 봄마다 자기 폴더(src/boms/<id>/) 안만 채우면 되게, 공유 쪽(메인 · 편집 · 탭 · 저장)은 이 계약으로만 부른다.
import type { ComponentType } from 'react'
import type { ServiceId } from '../lib/services'

/** 오늘 챙길 일 한 줄의 재료. 메인이 켠 봄 것만 모아 늦음 먼저 보여 준다 (BOM-IA 3-1) */
export interface TodayItem {
  /** 봄 안에서 겹치지 않는 키 */
  key: string
  bom: ServiceId
  title: string
  /** 오늘 기준 남은 날. 음수 = 늦음(-3 → 「3일 지남」), 0 = 오늘, 양수 = D-n. 7(또는 ahead) 을 넘는 일은 메인이 거른다 */
  due: number
  /** 오늘 줄에 며칠 전부터 올릴지. 없으면 7일 */
  ahead?: number
  /** 남은 때 글자를 직접 정할 때(예: 「월말」). 없으면 due 로 만든다 */
  when?: string
  /** 있으면 줄 끝이 「했음」, 없으면 꺾쇠. 처리한 뒤 notifyChange() 를 부른다 */
  onDone?: () => void
  /** 줄을 누르면 가는 주소 (그 봄 화면) */
  to?: string
}

/** 봄 안 화면 하나. path 는 `/care/items/:id` 꼴, 전체 주소. params 는 `:id` 자리 */
export interface BomRoute {
  path: string
  Page: ComponentType<{ params: Record<string, string> }>
}

export interface BomModule {
  id: ServiceId
  /** 이 봄 안 화면들. 첫 화면은 `/<id>` (services.ts 의 path) 와 같아야 한다 */
  routes: BomRoute[]
  /** 메인 블록 안쪽(이름 · 「전체 보기 ›」 바깥). first = 아직 이 봄에 기록이 없음(시작 입구 한 줄을 그린다) */
  Block: ComponentType<{ first: boolean }>
  /** 오늘 줄 재료. 날짜가 지났거나 7일(ahead 를 주면 그 날수) 안인 일만, 켠 봄이 아니어도 부르지만 메인이 켠 봄 것만 쓴다 */
  today: () => TodayItem[]
  /** 이 봄에 쓴 기록이 있나 (메인 처음 · 쓰던 사람 판정, 백업 건수와는 별개) */
  used: () => boolean
}
