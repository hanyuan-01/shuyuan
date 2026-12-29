import { BRANCHES, STEM_ELEMENT, hiddenStems, tenGod } from './stem-branch.mjs';

/**
 * 月令司令（人元用事）。
 *
 * 依据《三命通会》卷二〈论人元司事〉：「支中所藏者主命，谓之人元，名为司事之神，
 * 以命术言之，为月令用神」。该篇同时收录两套分日，且两套并不一致，此处并列登记，
 * 不做合并、不做折中：
 *
 * 甲：篇中叙述体（「正月建寅，寅中有艮土用事五日，丙火长生五日，甲木二十日」）
 * 乙：篇末表列体（「正月寅 已土七日 丙火五日 甲木十八日」）
 *
 * 两套的共同点是四库月（辰未戌丑）均以本气土司事最长、墓库之神居中、余气最少；
 * 差别在于土用几日、以及卯酉子午是否另立中气。取值不同会直接改变「司令之神」，
 * 因此调用方必须显式给出 ruleSet，结果里也原样带出所用口径。
 */

// 甲：叙述体。数组顺序即司事先后（先司事者在前）。
const NARRATIVE = Object.freeze({
  寅: [{ stem: '戊', days: 5, note: '艮土用事' }, { stem: '丙', days: 5, note: '丙火长生' }, { stem: '甲', days: 20 }],
  卯: [{ stem: '甲', days: 7 }, { stem: '乙', days: 23 }],
  辰: [{ stem: '乙', days: 7 }, { stem: '壬', days: 5, note: '壬水墓库' }, { stem: '戊', days: 18 }],
  巳: [{ stem: '戊', days: 7 }, { stem: '庚', days: 5, note: '庚金长生' }, { stem: '丙', days: 18 }],
  午: [{ stem: '丙', days: 7 }, { stem: '丁', days: 23 }],
  未: [{ stem: '丁', days: 7 }, { stem: '甲', days: 5, note: '甲木墓库' }, { stem: '己', days: 18 }],
  申: [{ stem: '戊', days: 5, note: '坤土用事' }, { stem: '壬', days: 5, note: '壬水长生' }, { stem: '庚', days: 20 }],
  酉: [{ stem: '庚', days: 7 }, { stem: '辛', days: 23 }],
  戌: [{ stem: '辛', days: 7 }, { stem: '丙', days: 5, note: '丙火墓库' }, { stem: '戊', days: 18 }],
  亥: [{ stem: '戊', days: 5 }, { stem: '甲', days: 5, note: '甲木长生' }, { stem: '壬', days: 20 }],
  子: [{ stem: '壬', days: 7 }, { stem: '癸', days: 23 }],
  丑: [{ stem: '癸', days: 7 }, { stem: '庚', days: 5, note: '庚金墓库' }, { stem: '己', days: 18 }],
});

// 乙：篇末表列体。与甲在土日数与卯酉子午中气上不同。
const TABULATED = Object.freeze({
  寅: [{ stem: '己', days: 7 }, { stem: '丙', days: 5 }, { stem: '甲', days: 18 }],
  卯: [{ stem: '乙', days: 18 }, { stem: '甲', days: 9 }, { stem: '癸', days: 3 }],
  辰: [{ stem: '戊', days: 18 }, { stem: '乙', days: 9 }, { stem: '癸', days: 3 }],
  巳: [{ stem: '丙', days: 18 }, { stem: '戊', days: 7 }, { stem: '庚', days: 5 }],
  午: [{ stem: '丁', days: 18 }, { stem: '丙', days: 9 }, { stem: '乙', days: 3 }],
  未: [{ stem: '己', days: 18 }, { stem: '乙', days: 5 }, { stem: '丁', days: 7 }],
  申: [{ stem: '庚', days: 17 }, { stem: '己', days: 7 }, { stem: '戊', days: 3 }, { stem: '壬', days: 3 }],
  酉: [{ stem: '辛', days: 20 }, { stem: '庚', days: 7 }, { stem: '丁', days: 5 }],
  戌: [{ stem: '戊', days: 18 }, { stem: '辛', days: 7 }, { stem: '丁', days: 5 }],
  亥: [{ stem: '壬', days: 18 }, { stem: '甲', days: 5 }, { stem: '戊', days: 7 }],
  子: [{ stem: '癸', days: 18 }, { stem: '壬', days: 5 }, { stem: '辛', days: 3 }],
  丑: [{ stem: '己', days: 18 }, { stem: '癸', days: 7 }, { stem: '辛', days: 5 }],
});

