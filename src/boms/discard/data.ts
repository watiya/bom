// 버리기 정적 자료: 길 종류, 고정 안내(출처 있는 것만), 품목 사전.
// 출처는 lab/app-ideas/beoryeobom/RESEARCH.md 에 열어 본 것만 적었다. 기준일은 조사일(2026-12-09)
// src 가 있는 품목은 분리배출 누리집 품목사전 해당 쪽을 2026-12-25 에 직접 열어 확인한 것
import { enc } from '../../lib/text'

export type RoadKind = 'free' | 'large' | 'rec' | 'bag' | 'box' | 'other'
export type Group = '가구' | '가전' | '생활'

export const ROAD_TAG: Record<RoadKind, string> = { free: '무료', large: '유료', rec: '재활용', bag: '종량제', box: '수거함', other: '조례 기준' }
/** 한 물건에 길이 여럿일 때 맨 앞이 되는 순서 (무료 길이 언제나 맨 위) */
export const ROAD_ORDER: RoadKind[] = ['free', 'large', 'box', 'rec', 'bag', 'other']

export const WASTE_URL = 'https://www.wasteguide.or.kr'
/** 시도 · 시군구별 공식 안내 주소를 모아 둔 쪽(지역별 분리배출 방법) */
export const REGION_URL = `${WASTE_URL}/front/support/bannerCollection.do`
/** 분리배출 장소(지도): 전지 · 형광등 · 폐가전 · 의류 수거함 등 */
export const MAP_URL = `${WASTE_URL}/front/region/location.do`
/** 품목사전에서 이름으로 찾은 결과 */
export const dicSearch = (name: string) => `${WASTE_URL}/front/dischargeMethod/dictionary.do?searchCnd=1&searchWrd=${enc(name.trim())}`
export const FREE_PHONE = '1599-0903'
export const FREE_TEL = 'tel:15990903'
export const FREE_URL = 'https://www.15990903.or.kr'
export const FREE_SRC = '출처 정책브리핑 2026-02-04 · 예약 누리집 15990903.or.kr'
export const FREE_BIG = '냉장고 · 김치냉장고 · 세탁기 · 에어컨 · TV'
export const FREE_SMALL = '전자레인지 · 전기오븐 · 공기청정기 · 정수기 · 냉온수기 · 선풍기'
export const FREE_SMALL_NOTE = '일부 지역은 5개 이상 묶어야 수거'
export const CHECKED_AT = '2026-12-09'
/** 분리배출 누리집 품목사전을 직접 연 날 */
export const DIC_CHECKED_AT = '2026-12-25'
const EASYLAW = `출처 찾기쉬운 생활법령정보 · 기준일 ${CHECKED_AT}`
const NEWS = `출처 정책브리핑 2026-04-06 · 기준일 ${CHECKED_AT}`
/** 수수료 표를 쓴 화면은 표의 기준일과 관리기관을 따로 적는다. 표가 없을 때 표준데이터 기준이라고 적으면 거짓이라 비운다 */
const FEE_SRC = ''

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
  /** 직접 연 공식 쪽 */
  src?: { label: string; href: string; at: string }
  /** fallback 길 위 제목. 없으면 「무상 수거가 안 될 때」 */
  fallbackTitle?: string
}

const dic = (niIdx: number, label: string): Pick<Item, 'source' | 'src'> => ({
  source: '출처 분리배출 누리집 품목사전',
  src: { label, href: `${WASTE_URL}/front/dischargeMethod/dictionaryView.do?niIdx=${niIdx}`, at: DIC_CHECKED_AT },
})

const large: Road = { kind: 'large', title: '대형폐기물', rows: [] }
const freeRoad: Road = {
  kind: 'free',
  title: '폐가전 무상 방문 수거',
  rows: [
    { t1: '대형 1대부터', t2: FREE_BIG },
    { t1: '중소형', t2: `지역마다 다름, ${FREE_SMALL_NOTE}` },
  ],
}
const MAP_LINK = { t1: '가까운 수거함', t2: '분리배출 누리집 지도로 이동', href: MAP_URL }
const freeV = (s: string) => ({ k: '무료 길 먼저', t: '무상 방문 수거 대상', s })
const bigV = { k: '이 물건이 가는 길', t: '대형폐기물 (유료)', s: '구청에 신고하고 배출' }

