# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

빌드 도구 없는 순수 HTML/CSS/JS 테트리스 게임. 브라우저에서 `index.html`을 직접 열면 동작한다.

## 파일 구조

| 파일 | 역할 |
|------|------|
| `index.html` + `index.css` + `index.js` | 랜딩 페이지 — 게임 소개, 조작법, 점수 표, 미니 애니메이션 캔버스 |
| `game.html` + `game.css` + `game.js` | 실제 게임 화면 — 보드, 사이드패널(스탯·Next), Game Over 오버레이 |

## 아키텍처

### 두 페이지의 독립 구조
`index.js`와 `game.js`는 별개의 독립 스크립트다. 공유 모듈 없이 각자 `SHAPES`, `COLORS` 배열을 동일하게 정의하여 사용한다. 빌드 도구가 없으므로 `import/export` 불가.

### 게임 루프 (`game.js`)
`requestAnimationFrame` 기반 루프 → `gameLoop(ts)` → 매 프레임 `draw()` 호출. 낙하 타이밍은 `DROP_INTERVALS[level-1]` ms 간격으로 `lastDrop` 타임스탬프와 비교해 처리.

### 상태
전역 변수: `board` (20×10 2D 배열, 빈칸=`0`/채워진칸=색상 문자열), `current`/`next` (piece 객체), `score`, `level`, `lines`, `gameOver`.

### 테마
`localStorage('tetris-theme')` + `document.documentElement.dataset.theme = 'dark'` 패턴. CSS 변수(`--bg`, `--surface`, `--outline-v` 등)로 라이트/다크 전환. 테마 변경 시 캔버스를 즉시 `draw()` 호출해 갱신.

### 음악
Web Audio API로 Korobeiniki(코로베이니키) 멜로디를 직접 합성. `game.js`에서만 사용. 첫 키 입력 또는 클릭 후 재생 시작(브라우저 자동재생 정책 우회). `localStorage('tetris-music')` 으로 뮤트 상태 저장.

### 랜딩 캔버스 (`index.js`)
`requestAnimationFrame`으로 미니 보드 애니메이션. 실제 게임 로직 없이 데모 블록 3개가 천천히 낙하하며 반복.

## Git 운영

push 전 pull 시 rebase 대신 merge 사용:

```bash
git pull --no-rebase origin main
git push origin main
```

## 개발 규칙 (상위 CLAUDE.md 상속)

- npm/빌드 도구 사용 금지. CDN 스크립트 태그만 허용.
- 단일 HTML 파일 원칙이 이미 두 페이지로 분리됐으므로, 추가 파일 분리는 최소화.
- 외부 의존성: Google Fonts(Roboto), Material Icons Round — 두 HTML 파일 모두 동일하게 포함.