export const MONTH_COMMAND_RULES = Object.freeze({
  'sanming-narrative-v1': NARRATIVE,
  'sanming-tabulated-v1': TABULATED,
});

export const DEFAULT_MONTH_COMMAND_RULE = 'sanming-narrative-v1';

const commandSource = Object.freeze({
  book: '三命通会',
  chapter: '卷二〈论人元司事〉',
  edition: '《四库全书》本电子录文',
  url: 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷02',
});

/**
 * 月令各藏干的司事日数与累计起止。
 * 返回 null 表示月支不合法或口径不存在——不猜默认值。
 */
export function monthCommandTable(monthBranch, ruleSet = DEFAULT_MONTH_COMMAND_RULE) {
  const table = MONTH_COMMAND_RULES[ruleSet];
  if (!table) return null;
  const rows = table[monthBranch];
  if (!rows) return null;
  let cumulative = 0;
  const entries = rows.map(row => {
    const from = cumulative + 1;
    cumulative += row.days;
    return {
      stem: row.stem,
      element: STEM_ELEMENT[row.stem],
      days: row.days,
      fromDay: from,
      throughDay: cumulative,
      ...(row.note ? { note: row.note } : {}),
    };
  });
  return { monthBranch, ruleSet, totalDays: cumulative, entries, source: commandSource };
}

/**
 * 按「交节后第几日」定位司令之神。
 *
 * dayInMonth 为 1 起算的整日数：交节当日为第 1 日。
 * 原文以日数分段，不含时刻细分，因此这里也不拆分时辰，超出总日数时明确报错。
 */
export function monthCommander(monthBranch, dayInMonth, ruleSet = DEFAULT_MONTH_COMMAND_RULE) {
  const table = monthCommandTable(monthBranch, ruleSet);
  if (!table) return { status: 'unknown_month_command_rule', monthBranch, ruleSet };
  if (!Number.isInteger(dayInMonth) || dayInMonth < 1) {
    return { status: 'invalid_day_in_month', monthBranch, ruleSet, dayInMonth };
  }
  if (dayInMonth > table.totalDays) {
    return {
      status: 'day_outside_month_command', monthBranch, ruleSet,
      dayInMonth, totalDays: table.totalDays,
    };
  }
  const index = table.entries.findIndex(entry => dayInMonth >= entry.fromDay && dayInMonth <= entry.throughDay);
  const commander = table.entries[index];
  return {
    status: 'ok',
    monthBranch,
    ruleSet,
    dayInMonth,
    commander,
    phase: index === 0 ? '初气' : index === table.entries.length - 1 ? '末气' : '中气',
    entries: table.entries,
    source: table.source,
  };
}

/**
 * 月令藏干按司事口径重新排列，并附十神。
 * 与 stem-branch 的通行藏干表分开返回，供格局模块对照两套口径。
 */
export function monthHiddenByCommand(monthBranch, dayStem, ruleSet = DEFAULT_MONTH_COMMAND_RULE) {
  const table = monthCommandTable(monthBranch, ruleSet);
  if (!table) return null;
  return table.entries.map(entry => ({
    ...entry,
    tenGod: tenGod(dayStem, entry.stem),
  }));
}

/** 对照：同一月支在两套司事口径下的差异。 */
export function compareMonthCommand(monthBranch) {
  const narrative = monthCommandTable(monthBranch, 'sanming-narrative-v1');
  const tabulated = monthCommandTable(monthBranch, 'sanming-tabulated-v1');
  if (!narrative || !tabulated) return null;
  const signature = table => table.entries.map(entry => entry.stem + entry.days).join('/');
  return {
    monthBranch,
    narrative: signature(narrative),
    tabulated: signature(tabulated),
    differs: signature(narrative) !== signature(tabulated),
    note: '同一篇内两套分日并存，本系统并列保留，不判定何者为准。',
  };
}

