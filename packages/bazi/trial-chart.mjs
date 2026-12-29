import { apparentSolarTime } from './solar-time-trial.mjs';
import { calculateTrialLuck } from './luck-trial.mjs';
import calendar from './vendor/lunar-javascript-1.7.7.cjs';
import { pillarAt, pillarPosition } from './sexagenary.mjs';
import { daysSinceTerm } from './month-command.mjs';

const trialRules = new Map([
  ['beijing-trial-23-v1', 1],
  ['beijing-trial-midnight-v1', 2],
]);

function splitPillar(pair) {
  const position = pillarPosition(...pair);
  if (position === null) throw new Error('Calendar returned an invalid stem-branch pair');
  return pillarAt(position);
}

export function describePillarPair(pair, dayStem, isDay = false) {
  const { LunarUtil: util } = calendar;
  const stems = '甲乙丙丁戊己庚辛壬癸';
  if (typeof pair !== 'string' || pair.length !== 2 || pillarPosition(...pair) === null
    || typeof dayStem !== 'string' || dayStem.length !== 1 || !stems.includes(dayStem)) return null;
  const daySign = stems.indexOf(dayStem) % 2 === 0 ? 1 : -1;
  const ownSign = stems.indexOf(pair[0]) % 2 === 0 ? 1 : -1;
  const branchIndex = '子丑寅卯辰巳午未申酉戌亥'.indexOf(pair[1]);
  const stage = (util.CHANG_SHENG_OFFSET[dayStem] + branchIndex * daySign + 12) % 12;
  const ownStage = (util.CHANG_SHENG_OFFSET[pair[0]] + branchIndex * ownSign + 12) % 12;
  const hiddenStems = [...util.ZHI_HIDE_GAN[pair[1]]];
  return {
    tenGod: isDay ? '日主' : util.SHI_SHEN[dayStem + pair[0]],
    hiddenStems,
    hiddenTenGods: hiddenStems.map(stem => util.SHI_SHEN[dayStem + stem]),
    growth: util.CHANG_SHENG[stage],
    selfSeat: util.CHANG_SHENG[ownStage],
    void: util.getXunKong(pair),
    naYin: util.NAYIN[pair],
  };
}

function describePillar(chart, key, dayChart) {
  return describePillarPair(chart['get' + key](), dayChart.getDayGan(), key === 'Day');
}


function summarizeElements(dayChart, year, month, day, hour) {
  const { LunarUtil: util } = calendar;
  const visible = Object.fromEntries([...'木火土金水'].map(element => [element, 0]));
  const withHidden = { ...visible };
  for (const { stem, branch } of [year, month, day, hour]) {
    const stemElement = util.WU_XING_GAN[stem];
    visible[stemElement]++;
    visible[util.WU_XING_ZHI[branch]]++;
    withHidden[stemElement]++;
    for (const hidden of util.ZHI_HIDE_GAN[branch]) withHidden[util.WU_XING_GAN[hidden]]++;
  }
  return { visible, withHidden, dayMaster: dayChart.getDayGan() + util.WU_XING_GAN[dayChart.getDayGan()] };
}

