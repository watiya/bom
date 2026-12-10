# 12-10 갱신 (먼저 읽기)

- 봄 일곱으로 확장: 이사 · 고장 · 장보기 · 관리(챙겨봄 합침) · 버리기 · 아끼기 · 나누기. 새 봄은 단독 앱 없이 이 앱 안에만, 기존 단독앱 셋도 추후 뺌.
- 전체 구조 「봄 허브 + 오늘 줄」 확정(세 안 비교 lab/app-ideas/bom-screens/structure/). 결정 1~37 모두 확정. 정본 docs/workbench/BOM-IA.md · BOM-FLOW.md (화면 59, 상태 145, 흐름 32).
- 시안 전부(상태 145개 캡처): lab/app-ideas/bom-screens/ (갤러리 index.html, 공통 부품 _kit/, 기준표 _base/BASE.md). 레포에는 아직 안 넣음.
- 남은 것: 사용자 눈 확인 → 고칠 곳 반영 → 구현(kit 을 packages/ui 로). 서비스 이름 미정. 클레이 그림 생성 전(고장은 고쳐봄 그림 재사용).
- 구현 상태(12-10, 1~3단계 끝): 메인(오늘 챙길 일 일곱 봄 today() 모음, 늦음 먼저 3줄 · 모두 보기 시트 · 했음이 그 봄 저장값을 바꿈) · 봄 편집 · 우리 집 · 설정(백업 · 복원 · 기록 지우기) · 봄 일곱의 모든 화면이 돈다. 봄 사이 입구는 고장 재점검 → 관리 추가(미리 채움) · 아끼기 보일러 → 관리 추가 · 장보기 산 값 적기 → 나누기 쓴 돈 시트(미리 채움) · 고장 · 이사 → 버리기(검색 · 목록) · 나누기 고정비 ↔ 아끼기 금액 · 관리 만기 줄 ↔ 우리 집이고, 꺼진 봄은 「켜고 가기」. 사진 IndexedDB 도우미는 `src/lib/photos.ts` 하나(DB 이름 bom-fix · bom-care · bom-move 유지, 백업 제외, 기록 지우기는 셋 다 지움).
  - 자료 어댑터(지금은 모두 「자료 없음」 또는 빈 표, 화면은 「자료 준비 중」을 그림. 나중에 이 함수 안 · 표만 채우면 화면은 그대로): 이사 `src/boms/move/adapter.ts` lookupPrice(국토부 실거래, 서버 · 자료 파일 필요) · 장보기 `src/boms/shop/source.ts` fetchOffers(쿠팡 · 11번가, 서버 · 키 필요) · 버리기 `src/boms/discard/adapter.ts` feeLookup · dayLookup(tables.ts 에 공공데이터 15114146 · 15025450 표 채우기) · 아끼기 `src/boms/save/data.ts` tariffLookup(요금표) · 나누기 `src/boms/split/adapter.ts` savingsAmount(아끼기 `bom:save-bills:v1` 읽기, 이미 동작).
  - 실행: `pnpm dev`(개발 서버, 콘솔 `window.__bomSeed()` 로 시드 저장값 넣고 새로고침) · `pnpm test` · `pnpm build` · `pnpm shots`(시안 비교 캡처) · `pnpm smoke`(5310 포트로 39개 경로를 빈 저장 · 시드 저장으로 열어 오류 0 · 오늘 줄 · 탭 이동 · 봄 끄기 · 사진 지우기 확인, 화면은 docs/shots/app/final-*.png).
  - 안 한 것: 외부 API · 키 연결, 고장 · 아끼기의 오늘 줄(재료 없음, 재점검은 관리 일로 감), 관리 일에 「고장에서」 꼬리표 저장, 배포 · 푸시.

# 봄 합친 판 인계 (2026-12-07 밤)

## 한 줄
집 생활 도우미 「봄」(이름 미정)을 기존 세 앱과 별개인 새 서비스로 기획 중. IA·Flow 를 킬른 방식으로 끝냈고, 다음은 이름 정하기 → 화면 시안.

## 상태
- 레포 `apps/bom` · 비공개 `watiya/bom`, 브랜치 main, 마지막 c97dbe0 푸시. 작업 트리 깨끗.
- 테스트 45개 통과, 빌드 통과. 배포 안 함.
- `git stash@{0}` 「홈 블록 재구성 중단분」: 버린 옛 방향, 지워도 됨.

## 만든 것
| 무엇 | 위치 |
|---|---|
| IA 문서(화면 30, 상태 48) | `docs/workbench/BOM-IA.md` |
| Flow 문서(흐름 14, 72단계) | `docs/workbench/BOM-FLOW.md` |
| IA 판 · Flow 판 | `pnpm dev` 후 `/design/ia`, `/design/flow` (dev 전용) |
| 와이어 48장 | `/wire/<mn·ed·mv·ho·st·fx·sp·cr·sh>?state=`, 코드 `src/wire/` |
| 와이어 캡처 | `pnpm shots:wire` → `docs/shots/wire/*.png`, `src/design/shots/*.webp` |
| FigJam(Flow 지도 + IA 트리) | https://www.figma.com/board/iJZ8gNLDUL4dzk71hHQmsW (개인 계정 brainchild.idea) |
| 앞 단계 기록(참고용) | `docs/ia-flow.md`, `docs/wireframes/` |

## 정한 것
- 메인: 처음엔 봄 넷 다 보이고, 사용자가 「편집」으로 필요한 봄만 남김(첫 실행 질문 없음). 숨기면 메인 블록과 하단 탭에서 같이 빠짐.
- 봄 넷: 이사 · 고장 · 장보기 · 관리.
- 하단 탭: 메인 + 켠 봄, 아이콘 + 글자. 메인 블록은 모두 같은 크기.
- 숨기기 제안 넣음(이사 끝나거나 한동안 안 쓴 봄, 고를 때만 숨김).
- 알림은 메인 표시만(푸시는 나중). 둘이 같이 쓰기는 범위 밖(백업 파일만).
- 우리 집 버튼은 메인 머리에만. 봄 안 전환 첫 칸: 지금 단계 · 증상 · 비교 · 다가오는 일.
- 척추 흐름 F1 첫 실행 → F2 맞춤 → F3 숨기기 제안.
- 결정 필요 2~23 은 문서 제안대로 확정.

## 남은 결정
1. 서비스 이름 (집에서).
2. 결정 18: 자료 출처(실거래, 쇼핑몰 가격, 수리 시세).

## 다음 세션 시작점
1. 사용자와 서비스 이름 정하기(「~봄」 결, 후보는 그때 뽑기).
2. 화면 시안: 메인 한 장부터, 보여 주고 확인받은 뒤 다음 화면. designer 에게 화면별로, 레퍼런스(`_references/design-resources.md`) 먼저.
3. 시안 확정 뒤 구현. `src/lib/services.ts`(봄 켜기·끄기·순서 저장, 테스트 있음)는 그대로 씀.

## 이번 세션에서 배운 것
- 사용자가 화면을 못 보는 상태에서 여러 단계를 연달아 진행하면 안 됨. 단계마다 결과를 보내고 확인받기.
- 기존 세 앱(이사해봄·고쳐봄·골라봄)은 이 작업에서 건드리지 않음. 임베드 모드는 넣었다가 전부 되돌림(이사해봄 51e90db, 고쳐봄 436cb60, 골라봄 84a0dba 배포).
- IA·Flow 는 킬른 방식(문서 둘 + 앱 안 IA 판·Flow 판 + 와이어 캡처 + FigJam)으로 한다.
