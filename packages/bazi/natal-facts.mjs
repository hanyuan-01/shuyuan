// Shared, interpretation-free facts for the second step of the chart chain.
// Callers validate the pillars and calculation basis before entering here.
import {
  DEFAULT_HIDDEN_RULE, STEM_ELEMENT, hiddenStems, tenGod,
} from './stem-branch.mjs';
import {
  DEFAULT_MONTH_COMMAND_RULE, MONTH_COMMAND_RULES, monthCommandTable, monthCommander,
} from './month-command.mjs';
import { listNatalRelations } from './relations-trial.mjs';

const COLUMNS = Object.freeze([
  ['year', '年柱'], ['month', '月柱'], ['day', '日柱'], ['hour', '时柱'],
]);

export function computeNatalFacts(pillars, options = {}) {
  const hiddenRule = options.hiddenRule ?? DEFAULT_HIDDEN_RULE;
  const monthCommandRule = options.monthCommandRule ?? DEFAULT_MONTH_COMMAND_RULE;
  const dayInMonth = options.dayInMonth ?? null;
  const dayStem = pillars.day.stem;
  const visible = [];
  const byPillar = {};
  for (const [key, label] of COLUMNS) {
    const pillar = pillars[key];
    if (!pillar) continue;
    visible.push({ key, position: label + '干', stem: pillar.stem,
      element: STEM_ELEMENT[pillar.stem], tenGod: key === 'day' ? '日主' : tenGod(dayStem, pillar.stem),
      exposed: key !== 'day' });
    byPillar[key] = hiddenStems(pillar.branch, hiddenRule).map(item => ({
      stem: item.stem, level: item.level, element: STEM_ELEMENT[item.stem],
      tenGod: tenGod(dayStem, item.stem), branch: pillar.branch, position: label + '支',
    }));
  }

  const monthMain = byPillar.month[0];
  const table = monthCommandTable(pillars.month.branch, monthCommandRule);
  const commander = dayInMonth === null
    ? { status: 'need_day_in_month', reason: '未给出交节后日数，只能列分日表，不能指认当日司令。' }
    : monthCommander(pillars.month.branch, dayInMonth, monthCommandRule);
  const alternatives = Object.keys(MONTH_COMMAND_RULES)
    .filter(rule => rule !== monthCommandRule)
    .map(rule => ({ rule, table: monthCommandTable(pillars.month.branch, rule),
      commander: dayInMonth === null ? null : monthCommander(pillars.month.branch, dayInMonth, rule) }));

  const observedColumns = Object.keys(byPillar);
  const complete = observedColumns.length === 4;
  const byVisibleStem = visible.map(item => {
    const matches = Object.entries(byPillar).flatMap(([key, hidden]) => hidden
      .filter(entry => entry.element === item.element)
      .map(entry => ({ key, position: entry.position, branch: entry.branch,
        stem: entry.stem, level: entry.level, exactStem: entry.stem === item.stem })));
    const exactRoots = matches.filter(match => match.exactStem);
    return {
      key: item.key, position: item.position, stem: item.stem, tenGod: item.tenGod,
      exactRoots, sameElementRoots: matches,
      observedExactRootCount: exactRoots.length,
      observedElementRootCount: matches.length,
      exactRootStatus: exactRoots.length ? 'present' : complete ? 'absent' : 'unknown',
      elementRootStatus: matches.length ? 'present' : complete ? 'absent' : 'unknown',
      evidenceComplete: complete,
    };
  });

  return {
    status: 'ok', dayStem, complete, observedColumns,
    month: {
      branch: pillars.month.branch,
      mainQi: { stem: monthMain.stem, tenGod: monthMain.tenGod, level: monthMain.level,
        hiddenRule },
      dayInMonth, commandRule: monthCommandRule, table, commander, alternatives,
      // A command-table stem need not occur in the selected hidden-stem table.
      // This is a source difference, not a reason to rewrite the month's main qi.
      commanderInHiddenTable: commander.status === 'ok'
        ? byPillar.month.some(item => item.stem === commander.commander.stem) : null,
    },
    visible,
    hidden: { rule: hiddenRule, byPillar },
    roots: { status: complete ? 'complete' : 'hour_unknown', byVisibleStem,
      dayMaster: byVisibleStem.find(item => item.key === 'day') },
    relations: listNatalRelations(pillars),
  };
}
