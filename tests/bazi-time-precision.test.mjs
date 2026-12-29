import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateChart } from '../packages/bazi/index.mjs';

const ruleVersion = 'beijing-trial-23-v1';
const base = {
  date: { calendar: 'gregorian', year: 2024, month: 2, day: 4 },
  time: { kind: 'exact', value: '16:27' },
  timeZone: 'Asia/Shanghai',
};
const labels = ({ pillars }) => [pillars.year, pillars.month].map(({ stem, branch }) => stem + branch);

test('a minute spanning Li Chun returns candidates and each birth-time interval', () => {
  const chart = calculateChart(base, { ruleVersion, luck: { sex: 'female', method: 'second-v1' } });
  assert.equal(chart.status, 'ambiguous_birth_time');
  assert.equal(chart.timePrecision, 'minute');
  assert.deepEqual(chart.changedPillars, ['year', 'month']);
  assert.deepEqual(chart.candidates.map(labels), [['癸卯', '乙丑'], ['甲辰', '丙寅']]);
  assert.deepEqual(chart.candidates.map(({ birthTimeWindow }) => birthTimeWindow), [
    { fromInclusive: '16:27:00', throughInclusive: '16:27:06' },
    { fromInclusive: '16:27:07', throughInclusive: '16:27:59' },
  ]);
  assert.deepEqual(chart.candidates.map(({ luck }) => luck.direction), ['forward', 'backward']);
  assert.deepEqual(chart.candidates[1].luck.startAtBeijingRange, {
    earliest: '2024-02-04 16:27:07', latest: '2024-02-04 18:11:59',
  });
});

test('exact seconds on either side return a single matching chart', () => {
  for (const [value, expected] of [['16:27:06', ['癸卯', '乙丑']], ['16:27:07', ['甲辰', '丙寅']]]) {
    const chart = calculateChart({ ...base, time: { kind: 'exact', value } }, { ruleVersion });
    assert.equal(chart.status, 'ok');
    assert.equal(chart.timePrecision, 'second');
    assert.deepEqual(labels(chart), expected);
  }
});

test('an ordinary minute has one chart and an ordered forward luck range', () => {
  const chart = calculateChart({ ...base, time: { kind: 'exact', value: '16:26' } },
    { ruleVersion, luck: { sex: 'female', method: 'second-v1' } });
  assert.equal(chart.status, 'ok');
  assert.equal(chart.timePrecision, 'minute');
  assert.deepEqual(labels(chart), ['癸卯', '乙丑']);
  assert.equal(chart.luck.basisBirthTime, '16:26:00');
  assert.deepEqual(chart.luck.startAtBeijingRange, {
    earliest: '2024-02-04 16:42:59', latest: '2024-02-04 18:40:00',
  });
});

test('the minute at 23:00 does not straddle the trial day boundary', () => {
  const chart = calculateChart({ ...base, time: { kind: 'exact', value: '23:00' } }, { ruleVersion });
  assert.equal(chart.status, 'ok');
  assert.deepEqual(chart.birthTimeWindow, { fromInclusive: '23:00:00', throughInclusive: '23:00:59' });
});

test('unknown hour keeps three possible charts on a day with a solar term and late Zi', () => {
 const chart = calculateChart({ ...base, time: { kind: 'unknown' } }, { ruleVersion });
 assert.equal(chart.status, 'ambiguous_birth_time');
 assert.deepEqual(chart.candidates.map(({ birthTimeWindow }) => birthTimeWindow.fromInclusive),
   ['00:00:00', '16:27:07', '23:00:00']);
 for (const candidate of chart.candidates) {
   assert.equal(candidate.pillars.hour, null);
   assert.equal(candidate.luck, undefined);
 }
});
