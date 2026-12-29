import { calculateTrialChart } from './trial-chart.mjs';

/**
 * Wall-clock birth data. Gregorian dates are checked here. Lunar dates keep
 * their leap-month flag and require a confirmed calendar for conversion.
 * @typedef {{calendar: 'gregorian'|'lunar', year: number, month: number, day: number, leapMonth?: boolean}} BirthDate
 * @typedef {{kind: 'exact', value: string}|{kind: 'range', start: string, end: string}|{kind: 'unknown'}} BirthTime
 * @typedef {{date: BirthDate, time: BirthTime, place?: string, timeZone?: string, longitude?: number}} BirthInput
 * @typedef {{stem: string, branch: string}} Pillar
 * @typedef {{status: 'ok', timePrecision: 'minute'|'second'|'unknown', trial: true, settings: Record<string, string|boolean>, luck?: object, ruleVersion: string, pillars: {year: Pillar, month: Pillar, day: Pillar, hour: Pillar|null}}} Chart
 * @typedef {{status: 'invalid_input', issues: {field: string, code: string}[]}|{status: 'rules_not_configured'}|{status: 'unsupported_trial_input', reasons: string[]}} ChartError
 */

const clock = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const nonBlank = value => typeof value === 'string' && value.trim().length > 0;
const isClock = value => typeof value === 'string' && clock.test(value) && value.trim() === value;

function validDate(date) {
  if (!isRecord(date)) return false;
  const { calendar, year, month, day, leapMonth } = date;
  if (![year, month, day].every(Number.isInteger)) return false;
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) return false;
  if (calendar === 'lunar') return day <= 30 && typeof leapMonth === 'boolean';
  if (calendar !== 'gregorian' || leapMonth !== undefined) return false;
  const check = new Date(0);
  check.setUTCFullYear(year, month - 1, day);
  return check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
}

function validTime(time) {
  if (!isRecord(time)) return false;
  switch (time.kind) {
    case 'exact': return isClock(time.value) && time.start === undefined && time.end === undefined;
    case 'range': return isClock(time.start) && isClock(time.end) && time.value === undefined;
    case 'unknown': return time.value === undefined && time.start === undefined && time.end === undefined;
    default: return false;
  }
}

function validZone(zone) {
  if (!nonBlank(zone) || !/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(zone)) return false;
  try {
    new Intl.DateTimeFormat('zh-CN', { timeZone: zone });
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

/** @param {unknown} input @param {{ruleVersion?: string, luck?: {sex: string, method: string}}} [options] @returns {Chart|ChartError|{status: 'ambiguous_birth_time', candidates: object[], changedPillars: string[]}} */
export function calculateChart(input, options) {
  if (!isRecord(input)) {
    return { status: 'invalid_input', issues: [{ field: 'input', code: 'expected_object' }] };
  }
  const issues = [];
  if (!validDate(input.date)) issues.push({ field: 'date', code: 'invalid_date' });
  if (!validTime(input.time)) issues.push({ field: 'time', code: 'invalid_time' });
  if (input.place !== undefined && !nonBlank(input.place)) {
    issues.push({ field: 'place', code: 'invalid_place' });
  }
  if (input.timeZone !== undefined && !validZone(input.timeZone)) {
    issues.push({ field: 'timeZone', code: 'invalid_time_zone' });
  }
  if (input.place === undefined && input.timeZone === undefined) {
    issues.push({ field: 'place', code: 'place_or_time_zone_required' });
  }
  if (input.longitude !== undefined && (!Number.isFinite(input.longitude)
    || input.longitude < -180 || input.longitude > 180)) {
    issues.push({ field: 'longitude', code: 'invalid_longitude' });
  }
  if (issues.length) return { status: 'invalid_input', issues };
  return calculateTrialChart(input, options?.ruleVersion, options?.luck);
}
