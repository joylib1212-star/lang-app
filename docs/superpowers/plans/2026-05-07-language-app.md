# 비즈니스 영어/일본어 학습 웹 앱 — 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 매일 10문장 쇼도잉 학습 + 한국어→영어/일본어 번역 셀프 테스트가 가능한 정적 웹 앱을 구현한다.

**Architecture:** 빌드 없는 vanilla HTML/CSS/JS, 네 페이지(`index.html`, `study.html`, `test.html`, `review.html`)와 세 모듈(`storage.js`, `sentences.js`, `tts.js`). 데이터는 정적 JSON 파일, 진도는 LocalStorage. 음성은 Web Speech API.

**Tech Stack:** Vanilla HTML / CSS / JavaScript (ES2017+), Web Speech API (TTS), LocalStorage. 로컬 개발은 `python3 -m http.server` 사용.

**Spec:** `docs/superpowers/specs/2026-05-07-language-app-design.md`

**개발 환경 노트:**
- `fetch('data/...')`가 작동하려면 정적 서버 필요. 로컬 테스트는 프로젝트 루트에서:
  ```bash
  python3 -m http.server 8080
  # 브라우저: http://localhost:8080
  ```
- 모든 JS 파일은 IIFE 패턴으로 `window.LangApp` 네임스페이스에 부착. ES 모듈 미사용(file:// 호환성).
- 테스트는 `tests/runner.html`을 브라우저에서 직접 열어 결과 확인.

**보안 메모:** 동적 콘텐츠는 `textContent`와 `createElement`로 삽입한다. `innerHTML`은 사용하지 않는다(XSS 방지).

---

## 파일 구조

생성할 파일 전체:

```
language-app/
├── index.html
├── study.html
├── test.html
├── review.html
├── css/
│   └── style.css
├── js/
│   ├── dom.js          (createElement 헬퍼)
│   ├── storage.js
│   ├── sentences.js
│   ├── tts.js
│   ├── home.js
│   ├── study.js
│   ├── test.js
│   └── review.js
├── data/
│   ├── sentences-en.json
│   └── sentences-ja.json
└── tests/
    ├── runner.html
    ├── test-utils.js
    ├── storage.test.js
    └── sentences.test.js
```

각 파일 책임:
- `js/dom.js` — `el(tag, props, children)` 같은 안전한 DOM 헬퍼.
- `js/storage.js` — LocalStorage 진도 데이터 CRUD. 순수 함수 위주.
- `js/sentences.js` — JSON 로드, 오늘의 10문장 SRS 선정 로직.
- `js/tts.js` — Web Speech API 래퍼 (재생/정지/지원 여부).
- `js/home.js` / `js/study.js` / `js/test.js` / `js/review.js` — 각 페이지 컨트롤러.
- `data/*.json` — 1000+ 문장 정적 데이터.
- `tests/runner.html` — 브라우저에서 여는 테스트 러너.

---

## Task 1: 프로젝트 뼈대와 공통 CSS

**Files:**
- Create: `index.html`, `study.html`, `test.html`, `review.html`
- Create: `css/style.css`
- Create: `js/dom.js`, `js/storage.js`, `js/sentences.js`, `js/tts.js`
- Create: `js/home.js`, `js/study.js`, `js/test.js`, `js/review.js` (스텁)

- [ ] **Step 1: 디렉토리와 빈 파일 생성**

```bash
cd /home/hdkim/language-app
mkdir -p css js data tests
touch index.html study.html test.html review.html
touch css/style.css
touch js/dom.js js/storage.js js/sentences.js js/tts.js
touch js/home.js js/study.js js/test.js js/review.js
```

- [ ] **Step 2: `index.html` 작성**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lang App — 홈</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <main class="card">
    <h1>오늘의 학습</h1>

    <div class="lang-tabs">
      <button class="lang-tab active" data-lang="en">English</button>
      <button class="lang-tab" data-lang="ja">日本語</button>
    </div>

    <section class="stats" id="stats"></section>

    <nav class="actions">
      <a class="btn primary" id="link-study">오늘 학습하기</a>
      <a class="btn" id="link-test">복습 테스트</a>
      <a class="btn ghost" id="link-review">틀린 문장 모아보기</a>
    </nav>

    <div id="warnings"></div>
  </main>

  <script src="js/dom.js"></script>
  <script src="js/storage.js"></script>
  <script src="js/sentences.js"></script>
  <script src="js/tts.js"></script>
  <script src="js/home.js"></script>
</body>
</html>
```

- [ ] **Step 3: `study.html` 작성**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lang App — 학습</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <main class="card study-card" id="study-card">
    <header class="study-header">
      <span id="counter">0 / 10</span>
      <span class="speed-control">
        <button class="speed-btn" data-rate="0.75">0.75x</button>
        <button class="speed-btn active" data-rate="1.0">1.0x</button>
        <button class="speed-btn" data-rate="1.25">1.25x</button>
      </span>
      <button id="autoplay-toggle" class="ghost-btn">▶ 자동재생</button>
    </header>

    <div class="progress"><div class="progress-bar" id="progress-bar"></div></div>

    <section class="sentence-area">
      <p class="sentence-text" id="sentence-text">―</p>
      <p class="sentence-reading" id="sentence-reading"></p>
      <p class="sentence-ko" id="sentence-ko">―</p>
    </section>

    <footer class="study-controls">
      <button id="replay-btn" class="btn">⟲ 다시 듣기</button>
      <button id="next-btn" class="btn primary">다음 ▶</button>
    </footer>

    <a href="index.html" class="back-link">← 홈으로</a>
  </main>

  <script src="js/dom.js"></script>
  <script src="js/storage.js"></script>
  <script src="js/sentences.js"></script>
  <script src="js/tts.js"></script>
  <script src="js/study.js"></script>
</body>
</html>
```

- [ ] **Step 4: `test.html` 작성**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lang App — 테스트</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <main class="card test-card">
    <div id="setup-view">
      <h2>테스트 범위</h2>
      <div class="lang-tabs">
        <button class="lang-tab active" data-lang="en">English</button>
        <button class="lang-tab" data-lang="ja">日本語</button>
      </div>
      <div class="range-options">
        <button class="btn" data-range="today">오늘 학습한 10문장</button>
        <button class="btn" data-range="week">최근 일주일</button>
        <button class="btn" data-range="wrong">틀렸던 문장만</button>
        <button class="btn" data-range="all">전체</button>
      </div>
    </div>

    <div id="quiz-view" hidden>
      <header class="study-header">
        <span id="t-counter">0 / 0</span>
      </header>
      <div class="progress"><div class="progress-bar" id="t-progress-bar"></div></div>
      <p class="prompt-ko" id="prompt-ko"></p>
      <textarea id="answer-input" rows="3" placeholder="여기에 입력..."></textarea>
      <button id="submit-btn" class="btn primary">제출</button>

      <div id="reveal" hidden>
        <div class="reveal-row"><span class="label">내 답</span><span id="my-answer"></span></div>
        <div class="reveal-row"><span class="label">모범답</span><span id="model-answer"></span></div>
        <button id="play-model" class="ghost-btn">🔊 발음 듣기</button>
        <div class="grade-buttons">
          <button class="btn grade-x" data-grade="x">✗ 틀림</button>
          <button class="btn grade-mid" data-grade="mid">△ 거의</button>
          <button class="btn grade-o" data-grade="o">✓ 맞음</button>
        </div>
      </div>
    </div>

    <div id="result-view" hidden>
      <h2>테스트 결과</h2>
      <p id="result-score"></p>
      <a id="result-review" class="btn">틀린 문장 다시 보기</a>
      <a href="index.html" class="btn ghost">홈으로</a>
    </div>

    <a href="index.html" class="back-link">← 홈으로</a>
  </main>

  <script src="js/dom.js"></script>
  <script src="js/storage.js"></script>
  <script src="js/sentences.js"></script>
  <script src="js/tts.js"></script>
  <script src="js/test.js"></script>
</body>
</html>
```

- [ ] **Step 5: `review.html` 작성**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lang App — 틀린 문장</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <main class="card">
    <h2>틀린 문장 모아보기</h2>
    <div class="lang-tabs">
      <button class="lang-tab active" data-lang="en">English</button>
      <button class="lang-tab" data-lang="ja">日本語</button>
    </div>
    <ul id="wrong-list"></ul>
    <a href="index.html" class="back-link">← 홈으로</a>
  </main>

  <script src="js/dom.js"></script>
  <script src="js/storage.js"></script>
  <script src="js/sentences.js"></script>
  <script src="js/tts.js"></script>
  <script src="js/review.js"></script>
</body>
</html>
```

- [ ] **Step 6: `css/style.css` 작성**

```css
:root {
  --bg: #f5f5f7;
  --card-bg: #ffffff;
  --text: #1c1c1e;
  --muted: #6b7280;
  --accent: #0a84ff;
  --border: #e5e7eb;
  --success: #10b981;
  --warning: #f59e0b;
  --danger: #ef4444;
  --radius: 14px;
}

* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans KR", "Noto Sans JP", sans-serif;
  background: var(--bg);
  color: var(--text);
  min-height: 100vh;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 24px 16px;
}

.card {
  background: var(--card-bg);
  border-radius: var(--radius);
  padding: 28px 24px;
  width: 100%;
  max-width: 560px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.06);
}

h1, h2 { margin: 0 0 16px; font-weight: 700; }

.lang-tabs { display: flex; gap: 8px; margin-bottom: 18px; }
.lang-tab {
  flex: 1;
  padding: 10px;
  border: 1px solid var(--border);
  background: white;
  border-radius: 10px;
  cursor: pointer;
  font-size: 14px;
}
.lang-tab.active { background: var(--accent); color: white; border-color: var(--accent); }

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 20px;
  font-size: 13px;
}
.stat-item { background: var(--bg); border-radius: 8px; padding: 10px; text-align: center; }
.stat-num { display: block; font-size: 20px; font-weight: 700; color: var(--accent); }
.stat-label { color: var(--muted); }

.actions { display: flex; flex-direction: column; gap: 8px; }
.btn {
  display: inline-block;
  padding: 12px 18px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: white;
  color: var(--text);
  font-size: 14px;
  text-align: center;
  cursor: pointer;
  text-decoration: none;
}
.btn.primary { background: var(--accent); color: white; border-color: var(--accent); }
.btn.ghost { background: transparent; }
.btn[disabled] { opacity: 0.4; cursor: not-allowed; }

.ghost-btn { background: transparent; border: none; color: var(--muted); cursor: pointer; font-size: 13px; }

.study-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 12px;
}
.speed-control { display: flex; gap: 4px; }
.speed-btn {
  border: 1px solid var(--border);
  background: white;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
  cursor: pointer;
}
.speed-btn.active { background: var(--accent); color: white; border-color: var(--accent); }

.progress {
  height: 6px;
  background: var(--border);
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 28px;
}
.progress-bar { height: 100%; background: var(--accent); width: 0%; transition: width 0.25s; }

.sentence-area { text-align: center; padding: 24px 0; }
.sentence-text { font-size: 20px; font-weight: 600; margin: 0 0 6px; line-height: 1.5; }
.sentence-reading { font-size: 13px; color: var(--muted); margin: 0 0 12px; }
.sentence-ko { font-size: 14px; color: var(--muted); margin: 0; }

.study-controls { display: flex; gap: 8px; margin-top: 28px; }
.study-controls .btn { flex: 1; }

.range-options { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }

.prompt-ko { font-size: 18px; font-weight: 600; margin: 16px 0; }
textarea {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px;
  font-size: 14px;
  font-family: inherit;
  resize: vertical;
}
.reveal-row { margin: 8px 0; font-size: 14px; }
.reveal-row .label {
  display: inline-block;
  width: 60px;
  color: var(--muted);
  font-size: 12px;
}
.grade-buttons { display: flex; gap: 6px; margin-top: 16px; }
.grade-buttons .btn { flex: 1; }
.grade-x { color: var(--danger); }
.grade-mid { color: var(--warning); }
.grade-o { color: var(--success); }

#wrong-list { list-style: none; padding: 0; margin: 0; }
#wrong-list li {
  padding: 12px;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.wl-text { font-weight: 600; }
.wl-ko { font-size: 12px; color: var(--muted); }

.back-link {
  display: inline-block;
  margin-top: 24px;
  color: var(--muted);
  font-size: 13px;
  text-decoration: none;
}

.warning-banner {
  background: #fef3c7;
  color: #92400e;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 13px;
  margin-top: 16px;
}

.complete-msg { text-align: center; padding: 24px 0; font-size: 18px; font-weight: 600; }
```

- [ ] **Step 7: `js/dom.js` 작성 (안전한 DOM 헬퍼)**

```js
(function (root) {
  const NS = root.LangApp = root.LangApp || {};

  // el(tag, props, children?)
  // - props: { className, textContent, dataset:{}, attrs:{}, on:{ click: fn } }
  // - children: 배열 of (Element|string|null|undefined). 문자열은 textNode로.
  function el(tag, props, children) {
    const node = document.createElement(tag);
    props = props || {};
    if (props.className) node.className = props.className;
    if (props.textContent != null) node.textContent = props.textContent;
    if (props.id) node.id = props.id;
    if (props.href != null) node.setAttribute('href', props.href);
    if (props.dataset) {
      for (const k in props.dataset) node.dataset[k] = props.dataset[k];
    }
    if (props.attrs) {
      for (const k in props.attrs) node.setAttribute(k, props.attrs[k]);
    }
    if (props.on) {
      for (const evt in props.on) node.addEventListener(evt, props.on[evt]);
    }
    if (children) {
      children.forEach(c => {
        if (c == null) return;
        if (typeof c === 'string') node.appendChild(document.createTextNode(c));
        else node.appendChild(c);
      });
    }
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  NS.dom = { el, clear };
})(window);
```

- [ ] **Step 8: 빈 IIFE 스텁들 작성**

`js/storage.js`:
```js
(function (root) {
  const NS = root.LangApp = root.LangApp || {};
  NS.storage = {};
})(window);
```

`js/sentences.js`:
```js
(function (root) {
  const NS = root.LangApp = root.LangApp || {};
  NS.sentences = {};
})(window);
```

`js/tts.js`:
```js
(function (root) {
  const NS = root.LangApp = root.LangApp || {};
  NS.tts = {};
})(window);
```

`js/home.js`, `js/study.js`, `js/test.js`, `js/review.js`:
```js
(function () {
  // 페이지 컨트롤러 — 다음 태스크에서 채움
})();
```

- [ ] **Step 9: 브라우저에서 동작 확인**

Run:
```bash
cd /home/hdkim/language-app
python3 -m http.server 8080
```

브라우저에서 http://localhost:8080 열기.
Expected: 홈 화면이 보이고 통계 영역은 비어 있음. 다른 페이지 링크는 빈 페이지(스텁).

`Ctrl+C`로 서버 정지.

- [ ] **Step 10: 커밋**

```bash
git add -A
git commit -m "feat: project skeleton with HTML/CSS scaffold and dom helper"
```

---

## Task 2: 테스트 러너

**Files:**
- Create: `tests/runner.html`
- Create: `tests/test-utils.js`
- Create: `tests/storage.test.js` (빈)
- Create: `tests/sentences.test.js` (빈)

- [ ] **Step 1: `tests/test-utils.js` 작성**

```js
(function (root) {
  const tests = [];
  const results = { pass: 0, fail: 0 };

  root.test = function (name, fn) {
    tests.push({ name, fn });
  };

  root.assert = function (condition, message) {
    if (!condition) throw new Error(message || 'Assertion failed');
  };

  root.assertEqual = function (actual, expected, message) {
    if (actual !== expected) {
      throw new Error(
        (message || 'assertEqual failed') +
        ': expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual)
      );
    }
  };

  root.assertDeepEqual = function (actual, expected, message) {
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    if (a !== e) {
      throw new Error(
        (message || 'assertDeepEqual failed') + ': expected ' + e + ', got ' + a
      );
    }
  };

  root.runTests = function (mountId) {
    const mount = document.getElementById(mountId);
    while (mount.firstChild) mount.removeChild(mount.firstChild);
    tests.forEach(({ name, fn }) => {
      const li = document.createElement('li');
      try {
        fn();
        li.textContent = '✓ ' + name;
        li.style.color = '#10b981';
        results.pass++;
      } catch (e) {
        li.textContent = '✗ ' + name + ' — ' + e.message;
        li.style.color = '#ef4444';
        results.fail++;
      }
      mount.appendChild(li);
    });
    const summary = document.createElement('div');
    summary.style.marginTop = '16px';
    summary.style.fontWeight = '700';
    summary.textContent = results.pass + ' passed, ' + results.fail + ' failed';
    mount.appendChild(summary);
  };
})(window);
```

- [ ] **Step 2: `tests/runner.html` 작성**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Test Runner</title>
  <style>
    body { font-family: monospace; padding: 24px; }
    ul { list-style: none; padding: 0; }
    li { padding: 4px 0; }
  </style>
</head>
<body>
  <h1>Test Runner</h1>
  <ul id="results"></ul>

  <script src="../js/dom.js"></script>
  <script src="../js/storage.js"></script>
  <script src="../js/sentences.js"></script>

  <script src="test-utils.js"></script>
  <script src="storage.test.js"></script>
  <script src="sentences.test.js"></script>

  <script>
    runTests('results');
  </script>
</body>
</html>
```

- [ ] **Step 3: 빈 테스트 파일**

```bash
touch tests/storage.test.js tests/sentences.test.js
```

- [ ] **Step 4: 동작 확인**

Run: `python3 -m http.server 8080`
브라우저에서 http://localhost:8080/tests/runner.html 열기.
Expected: "Test Runner" 제목 + "0 passed, 0 failed".

- [ ] **Step 5: 커밋**

```bash
git add -A
git commit -m "test: add browser test runner"
```

---

## Task 3: storage.js — LocalStorage 래퍼 (TDD)

**Files:**
- Modify: `js/storage.js`
- Modify: `tests/storage.test.js`

진도 객체 모양:
```js
{
  lastIndex: 0,
  wrongIds: [],
  history: [],          // [{ date, studied, tested, correct }]
  stats: { totalStudied: 0, totalCorrect: 0, streakDays: 0 }
}
```

- [ ] **Step 1: 실패하는 첫 테스트**

`tests/storage.test.js`:
```js
test('getProgress returns default when nothing stored', function () {
  localStorage.clear();
  const p = LangApp.storage.getProgress('en');
  assertEqual(p.lastIndex, 0);
  assertDeepEqual(p.wrongIds, []);
  assertDeepEqual(p.history, []);
  assertEqual(p.stats.totalStudied, 0);
  assertEqual(p.stats.totalCorrect, 0);
  assertEqual(p.stats.streakDays, 0);
});
```

- [ ] **Step 2: 실패 확인**

`tests/runner.html` 새로고침.
Expected: `✗ getProgress returns default when nothing stored`.

- [ ] **Step 3: 구현 — `js/storage.js`**

```js
(function (root) {
  const NS = root.LangApp = root.LangApp || {};

  const KEY_PREFIX = 'lang-app:progress:';

  function defaults() {
    return {
      lastIndex: 0,
      wrongIds: [],
      history: [],
      stats: { totalStudied: 0, totalCorrect: 0, streakDays: 0 }
    };
  }

  function getProgress(lang) {
    const key = KEY_PREFIX + lang;
    const raw = localStorage.getItem(key);
    if (!raw) return defaults();
    try {
      const parsed = JSON.parse(raw);
      const d = defaults();
      return Object.assign(d, parsed, {
        stats: Object.assign(d.stats, parsed.stats || {})
      });
    } catch (e) {
      console.warn('Progress JSON corrupt, resetting', e);
      return defaults();
    }
  }

  function saveProgress(lang, data) {
    localStorage.setItem(KEY_PREFIX + lang, JSON.stringify(data));
  }

  function addWrong(lang, id) {
    const p = getProgress(lang);
    if (!p.wrongIds.includes(id)) p.wrongIds.push(id);
    saveProgress(lang, p);
  }

  function removeWrong(lang, id) {
    const p = getProgress(lang);
    p.wrongIds = p.wrongIds.filter(function (x) { return x !== id; });
    saveProgress(lang, p);
  }

  function recordHistory(lang, entry) {
    const p = getProgress(lang);
    const date = new Date().toISOString().slice(0, 10);
    p.history.push(Object.assign({ date: date }, entry));
    if (entry.studied) p.stats.totalStudied += entry.studied;
    if (entry.correct) p.stats.totalCorrect += entry.correct;
    saveProgress(lang, p);
  }

  function advanceIndex(lang, count) {
    const p = getProgress(lang);
    p.lastIndex += count;
    saveProgress(lang, p);
  }

  NS.storage = {
    getProgress: getProgress,
    saveProgress: saveProgress,
    addWrong: addWrong,
    removeWrong: removeWrong,
    recordHistory: recordHistory,
    advanceIndex: advanceIndex
  };
})(window);
```

- [ ] **Step 4: 통과 확인**

Expected: `✓ getProgress returns default when nothing stored`.

- [ ] **Step 5: 추가 테스트들**

`tests/storage.test.js` 끝에 추가:
```js
test('saveProgress and getProgress roundtrip', function () {
  localStorage.clear();
  const data = { lastIndex: 5, wrongIds: ['en-0001'], history: [], stats: { totalStudied: 5, totalCorrect: 3, streakDays: 1 } };
  LangApp.storage.saveProgress('en', data);
  const back = LangApp.storage.getProgress('en');
  assertEqual(back.lastIndex, 5);
  assertDeepEqual(back.wrongIds, ['en-0001']);
  assertEqual(back.stats.totalStudied, 5);
});

test('addWrong avoids duplicates', function () {
  localStorage.clear();
  LangApp.storage.addWrong('en', 'en-0001');
  LangApp.storage.addWrong('en', 'en-0001');
  LangApp.storage.addWrong('en', 'en-0002');
  const p = LangApp.storage.getProgress('en');
  assertDeepEqual(p.wrongIds, ['en-0001', 'en-0002']);
});

test('removeWrong removes the id', function () {
  localStorage.clear();
  LangApp.storage.addWrong('en', 'en-0001');
  LangApp.storage.addWrong('en', 'en-0002');
  LangApp.storage.removeWrong('en', 'en-0001');
  const p = LangApp.storage.getProgress('en');
  assertDeepEqual(p.wrongIds, ['en-0002']);
});

test('recordHistory accumulates stats', function () {
  localStorage.clear();
  LangApp.storage.recordHistory('en', { studied: 10, tested: 8, correct: 6 });
  LangApp.storage.recordHistory('en', { studied: 10, tested: 10, correct: 9 });
  const p = LangApp.storage.getProgress('en');
  assertEqual(p.history.length, 2);
  assertEqual(p.stats.totalStudied, 20);
  assertEqual(p.stats.totalCorrect, 15);
});

test('en and ja progress are independent', function () {
  localStorage.clear();
  LangApp.storage.addWrong('en', 'en-0001');
  LangApp.storage.addWrong('ja', 'ja-0007');
  assertDeepEqual(LangApp.storage.getProgress('en').wrongIds, ['en-0001']);
  assertDeepEqual(LangApp.storage.getProgress('ja').wrongIds, ['ja-0007']);
});

test('corrupt JSON falls back to defaults', function () {
  localStorage.setItem('lang-app:progress:en', '{not json');
  const p = LangApp.storage.getProgress('en');
  assertEqual(p.lastIndex, 0);
});

test('advanceIndex increments lastIndex', function () {
  localStorage.clear();
  LangApp.storage.advanceIndex('en', 7);
  LangApp.storage.advanceIndex('en', 3);
  assertEqual(LangApp.storage.getProgress('en').lastIndex, 10);
});
```

- [ ] **Step 6: 모든 테스트 통과 확인**

Expected: `7 passed, 0 failed`.

- [ ] **Step 7: 커밋**

```bash
git add -A
git commit -m "feat: storage module with LocalStorage CRUD and tests"
```

---

## Task 4: sentences.js — JSON 로드 + SRS 선정 (TDD)

**Files:**
- Modify: `js/sentences.js`
- Modify: `tests/sentences.test.js`

핵심 함수:
- `loadSentences(lang) → Promise<Sentence[]>` — `data/sentences-{lang}.json` 가져오기, 캐싱
- `pickTodaysBatch(allSentences, progress) → Sentence[]` — 순수 함수, 길이 ≤ 10
- `findById(allSentences, id) → Sentence | undefined`

`pickTodaysBatch` 규칙(스펙):
1. wrongIds에서 최대 3개 (가장 오래된 순, 즉 배열 앞에서)
2. lastIndex부터 새 문장으로 나머지 채워서 총 10개
3. wrongIds가 3개 미만이면 새 문장으로 그만큼 더 채움
4. 새 문장 풀 끝까지 도달하면 wrongIds로 추가 보충
5. 그래도 10개 안 되면 더 적게 반환 (전체 학습 완료)

- [ ] **Step 1: 실패하는 첫 테스트**

`tests/sentences.test.js`:
```js
function mkSentences(prefix, n) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    out.push({ id: prefix + '-' + String(i).padStart(4, '0'), text: 't' + i, ko: 'ㅎ' + i });
  }
  return out;
}

