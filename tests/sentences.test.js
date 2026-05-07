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
  assertEqual(batch[3].id, 'en-0001');  // new from lastIndex=0
});

test('pickTodaysBatch when new pool exhausted falls back to extra wrong', function () {
  const all = mkSentences('en', 10);
  const progress = {
    lastIndex: 8,
    wrongIds: ['en-0001', 'en-0002', 'en-0003', 'en-0004', 'en-0005', 'en-0006'],
    history: [], stats: {}
  };
  const batch = LangApp.sentences.pickTodaysBatch(all, progress);
  // 3 wrong + 2 new(9,10) + extra wrong (4,5,6) -> 8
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
  // wrongTake=2, newNeeded=8; wrongPicks=[en-0002] (en-9999 filtered out)
  assertEqual(batch[0].id, 'en-0002');
  // 9 total: 1 wrong + 8 new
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
