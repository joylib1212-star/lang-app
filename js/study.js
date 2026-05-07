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