test('pickTodaysBatch picks 7 new + 3 wrong when both available', function () {
  const all = mkSentences('en', 100);
  const progress = {
    lastIndex: 20,
    wrongIds: ['en-0001', 'en-0005', 'en-0010', 'en-0012'],
    history: [], stats: {}
  };
  const batch = LangApp.sentences.pickTodaysBatch(all, progress);
  assertEqual(batch.length, 10);
  assertEqual(batch[0].id, 'en-0001');
  assertEqual(batch[1].id, 'en-0005');
  assertEqual(batch[2].id, 'en-0010');
  assertEqual(batch[3].id, 'en-0021');
  assertEqual(batch[9].id, 'en-0027');
});
```

- [ ] **Step 2: 실패 확인**

Expected: `✗ pickTodaysBatch picks 7 new + 3 wrong when both available`.

- [ ] **Step 3: 최소 구현 — `js/sentences.js`**

```js
(function (root) {
  const NS = root.LangApp = root.LangApp || {};

  const cache = {};

  async function loadSentences(lang) {
    if (cache[lang]) return cache[lang];
    const res = await fetch('data/sentences-' + lang + '.json');
    if (!res.ok) throw new Error('Failed to load sentences: ' + res.status);
    const data = await res.json();
    cache[lang] = data;
    return data;
  }

  function findById(all, id) {
    return all.find(function (s) { return s.id === id; });
  }

  function pickTodaysBatch(all, progress) {
    const BATCH = 10;
    const MAX_WRONG = 3;

    const wrongTake = Math.min(MAX_WRONG, progress.wrongIds.length);
    const wrongPicks = progress.wrongIds
      .slice(0, wrongTake)
      .map(function (id) { return findById(all, id); })
      .filter(Boolean);

    const newNeeded = BATCH - wrongPicks.length;
    const newPicks = all.slice(progress.lastIndex, progress.lastIndex + newNeeded);

    let result = wrongPicks.concat(newPicks);

    if (result.length < BATCH && progress.wrongIds.length > wrongTake) {
      const extra = progress.wrongIds
        .slice(wrongTake)
        .map(function (id) { return findById(all, id); })
        .filter(Boolean);
      result = result.concat(extra.slice(0, BATCH - result.length));
    }

    return result;
  }

  NS.sentences = {
    loadSentences: loadSentences,
    findById: findById,
    pickTodaysBatch: pickTodaysBatch
  };
})(window);
```

- [ ] **Step 4: 통과 확인**

Expected: `1 passed`.

- [ ] **Step 5: 추가 테스트들**

`tests/sentences.test.js` 끝에 추가:
```js
test('pickTodaysBatch with no wrong picks 10 new', function () {
  const all = mkSentences('en', 100);
  const progress = { lastIndex: 0, wrongIds: [], history: [], stats: {} };
  const batch = LangApp.sentences.pickTodaysBatch(all, progress);
  assertEqual(batch.length, 10);
  assertEqual(batch[0].id, 'en-0001');
  assertEqual(batch[9].id, 'en-0010');
});

