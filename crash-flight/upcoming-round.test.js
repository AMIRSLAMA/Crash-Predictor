const test = require('node:test');
const assert = require('node:assert/strict');
const { createUpcomingRoundTracker } = require('./upcoming-round');

test('captures OnBetting round id before OnStart and confirms the same id', () => {
  const tracker = createUpcomingRoundTracker();
  const candidate = tracker.observe('OnBetting', [{ l: 50123 }], null, 't1');
  assert.equal(candidate.roundId, '50123');
  assert.match(candidate.status, /مرشح/);
  const confirmed = tracker.observe('OnStart', [{ l: 50123 }], null, 't2');
  assert.equal(confirmed.roundId, '50123');
  assert.equal(confirmed.matched, true);
  assert.match(confirmed.status, /تم التأكيد/);
});

test('does not claim pre-start capture when only OnStart contains the id', () => {
  const tracker = createUpcomingRoundTracker();
  const result = tracker.observe('OnStart', [{ l: 70001 }], null, 't1');
  assert.equal(result.roundId, '70001');
  assert.equal(result.matched, false);
  assert.match(result.status, /فقط/);
});

test('rejects a candidate that does not match the next OnStart id', () => {
  const tracker = createUpcomingRoundTracker();
  tracker.observe('OnBetting', [{ l: 111 }], null, 't1');
  const result = tracker.observe('OnStart', [{ l: 112 }], null, 't2');
  assert.equal(result.roundId, null);
  assert.equal(result.matched, false);
  assert.match(result.status, /لم يتطابق/);
});

test('reads explicit nextRoundId from a pre-round message', () => {
  const tracker = createUpcomingRoundTracker();
  const result = tracker.observe('OnGameInfo', [{ nextRoundId: 9876 }], { status: 'جارية' }, 't1');
  assert.equal(result.roundId, '9876');
  assert.equal(result.source, 'OnGameInfo');
});
