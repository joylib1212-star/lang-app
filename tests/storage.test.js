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