/**
 * 由交节时刻推算「交节后第几日」。
 * 按北京时间日历日期计数，交节当日为第 1 日；不按经过的 24 小时数计，也不引入时辰加权。
 * 输入可为 Date 或带时区的时间字符串；无时区字符串沿用 JavaScript 解析规则，调用方应优先传明确时区。
 */
export function daysSinceTerm(termAt, birthAt) {
  const term = termAt instanceof Date ? termAt : new Date(termAt);
  const birth = birthAt instanceof Date ? birthAt : new Date(birthAt);
  if (Number.isNaN(term.getTime()) || Number.isNaN(birth.getTime())) return null;
  const elapsed = birth.getTime() - term.getTime();
  if (elapsed < 0) return { status: 'before_term', elapsedMs: elapsed };
  const beijingOffsetMs = 8 * 60 * 60 * 1000;
  const termCivilDay = Math.floor((term.getTime() + beijingOffsetMs) / 86400000);
  const birthCivilDay = Math.floor((birth.getTime() + beijingOffsetMs) / 86400000);
  const days = birthCivilDay - termCivilDay + 1;
  return { status: 'ok', dayInMonth: days, elapsedMs: elapsed };
}

/** 月支是否四库（辰戌丑未）。杂气格判定入口。 */
export const isStoreBranch = branch => ['辰', '戌', '丑', '未'].includes(branch);

/** 月支是否四生（寅申巳亥）。 */
export const isGrowthBranch = branch => ['寅', '申', '巳', '亥'].includes(branch);

/** 月支是否四正（子午卯酉）。禄刃格判定入口。 */
export const isCardinalBranch = branch => ['子', '午', '卯', '酉'].includes(branch);

/** 日干在本月支的禄位，用于建禄格判定。 */
export const LU_BRANCH = Object.freeze({
  甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
});

/** 阳刃位：阳干禄前一位。依据《渊海子平》〈论阳刃〉「以禄前一位是也；如甲禄在寅，卯为阳刃」。 */
export const YANG_REN_BRANCH = Object.freeze({
  甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子',
});

export const isLuMonth = (dayStem, monthBranch) => LU_BRANCH[dayStem] === monthBranch;
export const isYangRenMonth = (dayStem, monthBranch) => YANG_REN_BRANCH[dayStem] === monthBranch;

/**
 * 日刃：刃不在月而在日支。
 * 依据《渊海子平》〈论日刃〉：「日刃有戊午、丙午、壬子也，与阳刃同法；
 * 不喜刑冲破害，不喜会合、兼受七杀，要行官乡，便为贵命。」
 * 注意：仅三格，且《子平真诠》全书无「日刃」一目，故此事实只作跨书对照用，
 * 不得据以改《子平真诠》取格。
 */
export const DAY_REN_PILLAR = Object.freeze({
  戊: '午', 丙: '午', 壬: '子',
});

export const isDayRen = (dayStem, dayBranch) => DAY_REN_PILLAR[dayStem] === dayBranch;

/** 校验：藏干表与司事表所用干支是否同属该支，防止两表错配。 */
export function auditCommandAgainstHidden(monthBranch, ruleSet = DEFAULT_MONTH_COMMAND_RULE) {
  const table = monthCommandTable(monthBranch, ruleSet);
  const hidden = hiddenStems(monthBranch);
  if (!table || !hidden) return null;
  const commanded = new Set(table.entries.map(entry => entry.stem));
  const hiddenSet = new Set(hidden.map(item => item.stem));
  return {
    monthBranch,
    ruleSet,
    commanded: [...commanded],
    hidden: [...hiddenSet],
    onlyInCommand: [...commanded].filter(stem => !hiddenSet.has(stem)),
    onlyInHidden: [...hiddenSet].filter(stem => !commanded.has(stem)),
  };
}
