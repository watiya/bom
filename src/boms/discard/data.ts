// 버리기 정적 자료: 길 종류, 고정 안내(출처 있는 것만), 품목 사전.
// 출처는 lab/app-ideas/beoryeobom/RESEARCH.md 에 열어 본 것만 적었다. 기준일은 조사일(2026-12-09)

export type RoadKind = 'free' | 'large' | 'rec' | 'bag' | 'box' | 'other'
export type Group = '가구' | '가전' | '생활'

export const ROAD_TAG: Record<RoadKind, string> = { free: '무료', large: '유료', rec: '재활용', bag: '종량제', box: '수거함', other: '조례 기준' }
/** 한 물건에 길이 여럿일 때 맨 앞이 되는 순서 (무료 길이 언제나 맨 위) */
export const ROAD_ORDER: RoadKind[] = ['free', 'large', 'box', 'rec', 'bag', 'other']

export const WASTE_URL = 'https://www.wasteguide.or.kr'
export const FREE_PHONE = '1599-0903'
export const FREE_TEL = 'tel:15990903'
export const FREE_URL = 'https://www.15990903.or.kr'
export const FREE_SRC = '출처 정책브리핑 2026-02-04 · 예약 누리집 15990903.or.kr'
export const FREE_BIG = '냉장고 · 김치냉장고 · 세탁기 · 에어컨 · TV'
export const FREE_SMALL = '전자레인지 · 전기오븐 · 공기청정기 · 정수기 · 냉온수기 · 선풍기'
export const FREE_SMALL_NOTE = '일부 지역은 5개 이상 묶어야 수거'
export const CHECKED_AT = '2026-12-09'
const EASYLAW = `출처 찾기쉬운 생활법령정보 · 기준일 ${CHECKED_AT}`
const NEWS = `출처 정책브리핑 2026-04-06 · 기준일 ${CHECKED_AT}`
const FEE_SRC = '대형폐기물 수수료 표준데이터(공공데이터포털 15114146) 기준'

export interface RoadRow {
  t1: string
  t2?: string
}
export interface Road {
  kind: RoadKind
  title: string
  rows: RoadRow[]
  /** 맨 위 길이 막혔을 때만 보이는 길(「무상 수거가 안 될 때」 아래) */
  fallback?: boolean
  /** 수거함 지도 · 우리 구 안내 같은 바깥 링크 줄 */
  link?: { t1: string; t2: string; href: string }
}
export interface Item {
  id: string
  name: string
  group: Group
  aliases: string[]
  verdict: { k: string; t: string; s: string }
  roads: Road[]
  /** 조례에 따라 달라지는 물건 */
  varies?: boolean
  source: string
}

const large: Road = { kind: 'large', title: '우리 구 값', rows: [] }
const freeRoad: Road = {
  kind: 'free',
  title: '폐가전 무상 방문 수거',
  rows: [
    { t1: '대형 1대부터', t2: FREE_BIG },
    { t1: '중소형', t2: `지역마다 다름, ${FREE_SMALL_NOTE}` },
  ],
}
const freeV = (s: string) => ({ k: '무료 길 먼저', t: '무상 방문 수거 대상', s })
const bigV = { k: '이 물건이 가는 길', t: '대형폐기물 (유료)', s: '우리 구 규격별 값 확인 후 신고' }

const appliance = (id: string, name: string, sub: string, aliases: string[] = []): Item => ({
  id,
  name,
  group: '가전',
  aliases,
  verdict: freeV(sub),
  roads: [freeRoad, { ...large, fallback: true }],
  source: FREE_SRC,
})
const furniture = (id: string, name: string, aliases: string[] = []): Item => ({ id, name, group: '가구', aliases, verdict: bigV, roads: [large], source: FEE_SRC })

