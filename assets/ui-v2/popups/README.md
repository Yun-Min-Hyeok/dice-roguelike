# Dice Quest 팝업 및 툴팁 v2

assets/ui-v2/popups/preview.html을 브라우저에서 직접 열어 확인한다. 게임의 기존 아이콘과 배경을 재사용하고 승인된 시안의 테두리, 장식, 구분선, 버튼은 CSS로 제작했다. 별도의 이미지 생성이나 외부 연결은 필요 없다. 예시 수치와 글자는 HTML로만 표시하며 미리보기에서는 게임 명령을 실행하지 않는다.

## 실제 적용

- index.html에서 game.css 뒤에 popups.css를 불러온다.
- ui/game.js에서 기존 #dialog에 dq-popup을 부여하고 일시정지와 보상 그리드에 dq-pause, dq-reward를 각각 적용한다. 기존 역할과 명령은 유지한다.
- #tooltip에는 dq-tip 및 아이템용 dq-relic을 적용한다. 스킬과 아이템 제목에 아이콘을 추가했다.
- 기본 버튼과 보상 선택 상태는 기존 동작을 유지한다. 미리보기 HTML은 검토용으로만 남겨 두었다.
- scripts/build-pages.cjs에 CSS를 포함했다.
