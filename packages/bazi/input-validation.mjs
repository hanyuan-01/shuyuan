// The entry gate for manually supplied four pillars. Calendar conversion has
// its own birth-input gate in index.mjs; a bare pillar set cannot prove which
// birth instant or day-boundary convention produced it.
import { pillarPosition } from './sexagenary.mjs';
import { hiddenStems, DEFAULT_HIDDEN_RULE, STEMS, BRANCHES } from './stem-branch.mjs';
import { monthCommandTable, monthCommander, DEFAULT_MONTH_COMMAND_RULE } from './month-command.mjs';

const COLUMNS = Object.freeze([
  ['year', '年柱'], ['month', '月柱'], ['day', '日柱'], ['hour', '时柱'],
]);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const specified = (value, key) => Object.hasOwn(value, key) && value[key] !== undefined;
// Unit tests for individual rule branches contain deliberately impossible
// stem-branch pairs. A symbol cannot arrive from JSON or the personal UI.
// Such fixtures remain marked as synthetic and never count as a real chart.
export const SYNTHETIC_PILLAR_FIXTURE = Symbol('synthetic-pillar-fixture');

/**
 * Check the chart before any ten-god, pattern, strength or report calculation.
 * An unknown hour is legitimate but explicitly marked as a three-pillar input.
 * Every supplied pillar must belong to the sixty-pillar cycle, not merely
 * contain a known stem and a known branch independently.
 */
export function validatePatternInput(pillars, options = {}) {
  const issues = [];
  if (!record(pillars)) {
    return {
      status: 'invalid_input',
      reason: '四柱输入必须是包含年、月、日柱的对象。',
      issues: [{ field: 'pillars', code: 'expected_object', message: '四柱输入必须是包含年、月、日柱的对象。' }],
    };
  }
  const syntheticFixture = record(options) && (options[SYNTHETIC_PILLAR_FIXTURE] === true
    || (record(options.patternOptions) && options.patternOptions[SYNTHETIC_PILLAR_FIXTURE] === true));
  for (const [key, label] of COLUMNS) {
    const pillar = pillars[key];
    if (key === 'hour' && (pillar === undefined || pillar === null)) continue;
    if (!record(pillar) || typeof pillar.stem !== 'string' || typeof pillar.branch !== 'string') {
      issues.push({ field: `pillars.${key}`, code: 'missing_or_incomplete_pillar',
        message: `缺少或无效的${label}；须同时提供有效天干和地支。` });
      continue;
    }
    if (!STEMS.includes(pillar.stem) || !BRANCHES.includes(pillar.branch)
      || (!syntheticFixture && pillarPosition(pillar.stem, pillar.branch) === null)) {
      issues.push({ field: `pillars.${key}`, code: 'invalid_sexagenary_pillar',
        message: `${label}${pillar.stem}${pillar.branch}不属于六十甲子，不能参与排盘判断。` });
    }
  }
  if (options !== undefined && !record(options)) {
    issues.push({ field: 'options', code: 'expected_object', message: '计算口径必须作为对象传入。' });
  }
  const inputOptions = record(options) ? options : {};
  const nested = inputOptions.patternOptions;
  if (nested !== undefined && !record(nested)) {
    issues.push({ field: 'patternOptions', code: 'expected_object',
      message: '格局计算口径必须作为对象传入。' });
  }
  const patternOptions = { ...(record(nested) ? nested : {}) };
  if (syntheticFixture) patternOptions[SYNTHETIC_PILLAR_FIXTURE] = true;
  for (const key of ['hiddenRule', 'monthCommandRule', 'dayInMonth']) {
    if (!specified(inputOptions, key)) continue;
    if (specified(patternOptions, key) && patternOptions[key] !== inputOptions[key]) {
      issues.push({ field: key, code: 'conflicting_calculation_basis',
        message: `${key}在顶层和格局口径中取值不同；请明确只用一种口径。` });
    } else {
      patternOptions[key] = inputOptions[key];
    }
  }
  const hiddenRule = specified(patternOptions, 'hiddenRule')
    ? patternOptions.hiddenRule : DEFAULT_HIDDEN_RULE;
  const monthCommandRule = specified(patternOptions, 'monthCommandRule')
    ? patternOptions.monthCommandRule : DEFAULT_MONTH_COMMAND_RULE;
  if (typeof hiddenRule !== 'string' || !hiddenStems('子', hiddenRule)) {
    issues.push({ field: 'hiddenRule', code: 'unknown_hidden_rule',
      message: `未知藏干表口径「${hiddenRule}」。` });
  }
  if (typeof monthCommandRule !== 'string' || !monthCommandTable('子', monthCommandRule)) {
    issues.push({ field: 'monthCommandRule', code: 'unknown_month_command_rule',
      message: `未知月令司令口径「${monthCommandRule}」。` });
  }
  const dayInMonth = patternOptions.dayInMonth;
  if (dayInMonth !== undefined && dayInMonth !== null
      && (syntheticFixture || pillarPosition(pillars.month?.stem, pillars.month?.branch) !== null)
      && monthCommandTable('子', monthCommandRule)) {
    const result = monthCommander(pillars.month.branch, dayInMonth, monthCommandRule);
    if (result.status !== 'ok') {
      issues.push({ field: 'dayInMonth', code: 'invalid_day_in_month',
        message: `交节后日数「${dayInMonth}」无效或超出${pillars.month.branch}月司令分日范围。` });
    }
  } else if (dayInMonth !== undefined && dayInMonth !== null
      && (!Number.isInteger(dayInMonth) || dayInMonth < 1)) {
    issues.push({ field: 'dayInMonth', code: 'invalid_day_in_month',
      message: `交节后日数「${dayInMonth}」必须是从 1 开始的整数。` });
  }
  if (issues.length) return {
    status: 'invalid_input',
    reason: issues.map(issue => issue.message).join('；'),
    issues,
  };
  return {
    status: 'ok',
    patternOptions: { ...patternOptions, hiddenRule, monthCommandRule },
    basis: {
      inputKind: 'manual_pillars',
      syntheticFixture: Boolean(syntheticFixture),
      pillarCompleteness: pillars.hour ? 'four_pillars' : 'hour_unknown',
      calendarConversionVerified: false,
      hiddenRule,
      monthCommandRule,
      dayInMonth: dayInMonth ?? null,
      note: '手工四柱只能校验干支合法性与已声明计算口径；未附出生时刻、地点和节气证据，不能反证四柱历法换算或时柱归属。',
    },
    issues: [],
  };
}