function calculateAtSecond(date, hour, minute, second, sect, luckOptions, longitude) {
  const chart = calendar.Solar.fromYmdHms(date.year, date.month, date.day, hour, minute, second)
    .getLunar().getEightChar();
  chart.setSect(sect);
  let dayChart = chart;
  let solarTime;
  if (longitude !== undefined) {
    const { corrected, offsetSeconds } = apparentSolarTime(date, hour, minute, second, longitude);
    const local = calendar.Solar.fromYmdHms(corrected.getUTCFullYear(), corrected.getUTCMonth() + 1,
      corrected.getUTCDate(), corrected.getUTCHours(), corrected.getUTCMinutes(), corrected.getUTCSeconds());
    dayChart = local.getLunar().getEightChar();
    dayChart.setSect(sect);
    solarTime = { at: local.toYmdHms(), offsetSeconds };
  }
  const year = splitPillar(chart.getYear());
  const month = splitPillar(chart.getMonth());
  const day = splitPillar(dayChart.getDay());
  const hourPillar = splitPillar(dayChart.getTime());
  const lunar = chart.getLunar();
  const civil = lunar.getSolar();
  const prev = lunar.getPrevJie();
  const next = lunar.getNextJie();
  // The month-command tables count whole days from the exact Jie instant,
  // with the Jie day as day 1. Both timestamps are Beijing civil time.
  const termAt = prev.getSolar().toYmdHms().replace(' ', 'T') + '+08:00';
  const birthAt = civil.toYmdHms().replace(' ', 'T') + '+08:00';
  const commandDay = daysSinceTerm(termAt, birthAt);
  return {
    pillars: {
      year,
      month,
      day,
      hour: hourPillar,
    },
    details: {
      year: describePillar(chart, 'Year', dayChart),
      month: describePillar(chart, 'Month', dayChart),
      day: describePillar(dayChart, 'Day', dayChart),
      hour: describePillar(dayChart, 'Time', dayChart),
    },
    profile: {
      elements: summarizeElements(dayChart, year, month, day, hourPillar),
      lunarDate: lunar.toString(),
      boneInputs: { lunarYearPillar: lunar.getYearInGanZhi(), month: lunar.getMonth(), day: lunar.getDay(), hourBranch: chart.getTimeZhi() },
      zodiac: lunar.getYearShengXiao(),
      constellation: civil.getXingZuo(),
      mansion: dayChart.getLunar().getXiu(),
      previousTerm: prev.getName() + ' ' + prev.getSolar().toYmdHms(),
      nextTerm: next.getName() + ' ' + next.getSolar().toYmdHms(),
      fetalOrigin: chart.getTaiYuan(),
      fetalBreath: dayChart.getTaiXi(),
      lifePalace: solarTime ? null : chart.getMingGong(),
      bodyPalace: solarTime ? null : chart.getShenGong(),
    },
    ...(commandDay?.status === 'ok' ? {
      dayInMonth: commandDay.dayInMonth,
      monthCommandDay: {
        ...commandDay,
        termName: prev.getName(),
        termAt,
        birthAt,
        countingRule: 'jie-calendar-day-is-day-1',
      },
    } : {}),
    ...(solarTime ? { solarTime } : {}),
    ...(luckOptions === undefined ? {} : { luck: calculateTrialLuck(chart, month, luckOptions, hourPillar) }),
  };
}

function differentPillars(first, last) {
  return Object.keys(first.pillars).filter(key =>
    first.pillars[key]?.stem !== last.pillars[key]?.stem
    || first.pillars[key]?.branch !== last.pillars[key]?.branch);
}

function summarizeInterval(first, last, start, end) {
  const result = {
    ...first,
    birthTimeWindow: { fromInclusive: start, throughInclusive: end },
  };
  if (first.luck?.status === 'ok' && last.luck?.status === 'ok') {
    const [earliest, latest] = [first.luck.startAtBeijing, last.luck.startAtBeijing].sort();
    result.luck = {
      ...first.luck,
      basisBirthTime: start,
      startAtBeijingRange: { earliest, latest },
      startAfterBirthAtWindowEnd: last.luck.startAfterBirth,
    };
  }
  return result;
}

function calculateUnknownTime(date, sect, metadata) {
  const midnight = calendar.Solar.fromYmd(date.year, date.month, date.day);
  const term = midnight.getLunar().getNextJie().getSolar().toYmdHms();
  const edges = new Set(['00:00:00', '24:00:00']);
  if (sect === 1) edges.add('23:00:00');
  if (term.startsWith(midnight.toYmd() + ' ')) edges.add(term.slice(11));
  const times = [...edges].sort();
  const candidates = times.slice(0, -1).map((start, index) => {
    const [hour, minute, second] = start.split(':').map(Number);
    const chart = calculateAtSecond(date, hour, minute, second, sect);
    chart.pillars.hour = null;
    chart.details.hour = null;
    chart.profile.elements = null;
    chart.profile.boneInputs = null;
    chart.profile.lifePalace = null;
    chart.profile.bodyPalace = null;
    chart.profile.previousTerm = null;
    chart.profile.nextTerm = null;
    return { ...chart, birthTimeWindow: { fromInclusive: start, toExclusive: times[index + 1] } };
  });
  if (candidates.length === 1) return { status: 'ok', ...metadata, ...candidates[0] };
  const changedPillars = [...new Set(candidates.slice(1).flatMap(item => differentPillars(candidates[0], item)))];
  return { status: 'ambiguous_birth_time', ...metadata, changedPillars, candidates };
}