const appliance = (id: string, name: string, sub: string, aliases: string[] = []): Item => ({
  id,
  name,
  group: '가전',
  aliases,
  verdict: freeV(sub),
  roads: [freeRoad, { ...large, fallback: true }],
  source: FREE_SRC,
})
/** 소형 전기 · 전자제품: 전용 수거함이 먼저, 5개 이상이거나 대형과 함께면 무상 방문 수거 */
const gadget = (id: string, name: string, niIdx: number, aliases: string[] = []): Item => ({
  id,
  name,
  group: '가전',
  aliases,
  verdict: { k: '전용 수거함', t: '소형 전자제품 수거함', s: '수거함이 없으면 구청에 확인' },
  roads: [
    { kind: 'box', title: '소형 전자제품 수거함', rows: [], link: MAP_LINK },
    { kind: 'free', title: '폐가전 무상 방문 수거', rows: [{ t1: '5개 이상 모으거나 대형 가전과 함께' }], fallback: true },
  ],
  fallbackTitle: '한 번에 여러 개일 때',
  ...dic(niIdx, name),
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
  { ...furniture('mattress', '매트리스'), ...dic(183, '매트리스') },
  { ...furniture('mirror', '전신거울', ['거울']), ...dic(195, '전신거울') },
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
  gadget('vacuum', '청소기', 269, ['진공청소기']),
  gadget('rice-cooker', '전기밥솥', 258, ['밥솥', '밥통']),
  gadget('computer', '컴퓨터 본체', 670, ['컴퓨터', '데스크탑', '피시']),
  gadget('power-strip', '멀티탭', 294, ['콘센트', '연장선']),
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
        link: MAP_LINK,
      },
    ],
    source: EASYLAW,
  },
  {
    id: 'fluorescent',
    name: '형광등',
    group: '생활',
    aliases: ['형광램프', 'LED 전구', 'LED 조명'],
    verdict: { k: '전용 수거함', t: '형광등 수거함', s: '깨지지 않게 수거함에 배출' },
    roads: [
      { kind: 'box', title: '전용 수거함', rows: [{ t1: '전구형 · 직관형 LED 조명도 같은 수거함', t2: '평판형 · 원반형 LED 는 불연성폐기물이나 대형폐기물' }], link: MAP_LINK },
      { kind: 'bag', title: '깨졌을 때', rows: [{ t1: '신문지 · 테이프로 싸서 종량제 봉투', t2: '지역에 따라 특수규격마대(조례)' }] },
    ],
    ...dic(137, 'LED'),
    source: `${EASYLAW} · 분리배출 누리집 품목사전`,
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
  {
    id: 'bedding',
    name: '이불 · 베개',
    group: '생활',
    aliases: ['이불', '베개', '솜이불', '방석', '쿠션'],
    verdict: { k: '일반 기준', t: '종량제 봉투', s: '솜이불 · 베개 · 방석은 의류 수거함 불가' },
    roads: [
      { kind: 'bag', title: '봉투에 담길 때', rows: [{ t1: '종량제 봉투' }, { t1: '누비이불은 의류 수거함이 받기도 함', t2: '수거함에 적힌 품목 확인' }] },
      { ...large, fallback: true },
    ],
    fallbackTitle: '봉투에 안 담길 때',
    ...dic(1316, '이불'),
  },
  {
    id: 'clothes',
    name: '헌 옷',
    group: '생활',
    aliases: ['옷', '의류', '신발', '가방', '벨트'],
    verdict: { k: '전용 수거함', t: '의류 수거함', s: '다시 입을 수 있는 깨끗한 것만' },
    roads: [
      { kind: 'box', title: '의류 수거함', rows: [{ t1: '옷 · 신발 · 가방 · 벨트', t2: '받는 품목은 지역마다 다름' }, { t1: '신발 · 양말은 짝끼리 묶어서' }], link: MAP_LINK },
      { kind: 'bag', title: '해지거나 오염됐을 때', rows: [{ t1: '종량제 봉투' }] },
    ],
    ...dic(536, '의류'),
  },
  {
    id: 'carrier',
    name: '캐리어',
    group: '생활',
    aliases: ['여행가방', '여행용 가방', '트렁크'],
    verdict: { ...bigV, s: '의류 수거함 불가. 구청에 신고하고 배출' },
    roads: [large],
    ...dic(693, '캐리어'),
  },
  {
    id: 'umbrella',
    name: '우산',
    group: '생활',
    aliases: ['장우산'],
    verdict: { k: '일반 기준', t: '나눠서 재질별로', s: '나누기 어려우면 종량제 봉투' },
    roads: [
      { kind: 'rec', title: '나눌 수 있을 때', rows: [{ t1: '투명 비닐은 비닐류' }, { t1: '뼈대는 고철', t2: '길면 끈으로 묶어서' }] },
      { kind: 'bag', title: '나누기 어려울 때', rows: [{ t1: '종량제 봉투', t2: '봉투보다 크면 대형폐기물' }] },
    ],
    varies: true,
    ...dic(303, '우산'),
  },
  {
    id: 'frying-pan',
    name: '프라이팬',
    group: '생활',
    aliases: ['후라이팬', '냄비'],
    verdict: { k: '재활용', t: '고철 수거함', s: '플라스틱 손잡이가 달린 채로 가능' },
    roads: [{ kind: 'rec', title: '고철', rows: [{ t1: '프라이팬 · 냄비', t2: '금속이 아닌 재질이 많이 섞였으면 종량제 봉투' }] }],
    ...dic(565, '프라이팬'),
  },
  {
    id: 'milk-carton',
    name: '우유팩',
    group: '생활',
    aliases: ['종이팩', '두유팩', '멸균팩', '주스팩'],
    verdict: { k: '전용 수거함', t: '종이팩 수거함', s: '비우고 물로 헹군 뒤 배출' },
    roads: [{ kind: 'box', title: '종이팩 수거함', rows: [{ t1: '우유팩 · 두유팩 · 주스팩' }, { t1: '수거함이 없으면 종이류 수거함', t2: '일반 종이와 구분해서' }], link: MAP_LINK }],
    ...dic(16, '우유팩'),
  },
  {
    id: 'styrofoam',
    name: '스티로폼 상자',
    group: '생활',
    aliases: ['스티로폼', '스티로폼 박스', '스티로폼 택배 상자'],
    verdict: { k: '재활용', t: '스티로폼 수거함', s: '송장과 테이프를 떼고 깨끗한 것만' },
    roads: [
      { kind: 'rec', title: '깨끗할 때', rows: [{ t1: '택배 송장 · 테이프 제거' }, { t1: '스티로폼 수거함' }] },
      { kind: 'bag', title: '심하게 오염되거나 부서졌을 때', rows: [{ t1: '종량제 봉투' }] },
    ],
    ...dic(636, '택배 박스(스티로폼)'),
  },
  {
    id: 'cooking-oil',
    name: '식용유',
    group: '생활',
    aliases: ['폐식용유', '기름', '참기름', '들기름'],
    verdict: { k: '전용 수거함', t: '폐식용유 수거함', s: '이물질이 섞이지 않게 모아서 배출' },
    roads: [{ kind: 'box', title: '폐식용유 수거함', rows: [{ t1: '식용유 · 참기름 · 들기름' }], link: MAP_LINK }],
    ...dic(178, '식용유'),
  },
  {
    id: 'toy',
    name: '장난감',
    group: '생활',
    aliases: ['완구', '인형', '봉제인형'],
    verdict: { k: '일반 기준', t: '재질에 따라 다름', s: '플라스틱 · 전자 · 봉제인형이 각각 다른 길' },
    roads: [
      { kind: 'rec', title: '건전지 · 전기를 안 쓰는 플라스틱', rows: [{ t1: '플라스틱 수거함', t2: '커서 안 들어가면 대형폐기물' }] },
      { kind: 'box', title: '전기 · 전자 장난감', rows: [{ t1: '소형 전자제품 수거함' }], link: MAP_LINK },
      { kind: 'bag', title: '봉제인형 · 재질을 못 나누는 것', rows: [{ t1: '종량제 봉투', t2: '지역에 따라 특수규격마대(조례)' }] },
    ],
    varies: true,
    ...dic(1348, '장난감 세탁기'),
    source: '출처 찾기쉬운 생활법령정보 · 분리배출 누리집 품목사전',
  },
]

export const GROUPS: Group[] = ['가구', '가전', '생활']
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)

/** 한 물건이 가는 맨 앞 길: 무료 길이 있으면 무료, 아니면 안내에 맨 먼저 적은 길. 막혔을 때 길(fallback)은 빼고 본다 */
export function primaryRoad(item: Pick<Item, 'roads'>): RoadKind {
  const main = item.roads.filter((r) => !r.fallback)
  return (main.find((r) => r.kind === 'free') ?? main[0])?.kind ?? 'other'
}

/** 우리 구 표에만 있는 이름: 사전에 없어도 대형폐기물 카드로 연다 */
export const tableItem = (name: string): Item => ({ id: `tbl:${name}`, name, group: '가구', aliases: [], verdict: bigV, roads: [large], source: FEE_SRC })

/** 사전에도 표에도 없는, 직접 적은 물건. 길을 단정하지 않는다 */
export const ownItem = (name: string): Item => ({ id: `tbl:${name}`, name, group: '생활', aliases: [], verdict: { k: '직접 적은 물건', t: name, s: '버리는 법은 누리집 품목사전에서 확인' }, roads: [], source: '' })
