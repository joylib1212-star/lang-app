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
