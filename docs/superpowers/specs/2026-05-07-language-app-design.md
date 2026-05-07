# 비즈니스 영어 / 일본어 학습 웹 앱 — 디자인

작성일: 2026-05-07

## 목적

비즈니스 영어와 일본어를 매일 10개 문장씩 듣기(쇼도잉) → 번역 테스트 흐름으로 학습할 수 있는 웹 앱.

## 핵심 결정 사항

| 항목 | 선택 |
|------|------|
| 플랫폼 | 웹 앱 (브라우저) |
| 기술 스택 | Vanilla HTML + CSS + JavaScript (빌드 없음) |
| 문장 소스 | 사전 생성된 정적 JSON 파일 (Claude가 1회 생성) |
| 음성 | 브라우저 내장 TTS (Web Speech API) |
| 언어 진행 방식 | 영어/일본어 세션을 사용자가 선택 (각 언어 독립 진도) |
| 학습 방식 | 쇼도잉(자동재생 + 속도조절) |
| 테스트 방식 | 한국어 문장 → 대상 언어로 번역 입력 |
| 채점 | 모범답 표시 + 사용자 셀프 채점(✗ / △ / ✓) |
| 저장소 | 브라우저 LocalStorage |
| 10문장 선정 | 순차적 진행 + 틀린 문장 우선 재등장 (간단 SRS) |
| UI 레이아웃 | 미니멀 카드형 (한 화면 한 문장) |

## 화면 구성

4개 페이지:

- `index.html` — 홈: 언어 선택, 오늘의 카드, 누적 통계
- `study.html` — 학습 모드 (쇼도잉)
- `test.html` — 테스트 모드 (번역 입력)
- `review.html` — 틀린 문장 모아보기

홈에서 진입점:
- [오늘 학습하기] → study.html
- [복습 테스트] → test.html
- [틀린 문장 모아보기] → review.html

## 학습 모드 흐름

1. 언어 선택 (영어 or 일본어)
2. 오늘의 10문장 로드:
   - `wrongIds`에서 최대 3개 + 다음 새 문장 7개
3. 문장 1부터 순차 표시:
   - TTS 자동재생 1.0배속
   - 0.5초 쉼
   - TTS 재생 0.75배속 (따라할 시간)
   - [다음] 클릭 또는 자동 진행
   - 진행바 갱신
4. 10문장 완료 → 완료 화면 ([바로 테스트] / [홈으로])

조작 가능: ⟲ 다시 듣기, ▶ 다음, ⏸ 일시정지, 속도 0.75x / 1.0x / 1.25x

자동 재생 1사이클: 원어(1.0x) → 0.5초 → 원어(0.75x) → 다음 문장

## 테스트 모드 흐름

1. 언어 선택 + 범위 선택 (오늘 10문장 / 최근 일주일 / 틀렸던 것만 / 전체)
2. 한국어 문장 표시 + 입력칸
3. 사용자가 영어/일본어로 작성 후 [제출]
4. 모범답안 공개 + 🔊 발음 듣기
5. 사용자 셀프 채점:
   - ✗ 또는 △ → 해당 문장 ID를 `wrongIds`에 추가
   - ✓ → 정답 카운트 +1, `wrongIds`에 있으면 제거
6. 다음 문장 또는 종료
7. 결과 화면: 점수, 틀린 문장 다시 보기

## 데이터 구조

### 정적 파일

`data/sentences-en.json`
```json
[
  {
    "id": "en-0001",
    "text": "Could you walk me through the proposal one more time?",
    "ko": "제안서를 한 번 더 설명해 주시겠어요?",
    "category": "meeting"
  }
]
```

`data/sentences-ja.json` — 동일 구조 + `reading` (후리가나)
```json
{
  "id": "ja-0001",
  "text": "もう一度提案をご説明いただけますか?",
  "reading": "もういちどていあんをごせつめいいただけますか",
  "ko": "제안서를 한 번 더 설명해 주시겠어요?",
  "category": "meeting"
}
```

규모: 영어 1000+ 문장, 일본어 1000+ 문장. 각 카테고리는 meeting / email / negotiation / smalltalk / presentation 등 비즈니스 상황 분류.

### LocalStorage

키: `lang-app:progress:en` / `lang-app:progress:ja`

```json
{
  "lastIndex": 47,
  "wrongIds": ["en-0012", "en-0034"],
  "history": [
    { "date": "2026-05-07", "studied": 10, "tested": 8, "correct": 6 }
  ],
  "stats": {
    "totalStudied": 47,
    "totalCorrect": 32,
    "streakDays": 5
  }
}
```

### SRS 로직 (단순)

- 학습 시작 시 다음 규칙으로 정확히 10개를 선정:
  - `wrongIds`에서 최대 3개 (가장 오래된 순)
  - `lastIndex`부터 새 문장으로 나머지 채워서 총 10개
  - 만약 `wrongIds`에 3개 미만이라면 새 문장을 그만큼 더 가져와 총 10개 유지
  - 만약 새 문장이 부족하면(풀 끝까지 도달) `wrongIds`로만 채우고 안내
