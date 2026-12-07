// 봄 IA 판 데이터. 정본: docs/workbench/BOM-IA.md (2026-12-07 기획판, 결정 2~23 확정)
// 칸 문구는 문서 문구 그대로. 화면 코드와 떼어 두고 ia-data.test.ts 가 화살표 대상과 화면 ID 30개를 검사한다.

/** 기본 · 조건([집*]) · 시트 · 앱에서만 · 임의 */
export type Kind = 'now' | 'cond' | 'sheet' | 'app' | 'plan'

export interface Go {
  /** 칸 id, 그룹 id, 열 id 중 하나 */
  to: string
  label: string
}

export interface IaCell {
  id: string
  t: string
  kind: Kind
  /** 칸 오른쪽 위 표기. 예: [집*] */
  tag?: string
  /** 진입점(← 뒤) */
  from?: string
  lines?: string[]
  go?: Go[]
  /** 8절 결정 필요 번호 */
  q?: number[]
  kids?: IaCell[]
}

export interface IaGroup {
  id: string
  title?: string
  sub?: string
  /** 열 안에서 놓일 세로줄(0부터). 기본 0 */
  lane?: number
  cells: IaCell[]
}

export interface IaColumn {
  id: string
  label: string
  route?: string
  tag?: string
  question?: string
  lanes?: number
  groups: IaGroup[]
}

const c = (id: string, t: string, x: Partial<IaCell> = {}): IaCell => ({ id, t, kind: 'now', ...x })
const HOME = '[집*]'

