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

    const newNeeded = BATCH - wrongTake;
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
