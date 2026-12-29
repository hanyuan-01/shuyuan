import test from 'node:test';
import assert from 'node:assert/strict';
import { computeNatalFacts } from '../packages/bazi/natal-facts.mjs';
import { buildChartChain } from '../packages/bazi/chart-chain.mjs';
import { chartFacts } from '../packages/bazi/pattern.mjs';
import { buildReport, reportToText } from '../packages/bazi/report.mjs';

const pillar = text => ({ stem: text[0], branch: text[1] });
const chart = (year, month, day, hour) => ({
  year: pillar(year), month: pillar(month), day: pillar(day),
  hour: hour ? pillar(hour) : null,
});

test('month main qi stays separate from the selected command day and both reach the chain', () => {
  const pillars = chart('甲申', '乙亥', '丁未', '己酉');
  const options = { dayInMonth: 2, monthCommandRule: 'sanming-narrative-v1' };
  const facts = computeNatalFacts(pillars, options);
  assert.deepEqual([facts.month.mainQi.stem, facts.month.mainQi.tenGod], ['壬', '正官']);
  assert.equal(facts.month.commander.commander.stem, '戊');
  assert.equal(facts.month.commanderInHiddenTable, false);
  assert.deepEqual(facts.visible.filter(item => item.exposed).map(item => item.tenGod),
    ['正印', '偏印', '食神']);
  assert.equal(facts.roots.dayMaster.exactRootStatus, 'present');
  assert.ok(facts.roots.dayMaster.exactRoots.some(item => item.position === '日柱支' && item.stem === '丁'));
  assert.ok(facts.relations.some(item => item.type === '天干五合' && item.characters === '甲己'));

  const chain = buildChartChain(pillars, options);
  assert.equal(chain.status, 'ok');
  assert.deepEqual(chain.natalFacts.month, facts.month);
  assert.deepEqual(chain.steps.find(step => step.step === '月令司令').mainQi, facts.month.mainQi);
  assert.deepEqual(chain.steps.find(step => step.step === '藏干').roots, facts.roots);
  assert.deepEqual(chartFacts(pillars).relations, facts.relations);
  const report = buildReport(pillars, options);
  assert.deepEqual(report.natalFacts.month, facts.month);
  assert.match(reportToText(report), /月令本气：壬（正官）；当日司令：戊/);
});

test('switching the hidden-stem table changes actual root evidence without rewriting the month command', () => {
  const pillars = chart('壬申', '戊辰', '甲午', '丁卯');
  const common = computeNatalFacts(pillars, { hiddenRule: 'tongxing-v1', dayInMonth: 2 });
  const sanming = computeNatalFacts(pillars, { hiddenRule: 'sanming-sishi-v1', dayInMonth: 2 });
  assert.deepEqual(common.hidden.byPillar.month.map(item => item.stem), ['戊', '乙', '癸']);
  assert.deepEqual(sanming.hidden.byPillar.month.map(item => item.stem), ['戊', '乙', '壬']);
  const commonRoot = common.roots.byVisibleStem.find(item => item.key === 'year');
  const sanmingRoot = sanming.roots.byVisibleStem.find(item => item.key === 'year');
  assert.equal(commonRoot.observedExactRootCount, 1);
  assert.equal(sanmingRoot.observedExactRootCount, 2);
  assert.equal(common.month.commander.commander.stem, sanming.month.commander.commander.stem);
});

test('unknown hour does not turn an unobserved root into confirmed absence', () => {
  const facts = computeNatalFacts(chart('庚子', '乙亥', '甲寅'), {});
  const yearStem = facts.roots.byVisibleStem.find(item => item.key === 'year');
  assert.equal(facts.complete, false);
  assert.equal(facts.roots.status, 'hour_unknown');
  assert.equal(yearStem.observedExactRootCount, 0);
  assert.equal(yearStem.exactRootStatus, 'unknown');
  assert.equal(facts.month.commander.status, 'need_day_in_month');
});
