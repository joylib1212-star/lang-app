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
