# 전사 기본 스킬 아이콘

2026-12-28. 확정한 클래식 RPG 스킬 시안을 32×32 투명 배경 PNG 원본으로 자체 제작했다. 외부 원화 사용 없음. 실제 제작 당시 미적용.

| 스킬 ID | 파일 | 이름 |
| --- | --- | --- |
| slash | slash.png | 베기 |
| guard | guard.png | 방패 방어 |
| bash | bash.png | 강타 |
| shieldBash | shieldBash.png | 방패 강타 |
| weaken | weaken.png | 무력화 타격 |
| pierce | pierce.png | 집중 타격 |
| flurry | flurry.png | 연속 베기 |
| counter | counter.png | 반격 태세 |
| will | will.png | 전장의 의지 |
| disarm | disarm.png | 무장 해제 |
| flow | flow.png | 전투의 흐름 |
| dominate | dominate.png | 전장의 지배자 |

최근 확정한 HUD 아이콘 규칙을 공통 적용했다. 베기와 방패 방어는 hud/sword.png, hud/shield.png와 바이트 단위로 동일하다. 방패 계열은 중앙 금색 원형 장식이 없는 공통 방패로 합성하고 무력화 타격은 공격력 감소를 나타내도록 공통 검과 보라색 하향 화살표를 사용했다. 반격은 공통 방패와 붉은 화살표를 사용한다. 다른 스킬의 실루엣은 기존 디자인을 참고해 픽셀 단위로 재제작했다.

이미지에는 수치, 글자 또는 버튼 배경이 없다. 활성/비활성/선택됨은 기존 UI에서 별도 표현한다. preview.png는 96px 확대와 기존 UI의 20px 크기 비교다. 복합 아이콘은 실제 화면에서 24px 이상도 검토할 수 있으나, 현재 UI 코드의 크기는 변경하지 않았다.

generate.cjs는 프로젝트 내 ../hud 원본을 불러오는 재생성용 스크립트로, ZIP에는 실제 사용용 PNG와 이 문서, 미리보기만 포함한다.


## 전투 화면 적용 현황

흰색 무광 주사위 1안, 자물쇠, 목재, 프레임, 기본 스킬 12종, 행동 예고와 상태 아이콘, 골드·포션·유물 14종을 연결했다. 교체 스킬 8종도 스킬 ID로 연결했다. 시안, 미리보기, 개별 오버레이는 배포에서 제외한다.

## 전사 교체 스킬 8종

승인된 전사 교체 스킬 시안으로 생성한 투명 스프라이트를 분리해 32×32 픽셀로 정리했다. 스킬 ID와 파일명이 일치한다. 기본 스킬 재생성 스크립트와 별도로 관리하며 전투, 스킬 보상, 상점, 장착 목록, 획득 결과와 툴팁에 연결했다.

- 응급처치 — firstAid.png
- 철벽 자세 — ironStance.png
- 맹렬한 일격 — fury.png
- 돌진 — charge.png
- 수호자의 맹세 — oath.png
- 분쇄 — crush.png
- 전열 정비 — regroup.png
- 불굴의 전사 — unyielding.png