export const ITEMS: Item[] = [
  furniture('sofa', '소파', ['쇼파']),
  furniture('bed', '침대', ['침대 프레임']),
  furniture('wardrobe', '장롱', ['장농', '옷장']),
  furniture('desk', '책상'),
  furniture('bookshelf', '책장'),
  furniture('table', '식탁'),
  furniture('chair', '의자'),
  furniture('drawer', '서랍장'),
  appliance('fridge', '냉장고', '대형 가전 1대부터'),
  appliance('kimchi-fridge', '김치냉장고', '대형 가전 1대부터'),
  appliance('washer', '세탁기', '대형 가전 1대부터'),
  appliance('aircon', '에어컨', '대형 가전 1대부터, 실내기 · 실외기', ['실외기']),
  appliance('tv', 'TV', '대형 가전 1대부터', ['텔레비전', '티비']),
  appliance('microwave', '전자레인지', '중소형은 지역마다 다름', ['전자렌지']),
  appliance('oven', '전기오븐', '중소형은 지역마다 다름', ['오븐']),
  appliance('air-purifier', '공기청정기', '중소형은 지역마다 다름'),
  appliance('water-purifier', '정수기', '중소형은 지역마다 다름'),
  appliance('dispenser', '냉온수기', '중소형은 지역마다 다름'),
  appliance('fan', '선풍기', '중소형은 지역마다 다름'),
  {
    id: 'broken-glass',
    name: '깨진 유리',
    group: '생활',
    aliases: ['유리', '유리병', '병'],
    verdict: { k: '일반 기준', t: '종량제 봉투', s: '신문지 등에 싸서 배출' },
    roads: [
      { kind: 'bag', title: '깨진 유리', rows: [{ t1: '신문지 등에 싸서 종량제 봉투' }] },
      { kind: 'rec', title: '깨지지 않은 병', rows: [{ t1: '비우고 헹궈 병류로' }, { t1: '빈용기보증금 대상은 소매점 반납' }] },
    ],
    varies: true,
    source: EASYLAW,
  },
  {
    id: 'battery',
    name: '폐건전지',
    group: '생활',
    aliases: ['건전지', '전지'],
    verdict: { k: '전용 수거함', t: '전지 수거함', s: '단자는 절연테이프로 싸서 배출' },
    roads: [
      {
        kind: 'box',
        title: '전용 수거함',
        rows: [{ t1: '전지 수거함 또는 역회수', t2: '대리점 · 시계점' }, { t1: '분리가 안 되면 제품째', t2: '전지 수거함이나 소형 전자제품 수거함' }, { t1: '단자는 절연테이프' }],
        link: { t1: '수거함 지도', t2: '분리배출 누리집으로 이동', href: WASTE_URL },
      },
    ],
    source: EASYLAW,
  },
  {
    id: 'fluorescent',
    name: '형광등',
    group: '생활',
    aliases: ['형광램프'],
    verdict: { k: '전용 수거함', t: '형광등 수거함', s: '깨지지 않게 수거함에 배출' },
    roads: [
      { kind: 'box', title: '전용 수거함', rows: [], link: { t1: '수거함 지도', t2: '분리배출 누리집으로 이동', href: WASTE_URL } },
      { kind: 'bag', title: '깨졌을 때', rows: [{ t1: '신문지 · 테이프로 싸서 종량제 봉투', t2: '지역에 따라 특수규격마대(조례)' }] },
    ],
    source: EASYLAW,
  },
  {
    id: 'ceramic',
    name: '사기 · 도자기',
    group: '생활',
    aliases: ['도자기', '사기', '화분', '그릇'],
    verdict: { k: '일반 기준', t: '특수규격마대 또는 대형폐기물', s: '재활용 비해당, 조례에 따라 다름' },
    roads: [{ kind: 'other', title: '화분 · 그릇', rows: [{ t1: '재활용 비해당' }, { t1: '특수규격마대 또는 대형폐기물(조례)' }] }],
    varies: true,
    source: EASYLAW,
  },
  {
    id: 'tumbler',
    name: '텀블러',
    group: '생활',
    aliases: [],
    verdict: { k: '일반 기준', t: '일반 쓰레기', s: '안팎 소재를 분리할 수 없을 때' },
    roads: [{ kind: 'bag', title: '텀블러', rows: [{ t1: '안팎 소재를 분리할 수 없으면 일반 쓰레기', t2: '종량제 봉투' }] }],
    source: NEWS,
  },
  {
    id: 'cup-noodle',
    name: '컵라면 용기',
    group: '생활',
    aliases: ['컵라면'],
    verdict: { k: '일반 기준', t: '오염 여부에 따라 달라짐', s: '내용물이 남았으면 일반 쓰레기' },
    roads: [
      { kind: 'bag', title: '오염이 남았을 때', rows: [{ t1: '일반 쓰레기', t2: '종량제 봉투' }] },
      { kind: 'rec', title: '오염이 없을 때', rows: [{ t1: '재활용' }] },
    ],
    source: NEWS,
  },
]

export const GROUPS: Group[] = ['가구', '가전', '생활']
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)

/** 한 물건이 가는 맨 앞 길 (무료 > 대형폐기물 > 수거함 > 재활용 > 종량제 > 조례) */
export function primaryRoad(item: Pick<Item, 'roads'>): RoadKind {
  return [...item.roads].sort((a, b) => ROAD_ORDER.indexOf(a.kind) - ROAD_ORDER.indexOf(b.kind))[0].kind
}

/** 우리 구 표에만 있는 이름: 사전에 없어도 대형폐기물 카드로 연다 */
export const tableItem = (name: string): Item => ({ id: `tbl:${name}`, name, group: '가구', aliases: [], verdict: bigV, roads: [large], source: FEE_SRC })