test('pickTodaysBatch with 1 wrong picks 1 wrong + 9 new', function () {
  const all = mkSentences('en', 100);
  const progress = { lastIndex: 50, wrongIds: ['en-0003'], history: [], stats: {} };
  const batch = LangApp.sentences.pickTodaysBatch(all, progress);
  assertEqual(batch.length, 10);
  assertEqual(batch[0].id, 'en-0003');
  assertEqual(batch[1].id, 'en-0051');
});

test('pickTodaysBatch with 5 wrong picks 3 wrong + 7 new', function () {
  const all = mkSentences('en', 100);
  const progress = {
    lastIndex: 0,
    wrongIds: ['en-0001', 'en-0002', 'en-0003', 'en-0004', 'en-0005'],
    history: [], stats: {}
  };
  const batch = LangApp.sentences.pickTodaysBatch(all, progress);
  assertEqual(batch.length, 10);
  assertEqual(batch[0].id, 'en-0001');  // wrong
  assertEqual(batch[1].id, 'en-0002');
  assertEqual(batch[2].id, 'en-0003');
  assertEqual(batch[3].id, 'en-0001');  // 새로 lastIndex=0부터 (의도)
});

test('pickTodaysBatch when new pool exhausted falls back to extra wrong', function () {
  const all = mkSentences('en', 10);
  const progress = {
    lastIndex: 8,
    wrongIds: ['en-0001', 'en-0002', 'en-0003', 'en-0004', 'en-0005', 'en-0006'],
    history: [], stats: {}
  };
  const batch = LangApp.sentences.pickTodaysBatch(all, progress);
  // 3 wrong + 2 new(9,10) + extra wrong (4,5,6) → 8개
  assertEqual(batch.length, 8);
});

