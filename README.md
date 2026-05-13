# Lang App — 비즈니스 영어/일본어 학습

매일 10문장 쇼도잉(따라말하기) 학습 + 한국어 → 영어/일본어 번역 셀프 테스트.
빌드 도구 없는 vanilla HTML/CSS/JS, PWA(오프라인+홈 화면 설치 지원), 데이터는 정적 JSON, 진도는 LocalStorage.

## 🌐 라이브 URL

**https://joylib1212-star.github.io/lang-app/**

## 📱 핸드폰에 앱처럼 설치하기

### iOS (Safari)
1. 위 URL을 Safari로 엽니다 (Chrome 아님 — iOS는 Safari만 PWA 설치 가능).
2. 하단 공유 버튼 (□↑) 탭 → "홈 화면에 추가" 선택.
3. 이름 확인 후 "추가" → 홈 화면에 아이콘 생성.
4. 아이콘 탭 시 브라우저 UI 없이 전체 화면으로 실행.

### Android (Chrome)
1. 위 URL을 Chrome으로 엽니다.
2. 주소창 옆 메뉴 (⋮) → "앱 설치" 또는 자동으로 뜨는 설치 배너 탭.
3. 홈 화면에 아이콘 생성.

### 데스크톱 (Chrome / Edge)
주소창 우측 설치 아이콘 (⊕) 클릭 → 별도 창으로 실행.

## 🛠 로컬 실행 (개발용)

프로젝트 루트에서:

```bash
python3 -m http.server 8080
```

브라우저에서 http://localhost:8080 접속.

> Web Speech API(TTS)를 사용하므로 Chrome 또는 Edge 권장. 일본어 음성은
> OS에 일본어 voice가 설치되어 있어야 합니다.

## 📦 PWA 기능

- **홈 화면 설치**: iOS/Android/데스크톱 모두 지원
- **오프라인 동작**: 첫 방문 후 모든 정적 파일이 캐시되어 비행기 모드에서도 학습 가능 (TTS만 인터넷 필요)
- **standalone 모드**: 브라우저 UI 없이 전체 화면
- **safe-area 대응**: iPhone 노치/홈 인디케이터 회피

## 구성

```
language-app/
├── index.html         # 홈 (언어 선택, 통계)
├── study.html         # 학습 모드 (자동재생 쇼도잉)
├── test.html          # 테스트 모드 (한 → 영/일 입력)
├── review.html        # 틀린 문장 모아보기
│
├── css/style.css      # 미니멀 카드형 스타일
├── js/
│   ├── dom.js         # 안전한 DOM 헬퍼 (XSS 방지)
│   ├── storage.js     # LocalStorage 진도 관리
│   ├── sentences.js   # JSON 로드 + SRS 선정
│   ├── tts.js         # Web Speech API 래퍼
│   ├── home.js        # 홈 컨트롤러
│   ├── study.js       # 학습 컨트롤러
│   ├── test.js        # 테스트 컨트롤러
│   └── review.js      # 복습 컨트롤러
│
├── data/
│   ├── sentences-en.json   # 비즈니스 영어 500문장
│   └── sentences-ja.json   # 비즈니스 일본어 500문장 (히라가나 reading 포함)
│
├── icons/                  # PWA 아이콘 (192/512/180)
├── manifest.json           # PWA 매니페스트
├── sw.js                   # Service Worker (오프라인 캐싱)
│
└── tests/
    ├── runner.html         # 브라우저에서 직접 열어 실행
    ├── test-utils.js
    ├── storage.test.js
    └── sentences.test.js
```

## 데이터

영어/일본어 각 500문장, 5개 카테고리 × 100문장:

| 카테고리 | 영어 ID | 일본어 ID | 내용 |
|---|---|---|---|
| meeting | en-0001~0100 | ja-0001~0100 | 회의 진행/발언/결정 |
| email | en-0101~0200 | ja-0101~0200 | 이메일 인사·요청·종결 |
| negotiation | en-0201~0300 | ja-0201~0300 | 협상·가격·조건 |
| presentation | en-0301~0400 | ja-0301~0400 | 발표·슬라이드·Q&A |
| smalltalk | en-0401~0500 | ja-0401~0500 | 비즈니스 스몰토크 |

매일 학습 10문장 = 새 문장 7 + 복습(틀린 것) 3. 50일이면 한 언어 1회독.

## 학습 흐름

1. **홈**: 언어 탭 선택 (English / 日本語) → 오늘 진도 확인
2. **오늘 학습하기**: 10문장 자동재생 쇼도잉 (1.0배속 → 0.5초 쉼 → 0.75배속)
3. **복습 테스트**: 한국어 프롬프트 → 영/일 입력 → 모범답안 비교 → ✓/△/✗
4. **틀린 문장**: ✗ 표시한 문장 모아 다시 재생/학습

## 진도 데이터 (LocalStorage)

키: `lang-app:progress:en` / `lang-app:progress:ja`

```json
{
  "lastIndex": 47,
  "wrongIds": ["en-0005", "en-0023"],
  "history": [{ "date": "2026-05-13", "studied": 10, "correct": 8 }],
  "stats": { "streakDays": 3, "totalStudied": 47, "totalCorrect": 38 }
}
```

브라우저 DevTools → Application → Local Storage 에서 직접 확인/초기화 가능.

## 테스트

### 자동 테스트

`tests/runner.html`을 브라우저에서 직접 열기. storage/sentences 모듈의 단위 테스트가 자동 실행됨.

### 수동 체크리스트

- [ ] LocalStorage 비운 후 첫 진입 → 통계 0/0/0
- [ ] 영어 학습 1사이클 (자동재생 ON/OFF, 속도 0.75/1.0/1.25 토글)
- [ ] 영어 테스트에서 일부러 ✗ → "틀린 문장" 페이지에 표시되는지
- [ ] 다음 학습 시 첫 3문장이 ✗ 받은 문장인지 (SRS)
- [ ] 일본어 동일 흐름 (reading 표시 + TTS 일본어 발음)
- [ ] 새로고침 후 진도 유지 확인
- [ ] Chrome / Edge / Firefox 호환

## 보안

- 모든 동적 콘텐츠는 `textContent` / `createElement`로 삽입 (innerHTML 미사용)
- 외부 네트워크 호출 없음, 모든 데이터는 정적 파일

## 라이선스

개인 학습용. 데이터 무단 재배포 금지.
