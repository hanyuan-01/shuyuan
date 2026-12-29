import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateChart } from '../packages/bazi/index.mjs';

const birth = {
  date: { calendar: 'gregorian', year: 2000, month: 2, day: 29 },
  time: { kind: 'exact', value: '23:59:59' },
  timeZone: 'Asia/Shanghai',
};

test('valid input reports unconfigured rules without a chart', () => {
  assert.deepEqual(calculateChart(birth), { status: 'rules_not_configured' });
});

test('Gregorian validation rejects impossible dates and accepts years below 100', () => {
  assert.equal(calculateChart({ ...birth, date: { ...birth.date, year: 1900 } }).issues[0].code, 'invalid_date');
  assert.equal(calculateChart({ ...birth, date: { ...birth.date, year: 4 } }).status, 'rules_not_configured');
});

test('lunar input explicitly distinguishes ordinary and leap months', () => {
  const date = { calendar: 'lunar', year: 2023, month: 2, day: 1 };
  assert.equal(calculateChart({ ...birth, date }).issues[0].code, 'invalid_date');
  for (const leapMonth of [false, true]) {
    assert.equal(calculateChart({ ...birth, date: { ...date, leapMonth } }).status, 'rules_not_configured');
  }
});

test('unknown time and a range spanning midnight can be recorded', () => {
  for (const time of [{ kind: 'unknown' }, { kind: 'range', start: '23:30', end: '00:30' }]) {
    assert.equal(calculateChart({ ...birth, time }).status, 'rules_not_configured');
  }
});

test('invalid time and zone are reported together', () => {
  const result = calculateChart({ ...birth, time: { kind: 'exact', value: '24:00' }, timeZone: 'Invalid/Zone' });
  assert.deepEqual(result.issues.map(issue => issue.code), ['invalid_time', 'invalid_time_zone']);
});

test('place may be supplied in place of a zone', () => {
  const { timeZone, ...withoutZone } = birth;
  assert.equal(calculateChart(withoutZone).issues[0].code, 'place_or_time_zone_required');
  assert.equal(calculateChart({ ...withoutZone, place: '上海' }).status, 'rules_not_configured');
});