- 테스트 ✓ → `wrongIds`에서 제거 (있을 경우)
- 테스트 ✗ / △ → `wrongIds`에 추가 (중복 시 무시)
- 학습 완료 시 `lastIndex`를 그 세션에서 사용된 새 문장 개수만큼 증가

## 파일 구조

```
language-app/
├── index.html
├── study.html
├── test.html
├── review.html
├── css/
│   └── style.css
├── js/
│   ├── storage.js          # LocalStorage 읽기/쓰기
│   ├── sentences.js        # JSON 로드 + 오늘의 10문장 선정
│   ├── tts.js              # Web Speech API 래퍼
│   ├── home.js             # 홈 컨트롤러
│   ├── study.js            # 학습 컨트롤러
│   └── test.js             # 테스트 컨트롤러
└── data/
    ├── sentences-en.json
    └── sentences-ja.json
```

## 모듈 인터페이스

`storage.js`
- `getProgress(lang) → ProgressObject`
- `saveProgress(lang, data)`
- `addWrong(lang, id)`
- `removeWrong(lang, id)`
- `recordHistory(lang, { studied, tested, correct })`

`sentences.js`
- `loadSentences(lang) → Promise<Sentence[]>`
- `pickTodaysBatch(lang) → Promise<Sentence[]>`  // 길이 10

`tts.js`
- `speak(text, lang, rate) → Promise<void>`  // lang: 'en-US' | 'ja-JP'
- `stop()`
- `isSupported() → boolean`
- `hasVoiceFor(lang) → boolean`

의존 방향: 페이지 컨트롤러 → storage / sentences / tts (한 방향, 순환 없음)

## UI 레이아웃 (미니멀 카드형)

학습 화면 한 문장 카드:
- 상단: 진행 카운터 (3/10) + 자동재생 토글
- 진행 바 (전체 진행도)
- 중앙: 원문 (큰 폰트, 가운데 정렬)
- 그 아래: 한국어 해석 (작은 폰트, 회색)
- 하단: [⟲ 다시 듣기] [다음 ▶]
- 우상단: 속도 조절 (0.75x / 1.0x / 1.25x)

테스트 화면:
- 상단: 진행 카운터 (3/10)
- 한국어 문장 (큰 폰트)
- 입력칸 (textarea, 자동 포커스)
- [제출] 버튼
- 제출 후: 내 답 + 모범답 + 🔊 발음 + ✗ / △ / ✓ 버튼

## 에러 처리

| 상황 | 처리 |
|------|------|
| TTS 미지원 브라우저 | 홈에 경고 배너, 학습은 텍스트만으로 가능 |
| 일본어 voice 없음 | `getVoices()` 확인 후 안내 토스트 |
| LocalStorage 첫 방문 | 자동 초기화 (lastIndex: 0, wrongIds: [], history: [], stats: streakDays 0) |
| LocalStorage JSON 손상 | try/catch → 초기화, 토스트 알림 |
| JSON 파일 로드 실패 | "데이터를 불러올 수 없습니다. 새로고침 해주세요." |
| 같은 날 두 번 학습 | 이어서 학습 가능, history는 누적 합산 |
| 테스트 범위가 비어 있음 | "오늘 10문장" 선택 시 오늘 학습 기록 없으면 안내 후 홈으로 |
| 문장풀 끝까지 도달 | "전체 문장 완료" 안내 + 처음부터 재시작 옵션 |
| 자동재생 중 페이지 이탈 | `beforeunload` 핸들러로 TTS 중지 |

## 테스트 전략

규모상 자동 테스트는 최소화:

**수동 체크리스트**
- 영어/일본어 각각 학습 한 사이클 완주
- 자동재생 ON/OFF, 속도 조절 동작
- 테스트 ✗ → 다음 학습에 해당 문장 재등장 확인
- 테스트 ✓ → 틀린목록에서 제거 확인
- 새로고침 후 진도 유지
- LocalStorage 비운 후 첫 진입 정상 동작
- Chrome / Edge / Firefox / Safari에서 TTS 검증

**자동 테스트 (선택, 1개)**
- `sentences.js` 의 `pickTodaysBatch()` 로직: 진도 객체 입력 → 10개 ID 배열 출력. 순수 함수라 단독 테스트 가능.

## 범위 밖 (의도적 제외)

- 회원가입 / 로그인 / 클라우드 동기화
- AI 기반 채점 / 피드백
- 음성 인식 (사용자 발음 평가)
- 모바일 앱 / 데스크톱 앱
- 푸시 알림 / 학습 리마인더
- 진도 그래프 시각화 (단순 숫자 통계만)
- 다른 언어 추가 (영어 / 일본어만)
