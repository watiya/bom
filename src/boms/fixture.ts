// 개발 서버 전용 샘플 값. 시안 비교 캡처에서 메인의 오늘 줄 · 블록 값을 재현할 때만 쓴다(운영 번들에는 안 들어감)
import type { ReactNode } from 'react'
import type { ServiceId } from '../lib/services'
import type { TodayItem } from './types'

export interface Fixture {
  today: TodayItem[]
  hasRecords: boolean
  /** 블록 안쪽을 봄 모듈 대신 이것으로 그린다 */
  blocks: Partial<Record<ServiceId, ReactNode>>
}

export let fixture: Fixture | null = null
export const setFixture = (f: Fixture | null) => {
  fixture = f
}