test('pickTodaysBatch when entirely exhausted returns short batch', function () {
  const all = mkSentences('en', 5);
  const progress = { lastIndex: 5, wrongIds: [], history: [], stats: {} };
  const batch = LangApp.sentences.pickTodaysBatch(all, progress);
  assertEqual(batch.length, 0);
});

test('pickTodaysBatch ignores stale wrongIds not in pool', function () {
  const all = mkSentences('en', 10);
  const progress = {
    lastIndex: 0,
    wrongIds: ['en-9999', 'en-0002'],
    history: [], stats: {}
  };
  const batch = LangApp.sentences.pickTodaysBatch(all, progress);
  // wrongTake=2 → newNeeded=8; wrongPicks=[en-0002] (en-9999 filter out)
  assertEqual(batch[0].id, 'en-0002');
  // 9개로 끝
  assertEqual(batch.length, 9);
});

test('findById returns the matching sentence', function () {
  const all = mkSentences('en', 10);
  const s = LangApp.sentences.findById(all, 'en-0007');
  assertEqual(s.id, 'en-0007');
  assertEqual(s.text, 't7');
});

test('findById returns undefined when not found', function () {
  const all = mkSentences('en', 10);
  const s = LangApp.sentences.findById(all, 'en-9999');
  assertEqual(s, undefined);
});
```

- [ ] **Step 6: 통과 확인**

Expected: `8 passed, 0 failed`.

- [ ] **Step 7: 커밋**

```bash
git add -A
git commit -m "feat: sentences module with SRS picker and tests"
```

---

## Task 5: tts.js — Web Speech API 래퍼

**Files:**
- Modify: `js/tts.js`

브라우저 전용이라 자동 테스트 어려움. 수동 검증.

- [ ] **Step 1: 구현**

`js/tts.js`:
```js
(function (root) {
  const NS = root.LangApp = root.LangApp || {};

  const synth = root.speechSynthesis;
  let currentUtterance = null;

  function isSupported() {
    return typeof synth !== 'undefined';
  }

  function getVoices() {
    return isSupported() ? synth.getVoices() : [];
  }

  function hasVoiceFor(langCode) {
    return getVoices().some(function (v) {
      return v.lang && v.lang.toLowerCase().startsWith(langCode.toLowerCase().slice(0, 2));
    });
  }

  function pickVoice(langCode) {
    const voices = getVoices();
    return voices.find(function (v) { return v.lang && v.lang.toLowerCase() === langCode.toLowerCase(); })
        || voices.find(function (v) { return v.lang && v.lang.toLowerCase().startsWith(langCode.toLowerCase().slice(0, 2)); })
        || null;
  }

  function speak(text, langCode, rate) {
    return new Promise(function (resolve, reject) {
      if (!isSupported()) { resolve(); return; }
      stop();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = langCode;
      u.rate = rate || 1.0;
      const v = pickVoice(langCode);
      if (v) u.voice = v;
      u.onend = function () { currentUtterance = null; resolve(); };
      u.onerror = function (e) { currentUtterance = null; reject(e); };
      currentUtterance = u;
      synth.speak(u);
    });
  }

  function stop() {
    if (!isSupported()) return;
    synth.cancel();
    currentUtterance = null;
  }

  if (isSupported()) {
    synth.getVoices();
    synth.onvoiceschanged = function () { /* warm voices cache */ };
  }

  window.addEventListener('beforeunload', function () {
    try { if (synth) synth.cancel(); } catch (e) {}
  });

  NS.tts = {
    isSupported: isSupported,
    hasVoiceFor: hasVoiceFor,
    speak: speak,
    stop: stop,
    pickVoice: pickVoice
  };
})(window);
```

- [ ] **Step 2: 수동 스모크 테스트**

http://localhost:8080 (홈 페이지)에서 개발자도구 콘솔:
```js
LangApp.tts.isSupported()
// Expected: true

