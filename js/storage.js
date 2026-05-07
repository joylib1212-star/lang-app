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