export const IA_COLUMNS: IaColumn[] = [
  {
    id: 'MN',
    label: 'MN 메인',
    route: '/',
    question: '지금 내 집 일 중 무엇이 다가오고, 어느 봄으로 들어가나',
    groups: [
      {
        id: 'MN-H',
        title: 'MN-H 머리',
        sub: '[정함][와이어]',
        cells: [
          c('MN-H-name', '이름 자리 「봄」(이름 미정)', { q: [1] }),
          c('MN-H-home', '「우리 집」(집 아이콘, 오른쪽 작은 버튼)', {
            lines: ['우리 집 입구는 여기에만. 봄 화면 머리에는 두지 않음'],
            go: [{ to: 'HO', label: 'HO' }],
            q: [4],
          }),
        ],
      },
      {
        id: 'MN-HINT',
        title: 'MN-HINT 안내 한 줄',
        sub: '[정함][와이어]',
        cells: [
          c('MN-HINT-text', '「필요한 봄만 남기고 순서도 바꿀 수 있음」'),
          c('MN-HINT-edit', '「편집」', { go: [{ to: 'ED', label: 'ED' }] }),
        ],
      },
      {
        id: 'MN-SUG',
        title: 'MN-SUG 숨기기 제안 자리',
        sub: '[정함][와이어] 조건이 될 때만',
        cells: [
          c('MN-SUG-line', '한 줄, 평소엔 비어 있음', {
            kind: 'cond',
            lines: ['「이사 봄 숨길까요」 · 「숨기기」 · 「그대로」', '조건: 이사일이 지났거나 한동안 안 쓴 봄. 고르기 전엔 숨기지 않음'],
            go: [{ to: 'SH-HIDE', label: 'SH-HIDE' }],
            q: [9],
          }),
        ],
      },
      {
        id: 'MN-B',
        title: 'MN-B 봄 블록',
        sub: '[정함][와이어] 켠 봄만, ED 에서 정한 순서, 모두 같은 크기',
        cells: [
          c('MN-B-head', '각 블록 머리: 봄 이름 · 「전체 보기 ›」', {
            lines: ['누르면 그 봄 첫 칸', '알림은 실제 푸시 없이 이 블록 표시만'],
            q: [17],
            kids: [
              c('MN-B-mv', '이사 블록', {
                lines: ['「가격 확인」(건물 검색부터) · 후보 n곳 · 이사 D-n', '처음엔 「가격 확인부터」 입구 하나'],
                go: [
                  { to: 'MV-PR', label: 'MV-PR' },
                  { to: 'MV-CD', label: 'MV-CD' },
                  { to: 'MV-TD', label: 'MV-TD' },
                ],
              }),
              c('MN-B-fx', '고장 블록', {
                lines: ['증상 검색 · 자주 찾는 증상 칩 · 그룹(물 · 전기 · 난방)'],
                go: [
                  { to: 'FX-SY', label: 'FX-SY (검색 · 그룹)' },
                  { to: 'FX-CARD', label: 'FX-CARD (증상 칩)' },
                ],
              }),
              c('MN-B-sp', '장보기 블록', {
                lines: ['생필품 검색 · 분류 칩(화장지 · 세제 · 주방용품) · 내 목록 n개'],
                go: [
                  { to: 'SP-CMP', label: 'SP-CMP' },
                  { to: 'SP-LIST', label: 'SP-LIST' },
                ],
              }),
              c('MN-B-cr', '관리 블록', {
                lines: ['다가오는 일 한두 줄(예: 휴지 다시 살 때 · 보일러 점검) · 「일정 추가」 · 「점검 목록」', '우리 집이 비면 「우리 집 넣으면 알려 드림」'],
                go: [
                  { to: 'CR-UP', label: 'CR-UP' },
                  { to: 'CR-ADD', label: 'CR-ADD' },
                  { to: 'CR-CHK', label: 'CR-CHK' },
                ],
              }),
            ],
          }),
        ],
      },
      {
        id: 'TAB',
        title: 'TAB 하단 탭',
        sub: '[정함][와이어] 모든 바닥 화면 공통',
        cells: [c('TAB-bar', '메인 + 켠 봄(최대 다섯 칸), 아이콘 + 글자', { lines: ['봄을 숨기면 칸도 줄어듦'] })],
      },
    ],
  },
  {
    id: 'ED',
    label: 'ED 봄 편집',
    route: '/edit',
    question: '어떤 봄을 켜 두고, 어떤 순서로 보이나',
    groups: [
      {
        id: 'ED-main',
        sub: '← MN-HINT 「편집」, ST 「봄 편집」 · [정함][와이어]',
        cells: [
          c('ED-head', '머리: 「‹ 뒤로」 · 「봄 편집」 · 「완료」', {
            lines: ['완료 → 메인과 하단 탭이 바로 바뀜. 뒤로 → 바꾸지 않고 닫기'],
            tag: '[임의]',
            q: [11],
          }),
          c('ED-hint', '안내 한 줄 「켠 봄만 메인과 아래 탭에 보임. 끌어서 순서 바꾸기」'),
          c('ED-on', '켠 봄 n', {
            lines: ['줄마다 순서 손잡이 · ▲▼(끌기 대신) · 켜기 토글 · 봄 설명 한 줄', '마지막 하나는 끌 수 없음(토글 잠김, 누르면 「마지막 봄은 끌 수 없음」)'],
          }),
          c('ED-off', '숨긴 봄 n', { lines: ['줄마다 「다시 켜기」. 없으면 「숨긴 봄 없음」'] }),
          c('ED-preview', '아래 탭 미리보기', { lines: ['지금 설정의 하단 탭 모양'], tag: '[임의]', q: [11] }),
        ],
      },
    ],
  },
  {
    id: 'MV',
    label: 'MV 이사',
    route: '/move',
    lanes: 2,
    question: 'MV-NOW 이사가 지금 어느 단계이고, 이 단계에서 할 일은 무엇인가',
    groups: [
      {
        id: 'MV-NOW',
        title: 'MV-NOW 지금 단계 (첫 칸)',
        sub: '← TAB, 이사 블록 「전체 보기」 · [초안][와이어]  전환: 지금 단계 · 가격 확인 · 후보 · 이사 할 일',
        lane: 0,
        cells: [
          c('MV-NOW-steps', '단계 표시: 집 찾기 · 계약 앞 · 이사 주간 · 이사 뒤', {
            kind: 'cond',
            tag: HOME,
            lines: ['지금 칸만 진하게', '단계는 우리 집(계약, 이사일)으로 정해짐, 비어 있으면 집 찾기', '「단계 바꾸기」(자동 판정이 틀릴 때 직접 고르기)'],
            q: [8],
          }),
          c('MV-NOW-now', '지금 단계의 입구', {
            lines: ['집 찾기: 가격 확인 · 후보'],
            go: [
              { to: 'MV-PR', label: 'MV-PR' },
              { to: 'MV-CD', label: 'MV-CD' },
            ],
          }),
          c('MV-NOW-other', '다른 단계의 입구 (흐림)', { lines: ['계약 확인 · 이사 할 일 · 이사 봄 숨기기 제안'] }),
          c('MV-NOW-cd', '담은 후보 요약 세 줄 · 「후보 전체 ›」', { go: [{ to: 'MV-CD', label: 'MV-CD' }] }),
          c('MV-NOW-sug', '숨기기 제안 자리', {
            kind: 'cond',
            lines: ['이사 뒤 단계에서만 한 줄'],
            go: [{ to: 'SH-HIDE', label: 'SH-HIDE' }],
          }),
        ],
      },
      {
        id: 'MV-PR',
        title: 'MV-PR 가격 확인',
        sub: '← 전환, MV-NOW, 이사 블록 · [초안]',
        lane: 0,
        cells: [
          c('MV-PR-search', '건물 검색 → 보증금 · 월세 입력'),
          c('MV-PR-result', '같은 건물 · 동네 실거래와 비교 결과', { q: [18] }),
          c('MV-PR-add', '「후보에 담기」', { go: [{ to: 'MV-CD', label: 'MV-CD' }] }),
        ],
      },
      {
        id: 'MV-CD',
        title: 'MV-CD 후보',
        sub: '← 전환, MV-NOW, MV-PR · [초안]',
        lane: 0,
        cells: [
          c('MV-CD-list', '담은 집 목록 · 현장 메모 · 사진'),
          c('MV-CD-compare', '두세 곳 나란히 비교'),
          c('MV-CD-sign', '「이 집으로 계약」 → 우리 집 채움', {
            kind: 'cond',
            tag: HOME,
            go: [
              { to: 'SH-HOME', label: 'SH-HOME' },
              { to: 'MV-CT', label: 'MV-CT' },
            ],
            q: [7],
          }),
        ],
      },
      {
        id: 'MV-CT',
        title: 'MV-CT 계약 확인',
        sub: '← MV-CD · [초안][집*]',
        lane: 1,
        cells: [
          c('MV-CT-check', '계약 전 볼 것 체크(등기 · 특약 · 보증보험)'),
          c('MV-CT-big', '현장에서 크게 보여 주기'),
          c('MV-CT-next', '다음', { go: [{ to: 'MV-TD', label: 'MV-TD' }] }),
        ],
      },
      {
        id: 'MV-TD',
        title: 'MV-TD 이사 할 일',
        sub: '← 전환, MV-CT, 이사 블록 D-day · [초안][집*]',
        lane: 1,
        cells: [
          c('MV-TD-list', '이사일 기준 D-day 할 일(전입신고 · 잔금 · 관리비 정산) · 처리 표시', { kind: 'cond', tag: HOME }),
          c('MV-TD-note', '알림은 메인 이사 블록 표시만'),
          c('MV-TD-sug', '이사일이 지나면 숨기기 제안', {
            go: [
              { to: 'MN-SUG', label: 'MN-SUG' },
              { to: 'MV-NOW-sug', label: 'MV-NOW' },
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'FX',
    label: 'FX 고장',
    route: '/fix',
    lanes: 2,
    question: 'FX-SY 지금 무엇이 고장 났나(가장 빨리 찾기) · FX-CARD 위험한가, 지금 무엇을 하고, 안 되면 누구를 부르나',
    groups: [
      {
        id: 'FX-SY',
        title: 'FX-SY 증상 (첫 칸)',
        sub: '← TAB, 고장 블록 · [초안][와이어]  전환: 증상 · 우리 집 설비 · 고친 기록',
        lane: 0,
        cells: [
          c('FX-SY-search', '증상 검색 (예: 변기, 물 샘)', { lines: ['급할 때 한 번에 닿게 맨 위'] }),
          c('FX-SY-group', '그룹: 물 · 전기 · 난방', { lines: ['누르면 그 그룹 증상만'] }),
          c('FX-SY-often', '자주 찾는 증상 (줄마다 그룹 이름)', { go: [{ to: 'FX-CARD', label: 'FX-CARD' }] }),
          c('FX-SY-none', '검색 결과 없음', { tag: '[임의]', lines: ['이번 판에서 「증상 이름 남기기」는 뺌, 그룹 보기만'], q: [14] }),
        ],
      },
      {
        id: 'FX-CARD',
        title: 'FX-CARD 증상 카드',
        sub: '← FX-SY, 고장 블록 증상 칩 · [초안][와이어]',
        lane: 0,
        cells: [
          c('FX-CARD-head', '머리: 「‹ 뒤로」 · 증상 이름 · 그룹'),
          c('FX-CARD-danger', '위험 신호 한 줄 (예: 물이 넘치거나 전기 근처로 번짐)', {
            lines: ['위험이면 전화 안내만: 관리실 · 119 · 집주인. 아래 칸 모두 숨김, 「위험 아님, 일반 안내로」'],
          }),
          c('FX-CARD-now', '지금 할 일 (짧은 단계)', { lines: ['밸브 위치는 「우리 집 설비 보기」'], go: [{ to: 'FX-EQ', label: 'FX-EQ' }] }),
          c('FX-CARD-try', '직접 해 보기 (준비물 · 단계)'),
          c('FX-CARD-stop', '멈출 때', { lines: ['하나라도 해당하면 아래 부를 사람으로'] }),
          c('FX-CARD-call', '부를 사람 · 시세', {
            kind: 'cond',
            tag: HOME,
            lines: ['관리실 번호 맨 위 · 집주인 · 업체 찾기 · 시세 범위', '관리실 번호가 없으면 「관리실 번호 넣기」'],
            go: [{ to: 'HO', label: 'HO' }],
            q: [10, 18],
          }),
          c('FX-CARD-log', '「고친 기록에 남기기」(날짜 · 증상 · 비용 · 사진)', { go: [{ to: 'FX-LOG', label: 'FX-LOG' }] }),
        ],
      },
      {
        id: 'FX-PAY',
        title: 'FX-PAY 누가 내나',
        sub: '카드 안 칸으로 그림 · [초안][와이어][집*]',
        lane: 1,
        cells: [
          c('FX-PAY-ask', '계약 유형 없을 때만: 전세 · 월세 · 자가 · 「건너뛰기」', { kind: 'cond', tag: HOME, q: [3] }),
          c('FX-PAY-set', '세입자 · 집주인 부담 일반 기준 · 집주인 문자 초안 · 「문자 보내기」'),
          c('FX-PAY-chg', '고른 뒤: 유형 표시 · 「유형 바꾸기」', { tag: '[임의]' }),
          c('FX-PAY-own', '자가면 칸 전체 숨김'),
        ],
      },
      {
        id: 'FX-EQ',
        title: 'FX-EQ 우리 집 설비',
        sub: '← 전환, FX-CARD · [초안][집*]',
        lane: 1,
        cells: [c('FX-EQ-list', '수도 밸브 · 차단기 · 보일러 위치와 사진', { kind: 'cond', tag: HOME, lines: ['관리실 번호는 우리 집(HO)에 둠'], q: [10] })],
      },
      {
        id: 'FX-LOG',
        title: 'FX-LOG 고친 기록',
        sub: '← 전환, FX-CARD · [초안]',
        lane: 1,
        cells: [
          c('FX-LOG-list', '날짜 · 증상 · 비용 · 사진 목록 · 내보내기'),
          c('FX-LOG-re', '재점검 일정', { go: [{ to: 'CR-UP', label: 'CR-UP (관리 일정)' }] }),
        ],
      },
    ],
  },
  {
    id: 'SP',
    label: 'SP 장보기',
    route: '/shop',
    question: 'SP-CMP 이 물건을 어디서 사야 단위 가격이 가장 싼가',
    groups: [
      {
        id: 'SP-CMP',
        title: 'SP-CMP 비교 (첫 칸)',
        sub: '← TAB, 장보기 블록 · [초안][와이어]  전환: 비교 · 내 목록',
        cells: [
          c('SP-CMP-search', '생필품 검색 · 분류 칩(전체 · 화장지 · 세제 · 주방용품)'),
          c('SP-CMP-sort', '정렬 안내 「단위 가격 낮은 순, 배송비 포함」'),
          c('SP-CMP-first', '1위 강조 줄', {
            lines: ['계산 근거 펼침(상품 가격 · 배송비 · 총액 · 총 수량 · 단위 가격) · 가격 갱신 시각'],
            q: [18],
          }),
          c('SP-CMP-rest', '2위부터', { lines: ['계산 근거 접힘 · 「계산 근거 보기」'] }),
          c('SP-CMP-row', '줄마다 「쇼핑몰로 이동 ↗」(바깥) · 「내 목록에 담기」', {
            lines: ['담은 뒤 버튼은 「담김 ✓」, 누르면 주기만 다시 고침'],
            tag: '[임의]',
            go: [{ to: 'SH-CYC', label: 'SH-CYC' }],
          }),
          c('SP-CMP-none', '결과 없음: 「검색 결과 없음」 · 「분류 보기」', { tag: '[임의]' }),
        ],
      },
      {
        id: 'SP-LIST',
        title: 'SP-LIST 내 목록',
        sub: '← 전환, 장보기 블록 · [초안]',
        cells: [
          c('SP-LIST-items', '자주 사는 품목 · 마지막 산 날 · 다시 살 때', { lines: ['다시 살 때는 관리 CR-UP 「소모품」 줄로도 보임'], q: [6] }),
          c('SP-LIST-again', '품목 → 다시 비교', { go: [{ to: 'SP-CMP', label: 'SP-CMP' }] }),
        ],
      },
    ],
  },
  {
    id: 'CR',
    label: 'CR 관리',
    route: '/care',
    lanes: 2,
    question: 'CR-UP 이번 주와 이번 달에 챙길 일은 무엇인가',
    groups: [
      {
        id: 'CR-UP',
        title: 'CR-UP 다가오는 일 (첫 칸)',
        sub: '← TAB, 관리 블록 · [초안][와이어]  전환: 다가오는 일 · 점검 목록 · 계약',
        lane: 0,
        cells: [
          c('CR-UP-head', '머리: 「관리」 · 「일정 추가」', { go: [{ to: 'CR-ADD', label: 'CR-ADD' }] }),
          c('CR-UP-groups', '묶음: 이번 주 · 이번 달 · 나중', { lines: ['머리에 건수, 건이 없는 묶음은 숨김'], tag: '[임의]' }),
          c('CR-UP-row', '줄: 처리 표시 칸 · 제목 · 종류(점검 · 납부 · 만기 · 소모품) · 어느 봄에서 · 남은 때', {
            lines: [
              '다른 봄에서 온 일: 고장 재점검 · 장보기 다시 살 때 · 이사 할 일(이사 봄이 켜져 있으면)',
              '처리 표시 → 처리됨(흐림 · 취소선), 주기가 있으면 다음 일정 생김. 다시 누르면 되돌림',
            ],
            go: [{ to: 'CR-DT', label: 'CR-DT' }],
            q: [5, 16],
          }),
          c('CR-UP-nohome', '우리 집이 빔', {
            kind: 'cond',
            tag: HOME,
            lines: ['「우리 집 넣으면 만기 · 점검 일정이 생김」 · 「우리 집 넣기」', '직접 넣은 일과 다른 봄에서 온 일은 우리 집 없이도 보임'],
            go: [
              { to: 'SH-HOME', label: 'SH-HOME' },
              { to: 'HO', label: 'HO' },
            ],
          }),
        ],
      },
      {
        id: 'CR-ADD',
        title: 'CR-ADD 일정 추가',
        sub: '← CR-UP 머리, 관리 블록 · [초안]',
        lane: 0,
        cells: [c('CR-ADD-flow', '종류(점검 · 납부 · 만기 · 직접 입력) → 주기 → 알림 시점', { go: [{ to: 'CR-UP', label: 'CR-UP' }] })],
      },
      {
        id: 'CR-CHK',
        title: 'CR-CHK 점검 목록',
        sub: '← 전환, 관리 블록 · [초안]',
        lane: 1,
        cells: [c('CR-CHK-list', '계절 점검 기본 목록(보일러 겨울 전 · 에어컨 필터 여름 전 · 동파 대비) 켜고 끄기', { go: [{ to: 'CR-ADD', label: 'CR-ADD' }] })],
      },
      {
        id: 'CR-CT',
        title: 'CR-CT 계약',
        sub: '← 전환 · [초안][집*]',
        lane: 1,
        cells: [
          c('CR-CT-alarm', '계약 만기 기준 갱신 알림(만기 6~2개월 전)', { kind: 'cond', tag: HOME }),
          c('CR-CT-move', '갱신 · 이사 고민이면 이사 봄으로', {
            lines: ['숨겨 있으면 다시 켜기 제안'],
            go: [
              { to: 'MV-NOW', label: 'MV-NOW' },
              { to: 'ED', label: 'ED' },
            ],
          }),
        ],
      },
      {
        id: 'CR-DT',
        title: 'CR-DT 일정 상세',
        sub: '← CR-UP 줄 · 결정 5: 시트로',
        lane: 1,
        cells: [c('CR-DT-sheet', '제목 · 종류 · 날짜 · 주기 · 알림 시점 고치기 · 지우기', { kind: 'sheet', tag: '[시트]', q: [5] })],
      },
    ],
  },
  {
    id: 'HO',
    label: 'HO 우리 집',
    route: '/home',
    question: '여러 봄이 쓰는 내 집 정보가 무엇이 들어가 있나',
    groups: [
      {
        id: 'HO-main',
        sub: '← MN-H 「우리 집」, 필요한 순간의 묻기 · [정함] 공통',
        cells: [
          c('HO-fields', '주소 · 계약 유형(전세 · 월세 · 자가) · 이사일 · 집주인 연락처'),
          c('HO-more', '계약 만기일 · 관리실 번호', { lines: ['관리 빈 상태 문구 「주소와 계약 유형, 만기일만 있으면 됨」'], q: [10] }),
          c('HO-note', '처음엔 비어 있음. 한 번 넣으면 모든 봄이 씀'),
          c('HO-st', '맨 아래 「설정」 줄', { go: [{ to: 'ST', label: 'ST' }], q: [13] }),
        ],
      },
    ],
  },
  {
    id: 'ST',
    label: 'ST 설정',
    route: '/settings',
    groups: [
      {
        id: 'ST-main',
        sub: '← HO 맨 아래 「설정」 · [초안]',
        cells: [
          c('ST-edit', '봄 편집', { go: [{ to: 'ED', label: 'ED' }] }),
          c('ST-bak', '백업 · 복원', { lines: ['파일로 옮기기, 둘이 쓰는 집도 이걸로'], go: [{ to: 'SH-BAK', label: 'SH-BAK' }] }),
          c('ST-src', '정보 · 출처', { lines: ['실거래 · 가격 · 시세 자료의 출처'], q: [18] }),
        ],
      },
    ],
  },
  {
    id: 'SH',
    label: '공통 시트',
    groups: [
      {
        id: 'SH-CYC',
        title: 'SH-CYC 다시 살 주기',
        sub: '[와이어][임의]',
        cells: [
          c('SH-CYC-main', '다시 살 주기 시트', {
            kind: 'sheet',
            tag: '[시트]',
            from: 'SP-CMP · SP-LIST 「내 목록에 담기」',
            lines: [
              '「다시 살 주기 정하기」 · 「정한 주기가 되면 메인에 표시」 · 담는 품목 이름',
              '주기 칩: 2주 · 4주 · 6주 · 8주 · 직접 입력',
              '「주기 없이 담기」 · 「담기」',
              '바깥을 누르면 담지 않고 닫힘',
            ],
            q: [6],
          }),
        ],
      },
      {
        id: 'SH-HIDE',
        title: 'SH-HIDE 숨기기 확인',
        sub: '[정함][와이어] 시트가 아니라 제안 줄 안의 두 버튼',
        cells: [
          c('SH-HIDE-main', '숨기기 확인', {
            from: 'MN-SUG, MV-NOW 의 한 줄',
            lines: ['「숨기기」 → 메인 블록과 탭에서 빠짐 · 「그대로」'],
          }),
        ],
      },
      {
        id: 'SH-HOME',
        title: 'SH-HOME 우리 집 묻기',
        cells: [
          c('SH-HOME-main', '우리 집 묻기 시트', {
            kind: 'sheet',
            tag: '[시트]',
            from: 'MV-CD 「이 집으로 계약」, CR-UP 「우리 집 넣기」',
            lines: ['그 순간에 필요한 칸만 (계약이면 주소 · 계약 유형 · 이사일)'],
            q: [7],
          }),
        ],
      },
      {
        id: 'SH-BAK',
        title: 'SH-BAK 백업 · 복원',
        cells: [c('SH-BAK-main', '백업 · 복원 시트', { kind: 'sheet', tag: '[시트]', from: 'ST', q: [13] })],
      },
    ],
  },
]

/** 문서 2절 화면 ID 30개 */
export const SCREEN_IDS: string[] = [
  'MN', 'MN-H', 'MN-HINT', 'MN-SUG', 'MN-B', 'TAB', 'ED', 'HO', 'ST',
  'MV-NOW', 'MV-PR', 'MV-CD', 'MV-CT', 'MV-TD',
  'FX-SY', 'FX-CARD', 'FX-PAY', 'FX-EQ', 'FX-LOG',
  'SP-CMP', 'SP-LIST',
  'CR-UP', 'CR-ADD', 'CR-CHK', 'CR-CT', 'CR-DT',
  'SH-CYC', 'SH-HIDE', 'SH-HOME', 'SH-BAK',
]

/** 칸 아래 칸까지 펼친 목록 */
export function flattenCells(cells: IaCell[]): IaCell[] {
  return cells.flatMap((x) => [x, ...flattenCells(x.kids ?? [])])
}

export const allIaCells = (): IaCell[] => IA_COLUMNS.flatMap((col) => col.groups.flatMap((g) => flattenCells(g.cells)))

/** 화살표가 가리킬 수 있는 id: 열, 그룹, 칸 */
export const iaTargetIds = (): Set<string> =>
  new Set([
    ...IA_COLUMNS.map((col) => col.id),
    ...IA_COLUMNS.flatMap((col) => col.groups.map((g) => g.id)),
    ...allIaCells().map((x) => x.id),
  ])

// 0절 표기
export const IA_LEGEND: { kind: Kind; mark: string; text: string }[] = [
  { kind: 'now', mark: '[정함] [초안]', text: '정한 것 · 임시 이름과 내용(칸 제목 옆 표기)' },
  { kind: 'cond', mark: '[집*]', text: '우리 집 정보를 쓰는 곳, 또는 조건이 될 때만 보임' },
  { kind: 'sheet', mark: '[시트]', text: '화면 위에 아래에서 올라오는 시트' },
  { kind: 'plan', mark: '[임의]', text: '와이어에만 있고 문서에는 없는 것. 확정 아님' },
]

// 3절 겹침 표
export const IA_OVERLAPS: { job: string; entry: string; note: string }[] = [
  { job: '봄 들어가기', entry: 'TAB 칸 / MN-B 블록 「전체 보기 ›」', note: '둘 다 그 봄의 첫 칸. 블록 안 입구는 안쪽 화면으로 바로' },
  { job: '봄 편집', entry: 'MN-HINT 「편집」 / ST 「봄 편집」', note: '같은 ED' },
  { job: '봄 숨기기', entry: 'ED 토글 / MN-SUG 「숨기기」 / MV-NOW 숨기기 제안', note: '제안은 사용자가 고를 때만 숨김' },
  { job: '숨긴 봄 되살리기', entry: 'ED 「다시 켜기」 / CR-CT 만기 가까움 제안', note: '제안은 이사 봄만' },
  {
    job: '우리 집 넣기',
    entry: 'MN-H 「우리 집」 / MV-CD 「이 집으로 계약」 / FX-PAY 계약 유형 묻기 / CR-UP 「우리 집 넣기」 / FX-CARD 「관리실 번호 넣기」',
    note: '입구 버튼은 메인 머리 하나. 나머지는 필요한 순간에 묻기',
  },
  { job: '내 목록에 담기', entry: 'SP-CMP 줄', note: '언제나 SH-CYC 를 거침(주기 없이 담기 가능)' },
  { job: '다가오는 일 보기', entry: 'MN 관리 블록 / CR-UP', note: '알림은 이 둘에만 표시' },
  { job: '재점검 일정', entry: 'FX-LOG / CR-ADD', note: '고장 기록에서 온 일은 CR-UP 에 「고장에서」' },
]

// 4절 데이터 모델
export const IA_DATA_MODEL: { field: string; meaning: string }[] = [
  { field: '맞춤', meaning: '봄마다 켜짐 · 순서. 숨기기 제안에 「그대로」를 고른 기록 [결정 9]' },
  { field: '우리 집', meaning: '주소 · 계약 유형(전세 · 월세 · 자가) · 이사일 · 집주인 연락처 · 계약 만기일 · 관리실 번호 [결정 10]' },
  { field: '우리 집 설비', meaning: '수도 밸브 · 차단기 · 보일러 위치와 사진' },
  { field: '가격 확인 결과', meaning: '건물 · 보증금 · 월세 · 실거래 비교 결과' },
  { field: '후보', meaning: '가격 확인 결과 · 현장 메모 · 사진 · 계약한 집 표시' },
  { field: '계약 확인', meaning: '볼 것(등기 · 특약 · 보증보험) 체크' },
  { field: '이사 할 일', meaning: '할 일 · 이사일 기준 날짜(D-day) · 처리 여부' },
  { field: '고친 기록', meaning: '날짜 · 증상 · 비용 · 사진' },
  { field: '내 목록 품목', meaning: '품목 · 마지막 산 날 · 다시 살 주기(없을 수 있음)' },
  { field: '일정', meaning: '제목 · 종류(점검 · 납부 · 만기 · 소모품 · 직접 입력) · 어느 봄에서 · 날짜 · 주기 · 알림 시점 · 처리 여부' },
  { field: '점검 목록', meaning: '계절 점검 기본 항목마다 켜짐' },
]

// 5절 상태. keys 합계가 48
export const IA_STATES: { screen: string; keys: string[]; text: string; wire: string }[] = [
  { screen: 'MN', keys: ['mn-first'], text: '처음: 봄 넷 모두, 블록은 빈 상태(이사 「가격 확인부터」 하나 · 관리 「우리 집 넣으면 알려 드림」), 제안 자리 비어 있음', wire: '일부(블록 빈 상태 설명)' },
  { screen: 'MN', keys: ['mn-full'], text: '값이 찬 블록 넷(후보 n곳 · D-n · 내 목록 n개 · 다가오는 일 두 줄)', wire: '있음' },
  { screen: 'MN', keys: ['mn-suggest'], text: '숨기기 제안 줄 보임(예: 이사 봄 숨길까요)', wire: '있음' },
  { screen: 'MN', keys: ['mn-fewer'], text: '봄을 숨겨 블록과 탭이 줄어든 상태(예: 메인 · 고장 · 장보기 · 관리)', wire: '없음' },
  { screen: 'ED', keys: ['ed-all'], text: '켠 봄 넷, 숨긴 봄 없음(「숨긴 봄 없음」)', wire: '없음' },
  { screen: 'ED', keys: ['ed-hidden'], text: '켠 봄 셋, 숨긴 봄 하나(「다시 켜기」), 탭 미리보기', wire: '있음' },
  { screen: 'ED', keys: ['ed-last'], text: '켠 봄 하나: 토글 잠김 · ▲▼ 비활성 · 「마지막 봄은 끌 수 없음」', wire: '있음' },
  { screen: 'MV-NOW', keys: ['mv-find-empty'], text: '집 찾기, 후보 없음: 「가격 확인부터」 한 줄만', wire: '일부' },
  { screen: 'MV-NOW', keys: ['mv-find'], text: '집 찾기, 후보 n곳: 입구 둘 + 흐린 다른 단계 + 후보 세 줄', wire: '있음' },
  { screen: 'MV-NOW', keys: ['mv-before'], text: '계약 앞: 계약 확인 입구가 열림', wire: '없음' },
  { screen: 'MV-NOW', keys: ['mv-week'], text: '이사 주간: 전환 「이사 할 일」 활성 · D-n · 이사 할 일과 계약 확인이 위로, 가격 확인 · 후보는 접힘(계약한 집 1곳만)', wire: '있음' },
  { screen: 'MV-NOW', keys: ['mv-after'], text: '이사 뒤: 숨기기 제안 줄', wire: '일부(자리)' },
  { screen: 'MV-PR', keys: ['mv-pr-search'], text: '건물 검색 · 가격 입력', wire: '없음' },
  { screen: 'MV-PR', keys: ['mv-pr-result'], text: '실거래 비교 결과 · 「후보에 담기」', wire: '없음' },
  { screen: 'MV-CD', keys: ['mv-cd-list'], text: '담은 집 목록', wire: '없음' },
  { screen: 'MV-CD', keys: ['mv-cd-compare'], text: '두세 곳 나란히', wire: '없음' },
  { screen: 'MV-CT', keys: ['mv-ct-check'], text: '볼 것 체크 · 크게 보여 주기', wire: '없음' },
  { screen: 'MV-TD', keys: ['mv-td-list'], text: 'D-day 할 일 목록 · 처리 표시', wire: '없음' },
  { screen: 'FX-SY', keys: ['fx-sy'], text: '검색 · 그룹 · 자주 찾는 증상', wire: '있음' },
  { screen: 'FX-SY', keys: ['fx-sy-group'], text: '그룹 하나를 눌러 그 그룹 증상만', wire: '일부(설명)' },
  { screen: 'FX-SY', keys: ['fx-sy-none'], text: '검색 결과 없음 · 그룹 보기만(「증상 이름 남기기」는 결정 14 로 뺌)', wire: '있음[임의]' },
  { screen: 'FX-CARD', keys: ['fx-card'], text: '일반: 지금 할 일 → 직접 해 보기 → 멈출 때 → 부를 사람 · 시세 → 누가 내나 → 기록', wire: '있음' },
  { screen: 'FX-CARD', keys: ['fx-danger'], text: '위험 신호: 전화 안내만(관리실 · 119 · 집주인), 아래 칸 숨김', wire: '있음' },
  { screen: 'FX-CARD', keys: ['fx-card-nonum'], text: '관리실 번호 없음: 「관리실 번호 넣기」', wire: '일부(설명)' },
  { screen: 'FX-PAY', keys: ['fx-pay-ask'], text: '계약 유형 없음: 전세 · 월세 · 자가 · 건너뛰기', wire: '있음' },
  { screen: 'FX-PAY', keys: ['fx-pay-set'], text: '전세 · 월세 고른 뒤: 유형 표시 · 기준 · 문자 초안 · 「유형 바꾸기」', wire: '있음[임의]' },
  { screen: 'FX-PAY', keys: ['fx-pay-own'], text: '자가: 칸 전체 숨김', wire: '있음' },
  { screen: 'FX-EQ', keys: ['fx-eq-empty', 'fx-eq'], text: '비어 있음 · 위치와 사진 있음', wire: '없음' },
  { screen: 'FX-LOG', keys: ['fx-log-empty', 'fx-log'], text: '기록 없음 · 기록 목록', wire: '없음' },
  { screen: 'SP-CMP', keys: ['sp-cmp'], text: '1위 강조(근거 펼침), 2위부터 근거 접힘', wire: '있음' },
  { screen: 'SP-CMP', keys: ['sp-cmp-none'], text: '검색 결과 없음 · 「분류 보기」', wire: '있음[임의]' },
  { screen: 'SP-CMP', keys: ['sp-cmp-added'], text: '담은 뒤 줄 「담김 ✓」', wire: '있음[임의]' },
  { screen: 'SH-CYC', keys: ['sh-cyc'], text: '다시 살 주기 시트, 비교 화면은 어둡게', wire: '있음[임의]' },
  { screen: 'SP-LIST', keys: ['sp-list-empty', 'sp-list'], text: '담은 것 없음 · 품목 · 마지막 산 날 · 다시 살 때', wire: '없음' },
  { screen: 'CR-UP', keys: ['cr-up'], text: '이번 주 · 이번 달 · 나중 묶음, 다른 봄에서 온 줄 섞임', wire: '있음' },
  { screen: 'CR-UP', keys: ['cr-up-done'], text: '처리된 줄(흐림 · 취소선)', wire: '있음[임의]' },
  { screen: 'CR-UP', keys: ['cr-up-nohome'], text: '우리 집 빔: 안내 · 「우리 집 넣기」 · 우리 집 없이도 보이는 줄', wire: '있음' },
  { screen: 'CR-ADD', keys: ['cr-add'], text: '종류 → 주기 → 알림 시점', wire: '없음' },
  { screen: 'CR-CHK', keys: ['cr-chk'], text: '계절 점검 기본 목록, 켜고 끄기', wire: '없음' },
  { screen: 'CR-CT', keys: ['cr-ct-nohome', 'cr-ct', 'cr-ct-near'], text: '만기일 없음 · 갱신 알림 · 만기 가까움(이사 봄 다시 켜기 제안)', wire: '없음' },
  { screen: 'HO', keys: ['ho-empty', 'ho-set'], text: '비어 있음 · 채워짐', wire: '없음' },
  { screen: 'ST', keys: ['st-main'], text: '봄 편집 · 백업 · 복원 · 정보 · 출처', wire: '없음' },
]

export const IA_STATE_KEYS: string[] = IA_STATES.flatMap((s) => s.keys)

// 6절 주소(임시)
export const IA_ROUTES: { path: string; screen: string }[] = [
  { path: '/', screen: 'MN' },
  { path: '/edit', screen: 'ED' },
  { path: '/home', screen: 'HO' },
  { path: '/settings', screen: 'ST' },
  { path: '/move · /move/price · /move/candidates · /move/contract · /move/todo', screen: 'MV-NOW · MV-PR · MV-CD · MV-CT · MV-TD' },
  { path: '/fix · /fix/:symptom · /fix/equipment · /fix/log', screen: 'FX-SY · FX-CARD(FX-PAY 포함) · FX-EQ · FX-LOG' },
  { path: '/shop · /shop/list', screen: 'SP-CMP · SP-LIST' },
  { path: '/care · /care/add · /care/checks · /care/contract', screen: 'CR-UP · CR-ADD · CR-CHK · CR-CT' },
]

/** 화면 ID 가 속한 임시 주소. Flow 판 단계의 주소 칸에 쓴다 */
export const ROUTE_OF: Record<string, string> = {
  MN: '/', 'MN-H': '/', 'MN-HINT': '/', 'MN-SUG': '/', 'MN-B': '/', TAB: '/',
  ED: '/edit', HO: '/home', ST: '/settings',
  'MV-NOW': '/move', 'MV-PR': '/move/price', 'MV-CD': '/move/candidates', 'MV-CT': '/move/contract', 'MV-TD': '/move/todo',
  'FX-SY': '/fix', 'FX-CARD': '/fix/:symptom', 'FX-PAY': '/fix/:symptom', 'FX-EQ': '/fix/equipment', 'FX-LOG': '/fix/log',
  'SP-CMP': '/shop', 'SP-LIST': '/shop/list',
  'CR-UP': '/care', 'CR-ADD': '/care/add', 'CR-CHK': '/care/checks', 'CR-CT': '/care/contract', 'CR-DT': '/care 위',
  'SH-CYC': '/shop 위', 'SH-HIDE': '/ 위', 'SH-HOME': '필요한 화면 위', 'SH-BAK': '/settings 위',
}

// 9절 다음 단계 자리
export const IA_LATER: string[] = [
  '[나중] 실제 푸시 알림(9장). 지금은 메인 블록 표시만.',
  '[나중] 둘이 같이 쓰기(서버 필요). 지금은 백업 파일로 옮기기만.',
  '[나중] 화면 시안(색 · 글꼴 · 그림). 서비스 이름을 정한 뒤.',
  '와이어가 없는 화면: ED 켠 봄 넷 상태, MV-PR · MV-CD · MV-CT · MV-TD, FX-EQ · FX-LOG, SP-LIST, CR-ADD · CR-CHK · CR-CT, HO, ST, SH-HOME.',
]

// 8절 결정 필요(1~18) + BOM-FLOW.md 결정 필요(19~23). 2~23 은 제안대로 확정(2026-12-07)
export const IA_DECISIONS: { n: number; what: string; proposal: string; status: '확정' | '남음' }[] = [
  { n: 1, what: '서비스 이름', proposal: '집에서 정함. 정하면 MN-H 이름 자리와 문서 제목을 바꿈', status: '남음' },
  { n: 2, what: '화면 목록 더하기 · 빼기', proposal: '아래 3 · 5 · 6 을 먼저 정하면 목록이 굳음', status: '확정' },
  { n: 3, what: '누가 내나는 화면인가 칸인가', proposal: '카드 안 칸. 급한 순간에 화면을 하나 더 넘기지 않게. ID FX-PAY 는 구역 이름으로 남김', status: '확정' },
  { n: 4, what: '고장 머리의 우리 집 버튼', proposal: '9장대로 뺌. 와이어 설명을 고침', status: '확정' },
  { n: 5, what: '일정 상세', proposal: '시트로(제목 · 종류 · 날짜 · 주기 · 알림 시점 고치기 · 지우기). ID CR-DT', status: '확정' },
  { n: 6, what: '「다시 살 때」의 자리', proposal: '화면은 두지 않음. 주기 정하기는 SH-CYC, 보기는 SP-LIST 줄과 CR-UP 소모품 줄', status: '확정' },
  { n: 7, what: '「이 집으로 계약」이 우리 집을 채우는 방식', proposal: 'SH-HOME 시트에서 후보의 주소를 채워 두고 계약 유형 · 이사일 · 만기일만 물음. CR-UP 「우리 집 넣기」도 같은 시트', status: '확정' },
  { n: 8, what: '이사 단계 판정', proposal: '계약 전 = 집 찾기, 계약 했고 이사일 7일 넘게 남음 = 계약 앞, 이사일 앞뒤 7일 = 이사 주간, 그 뒤 = 이사 뒤. 「단계 바꾸기」는 둠', status: '확정' },
  { n: 9, what: '숨기기 제안 조건', proposal: '30일 안 쓴 봄. 「그대로」면 같은 봄은 30일 뒤까지 묻지 않음. 한 번에 한 줄만', status: '확정' },
  { n: 10, what: '관리실 번호 · 만기일 저장 자리', proposal: '둘 다 우리 집 개체에. FX-EQ 는 설비 위치 · 사진만. 「관리실 번호 넣기」는 HO 로', status: '확정' },
  { n: 11, what: '편집의 「뒤로」와 탭 미리보기', proposal: '둘 다 둠', status: '확정' },
  { n: 12, what: '켠 봄이 하나일 때 하단 탭', proposal: '그대로 두 칸', status: '확정' },
  { n: 13, what: '설정 들어가는 곳 · 앱 형태 · 주소', proposal: '설정 입구를 HO 맨 아래 「설정」 줄로. 주소는 6절 임시안', status: '확정' },
  { n: 14, what: '「증상 이름 남기기」', proposal: '이번 판에서 뺌. 결과 없음에는 그룹 보기만', status: '확정' },
  { n: 15, what: '관리 봄을 숨겼을 때 다른 봄의 일정', proposal: '관리를 숨기면 각 봄 블록에 한 줄로(장보기 블록 「다시 살 때」, 고장 블록 「재점검」)', status: '확정' },
  { n: 16, what: '처리된 줄 되돌리기', proposal: '둠. 다음 날 목록에서 빠짐', status: '확정' },
  { n: 17, what: '메인 블록 안 입구의 행선', proposal: '입구는 안쪽 화면으로 바로(가격 확인 → MV-PR, 증상 칩 → FX-CARD), 「전체 보기」만 첫 칸', status: '확정' },
  { n: 18, what: '자료 출처', proposal: 'IA 밖. 화면은 「자리」로 두고 연결은 맨 뒤', status: '남음' },
  { n: 19, what: '다시 켠 봄의 자리', proposal: '켠 봄 맨 아래로. 만기 제안은 메인 숨기기 제안과 같은 한 줄 꼴 「이사 봄 다시 켤까요」', status: '확정' },
  { n: 20, what: '「다시 살 때」 처리', proposal: '처리하면 마지막 산 날을 그날로 바꾸고 다음 주기를 셈', status: '확정' },
  { n: 21, what: '우리 집으로 자동으로 생기는 일정', proposal: '만기일 → 갱신 알림(6개월 · 2개월 전) 둘. 점검은 점검 목록에서 켠 것만. 공과금은 일정 추가로 직접', status: '확정' },
  { n: 22, what: '다시 켠 이사 봄의 지난 후보', proposal: '기록은 남기고 단계는 집 찾기부터. 후보는 「지난 이사」로 접어 둠', status: '확정' },
  { n: 23, what: '백업 가져오기 방식', proposal: '덮어쓰기 전 확인 한 번. 둘이 쓰는 집은 나중에 같이 쓰기로', status: '확정' },
]