LangApp.tts.hasVoiceFor('en-US')
// Expected: true

await LangApp.tts.speak("Hello, this is a test.", 'en-US', 1.0)
// Expected: 영어 음성 들림

LangApp.tts.hasVoiceFor('ja-JP')
// Expected: 시스템에 일본어 voice 있으면 true

await LangApp.tts.speak("こんにちは、テストです。", 'ja-JP', 1.0)
// Expected: 일본어 음성 들림 (없으면 default voice)
```

- [ ] **Step 3: 커밋**

```bash
git add -A
git commit -m "feat: tts module wrapping Web Speech API"
```

---

## Task 6: home.js — 홈 페이지 컨트롤러

**Files:**
- Modify: `js/home.js`

홈 화면 책임:
- 언어 탭 상태 관리
- 진도 통계 표시 (총 학습/맞힌 문장/연속일)
- TTS 미지원 또는 일본어 voice 없음 경고
- 학습/테스트/리뷰 링크에 `?lang=` 부착

- [ ] **Step 1: 구현**

`js/home.js`:
```js
(function () {
  const STATE = { lang: 'en' };
  const el = LangApp.dom.el;
  const clear = LangApp.dom.clear;

  function $(id) { return document.getElementById(id); }

  function renderStats() {
    const p = LangApp.storage.getProgress(STATE.lang);
    const total = p.stats.totalStudied || 0;
    const correct = p.stats.totalCorrect || 0;
    const streak = p.stats.streakDays || 0;
    const root = $('stats');
    clear(root);
    root.appendChild(el('div', { className: 'stat-item' }, [
      el('span', { className: 'stat-num', textContent: String(total) }),
      el('span', { className: 'stat-label', textContent: '학습한 문장' })
    ]));
    root.appendChild(el('div', { className: 'stat-item' }, [
      el('span', { className: 'stat-num', textContent: String(correct) }),
      el('span', { className: 'stat-label', textContent: '맞힌 문장' })
    ]));
    root.appendChild(el('div', { className: 'stat-item' }, [
      el('span', { className: 'stat-num', textContent: String(streak) }),
      el('span', { className: 'stat-label', textContent: '연속 학습일' })
    ]));
  }

  function renderWarnings() {
    const w = $('warnings');
    clear(w);
    if (!LangApp.tts.isSupported()) {
      w.appendChild(el('div', {
        className: 'warning-banner',
        textContent: '이 브라우저는 음성을 지원하지 않습니다. Chrome/Edge를 권장합니다.'
      }));
      return;
    }
    if (STATE.lang === 'ja' && !LangApp.tts.hasVoiceFor('ja-JP')) {
      w.appendChild(el('div', {
        className: 'warning-banner',
        textContent: '일본어 음성이 시스템에 없어 발음이 어색할 수 있습니다.'
      }));
    }
  }

  function updateLinks() {
    $('link-study').href = 'study.html?lang=' + STATE.lang;
    $('link-test').href = 'test.html?lang=' + STATE.lang;
    $('link-review').href = 'review.html?lang=' + STATE.lang;
  }

  function bindTabs() {
    document.querySelectorAll('.lang-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.lang-tab').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        STATE.lang = btn.dataset.lang;
        renderStats();
        renderWarnings();
        updateLinks();
      });
    });
  }

  function init() {
    bindTabs();
    renderStats();
    renderWarnings();
    updateLinks();
  }

  if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = renderWarnings;
  }

  document.addEventListener('DOMContentLoaded', init);
})();
```

- [ ] **Step 2: 수동 검증**

http://localhost:8080 열기.
Expected:
- 통계 0/0/0 표시
- 영어/일본어 탭 전환 시 active 클래스 이동, 링크 쿼리 변경
- 일본어 voice 없는 시스템은 일본어 탭에서 경고 배너

- [ ] **Step 3: 커밋**

```bash
git add -A
git commit -m "feat: home page controller with stats and language tabs"
```

---

## Task 7: study.js — 학습 모드 컨트롤러

**Files:**
- Modify: `js/study.js`

흐름:
- 쿼리스트링에서 `lang` 읽기
- 문장 로드 → SRS로 10개 픽
- TTS 1.0x → 0.5초 → 0.75x → 다음
- 컨트롤: 다시 듣기, 다음, 자동재생 토글, 속도
- 완료 시 history 기록, lastIndex 진행, 완료 화면

- [ ] **Step 1: 구현**

`js/study.js`:
```js
(function () {
  const STATE = {
    lang: 'en',
    rate: 1.0,
    autoplay: true,
    batch: [],
    index: 0,
    newCount: 0,
    cancelled: false
  };

  const el = LangApp.dom.el;
  const clear = LangApp.dom.clear;

  function $(id) { return document.getElementById(id); }

  function langCode() {
    return STATE.lang === 'en' ? 'en-US' : 'ja-JP';
  }

  function getQueryLang() {
    const m = location.search.match(/lang=(en|ja)/);
    return m ? m[1] : 'en';
  }

  function render() {
    const total = STATE.batch.length;
    if (STATE.index >= total) { finish(); return; }
    const s = STATE.batch[STATE.index];
    $('counter').textContent = (STATE.index + 1) + ' / ' + total;
    $('progress-bar').style.width = (STATE.index / total * 100) + '%';
    $('sentence-text').textContent = s.text;
    $('sentence-reading').textContent = s.reading || '';
    $('sentence-ko').textContent = s.ko;
  }

  async function playCycle() {
    const s = STATE.batch[STATE.index];
    if (!s) return;
    try {
      await LangApp.tts.speak(s.text, langCode(), STATE.rate);
      if (STATE.cancelled) return;
      await new Promise(function (r) { setTimeout(r, 500); });
      if (STATE.cancelled) return;
      await LangApp.tts.speak(s.text, langCode(), Math.max(0.5, STATE.rate - 0.25));
      if (STATE.cancelled) return;
      if (STATE.autoplay) next();
    } catch (e) {
      console.warn('TTS error', e);
    }
  }

  function next() {
    STATE.cancelled = true;
    LangApp.tts.stop();
    STATE.cancelled = false;
    STATE.index++;
    render();
    if (STATE.index < STATE.batch.length && STATE.autoplay) {
      playCycle();
    }
  }

  function replay() {
    STATE.cancelled = true;
    LangApp.tts.stop();
    STATE.cancelled = false;
    playCycle();
  }

  function finish() {
    LangApp.tts.stop();
    LangApp.storage.recordHistory(STATE.lang, { studied: STATE.batch.length, tested: 0, correct: 0 });
    LangApp.storage.advanceIndex(STATE.lang, STATE.newCount);

    const card = $('study-card');
    clear(card);
    card.appendChild(el('h2', { textContent: '오늘 ' + STATE.batch.length + '문장 끝!' }));
    card.appendChild(el('div', { className: 'actions' }, [
      el('a', {
        className: 'btn primary',
        href: 'test.html?lang=' + STATE.lang + '&range=today',
        textContent: '바로 테스트 보기'
      }),
      el('a', {
        className: 'btn ghost',
        href: 'index.html',
        textContent: '홈으로'
      })
    ]));
  }

  function bindControls() {
    $('next-btn').addEventListener('click', next);
    $('replay-btn').addEventListener('click', replay);
    $('autoplay-toggle').addEventListener('click', function () {
      STATE.autoplay = !STATE.autoplay;
      $('autoplay-toggle').textContent = STATE.autoplay ? '▶ 자동재생' : '⏸ 자동재생';
    });
    document.querySelectorAll('.speed-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.speed-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        STATE.rate = parseFloat(btn.dataset.rate);
      });
    });
  }

  function showError(msg) {
    const card = $('study-card');
    clear(card);
    card.appendChild(el('div', { className: 'warning-banner', textContent: msg }));
    card.appendChild(el('a', { className: 'btn ghost', href: 'index.html', textContent: '홈으로' }));
  }

  async function init() {
    STATE.lang = getQueryLang();
    bindControls();
    try {
      const all = await LangApp.sentences.loadSentences(STATE.lang);
      const progress = LangApp.storage.getProgress(STATE.lang);
      const batch = LangApp.sentences.pickTodaysBatch(all, progress);
      STATE.batch = batch;
      STATE.newCount = batch.filter(function (s) {
        return !progress.wrongIds.includes(s.id);
      }).length;
      if (batch.length === 0) {
        showError('전체 문장을 다 학습했습니다!');
        return;
      }
      render();
      if (STATE.autoplay) playCycle();
    } catch (e) {
      console.error(e);
      showError('데이터를 불러올 수 없습니다. 새로고침해 주세요.');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
```

- [ ] **Step 2: 임시 데이터 작성 (실데이터 전 흐름 검증)**

```bash
mkdir -p data
cat > data/sentences-en.json <<'EOF'
[
  { "id": "en-0001", "text": "Hello, how are you?", "ko": "안녕하세요, 어떻게 지내세요?", "category": "smalltalk" },
  { "id": "en-0002", "text": "Could you walk me through the proposal one more time?", "ko": "제안서를 한 번 더 설명해 주시겠어요?", "category": "meeting" },
  { "id": "en-0003", "text": "Let's circle back to that next week.", "ko": "그건 다음 주에 다시 논의하시죠.", "category": "meeting" },
  { "id": "en-0004", "text": "I'd like to revisit the timeline.", "ko": "일정을 다시 검토하고 싶어요.", "category": "meeting" },
  { "id": "en-0005", "text": "Could we move the deadline?", "ko": "마감을 옮길 수 있을까요?", "category": "negotiation" },
  { "id": "en-0006", "text": "I appreciate your patience.", "ko": "기다려 주셔서 감사합니다.", "category": "email" },
  { "id": "en-0007", "text": "Just to clarify what we agreed.", "ko": "합의한 내용을 명확히 하자면요.", "category": "meeting" },
  { "id": "en-0008", "text": "Let me get back to you on that.", "ko": "그건 다시 연락드리겠습니다.", "category": "smalltalk" },
  { "id": "en-0009", "text": "Sorry to interrupt, may I add something?", "ko": "끊어서 죄송한데 한마디 덧붙여도 될까요?", "category": "meeting" },
  { "id": "en-0010", "text": "I'll send you a follow-up email.", "ko": "후속 메일 보내드릴게요.", "category": "email" }
]
EOF
```

- [ ] **Step 3: 수동 검증**

http://localhost:8080/study.html?lang=en 열기.
Expected:
- 첫 문장 "Hello, how are you?" + 한국어 표시
- 자동재생 시 음성 1.0x → 0.5초 → 0.75x → 다음
- [⟲] 다시 듣기, [▶] 다음 동작
- 속도 버튼 전환 동작
- 자동재생 토글 후 수동 진행
- 10문장 끝 → 완료 화면

- [ ] **Step 4: 커밋**

```bash
git add -A
git commit -m "feat: study mode controller with shadowing playback"
```

---

## Task 8: test.js — 테스트 모드 컨트롤러

**Files:**
- Modify: `js/test.js`

흐름:
- 쿼리스트링 `lang`, `range` 읽기 (range 없으면 setup-view)
- range별 문장 집합 결정 → 셔플 → 최대 20개
- 한국어 → 입력 → 모범답 공개 → 채점 → 다음
- 완료 시 결과 화면

- [ ] **Step 1: 구현**

`js/test.js`:
```js
(function () {
  const STATE = {
    lang: 'en',
    range: null,
    items: [],
    index: 0,
    correct: 0
  };

  function $(id) { return document.getElementById(id); }
  function show(id) { $(id).hidden = false; }
  function hide(id) { $(id).hidden = true; }

  function langCode() {
    return STATE.lang === 'en' ? 'en-US' : 'ja-JP';
  }

  function readQuery() {
    const params = new URLSearchParams(location.search);
    return { lang: params.get('lang') || 'en', range: params.get('range') };
  }

  function pickRange(all, progress, range) {
    if (range === 'today') {
      const today = new Date().toISOString().slice(0, 10);
      const todayEntries = progress.history.filter(function (h) { return h.date === today; });
      if (todayEntries.length === 0) return [];
      const studiedToday = todayEntries.reduce(function (s, e) { return s + (e.studied || 0); }, 0);
      return all.slice(Math.max(0, progress.lastIndex - studiedToday), progress.lastIndex);
    }
    if (range === 'wrong') {
      return progress.wrongIds
        .map(function (id) { return all.find(function (s) { return s.id === id; }); })
        .filter(Boolean);
    }
    if (range === 'week') {
      return all.slice(Math.max(0, progress.lastIndex - 70), progress.lastIndex);
    }
    return all.slice(0, progress.lastIndex);
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function renderQuiz() {
    const total = STATE.items.length;
    if (STATE.index >= total) { renderResult(); return; }
    const s = STATE.items[STATE.index];
    $('t-counter').textContent = (STATE.index + 1) + ' / ' + total;
    $('t-progress-bar').style.width = (STATE.index / total * 100) + '%';
    $('prompt-ko').textContent = s.ko;
    $('answer-input').value = '';
    $('answer-input').focus();
    $('reveal').hidden = true;
    $('submit-btn').disabled = false;
  }

  function onSubmit() {
    const s = STATE.items[STATE.index];
    $('my-answer').textContent = $('answer-input').value || '(빈 답)';
    const model = s.text + (s.reading ? ' (' + s.reading + ')' : '');
    $('model-answer').textContent = model;
    $('reveal').hidden = false;
    $('submit-btn').disabled = true;
  }

  function onGrade(grade) {
    const s = STATE.items[STATE.index];
    if (grade === 'o') {
      STATE.correct++;
      LangApp.storage.removeWrong(STATE.lang, s.id);
    } else {
      LangApp.storage.addWrong(STATE.lang, s.id);
    }
    STATE.index++;
    renderQuiz();
  }

  function renderResult() {
    LangApp.storage.recordHistory(STATE.lang, {
      studied: 0,
      tested: STATE.items.length,
      correct: STATE.correct
    });
    hide('quiz-view');
    show('result-view');
    $('result-score').textContent = '점수: ' + STATE.correct + ' / ' + STATE.items.length;
    $('result-review').href = 'review.html?lang=' + STATE.lang;
  }

  function bindQuiz() {
    $('submit-btn').addEventListener('click', onSubmit);
    $('answer-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onSubmit();
    });
    $('play-model').addEventListener('click', function () {
      const s = STATE.items[STATE.index];
      LangApp.tts.speak(s.text, langCode(), 1.0);
    });
    document.querySelectorAll('[data-grade]').forEach(function (b) {
      b.addEventListener('click', function () { onGrade(b.dataset.grade); });
    });
  }

  function bindSetup() {
    document.querySelectorAll('.lang-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.lang-tab').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        STATE.lang = btn.dataset.lang;
      });
    });
    document.querySelectorAll('[data-range]').forEach(function (b) {
      b.addEventListener('click', function () { start(b.dataset.range); });
    });
  }

  async function start(range) {
    STATE.range = range;
    try {
      const all = await LangApp.sentences.loadSentences(STATE.lang);
      const progress = LangApp.storage.getProgress(STATE.lang);
      const items = pickRange(all, progress, range);
      if (items.length === 0) {
        alert('이 범위에는 문장이 없습니다. 먼저 학습을 진행해 주세요.');
        return;
      }
      STATE.items = shuffle(items).slice(0, 20);
      STATE.index = 0;
      STATE.correct = 0;
      hide('setup-view');
      show('quiz-view');
      renderQuiz();
    } catch (e) {
      alert('데이터를 불러올 수 없습니다.');
      console.error(e);
    }
  }

  function init() {
    const q = readQuery();
    STATE.lang = q.lang;
    bindSetup();
    bindQuiz();
    if (q.range) {
      document.querySelectorAll('.lang-tab').forEach(function (b) {
        b.classList.toggle('active', b.dataset.lang === STATE.lang);
      });
      start(q.range);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
```

- [ ] **Step 2: 수동 검증**

http://localhost:8080/test.html?lang=en 열기.
Expected:
- 범위 선택 화면
- "전체" 클릭 → 학습한 문장이 있다면 퀴즈 시작 (없으면 alert)
- 한국어 표시 → 입력 → [제출] → 모범답 + 🔊 동작
- ✗/△/✓ 버튼 → 다음 문장
- 완료 시 점수 화면 + 틀린 문장 다시 보기 링크

- [ ] **Step 3: 커밋**

```bash
git add -A
git commit -m "feat: test mode controller with translation prompts"
```

---

## Task 9: review.js — 틀린 문장 모아보기

**Files:**
- Modify: `js/review.js`

- [ ] **Step 1: 구현**

`js/review.js`:
```js
(function () {
  const STATE = { lang: 'en' };
  const el = LangApp.dom.el;
  const clear = LangApp.dom.clear;

  function $(id) { return document.getElementById(id); }

  function getQueryLang() {
    const m = location.search.match(/lang=(en|ja)/);
    return m ? m[1] : 'en';
  }

  function langCode() {
    return STATE.lang === 'en' ? 'en-US' : 'ja-JP';
  }

  async function render() {
    let all = [];
    try {
      all = await LangApp.sentences.loadSentences(STATE.lang);
    } catch (e) {
      console.error(e);
    }
    const progress = LangApp.storage.getProgress(STATE.lang);
    const list = $('wrong-list');
    clear(list);

    if (progress.wrongIds.length === 0) {
      list.appendChild(el('li', {}, [
        el('span', { className: 'wl-ko', textContent: '틀린 문장이 없습니다.' })
      ]));
      return;
    }

    progress.wrongIds.forEach(function (id) {
      const s = all.find(function (x) { return x.id === id; });
      if (!s) return;
      const playBtn = el('button', {
        className: 'ghost-btn',
        textContent: '🔊',
        on: {
          click: function () { LangApp.tts.speak(s.text, langCode(), 1.0); }
        }
      });
      list.appendChild(el('li', {}, [
        el('div', {}, [
          el('div', { className: 'wl-text', textContent: s.text }),
          el('div', { className: 'wl-ko', textContent: s.ko })
        ]),
        playBtn
      ]));
    });
  }

  function bindTabs() {
    document.querySelectorAll('.lang-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.lang-tab').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        STATE.lang = btn.dataset.lang;
        render();
      });
    });
  }

  function init() {
    STATE.lang = getQueryLang();
    document.querySelectorAll('.lang-tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.lang === STATE.lang);
    });
    bindTabs();
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
```

- [ ] **Step 2: 수동 검증**

http://localhost:8080/review.html?lang=en 열기.
Expected:
- wrongIds 비어 있으면 "틀린 문장이 없습니다." 표시
- 테스트에서 ✗ 받은 문장이 있으면 그 문장 + 한국어 + 🔊 버튼 표시

- [ ] **Step 3: 커밋**

```bash
git add -A
git commit -m "feat: review page for wrong sentences"
```

---

## Task 10: 영어 문장풀 생성 (`data/sentences-en.json`)

**Files:**
- Create/Replace: `data/sentences-en.json`

목표: 비즈니스 영어 1000문장. 5개 카테고리 × 200문장.

**카테고리 정의:**
- `meeting` — 회의 진행/발언/이의제기 (en-0001~en-0200)
- `email` — 이메일 인사·요청·종결 (en-0201~en-0400)
- `negotiation` — 협상·가격·조건 조율 (en-0401~en-0600)
- `presentation` — 발표/슬라이드 설명/Q&A (en-0601~en-0800)
- `smalltalk` — 비즈니스 스몰토크/네트워킹 (en-0801~en-1000)

- [ ] **Step 1: 카테고리별 200문장 생성 (5번 반복)**

각 카테고리마다 다음 프롬프트 사용:

> 비즈니스 상황에서 자주 쓰이는 [CATEGORY] 영어 표현 200개를 다음 JSON 배열 형식으로 만들어주세요. 다양한 격식 수준(중간 격식 위주, 일부 캐주얼/포멀), 5–15단어 길이, 한국 직장인이 실제로 쓸 만한 문장. 의미 중복·기계적 변형 금지.
>
> ```json
> { "id": "en-XXXX", "text": "...", "ko": "...", "category": "[CATEGORY]" }
> ```
>
> id는 [START_ID]부터 순차. ko는 자연스러운 한국어 번역.

5개 결과를 합쳐 단일 배열 `[...]`로 `data/sentences-en.json`에 저장.

- [ ] **Step 2: JSON 유효성 확인**

```bash
node -e "const d = require('./data/sentences-en.json'); console.log('count:', d.length); console.log('first:', d[0]); console.log('last:', d[d.length-1]); const ids = new Set(d.map(s=>s.id)); console.log('unique ids:', ids.size); console.log('all required fields:', d.every(s=>s.id&&s.text&&s.ko&&s.category));"
```

Expected:
```
count: 1000
first: { id: 'en-0001', ... category: 'meeting' }
last: { id: 'en-1000', ... category: 'smalltalk' }
unique ids: 1000
all required fields: true
```

- [ ] **Step 3: 앱에서 동작 확인**

브라우저 LocalStorage 비우고 http://localhost:8080/study.html?lang=en 열기.
Expected:
- en-0001부터 10개 표시
- 학습 완료 후 다시 진입 시 en-0011부터 시작

- [ ] **Step 4: 커밋**

```bash
git add data/sentences-en.json
git commit -m "data: 1000 business English sentences across 5 categories"
```

---

## Task 11: 일본어 문장풀 생성 (`data/sentences-ja.json`)

**Files:**
- Create: `data/sentences-ja.json`

목표: 1000문장. 카테고리/ID 패턴 동일 (ja-0001 ~ ja-1000).

**Sentence 형식 (영어와 다름):**
```json
{ "id": "ja-0001", "text": "...", "reading": "...", "ko": "...", "category": "..." }
```
`reading`은 전체 히라가나.

- [ ] **Step 1: 카테고리별 200문장 생성 (5번 반복)**

각 카테고리:

> 비즈니스 일본어 [CATEGORY] 표현 200개를 다음 JSON 배열 형식으로 만들어주세요. 정중체(です/ます) 위주, 적절한 곳에 겸양어/존경어. 한국 직장인이 일본 거래처와 쓸 만한 자연스러운 표현. 의미 중복 금지.
>
> ```json
> { "id": "ja-XXXX", "text": "...", "reading": "...(전체 히라가나)", "ko": "...", "category": "[CATEGORY]" }
> ```

- [ ] **Step 2: JSON 유효성 확인**

```bash
node -e "const d = require('./data/sentences-ja.json'); console.log('count:', d.length); const ids = new Set(d.map(s=>s.id)); console.log('unique ids:', ids.size); console.log('all have reading:', d.every(s=>s.reading));"
```

Expected:
```
count: 1000
unique ids: 1000
all have reading: true
```

- [ ] **Step 3: 앱에서 동작 확인**

http://localhost:8080/study.html?lang=ja 열기.
Expected:
- 일본어 문장 + 후리가나(reading) + 한국어 표시
- TTS가 일본어로 발음 (시스템에 일본어 voice 있을 때)

- [ ] **Step 4: 커밋**

```bash
git add data/sentences-ja.json
git commit -m "data: 1000 Japanese business sentences across 5 categories"
```

---

## Task 12: 통합 수동 테스트 + 마무리

**Files:** 없음 (검증만), 최종 README.md 작성

스펙 4번 "테스트 전략" 섹션의 수동 체크리스트.

- [ ] **Step 1: LocalStorage 비우고 첫 진입**

DevTools > Application > Local Storage > `localhost:8080` 모두 삭제.
홈 진입 → 통계 0/0/0 표시 확인.

- [ ] **Step 2: 영어 학습 한 사이클 완주**

홈 → English 탭 → 오늘 학습하기.
- 자동재생 동작
- 속도 0.75x / 1.0x / 1.25x 전환
- 자동재생 OFF 후 수동 [다음]
- [⟲ 다시 듣기]
- 10문장 끝 → 완료 화면
- 홈 통계 10/0/_ 확인

- [ ] **Step 3: 영어 테스트 한 사이클**

홈 → 복습 테스트 → English → "전체" (또는 "오늘").
- 한국어 프롬프트
- 입력 → 제출 → 모범답 + 🔊
- 의도적으로 ✗ 두 개, △ 하나, ✓ 나머지
- 결과 점수
- 홈 통계 정답 수 증가 확인

- [ ] **Step 4: 틀린 문장 검증**

홈 → 틀린 문장 모아보기.
- ✗/△ 매겼던 3문장 표시
- 🔊 버튼 음성 재생

- [ ] **Step 5: SRS 동작 확인**

다시 [오늘 학습하기].
- 첫 3문장이 위에서 ✗/△ 받은 문장과 동일

- [ ] **Step 6: 일본어 한 사이클**

같은 흐름을 日本語 탭으로 반복.
- 후리가나(reading) 표시
- TTS 일본어 발음

- [ ] **Step 7: 새로고침 후 진도 유지 확인**

학습 중 새로고침 → localStorage 진도 유지.
※ 학습 세션 자체는 새로 시작 (배치 새로 픽).

- [ ] **Step 8: 다른 브라우저 검증**

Chrome / Edge / Firefox / Safari 중 가능한 것에서 같은 흐름 1회씩.

- [ ] **Step 9: 마무리 커밋 (없으면 스킵)**

수동 테스트 중 발견한 버그 수정 후:
```bash
git add -A
git commit -m "fix: minor issues found during integration testing"
```

- [ ] **Step 10: README 작성**

`README.md`:
```markdown
# Lang App — 비즈니스 영어/일본어 학습

매일 10문장 쇼도잉 학습 + 한국어 → 영어/일본어 번역 셀프 테스트.

## 실행

```
python3 -m http.server 8080
```

브라우저에서 http://localhost:8080 열기.

## 데이터

- `data/sentences-en.json` — 비즈니스 영어 1000문장
- `data/sentences-ja.json` — 비즈니스 일본어 1000문장

## 테스트

`tests/runner.html`을 브라우저에서 열어 단위 테스트 결과 확인.
```

```bash
git add README.md
git commit -m "docs: add README"
```

---

## 완료 조건

- [ ] 모든 12개 태스크 체크박스 완료
- [ ] 영어/일본어 모두 학습→테스트→리뷰 한 사이클 정상 동작
- [ ] `tests/runner.html`에서 모든 테스트 통과 (15 passed)
- [ ] 빈 LocalStorage / 손상 LocalStorage 모두 안내 후 정상 진입
