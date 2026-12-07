// 봄 Flow 판 데이터. 정본: docs/workbench/BOM-FLOW.md (2026-12-07 기획판, 결정 2~23 확정)
// 칸 문구는 문서 문구 그대로. flow-data.test.ts 가 단계 수 합계와 칩의 대상 흐름 · 단계를 검사한다.
import { ROUTE_OF } from './ia-data'

/** flow: 다른 흐름으로 이어짐(노랑) · out: 바깥(회색) · note: 덧붙임(흰) */
export type ChipKind = 'flow' | 'out' | 'note'

export interface Chip {
  k: ChipKind
  text: string
  /** k 가 flow 일 때 이어지는 흐름 번호. 예: F8 */
  to?: string
  /** 그 흐름 안의 단계 번호 */
  step?: number
}

export interface FlowStep {
  /** 흐름 안 단계 번호 */
  n: number
  /** 화면 ID */
  sid: string
  /** 「화면 ID + 문서의 화면 칸 문구」 */
  screen: string
  route: string
  tap?: string
  chips: Chip[]
  /** 문서의 상태 key(BOM-IA.md 5절). 비어 있으면 없음 */
  state?: string
  /** 와이어 캡처 `<상태 key>`. 캡처가 없으면 화면 ID 이름표를 보여 준다 */
  shot?: string
}

export interface Flow {
  id: string
  title: string
  /** 흐름 목록 표의 단계 수 */
  stepCount: number
  tasks: string
  spine: boolean
  /** 흐름 목록 표의 「하는 일」 */
  does: string
  who?: string
  /** 찍기 위한 상태 */
  shootState?: string
  /** 끝나는 곳 */
  ends?: string
  steps: FlowStep[]
}

/** spec 은 「F6」 또는 「F6 4」(그 흐름의 단계) */
const to = (spec: string, text = ''): Chip => {
  const [flow, step] = spec.split(' ')
  return { k: 'flow', text: `→ ${spec}${text ? ` ${text}` : ''}`, to: flow, step: step ? Number(step) : undefined }
}
const out = (text: string): Chip => ({ k: 'out', text })
const note = (text: string): Chip => ({ k: 'note', text })

const s = (n: number, sid: string, label: string, state: string | undefined, tap: string, chips: Chip[] = []): FlowStep => ({
  n,
  sid,
  screen: `${sid} ${label}`,
  route: ROUTE_OF[sid],
  tap,
  chips,
  state,
  shot: state,
})

