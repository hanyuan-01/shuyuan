import calendar from './vendor/lunar-javascript-1.7.7.cjs';
import { pillarAt } from './sexagenary.mjs';

const { Solar } = calendar;
const namedRules = new Map([['beijing-trial-23-v1', 1], ['beijing-trial-midnight-v1', 2]]);
const pad = value => String(value).padStart(2, '0');
const formatYearPillar = year => {
  const { stem, branch } = pillarAt(year - 4);
  return stem + branch;
};
const dates = /^\d{4}-\d{2}-\d{2}$/;

function toSolar(timestamp) {
  const [y, m, d, h, min, sec = 0] = timestamp.split(/[- :]/).map(Number);
  return Solar.fromYmdHms(y, m, d, h, min, sec);
}

function chartAt(solar, rule) {
  const chart = solar.getLunar().getEightChar();
  chart.setSect(rule);
  return chart;
}

function majorTerms(year) {
  let moment = Solar.fromYmdHms(year, 1, 1, 0, 0, 0);
  const starts = [];
  // From Li Chun through the next Li Chun. Skip January's Xiao Han.
  for (let index = 0; index < 14; index++) {
    const term = moment.getLunar().getNextJie();
    moment = term.getSolar();
    if (index > 0) starts.push({ name: term.getName(), moment });
  }
  return starts;
}

export function listFlowMonths(year, ruleVersion) {
  const rule = namedRules.get(ruleVersion);
  if (!rule || !Number.isInteger(year) || year < 1992 || year > 2099) {
    throw new RangeError('流运试算支持 1992–2099 年，请选择当前试算规则。');
  }
  const terms = majorTerms(year);
  return terms.slice(0, 12).map(({ name, moment }, index) => ({
    name,
    pillar: chartAt(moment, rule).getMonth(),
    beginsAt: moment.toYmdHms(),
    endsBefore: terms[index + 1].moment.toYmdHms(),
  }));
}

export function listFlowDays(year, monthIndex, ruleVersion) {
  const period = listFlowMonths(year, ruleVersion)[monthIndex];
  if (!period) throw new RangeError('流月编号无效。');
  const rule = namedRules.get(ruleVersion);
  const rows = [];
  let date = toSolar(period.beginsAt);
  while (date.toYmd() <= period.endsBefore.slice(0, 10)) {
    const day = date.toYmd();
    const beginning = [day + ' 00:00:00', period.beginsAt].sort()[1];
    const end = [date.next(1).toYmd() + ' 00:00:00', period.endsBefore].sort()[0];
    const change = day + ' 23:00:00';
    const boundaries = rule === 1 && beginning < change && change < end
      ? [beginning, change, end] : [beginning, end];
    for (let index = 0; index < boundaries.length - 1; index++) {
      const start = boundaries[index];
      if (start >= boundaries[index + 1]) continue;
      rows.push({ date: day, pillar: chartAt(toSolar(start), rule).getDay(),
        beginsAt: start, endsBefore: boundaries[index + 1] });
    }
    date = date.next(1);
  }
  return rows;
}

export function listFlowHours(date, ruleVersion) {
  const rule = namedRules.get(ruleVersion);
  if (!rule || typeof date !== 'string' || !dates.test(date)) throw new RangeError('流时日期无效。');
  const utc = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(utc.getTime()) || utc.toISOString().slice(0, 10) !== date) throw new RangeError('流时日期无效。');
  const tomorrow = toSolar(date + ' 00:00:00').next(1).toYmd();
  const starts = [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23];
  return starts.map((hour, index) => {
    const beginsAt = date + ' ' + pad(hour) + ':00:00';
    const endsBefore = index + 1 < starts.length
      ? date + ' ' + pad(starts[index + 1]) + ':00:00'
      : tomorrow + ' 00:00:00';
    const chart = chartAt(toSolar(beginsAt), rule);
    return { pillar: chart.getTime(), dayPillar: chart.getDay(), beginsAt, endsBefore };
  });
}

export function listFlowHoursWithin(date, ruleVersion, beginsAt, endsBefore) {
  const intervals = listFlowHours(date, ruleVersion);
  const timestamp = /^\d{4}-\d{2}-\d{2} (?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;
  if (typeof beginsAt !== 'string' || typeof endsBefore !== 'string'
    || !timestamp.test(beginsAt) || !timestamp.test(endsBefore) || beginsAt < intervals[0].beginsAt || endsBefore > intervals.at(-1).endsBefore || beginsAt >= endsBefore) {
    throw new RangeError('流日分段区间无效。');
  }
  return intervals.flatMap(row => {
    const start = row.beginsAt < beginsAt ? beginsAt : row.beginsAt;
    const end = row.endsBefore > endsBefore ? endsBefore : row.endsBefore;
    return start < end ? [{...row, beginsAt:start, endsBefore:end}] : [];
  });
}

export function flowYearPillar(year) { return formatYearPillar(year); }
