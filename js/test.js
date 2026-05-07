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
