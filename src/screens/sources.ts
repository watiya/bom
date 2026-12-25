// 설정 「정보 · 출처」 시트에 보일 값. 봄 폴더에 이미 적힌 출처와 확인일만 모으고, 연결하지 않은 자료는 「연결 전」으로 밝힌다
import type { ServiceId } from '../lib/services'
import { CHECKED, PRESETS } from '../boms/care/presets'
import { CHECKED_AT, DIC_CHECKED_AT, FREE_URL, ITEMS, WASTE_URL } from '../boms/discard/data'
import { FEE_TABLES } from '../boms/discard/tables'
import { symptoms } from '../boms/fix/data'
import { OUTSIDE, TARIFF_META, TIP_SRC, TIP_URL } from '../boms/save/data'

export interface SourceRow {
  title: string
  sub?: string
  url?: string
}
export interface SourceInfo {
  /** 줄 오른쪽 이름이자 시트 제목 뒤쪽 */
  name: string
  note: string
  rows: SourceRow[]
}

/** 증상 카드의 출처를 주소로 겹침 없이 */
function fixRows(): SourceRow[] {
  const seen = new Map<string, SourceRow>()
  for (const s of symptoms) for (const x of s.sources) if (!seen.has(x.url)) seen.set(x.url, { title: x.label, sub: `확인 ${x.checkedAt}`, url: x.url })
  return [...seen.values()]
}

/** 관리 기본 목록: 물건마다 주기를 가져온 안내 */
const careRows = (): SourceRow[] => PRESETS.flatMap((p) => p.sources.map((x) => ({ title: p.name, sub: `${x.label} · 확인 ${CHECKED}`, url: x.url })))

export const SOURCES: Record<ServiceId, SourceInfo> = {
  move: {
    name: '실거래',
    note: '실거래 값은 아직 보여 주지 않음. 지금 보이는 가격은 직접 넣은 값',
    rows: [{ title: '국토교통부 실거래 자료', sub: '연결 전' }],
  },
  shop: {
    name: '가격',
    note: '쇼핑몰 가격을 받아 오지 않음. 직접 넣은 상품만 단위 가격으로 비교',
    rows: [{ title: '쇼핑몰 가격', sub: '연결 전' }],
  },
  fix: { name: '시세', note: '시세는 공개된 글에서 모은 범위라 실제 견적과 다를 수 있음', rows: fixRows() },
  care: { name: '주기 출처', note: '기본 목록의 주기를 가져온 안내. 직접 넣은 일은 넣은 주기 그대로', rows: careRows() },
  discard: {
    name: '자료 기준일',
    note: '출처를 확인한 품목은 그 화면에 링크 표시',
    rows: [
      { title: '분리배출 누리집', sub: `기준일 ${CHECKED_AT}`, url: WASTE_URL },
      { title: '분리배출 누리집 품목사전', sub: `품목 ${ITEMS.filter((i) => i.src).length}개 · 기준일 ${DIC_CHECKED_AT}`, url: `${WASTE_URL}/front/dischargeMethod/dictionary.do` },
      { title: '폐가전 무상 방문 수거', sub: `기준일 ${CHECKED_AT}`, url: FREE_URL },
      { title: '대형폐기물 수수료', sub: Object.keys(FEE_TABLES).length ? '공공데이터 표준데이터 · 지역별 기준일은 품목 화면에' : '공공데이터 표준데이터 · 연결 전' },
    ],
  },
  save: {
    name: '요금표 시행일',
    note: '금액과 사용량은 직접 넣은 값. 요금표는 전기 누진 구간 계산에만 씀',
    rows: [
      { title: TARIFF_META.source, sub: `시행 ${TARIFF_META.effective} · 확인 ${TARIFF_META.checked}`, url: TARIFF_META.url },
      { title: '줄이는 법 · 캐시백', sub: TIP_SRC, url: TIP_URL },
      ...OUTSIDE.map((o) => ({ title: o.title, sub: o.sub, url: o.url })),
    ],
  },
  split: {
    name: '계산 방법',
    note: '바깥 자료 없이 이 기기에서 계산',
    rows: [
      { title: '몫', sub: '똑같이 · 비율 · 직접 금액. 1원 단위로 남는 돈은 낸 사람 몫에' },
      { title: '적은 횟수로 보내기', sub: '큰 금액끼리 먼저 맞춰 송금 횟수를 줄임' },
      { title: '한 사람에게 모으기', sub: '받을 돈이 가장 큰 사람에게 모은 뒤 나눠 보냄' },
      { title: '마감 뒤 남은 돈', sub: '다음 달 첫 잔액으로 넘어감' },
    ],
  },
}
