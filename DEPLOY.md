# GitHub Pages 배포 가이드

이 테트리스 앱은 순수 HTML/CSS/JS(빌드 도구 없음)이므로 GitHub Pages에 그대로 올릴 수 있다.

## 배포 방법 A — 전용 저장소 신규 생성 (권장)

클래스 공용 저장소 권한 없이 개인 계정에서 독립적으로 배포할 수 있다.

### 1. GitHub에서 새 저장소 생성

GitHub → New repository
- Repository name: `tetris` (또는 원하는 이름)
- Public 선택
- README 초기화 없이 빈 저장소로 생성

### 2. 이 폴더 파일 6개를 저장소 루트에 복사·푸시

```bash
# 작업할 임시 폴더 생성
mkdir ~/tetris-deploy && cd ~/tetris-deploy
git init
git remote add origin git@github.com:<GitHub-ID>/tetris.git

# 이 폴더의 파일 복사 (CLAUDE.md, DEPLOY.md 제외)
cp /path/to/tetris/{index.html,index.css,index.js,game.html,game.css,game.js} .

git add .
git commit -m "Deploy tetris game"
git push -u origin main
```

### 3. GitHub Pages 활성화

저장소 → **Settings** → **Pages**
- Source: `Deploy from a branch`
- Branch: `main` / `/ (root)`
- **Save**

약 1분 후 배포 완료. 접속 URL:

```
https://<GitHub-ID>.github.io/tetris/
```

---

## 배포 방법 B — 클래스 저장소 내 GitHub Actions 워크플로

클래스 저장소(`weable-kosa/kosa-vibecoding-2026-1st`)에 Pages 권한이 있을 때 사용한다.

### 워크플로 파일 생성

저장소 루트에 `.github/workflows/deploy-tetris.yml`을 추가한다.

```yaml
name: Deploy Tetris (bglov)

on:
  push:
    branches: [main]
    paths:
      - 'src/exercise/bglov/day02/tetris/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4

      - name: Deploy to gh-pages
        uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: src/exercise/bglov/day02/tetris
          destination_dir: bglov/tetris
```

### Pages 설정

저장소 → **Settings** → **Pages**
- Source: `Deploy from a branch`
- Branch: `gh-pages` / `/ (root)`

접속 URL:

```
https://weable-kosa.github.io/kosa-vibecoding-2026-1st/bglov/tetris/
```

---

## 배포 방법 C — 클래스 저장소 main 브랜치 직접 서비스

저장소 관리자가 main 브랜치 루트를 Pages 소스로 설정한 경우,
별도 작업 없이 푸시된 것만으로 아래 URL에서 접근 가능하다.

```
https://weable-kosa.github.io/kosa-vibecoding-2026-1st/src/exercise/bglov/day02/tetris/
```

---

## 주의 사항

- **상대 경로**: `index.html → game.html`, `game.html → index.html` 링크가 상대 경로로 작성되어 있으므로, 두 파일이 **같은 디렉터리**에 있어야 한다.
- **CDN 의존성**: Google Fonts, Material Icons는 CDN에서 로드하므로 인터넷 연결이 필요하다.
- **localStorage**: 테마·뮤트 상태는 브라우저 로컬 스토리지에 저장된다. 도메인이 바뀌면 초기화된다.
- **HTTPS 필수**: Web Audio API는 HTTPS 또는 localhost에서만 동작한다. GitHub Pages는 기본적으로 HTTPS를 제공하므로 문제없다.
