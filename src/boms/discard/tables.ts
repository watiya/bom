// 아직 받지 않은 자료 자리. 키는 areaKey(adapter.ts): 줄인 시도 + `|` + 공백 뺀 시군구, 예 `서울|강남구`
// 대형폐기물 수수료 표준데이터(15114146)와 생활쓰레기 배출정보 표준데이터(15025450)를 받으면 여기에 채운다
import type { DayTable, FeeTable } from './adapter'

export const FEE_TABLES: Record<string, FeeTable> = {}
export const DAY_TABLES: Record<string, DayTable> = {}

// 개발 서버 전용: 화면 점검용 가짜 표를 localStorage `bom:dev:discard-tables` ({fee, day}) 로 얹는다. 빌드에는 들어가지 않는다
if (import.meta.env.DEV && typeof localStorage !== 'undefined') {
  try {
    const dev = JSON.parse(localStorage.getItem('bom:dev:discard-tables') ?? 'null') as { fee?: Record<string, FeeTable>; day?: Record<string, DayTable> } | null
    Object.assign(FEE_TABLES, dev?.fee)
    Object.assign(DAY_TABLES, dev?.day)
  } catch {
    // 잘못된 값은 무시
  }
}
