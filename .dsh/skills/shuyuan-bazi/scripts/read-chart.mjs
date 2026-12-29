import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../../../', import.meta.url);
const bridge = fileURLToPath(new URL('apps/personal/bridge.mjs', root));
const midpoint = { chou: '02:00', yin: '04:00', mao: '06:00', chen: '08:00', si: '10:00',
  wu: '12:00', wei: '14:00', shen: '16:00', you: '18:00', xu: '20:00', hai: '22:00' };

function invoke(request) {
  const result = spawnSync(process.execPath, [bridge], {
    cwd: fileURLToPath(root), input: JSON.stringify(request), encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`枢元入口执行失败，退出码 ${result.status}。`);
  const response = JSON.parse(result.stdout);
  if (!response.ok) throw new Error(response.error);
  return response.value;
}

async function run(input) {
  const { calendar, date, leapMonth, hourBranch, sex, year, timeUnknown = false, longitude } = input;
  if (!['gregorian', 'lunar'].includes(calendar)) throw new Error('需要明确公历或农历。');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('出生日期需用 YYYY-MM-DD。');
  if (!['male', 'female'].includes(sex)) throw new Error('需要用于传统排盘的大运性别口径。');
  if (!Number.isInteger(year) || year < 1900 || year > 2200) throw new Error('请提供 1900–2200 年间的整数流年。');
  if (leapMonth !== undefined && typeof leapMonth !== 'boolean') throw new Error('leapMonth 应为布尔值。');
  if (typeof timeUnknown !== 'boolean') throw new Error('timeUnknown 应为布尔值。');
  if ([input.time !== undefined, hourBranch !== undefined, timeUnknown].filter(Boolean).length !== 1) {
    throw new Error('请在准确钟点、时辰、时间未知中选一种。');
  }
  if (hourBranch === 'zi') throw new Error('请提供早子或晚子对应的钟点，枢元默认使用 23 点换日。');
  if (hourBranch !== undefined && !Object.hasOwn(midpoint, hourBranch)) throw new Error('时辰编码无效。');
  const time = input.time ?? midpoint[hourBranch];
  if (hourBranch && longitude != null) throw new Error('需要按经度校正时，请提供出生钟点。');
  const chart = invoke({ action: 'calculate', draft: {
    calendar, date, leapMonth, time, timeUnknown, sex, longitude, rule: 'beijing-trial-23-v1',
  } });
  if (chart.status !== 'ok') throw new Error('出生时间存在跨界歧义，请补充时刻。');
  const cycles = (chart.luck?.cycles ?? []).map(({ index, pillar, startYear, endYear }) => ({ index, pillar, startYear, endYear }));
  const birthAt = ['minute', 'second'].includes(chart.timePrecision) ? chart.monthCommandDay?.birthAt : null;
  const through = chart.birthTimeWindow?.throughInclusive;
  const { report } = invoke({ action: 'userReport', pillars: chart.pillars, dayInMonth: chart.dayInMonth,
    sex, cycles, ruleVersion: chart.ruleVersion, birthAt, flowYear: year,
    birthAtThrough: birthAt && through ? `${birthAt.slice(0, 11)}${through}+08:00` : null,
  });
  const { buildUserReportInput } = await import(new URL('services/api/user-report-reading.mjs', root));
  const reading = buildUserReportInput(report);
  if (!reading) throw new Error('枢元未生成可供解读的报告。');
  return { ok: true,
    chart: { solarDate: chart.solarDate, pillars: chart.pillars, ruleVersion: chart.ruleVersion,
      timeBasis: timeUnknown ? 'unknown' : hourBranch ? 'hour_midpoint' : 'clock_time',
      timeUsed: time, timePrecision: chart.timePrecision, luckStatus: chart.luck?.status,
      focusYear: report.focusYear, yearPillar: report.yearPillar, luckPillar: report.luckPillar, luckPeriod: report.luckPeriod },
    reading,
  };
}

try {
  const request = JSON.parse(readFileSync(0, 'utf8').replace(/^\uFEFF/u, ''));
  process.stdout.write(JSON.stringify(await run(request)) + '\n');
} catch (error) {
  process.stdout.write(JSON.stringify({ ok: false, error: error.message }) + '\n');
  process.exitCode = 1;
}
