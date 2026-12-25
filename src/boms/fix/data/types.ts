// 증상 카드 데이터 구조 (묶음은 물 · 전기 · 난방 · 문 · 벽 다섯)

export type Group = 'water' | 'electric' | 'heating' | 'door' | 'wall'

export interface Source {
  label: string // 예: "한국전력 고객센터 안내"
  url: string
  checkedAt: string // 확인한 날 YYYY-MM-DD
}

export interface Step {
  text: string
  tip?: string
}

export interface PriceRange {
  label: string // 예: "단순 막힘 출장"
  min: number // 원
  max?: number // 원, 없으면 「부터」
}

export interface Symptom {
  id: string // 영문 kebab, 예: toilet-clog
  group: Group
  title: string // 명사형, 예: "변기 막힘"
  summary: string // 한 줄
  /** 직접 손대면 위험한 증상이면 카드 대신 전화 안내만 */
  danger?: { message: string; calls: { label: string; tel: string }[] }
  now: Step[] // 지금 바로
  diy: {
    tools: { name: string; price?: string }[]
    steps: Step[]
    stopIf: string // 여기서 멈추고 사람 부르기
  }
  pro: {
    trade: string // 부를 업체 종류
    prices: PriceRange[]
    ask: string[] // 견적 받을 때 물어볼 것
  }
  payer: {
    rule: string // 일반 기준 한두 문장, 단정하지 않음
    tenant: string // 세입자 부담이 흔한 경우
    landlord: string // 집주인 부담이 흔한 경우
    message: string // 집주인에게 보낼 문자 초안
  }
  sources: Source[]
}