export const FLOW_LIST: Flow[] = [
  {
    id: 'F1',
    title: '첫 실행 · 메인 둘러보기',
    stepCount: 4,
    tasks: 'T1',
    spine: true,
    does: '봄 넷이 다 보이는 메인에서 안내 한 줄을 읽고 블록이나 탭으로 들어감',
    who: '봄을 처음 연 사람(시나리오 수아 1). 첫 실행 질문은 없다(5장 F1, 사용자 결정).',
    shootState: '기기 저장 비움, 우리 집 비어 있음.',
    ends: '3 또는 4. 그대로 쓰거나 F2 로.',
    steps: [
      s(1, 'MN', '메인 처음', 'mn-first', '(자동) 앱 열기', [note('봄 넷이 정한 순서로 모두 보임. 블록은 빈 상태'), note('첫 질문 없음')]),
      s(2, 'MN-HINT', '안내 한 줄', 'mn-first', '읽기 「필요한 봄만 남기고 순서도 바꿀 수 있음」', [to('F2', '「편집」')]),
      s(3, 'MN-B', '봄 블록', 'mn-first', '블록 안 입구 또는 「전체 보기 ›」', [
        to('F4', '이사 「가격 확인부터」'),
        to('F6', '고장 증상 검색'),
        to('F8', '장보기 검색'),
        to('F10', '관리 「우리 집 넣으면 알려 드림」'),
        note('블록 안 입구의 행선은 결정 17'),
      ]),
      s(4, 'TAB', '하단 탭', 'mn-first', '봄 칸 하나', [
        note('그 봄의 첫 칸(지금 단계 · 증상 · 비교 · 다가오는 일)'),
        to('F13', '「우리 집」은 메인 머리 버튼'),
      ]),
    ],
  },
  {
    id: 'F2',
    title: '맞춤 · 봄 편집',
    stepCount: 6,
    tasks: 'T1',
    spine: true,
    does: '봄 끄기 · 순서 바꾸기 · 완료로 메인과 탭이 바로 바뀜, 숨긴 봄 되살리기',
    who: '몇 가지 봄만 쓰는 사람(시나리오 지영 · 태오 1: 이사를 숨겨 탭이 메인 · 고장 · 장보기 · 관리).',
    shootState: '봄 넷 켬(2), 이사 숨김(3~6), 관리 하나만 켬(`ed-last`).',
    ends: '5. 메인이 `mn-fewer` 로.',
    steps: [
      s(1, 'MN-HINT', '메인 안내 한 줄', 'mn-first', '「편집」', [note('설정에서도 같은 편집 → F14 1')]),
      s(2, 'ED', '봄 편집', 'ed-all', '봄 줄의 토글 끄기', [
        note('끈 봄은 「숨긴 봄」으로 내려감'),
        note('켠 봄이 하나면 토글 잠김 「마지막 봄은 끌 수 없음」(`ed-last`)'),
      ]),
      s(3, 'ED', '켠 봄 순서', 'ed-hidden', '손잡이 끌기 또는 ▲▼', [note('▲▼ 는 끌기 대신 쓰는 버튼')]),
      s(4, 'ED', '아래 탭 미리보기', 'ed-hidden', '읽기', [note('지금 설정의 하단 탭 모양 [임의][결정 11]')]),
      s(5, 'ED', '머리 「완료」', 'ed-hidden', '「완료」', [
        note('메인 블록과 하단 탭이 바로 바뀜(`mn-fewer`)'),
        note('「‹ 뒤로」는 바꾸지 않고 닫기 [임의][결정 11]'),
      ]),
      s(6, 'ED', '숨긴 봄', 'ed-hidden', '「다시 켜기」', [note('켠 봄 맨 아래로 붙는지는 결정 19'), to('F12', '만기 제안으로 다시 켜는 길')]),
    ],
  },
  {
    id: 'F3',
    title: '숨기기 제안',
    stepCount: 3,
    tasks: 'T1 · T3',
    spine: true,
    does: '이사일이 지났거나 한동안 안 쓴 봄을 메인 한 줄로 묻고, 고를 때만 숨김',
    who: '이사가 끝난 다음 주(시나리오 수아 6), 또는 한동안 안 쓴 봄이 있을 때.',
    shootState: '우리 집 이사일이 지난 기기.',
    ends: '3.',
    steps: [
      s(1, 'MN-SUG', '메인 숨기기 제안 줄', 'mn-suggest', '(자동) 한 줄 「이사 봄 숨길까요」', [
        note('조건: 이사일이 지났거나 한동안 안 쓴 봄 [결정 9]'),
        note('이사 봄 안(MV-NOW `mv-after`)에도 같은 줄'),
      ]),
      s(2, 'SH-HIDE', '숨기기 확인', 'mn-suggest', '「숨기기」 또는 「그대로」', [note('「그대로」면 줄만 사라짐, 다시 묻는 때는 결정 9')]),
      s(3, 'MN', '메인 · 줄어든 블록과 탭', 'mn-fewer', '(자동)', [note('탭이 넷으로 줆'), to('F2 6', '되살리기는 편집에서')]),
    ],
  },
  {
    id: 'F4',
    title: '이사 · 가격 확인 · 후보 담기',
    stepCount: 6,
    tasks: 'T2',
    spine: false,
    does: '건물 검색 → 가격 입력 → 실거래와 비교 → 후보에 담기',
    who: '부동산 앱에서 본 집이 비싼지 궁금한 사람(시나리오 수아 2 · 3).',
    shootState: '우리 집 비어 있음(단계는 집 찾기), 후보 0곳과 3곳 두 벌.',
    ends: '6. 몇 곳 더 담고 F5 로.',
    steps: [
      s(1, 'MN-B', '메인 이사 블록', 'mn-first', '「가격 확인」', [note('탭 「이사」 → MV-NOW 「가격 확인부터」(`mv-find-empty`)도 같은 곳으로')]),
      s(2, 'MV-PR', '가격 확인 · 건물 검색', 'mv-pr-search', '건물 검색'),
      s(3, 'MV-PR', '가격 확인 · 가격 입력', 'mv-pr-search', '보증금 · 월세 입력'),
      s(4, 'MV-PR', '가격 확인 · 비교 결과', 'mv-pr-result', '읽기', [note('같은 건물 · 동네 실거래와 비교'), note('실거래 자료 출처는 결정 18')]),
      s(5, 'MV-PR', '후보에 담기', 'mv-pr-result', '「후보에 담기」', [note('현장 메모 · 사진은 후보에서')]),
      s(6, 'MV-NOW', '이사 · 지금 단계(집 찾기)', 'mv-find', '(자동) 담은 후보 세 줄 · 「후보 전체 ›」', [to('F5', '후보 비교로'), note('메인 이사 블록에 「후보 n곳」')]),
    ],
  },
  {
    id: 'F5',
    title: '이사 · 계약 · 이사 할 일 [집*]',
    stepCount: 8,
    tasks: 'T3 · T7',
    spine: false,
    does: '후보 비교 → 이 집으로 계약 → 우리 집 채움 → 계약 확인 → D-day 할 일 → 숨기기 제안',
    who: '후보 중 한 곳으로 정한 사람(시나리오 수아 4 · 5 · 6).',
    shootState: '후보 3곳(1~3), 계약 뒤 이사일 D-30(5 · 6), D-7(7), 이사일 지남(8).',
    ends: '8.',
    steps: [
      s(1, 'MV-CD', '후보', 'mv-cd-list', '두세 곳 고르기'),
      s(2, 'MV-CD', '후보 나란히 비교', 'mv-cd-compare', '한 곳 정하기'),
      s(3, 'MV-CD', '이 집으로 계약', 'mv-cd-compare', '「이 집으로 계약」', [note('우리 집에 주소가 채워짐')]),
      s(4, 'SH-HOME', '우리 집 묻기', undefined, '계약 유형 · 이사일 · 만기일 [결정 7]', [
        to('F13 4', '같은 우리 집'),
        note('고장 「누가 내나」와 관리 「계약」이 바로 씀'),
      ]),
      s(5, 'MV-CT', '계약 확인', 'mv-ct-check', '볼 것 체크(등기 · 특약 · 보증보험)', [note('현장에서 크게 보여 주기')]),
      s(6, 'MV-TD', '이사 할 일', 'mv-td-list', '할 일 처리 표시(전입신고 · 잔금 · 관리비 정산)', [
        note('메인 이사 블록에 「이사 D-n」, 알림은 메인 표시만'),
        to('F10', '이사 봄이 켜져 있으면 관리 「다가오는 일」에도 섞임'),
      ]),
      s(7, 'MV-NOW', '이사 · 지금 단계(이사 주간)', 'mv-week', '(자동) 이사 할 일이 위로, 가격 확인 · 후보는 접힘', [note('단계 판정 규칙은 결정 8')]),
      s(8, 'MV-NOW', '이사 · 지금 단계(이사 뒤)', 'mv-after', '숨기기 제안 줄', [to('F3', '숨기기 제안')]),
    ],
  },
  {
    id: 'F6',
    title: '고장 · 급한 순간 [집*]',
    stepCount: 10,
    tasks: 'T4',
    spine: false,
    does: '증상 → 지금 할 일 → 직접 해 보기 → 멈출 때 → 부를 사람 → 누가 내나 → 문자 → 기록',
    who: '밤 11시에 변기가 막힌 월세 사는 사람(시나리오 민호 1~4).',
    shootState: '시나리오 민호(우리 집 비어 있음, 관리실 번호 없음). 자가 기기로 `fx-pay-own` 따로.',
    ends: '10. 다음 날 업체 수리 뒤 비용 · 사진을 기록.',
    steps: [
      s(1, 'TAB', '하단 탭', 'fx-sy', '「고장」', [note('탭이 있어서 한 번에'), note('메인 고장 블록의 증상 칩은 바로 카드로')]),
      s(2, 'FX-SY', '증상 고르기', 'fx-sy', '증상 검색 「변기」, 그룹 · 자주 찾는 증상', [
        note('그룹을 누르면 그 그룹 증상만(`fx-sy-group`)'),
        note('결과 없음(`fx-sy-none`) [결정 14]'),
      ]),
      s(3, 'FX-CARD', '증상 카드 · 위험 신호', 'fx-card', '위험 신호 한 줄 확인', [to('F7', '위험이면')]),
      s(4, 'FX-CARD', '지금 할 일', 'fx-card', '짧은 단계 따라 하기', [note('밸브 위치는 「우리 집 설비 보기」 → FX-EQ')]),
      s(5, 'FX-CARD', '직접 해 보기', 'fx-card', '준비물 · 단계 따라 하기'),
      s(6, 'FX-CARD', '멈출 때', 'fx-card', '해당하는지 확인', [note('하나라도 해당하면 부를 사람으로')]),
      s(7, 'FX-CARD', '부를 사람 · 시세', 'fx-card', '관리실 번호(맨 위) · 집주인 · 업체 찾기', [
        out('전화'),
        note('관리실 번호가 없으면 「관리실 번호 넣기」(`fx-card-nonum`) → F13 [결정 10]'),
        note('시세 범위 출처는 결정 18'),
      ]),
      s(8, 'FX-PAY', '누가 내나 · 유형 묻기', 'fx-pay-ask', '전세 · 월세 · 자가 고르기 또는 「건너뛰기」', [
        to('F13 4', '고른 유형은 우리 집에'),
        note('자가면 칸 전체 숨김(`fx-pay-own`)'),
        note('화면인지 카드 안 칸인지 결정 3'),
      ]),
      s(9, 'FX-PAY', '누가 내나 · 기준과 문자', 'fx-pay-set', '집주인 문자 초안 「문자 보내기」', [out('문자'), note('「유형 바꾸기」 [임의]')]),
      s(10, 'FX-LOG', '고친 기록', 'fx-log', '「고친 기록에 남기기」(날짜 · 증상 · 비용 · 사진)', [to('F11 5', '재점검 일정은 관리로')]),
    ],
  },
  {
    id: 'F7',
    title: '고장 · 위험 신호',
    stepCount: 3,
    tasks: 'T4',
    spine: false,
    does: '위험하면 전화 안내만 남기고 나머지를 숨김',
    who: '물이 넘치거나 전기 근처로 번지는 사람.',
    shootState: '관리실 · 집주인 번호가 있는 기기와 없는 기기(번호 자리가 빈 모양).',
    ends: '2(전화) 또는 3.',
    steps: [
      s(1, 'FX-CARD', '증상 카드 · 위험 신호 줄', 'fx-card', '위험 신호 줄'),
      s(2, 'FX-CARD', '전화 안내만', 'fx-danger', '관리실 · 119 · 집주인 중 하나 「전화」', [out('전화'), note('지금 할 일 이하 칸은 모두 숨김')]),
      s(3, 'FX-CARD', '일반 안내로', 'fx-danger', '「위험 아님, 일반 안내로」', [to('F6 4')]),
    ],
  },
  {
    id: 'F8',
    title: '장보기 · 비교 · 담기',
    stepCount: 6,
    tasks: 'T5',
    spine: false,
    does: '검색 → 단위 가격 순 → 쇼핑몰로, 또는 다시 살 주기와 함께 내 목록에 담기',
    who: '휴지를 사려는 사람(시나리오 지영 · 태오 2).',
    shootState: '검색 결과 4줄 이상(값은 「자리」).',
    ends: '4(쇼핑몰) 또는 6(담김).',
    steps: [
      s(1, 'SP-CMP', '비교 · 검색', 'sp-cmp', '생필품 검색 「휴지」 또는 분류 칩', [note('메인 장보기 블록의 검색 · 분류 칩도 같은 곳'), note('결과 없음(`sp-cmp-none`) [임의]')]),
      s(2, 'SP-CMP', '1위 강조 줄', 'sp-cmp', '읽기(계산 근거 펼침)', [note('단위 가격 낮은 순, 배송비 포함. 단위 가격 = 총액 / 총 수량')]),
      s(3, 'SP-CMP', '2위부터', 'sp-cmp', '「계산 근거 보기」'),
      s(4, 'SP-CMP', '쇼핑몰로', 'sp-cmp', '「쇼핑몰로 이동 ↗」', [out('쇼핑몰'), note('가격 출처는 결정 18')]),
      s(5, 'SH-CYC', '다시 살 주기', 'sh-cyc', '「내 목록에 담기」 → 주기 칩(예: 6주)', [note('바깥을 누르면 담지 않고 닫힘'), note('시트는 [임의][결정 6]')]),
      s(6, 'SH-CYC', '담기', 'sp-cmp-added', '「담기」 또는 「주기 없이 담기」', [note('줄 버튼이 「담김 ✓」, 다시 누르면 주기만 고침'), to('F9', '주기가 되면 메인에')]),
    ],
  },
  {
    id: 'F9',
    title: '다시 살 때 · 다시 비교',
    stepCount: 4,
    tasks: 'T5 · T6',
    spine: false,
    does: '메인에 뜬 「다시 살 때」에서 내 목록 → 다시 비교 → 처리',
    who: '몇 주 뒤 휴지가 떨어질 때(시나리오 지영 · 태오 4).',
    shootState: '내 목록에 주기 6주 품목 하나, 기한 3일 뒤.',
    ends: '4.',
    steps: [
      s(1, 'MN-B', '메인 관리 블록', 'mn-full', '「휴지 다시 살 때」 줄', [note('관리 「다가오는 일」의 소모품 줄(`cr-up`)에도'), note('관리를 숨겼을 때는 결정 15')]),
      s(2, 'SP-LIST', '내 목록', 'sp-list', '품목', [note('마지막 산 날 · 다시 살 때')]),
      s(3, 'SP-CMP', '비교', 'sp-cmp', '다시 단위 가격 비교', [to('F8 4')]),
      s(4, 'CR-UP', '다가오는 일 · 처리', 'cr-up-done', '처리 표시', [note('주기가 있으면 다음 일정 생김'), note('처리가 「마지막 산 날」을 바꾸는지 결정 20')]),
    ],
  },
  {
    id: 'F10',
    title: '관리 · 우리 집으로 일정 생기기 [집*]',
    stepCount: 6,
    tasks: 'T6 · T7',
    spine: false,
    does: '우리 집을 넣으면 만기 · 점검 일정이 생기고, 메인에 표시되고, 처리하면 다음 주기',
    who: '계약 만기와 정기 점검을 놓치고 싶지 않은 사람.',
    shootState: '우리 집 빈 기기(1), 우리 집 찬 기기에 묶음 셋이 다 차도록 일정 7건(3 · 5).',
    ends: '5. 다음 주기로.',
    steps: [
      s(1, 'CR-UP', '다가오는 일 · 우리 집 빔', 'cr-up-nohome', '「우리 집 넣기」', [note('직접 넣은 일과 다른 봄에서 온 일은 우리 집 없이도 보임')]),
      s(2, 'SH-HOME', '우리 집 묻기', undefined, '주소 · 계약 유형 · 만기일', [to('F13 4'), note('시트인지 HO 로 가는지 결정 7')]),
      s(3, 'CR-UP', '다가오는 일', 'cr-up', '(자동) 만기 · 점검 일정이 생김', [note('이번 주 · 이번 달 · 나중 묶음'), note('자동으로 생기는 일정 목록은 결정 21')]),
      s(4, 'MN-B', '메인 관리 블록', 'mn-full', '(자동) 다가오는 일 한두 줄', [note('알림은 메인과 이 화면 표시만, 푸시는 나중')]),
      s(5, 'CR-UP', '처리 표시', 'cr-up-done', '줄의 처리 칸', [note('흐림 · 취소선, 다시 누르면 되돌림 [임의][결정 16]'), note('주기가 있으면 다음 일정')]),
      s(6, 'CR-DT', '일정 상세', undefined, '줄 누르기', [note('화면 목록에 없음 [결정 5]')]),
    ],
  },
  {
    id: 'F11',
    title: '관리 · 점검 목록 · 일정 추가',
    stepCount: 5,
    tasks: 'T6',
    spine: false,
    does: '계절 점검 켜기, 종류 → 주기 → 알림 시점으로 일정 직접 넣기',
    who: '보일러 겨울 점검과 에어컨 필터를 챙기려는 사람(시나리오 지영 · 태오 3).',
    shootState: '점검 목록 기본 항목 모두 꺼짐(1), 켠 뒤(5).',
    ends: '5.',
    steps: [
      s(1, 'CR-CHK', '점검 목록', 'cr-chk', '계절 점검 켜기(보일러 겨울 전 · 에어컨 필터 여름 전 · 동파 대비)', [note('메인 관리 블록 「점검 목록」도 같은 곳')]),
      s(2, 'CR-ADD', '일정 추가 · 종류', 'cr-add', '점검 · 납부 · 만기 · 직접 입력 중 하나', [note('CR-UP 머리 「일정 추가」, 메인 관리 블록 「일정 추가」도 같은 곳')]),
      s(3, 'CR-ADD', '일정 추가 · 주기', 'cr-add', '주기 고르기'),
      s(4, 'CR-ADD', '일정 추가 · 알림 시점', 'cr-add', '알림 시점 고르기 → 저장', [note('알림은 메인 표시만')]),
      s(5, 'CR-UP', '다가오는 일', 'cr-up', '(자동) 줄이 생김', [note('고장 기록에서 온 재점검은 「고장에서」'), to('F10 5', '처리')]),
    ],
  },
  {
    id: 'F12',
    title: '계약 만기 · 이사 봄 다시 켜기 [집*]',
    stepCount: 4,
    tasks: 'T6 · T2',
    spine: false,
    does: '만기가 가까우면 숨긴 이사 봄을 다시 켤지 제안',
    who: '이사 봄을 숨기고 살다가 계약 만기가 다가온 사람.',
    shootState: '이사 봄 숨김, 우리 집 만기일이 5개월 뒤.',
    ends: '4.',
    steps: [
      s(1, 'CR-UP', '다가오는 일 · 만기 줄', 'cr-up', '「계약 만기 알림 (6개월 전)」 줄', [note('메인 관리 블록에도')]),
      s(2, 'CR-CT', '계약', 'cr-ct-near', '전환 「계약」', [note('만기 6~2개월 전 갱신 알림')]),
      s(3, 'CR-CT', '이사 봄 다시 켜기 제안', 'cr-ct-near', '「이사 봄 다시 켜기」', [note('제안 문구와 켠 뒤 순서는 결정 19'), to('F2 6', '편집에서 켜는 것과 같음')]),
      s(4, 'MV-NOW', '이사 · 지금 단계(집 찾기)', 'mv-find-empty', '(자동) 탭에 「이사」가 돌아옴', [to('F4', '다시 가격 확인부터'), note('지난 후보를 남길지 결정 22')]),
    ],
  },
  {
    id: 'F13',
    title: '우리 집 넣기',
    stepCount: 4,
    tasks: 'T7',
    spine: false,
    does: '메인 머리 버튼이나 필요한 순간의 묻기로 한 번 넣고, 모든 봄이 씀',
    who: '우리 집을 미리 채워 두려는 사람, 또는 봄 안에서 물음을 받은 사람.',
    shootState: '우리 집 빔(2), 채움(3).',
    ends: '3 또는 4.',
    steps: [
      s(1, 'MN-H', '메인 머리', 'mn-first', '「우리 집」(집 아이콘)', [note('우리 집 버튼은 메인 머리에만, 봄 화면 머리에는 없음')]),
      s(2, 'HO', '우리 집 · 빈 상태', 'ho-empty', '주소 · 계약 유형 · 이사일 · 집주인 연락처 입력', [note('관리실 번호 · 만기일의 자리는 결정 10')]),
      s(3, 'HO', '우리 집 · 채워짐', 'ho-set', '저장', [note('이사 단계 · 누가 내나 · 계약 만기가 바로 바뀜')]),
      s(4, 'SH-HOME', '필요한 순간의 묻기', undefined, '그 순간에 필요한 칸만', [
        to('F5 4', '계약'),
        to('F6 8', '누가 내나'),
        to('F10 2', '관리 일정'),
        note('어디서 넣어도 같은 우리 집'),
      ]),
    ],
  },
  {
    id: 'F14',
    title: '설정 · 백업 · 복원',
    stepCount: 3,
    tasks: 'T1',
    spine: false,
    does: '기기에 저장된 것을 파일로 옮김(둘이 쓰는 집도 이것으로)',
    who: '기기를 바꾸거나, 둘이 사는 집에서 다른 기기로 옮기려는 사람(시나리오 지영 · 태오의 구멍).',
    shootState: '값이 찬 기기 하나와 빈 기기 하나.',
    ends: '3.',
    steps: [
      s(1, 'ST', '설정', 'st-main', '「백업 · 복원」', [note('설정 입구는 결정 13'), to('F2 2', '「봄 편집」'), note('정보 · 출처')]),
      s(2, 'SH-BAK', '백업 · 복원', undefined, '파일로 내보내기 또는 파일 가져오기', [out('파일'), note('가져올 때 합치기인지 덮어쓰기인지 결정 23')]),
      s(3, 'MN', '메인', 'mn-full', '(자동) 가져온 맞춤 · 우리 집 · 목록이 보임', [note('같이 쓰기(서버)는 범위 밖')]),
    ],
  },
]

export const FLOWS: Flow[] = FLOW_LIST

/** 척추 흐름 순서 */
export const SPINE = ['F1', 'F2', 'F3']

export const FLOW_TOTAL_NOTE =
  '합계 14흐름 · 72단계. 척추는 F1 → F2 → F3(다 보여 주고 필요한 것만 남기기). 봄 사이를 잇는 축은 F5 → F13 → F6 8 · F10 → F12(우리 집 한 번 넣고 여러 봄이 씀).'

/** 시트 칸 여부: 화면 ID 가 SH- 로 시작. SH-HIDE 는 시트가 아니라 제안 줄 안의 두 버튼이다 */
export const isSheet = (sid: string): boolean => sid.startsWith('SH-') && sid !== 'SH-HIDE'
