# 모바일 PWA + GitHub Pages 배포 — 설계 스펙

**Date:** 2026-05-13
**Goal:** 핸드폰에서 홈 화면 아이콘으로 설치 가능한 PWA로 만들고, GitHub Pages로 무료 영구 호스팅한다.

## 배경

기존 앱은 빌드 없는 정적 웹앱(HTML/CSS/JS, LocalStorage, Web Speech API). 데스크톱 브라우저에서는 잘 동작하지만 핸드폰에서 사용하려면 (1) 어디서든 접속 가능한 URL과 (2) 매번 브라우저 주소창을 거치지 않는 설치형 경험이 필요하다.

## 결정사항 (브레인스토밍 결과)

- 호스팅: **GitHub Pages** (무료, HTTPS, 영구 URL)
- 설치 형태: **PWA** (홈 화면 추가, standalone 모드)
- 저장소 공개: **Public** (개인 학습용 + 코드 비밀 아님)

## 아키텍처

```
┌─ GitHub repo (public) ──────────────┐
│  main branch ──→ GitHub Pages 배포   │
│                  https://<user>      │
│                  .github.io/lang-app │
└──────────────────────────────────────┘
                    ↓
                HTTPS over CDN
                    ↓
┌─ 핸드폰 브라우저 (iOS/Android) ──────┐
│  첫 방문 → 모든 정적 파일 다운로드   │
│  Service Worker → 캐시 저장          │
│  "홈 화면 추가" → standalone 아이콘   │
│                                       │
│  이후 사용:                           │
│   - 네트워크 OFF: 캐시에서 동작 (TTS만 │
│     불가)                             │
│   - 진도: LocalStorage (PC와 별개)   │
└──────────────────────────────────────┘
```

## 변경되는/추가되는 파일

| 파일 | 종류 | 역할 |
|---|---|---|
| `manifest.json` | 신규 | PWA 메타데이터 (이름, 아이콘, 색상, display) |
| `sw.js` | 신규 | Service Worker — 정적 파일 캐싱 |
| `icons/icon-192.png` | 신규 | 192×192 앱 아이콘 |
| `icons/icon-512.png` | 신규 | 512×512 앱 아이콘 |
| `icons/apple-touch-icon.png` | 신규 | 180×180 iOS용 아이콘 |
| `index.html` 외 3개 HTML | 수정 | manifest 링크, theme-color, apple meta, viewport-fit |
| `js/sw-register.js` | 신규 | SW 등록 스크립트 |
| `css/style.css` | 수정 | safe-area, 16px input, 안전 영역 패딩 |
| `README.md` | 수정 | 모바일 설치 가이드, 배포 URL |

## PWA 매니페스트 (manifest.json)

```json
{
  "name": "Lang App — 비즈니스 영어/일본어",
  "short_name": "Lang App",
  "description": "매일 10문장 쇼도잉 학습 + 번역 테스트",
  "start_url": "./index.html",
  "scope": "./",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#f5f5f7",
  "theme_color": "#0a84ff",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ],
  "lang": "ko"
}
```

## Service Worker 전략

- **버전 키**: `lang-app-cache-v1` (코드 변경 시 v2로 올려서 캐시 무효화)
- **사전 캐시(install)**: HTML 4개 + CSS + JS 8개 + JSON 2개 + 매니페스트 + 아이콘
- **런타임(fetch)**: 캐시 우선, 없으면 네트워크 (Cache First)
- **TTS**: 캐싱 대상 아님 (Web Speech API는 OS/브라우저 음성 합성)

```js
const CACHE = 'lang-app-cache-v1';
const PRECACHE = [
  './', './index.html', './study.html', './test.html', './review.html',
  './css/style.css',
  './js/dom.js', './js/storage.js', './js/sentences.js', './js/tts.js',
  './js/home.js', './js/study.js', './js/test.js', './js/review.js',
  './js/sw-register.js',
  './data/sentences-en.json', './data/sentences-ja.json',
  './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];
```

## HTML 헤드 추가 사항 (4개 페이지 공통)

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0a84ff">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Lang App">
<link rel="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<script src="js/sw-register.js" defer></script>
```

## CSS 변경

- `body { padding-top: max(24px, env(safe-area-inset-top)); padding-bottom: max(24px, env(safe-area-inset-bottom)); }`
- `textarea, input { font-size: 16px; }` — iOS 자동 확대 방지
- 가로/세로 양방향 대응 (이미 max-width 560px라 OK)

## 아이콘 디자인

- 단색 배경 + 크고 명료한 글자/아이콘
- 시안: 배경 `#0a84ff` (앱 액센트 컬러), 흰색 글자 "L" 또는 "言"
- ImageMagick으로 PNG 생성 (아이콘 디자인 문서화 도구 등 별도 의존성 없이)

## GitHub Pages 배포 절차

1. `gh` CLI로 (또는 web UI) public repo 생성
2. `git remote add origin ...` + `git push -u origin master`
3. Settings → Pages → Source: `master` branch, root
4. 1-2분 후 URL 활성화 확인

## 모바일 검증 체크리스트

- [ ] Android Chrome: PWA 설치 프롬프트 표시
- [ ] iOS Safari: "홈 화면에 추가" 작동, 아이콘 정상
- [ ] standalone 모드에서 브라우저 UI 미표시
- [ ] 비행기 모드에서 학습/테스트/복습 동작 (TTS만 무음)
- [ ] LocalStorage 진도 유지 (앱 재시작 후)
- [ ] 일본어 voice 없는 OS에서 안내 배너 표시
- [ ] 가로 회전 시 레이아웃 깨지지 않음

## YAGNI (제외)

- 푸시 알림 / Background Sync — 학습 리마인드 필요시 OS 알림으로 대체 가능
- 클라우드 진도 동기화 — 휴대폰/PC 분리 학습이 오히려 복습 효과
- App Store / Play Store 등록 — PWA로 충분
- 다국어 UI

## 위험과 대응

| 위험 | 대응 |
|---|---|
| iOS Safari TTS 첫 발화 실패 | 학습 버튼 클릭이 user gesture라 OK. 그래도 실패 시 재시도 버튼 |
| iOS PWA에서 LocalStorage 삭제 | 7일 미사용 시 삭제 가능성 → README에 안내 |
| 일본어 voice 없는 안드로이드 | 기존 코드의 안내 배너 그대로 활용 |
| GitHub Pages 캐시 (CDN) | SW 버전 키로 강제 갱신 |