// Called after the public entry point has validated the shape of the input.
export function calculateTrialChart(input, ruleVersion, luckOptions) {
  const sect = trialRules.get(ruleVersion);
  if (!sect) return { status: 'rules_not_configured' };
  const { date, time, timeZone, longitude } = input;
  const unsupported = [];
  if (date.year < 1992 || date.year > 2099) unsupported.push('year_outside_trial_range');
  if (time.kind === 'unknown' && longitude !== undefined) unsupported.push('solar_time_requires_known_clock');
  if (time.kind === 'range') unsupported.push('exact_time_required');
  if (timeZone !== 'Asia/Shanghai') unsupported.push('beijing_time_required');
  if (unsupported.length) return { status: 'unsupported_trial_input', reasons: unsupported };

  let solarDate = date;
  if (date.calendar === 'lunar') {
    const lunarMonth = date.leapMonth ? -date.month : date.month;
    const month = calendar.LunarYear.fromYear(date.year).getMonth(lunarMonth);
    if (!month || date.day > month.getDayCount()) {
      return { status: 'invalid_input', issues: [{ field: 'date', code: 'invalid_lunar_day_or_month' }] };
    }
    const solar = calendar.Lunar.fromYmd(date.year, lunarMonth, date.day).getSolar();
    solarDate = { year: solar.getYear(), month: solar.getMonth(), day: solar.getDay() };
  }

  const [hour, minute, second] = time.value?.split(':').map(Number) ?? [];
  const at = value => calculateAtSecond(solarDate, hour, minute, value, sect, luckOptions, longitude);
  const metadata = {
    ruleVersion,
    trial: true,
    solarDate: { year: solarDate.year, month: solarDate.month, day: solarDate.day },
    timePrecision: time.kind === 'unknown' ? 'unknown' : second === undefined ? 'minute' : 'second',
    settings: {
      clock: 'Asia/Shanghai',
      trueSolarTime: longitude !== undefined,
      ...(longitude === undefined ? {} : { longitude, solarTimeModel: 'noaa-fractional-year-v1' }),
      yearBoundary: 'lichun_instant',
      monthBoundary: 'jie_instant',
      dayBoundary: sect === 1 ? '23:00' : '00:00',
      lateZiHourStem: 'next_day_stem',
      calendarProvider: 'lunar-javascript@1.7.7',
    },
  };
  if (time.kind === 'unknown') return calculateUnknownTime(solarDate, sect, metadata);
  if (second !== undefined) return { status: 'ok', ...metadata, ...at(second) };

  const first = at(0);
  const last = at(59);
  const changedPillars = differentPillars(first, last);
  const clockAt = value => time.value + ':' + String(value).padStart(2, '0');
  if (!changedPillars.length) {
    return { status: 'ok', ...metadata, ...summarizeInterval(first, last, clockAt(0), clockAt(59)) };
  }

  if (longitude !== undefined) {
    const candidates = [];
    let start = 0;
    let initial = first;
    let previous = first;
    for (let value = 1; value < 60; value++) {
      const current = value === 59 ? last : at(value);
      if (differentPillars(initial, current).length) {
        candidates.push(summarizeInterval(initial, previous, clockAt(start), clockAt(value - 1)));
        initial = current;
        start = value;
      }
      previous = current;
    }
    candidates.push(summarizeInterval(initial, previous, clockAt(start), clockAt(59)));
    const differences = [...new Set(candidates.slice(1).flatMap(item => differentPillars(candidates[0], item)))];
    return { status: 'ambiguous_birth_time', ...metadata, changedPillars: differences, candidates };
  }

  // The current fixed-clock profile can only have one Jie inside a minute.
  // Hour and day boundaries occur at second zero.
  let lower = 0;
  let upper = 59;
  while (upper - lower > 1) {
    const mid = Math.floor((lower + upper) / 2);
    if (differentPillars(first, at(mid)).length) upper = mid;
    else lower = mid;
  }
  return {
    status: 'ambiguous_birth_time',
    ...metadata,
    changedPillars,
    candidates: [
      summarizeInterval(first, at(lower), clockAt(0), clockAt(lower)),
      summarizeInterval(at(upper), last, clockAt(upper), clockAt(59)),
    ],
  };
}
