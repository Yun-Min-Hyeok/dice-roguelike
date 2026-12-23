# GitHub Pages 배포

다이스 퀘스트는 HTML, CSS, JavaScript와 PNG로 구성된 정적 웹 게임입니다. 플레이어는 배포 URL을 브라우저에서 열면 됩니다. 배포 빌드에는 Node.js 24가 사용됩니다. 패키지 설치와 서버 설정이 필요 없습니다.

## 운영 빌드와 업로드 대상 확인

```powershell
node --test tests/rules.test.js tests/expedition.test.js
node scripts/build-pages.cjs
git status --short --branch --untracked-files=all
git ls-files --others --exclude-standard
Get-ChildItem -Force -File -Recurse dist | Select-Object FullName
```

- 스크립트는 생성물 전용 `dist/`를 다시 만들고, [빌드 목록](scripts/build-pages.cjs)에 있는 게임 실행 파일만 복사합니다. HTML, CSS, 스크립트, 게임 데이터 및 PNG를 상대 경로로 읽습니다. 글꼴은 사용자 PC에 설치된 로컬 글꼴에서 선택합니다.
- GitHub 저장소에 올릴 후보는 `index.html`, `assets/`, `data/`, `core/`, `ui/`, 배포 스크립트와 워크플로, 테스트 및 프로젝트 문서입니다. 공개 저장소에서는 소스와 개발자 도구 코드도 열람할 수 있습니다. 공개 게임의 `dist/`에는 개발자 스크립트와 UI 진입점이 빠집니다.
- [`.gitignore`](.gitignore)는 `dist/`, `node_modules/`, 로그 검사 과정에서 생성되는 캡처, 로컬 ZIP, 환경 파일과 일반적인 키 파일을 제외합니다. 커밋 전에는 `git status --short`, `git diff --cached --stat`, `git diff --cached`로 포함된 파일과 내용을 확인하세요. GitHub에 표시될 커밋 이메일은 `git var GIT_AUTHOR_IDENT`로 확인할 수 있습니다. [GitHub 커밋 이메일 설정](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address)
- 튜토리얼 진행 기록과 연출 설정은 브라우저의 `localStorage`에 저장됩니다. 같은 브라우저 프로필에서도 Pages 저장소 경로별로 설정을 분리합니다.

## 최초 연결과 게시 설정

1. 실제 GitHub 저장소 주소와 공개 범위를 확인합니다. GitHub Free에서는 공개 저장소에서 Pages를 사용할 수 있습니다. [Pages 제공 범위](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
2. HTTPS 원격에서 최초 푸시 시 Git Credential Manager가 브라우저 로그인을 요청하면 해당 저장소에 쓰기 권한이 있는 GitHub 계정으로 인증합니다. SSH를 이미 설정한 경우 SSH 원격을 사용할 수 있습니다. Actions 배포에 별도 개인 토큰 등록은 필요 없습니다. [GitHub 인증 방법](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github)
3. 업로드 검토와 승인을 마친 뒤 아래 명령을 사용합니다. 예시는 첫 커밋을 만들기 전이고 원격 저장소도 비어 있는 경우를 가정합니다. 원격에 README나 다른 커밋이 이미 있다면 해당 이력을 가져와 합친 뒤 푸시합니다. `OWNER`와 `REPO`는 실제 값으로 교체하세요.

   ```powershell
   git branch -m main
   git remote add origin https://github.com/OWNER/REPO.git
   git add -- .gitignore .github assets core data scripts tests ui index.html AGENTS.md BALANCE.md CHANGELOG.md DEPLOY.md GAME_DESIGN.md README.md
   git status --short
   git diff --cached --stat
   git diff --cached
   git commit -m "Set up Dice Quest for GitHub Pages"
   git push -u origin main
   ```

4. 저장소 관리 권한으로 **Settings → Pages → Build and deployment → Source → GitHub Actions**를 선택합니다. 첫 푸시 이후 Pages를 설정했다면 **Actions → Deploy Dice Quest to GitHub Pages → Run workflow**에서 `main`을 선택해 실행하거나 첫 실패 실행을 다시 시도하세요. Pages 설정은 게시를 활성화합니다. [게시 소스 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 배포 확인과 업데이트

- [`.github/workflows/pages.yml`](.github/workflows/pages.yml)에서 `main`의 변경마다 규칙을 테스트하고, 빌드한 `dist/`를 업로드해 `github-pages` 환경에 배포합니다. **Actions**에서 `build`와 `deploy`가 모두 성공했는지 확인하세요. [Pages 워크플로 구성](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- `deploy` 환경 링크 또는 **Settings → Pages**에 표시되는 주소를 열고 메인 화면에서 튜토리얼이나 전투를 실행합니다. 기본 프로젝트 URL 형식은 `https://OWNER.github.io/REPO/`입니다. 저장소명이 `OWNER.github.io`인 계정 사이트는 `https://OWNER.github.io/`를 사용합니다. [Pages 사이트 주소 형식](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- 게임을 수정한 뒤 로컬 테스트와 빌드를 실행하고 소스 변경을 `main`에 푸시하거나 `main`으로 병합하면 후속 배포가 실행됩니다. 새 실행 파일을 추가했다면 빌드 목록에도 포함하세요.
- Chrome과 Playwright가 준비된 개발 환경에서는 빌드 후 `node tests/pages.cjs`로 저장소 하위 경로, 주요 게임 흐름과 저장 분리를 확인할 수 있습니다. 기존 오프라인 통합 테스트는 `node tests/browser.cjs`로 실행합니다.

## 오류 확인

| 증상 | 확인할 항목 |
| --- | --- |
| Actions에 실행이 없음 | `.github/workflows/pages.yml`이 `main`에 있는지, 저장소 또는 조직에서 GitHub Actions를 허용하는지 확인합니다. |
| 빌드 실패 | `build`의 첫 실패 단계를 열고 `node --test tests/rules.test.js tests/expedition.test.js`와 `node scripts/build-pages.cjs`로 재현합니다. Linux 환경에서는 파일명 대소문자도 확인합니다. |
| Pages를 찾을 수 없거나 배포 권한 오류 | 게시 소스가 **GitHub Actions**인지, 저장소의 Pages 사용 권한과 `github-pages` 환경의 브랜치·승인 정책이 맞는지 확인합니다. 설정 후 실행을 다시 시도합니다. |
| 게임 주소가 404 | `deploy`의 성공 여부와 출력된 URL을 확인합니다. 프로젝트 사이트 주소에는 저장소명과 끝의 `/`가 포함됩니다. |
| 게임은 열리지만 일부 이미지, CSS, JS가 404 | 브라우저 개발자 도구의 Network 탭에서 경로와 대소문자를 확인합니다. HTML과 스크립트의 리소스는 게임 경로 기준 상대 주소, CSS의 `url()`은 해당 CSS 파일 기준 상대 주소를 사용합니다. 누락된 파일은 빌드 목록을 확인합니다. |
