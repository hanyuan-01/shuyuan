import { pillarAt, pillarPosition } from './sexagenary.mjs';

const methods = new Map([
  ['double-hour-v1', 1],
  ['minute-v1', 2],
  ['second-v1', 2],
]);

const cycleCount = 10;
const secondsPerDay = 86_400;

// Treat Beijing wall times as a fixed UTC+8 axis. The supported trial years
// exclude historical DST. UTC timestamps here are only for arithmetic.
const wallTimeMs = solar => Date.parse(solar.toYmdHms().replace(' ', 'T') + 'Z');

function secondPrecisionStart(lunar, forward) {
  const birth = lunar.getSolar();
  const term = forward ? lunar.getNextJie() : lunar.getPrevJie();
  const termSolar = term.getSolar();
  const deltaMs = forward
    ? wallTimeMs(termSolar) - wallTimeMs(birth)
    : wallTimeMs(birth) - wallTimeMs(termSolar);
  const elapsedSeconds = deltaMs / 1000;
  if (!Number.isInteger(elapsedSeconds) || elapsedSeconds < 0) {
    throw new Error('Invalid birth-to-term interval');
  }

  // Three elapsed days represent 360 symbolic days, so one second maps to 120.
  let remaining = elapsedSeconds * 120;
  const startAfterBirth = {};
  for (const [unit, size] of [
    ['years', 360 * secondsPerDay],
    ['months', 30 * secondsPerDay],
    ['days', secondsPerDay],
    ['hours', 3600],
    ['minutes', 60],
    ['seconds', 1],
  ]) {
    startAfterBirth[unit] = Math.floor(remaining / size);
    remaining %= size;
  }

  const { years, months, days, hours, minutes, seconds } = startAfterBirth;
  const date = birth.nextYear(years).nextMonth(months).next(days);
  const start = new Date(wallTimeMs(date) + (hours * 3600 + minutes * 60 + seconds) * 1000);
  return {
    startAfterBirth,
    startAtBeijing: start.toISOString().slice(0, 19).replace('T', ' '),
    term: { name: term.getName(), atBeijing: termSolar.toYmdHms(), elapsedSeconds },
  };
}

export function calculateTrialLuck(chart, monthPillar, options, hourPillar) {
  const method = methods.get(options?.method);
  const sex = options?.sex;
  if (!method || (sex !== 'male' && sex !== 'female')) {
    return { status: 'invalid_luck_options' };
  }

  const yun = chart.getYun(sex === 'male' ? 1 : 0, method);
  const forward = yun.isForward();
  const start = options.method === 'second-v1'
    ? secondPrecisionStart(chart.getLunar(), forward)
    : {
      startAfterBirth: {
        years: yun.getStartYear(),
        months: yun.getStartMonth(),
        days: yun.getStartDay(),
        hours: yun.getStartHour(),
      },
      startAtBeijing: yun.getStartSolar().toYmdHms(),
    };

  const monthPosition = pillarPosition(monthPillar.stem, monthPillar.branch);
  const firstYear = Number(start.startAtBeijing.slice(0, 4));
  const birthYear = chart.getLunar().getSolar().getYear();
  const hourPosition = pillarPosition(hourPillar.stem, hourPillar.branch);
  const smallLuckForYear = year => pillarAt(hourPosition + (forward ? 1 : -1) * (year - birthYear + 1));
  const preLuck = Array.from({ length: firstYear - birthYear }, (_, offset) => ({
    year: birthYear + offset,
    pillar: smallLuckForYear(birthYear + offset),
  }));
  const cycles = Array.from({ length: cycleCount }, (_, offset) => {
    const index = offset + 1;
    const startYear = firstYear + offset * 10;
    return {
      index,
      pillar: pillarAt(monthPosition + (forward ? index : -index)),
      startYear,
      endYear: startYear + 9,
      startNominalAge: startYear - birthYear + 1,
      smallLuck: Array.from({ length: 10 }, (_, offset) => smallLuckForYear(startYear + offset)),
    };
  });

  return {
    status: 'ok',
    method: options.method,
    direction: forward ? 'forward' : 'backward',
    ...start,
    preLuck,
    cycles,
  };
}
