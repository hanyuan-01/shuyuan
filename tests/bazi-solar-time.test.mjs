import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateChart } from '../packages/bazi/index.mjs';
import { apparentSolarTime } from '../packages/bazi/solar-time-trial.mjs';

const date = { calendar: 'gregorian', year: 2023, month: 6, day: 15 };
const input = { date, time: { kind: 'exact', value: '00:15:00' }, timeZone: 'Asia/Shanghai' };
const options = { ruleVersion: 'beijing-trial-midnight-v1', luck: { sex: 'male', method: 'second-v1' } };

test('longitude correction changes by 240 seconds per degree east', () => {
  const a = apparentSolarTime(date, 0, 15, 0, 89);
  const b = apparentSolarTime(date, 0, 15, 0, 90);
  assert.equal(b.offsetSeconds - a.offsetSeconds, 240);
});

test('cross-midnight true solar time changes the local day and hour, not the civil year/month or luck instant', () => {
  const standard = calculateChart(input, options);
  const corrected = calculateChart({ ...input, longitude: 87.6 }, options);
  assert.ok(corrected.solarTime.at.startsWith('2023-06-14 '));
  assert.deepEqual(corrected.pillars.year, standard.pillars.year);
  assert.deepEqual(corrected.pillars.month, standard.pillars.month);
  assert.notDeepEqual(corrected.pillars.day, standard.pillars.day);
  assert.notDeepEqual(corrected.pillars.hour, standard.pillars.hour);
  assert.deepEqual(corrected.luck.startAfterBirth, standard.luck.startAfterBirth);
  assert.equal(corrected.luck.startAtBeijing, standard.luck.startAtBeijing);
  assert.equal(corrected.luck.direction, standard.luck.direction);
});

test('a minute split by corrected hour boundary keeps both candidates', () => {
  const result = calculateChart({ ...input, longitude: 123.8, time: { kind: 'exact', value: '00:44' } }, options);
  assert.equal(result.status, 'ambiguous_birth_time');
  assert.deepEqual(result.changedPillars, ['hour']);
  assert.equal(result.candidates.length, 2);
});
