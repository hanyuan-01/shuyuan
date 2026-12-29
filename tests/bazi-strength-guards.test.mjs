// 「缺一项就拒绝给结论」的三类守卫测试。
// 事由：judgeStrength 原先在缺月柱时直接读 pillars.month.branch，
// 抛 TypeError（Cannot read properties of undefined），冒到调用方；
// 而旺衰的第一个权重项恰是「得令」，缺月支若照算，只能把缺失当成失令，
// 等于凭空造出一个「偏弱/偏强」的结论。故改为：缺什么就报什么，不给结论。
import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeStrength } from '../packages/bazi/strength.mjs';
import { hiddenStems } from '../packages/bazi/stem-branch.mjs';

const SAMPLE = {
  year: { stem: '癸', branch: '酉' },
  month: { stem: '乙', branch: '卯' },
  day: { stem: '壬', branch: '辰' },
  hour: { stem: '乙', branch: '巳' },
};

test('缺月柱时旺衰不抛异常，返回 undetermined 并说明缺的是月支', () => {
  const noMonth = { year: SAMPLE.year, day: SAMPLE.day, hour: SAMPLE.hour };
  const result = judgeStrength(noMonth, { branchHidden: hiddenStems });
  assert.equal(result.status, 'undetermined');
  assert.equal(result.missing, 'month_branch');
  assert.match(result.reason, /月柱地支缺失或非法/);
  assert.match(result.reason, /得令一项无从判断/);
  // 不得留下任何看似结论的字段。
  assert.equal(result.label, undefined);
  assert.equal(result.score, undefined);
});

test('月支不在十二支内时同样拒绝，不按失令处理', () => {
  const badMonth = { ...SAMPLE, month: { stem: '乙', branch: '卯卯' } };
  const result = judgeStrength(badMonth, { branchHidden: hiddenStems });
  assert.equal(result.status, 'undetermined');
  assert.equal(result.missing, 'month_branch');
});

test('缺日干时返回 undetermined，missing 为 day_stem', () => {
  const noDay = { year: SAMPLE.year, month: SAMPLE.month, hour: SAMPLE.hour };
  const result = judgeStrength(noDay, { branchHidden: hiddenStems });
  assert.equal(result.status, 'undetermined');
  assert.equal(result.missing, 'day_stem');
  assert.match(result.reason, /日干缺失或非法/);
});

test('未传藏干表时返回 undetermined，missing 为 hidden_table，不自行补默认表', () => {
  const result = judgeStrength(SAMPLE, {});
  assert.equal(result.status, 'undetermined');
  assert.equal(result.missing, 'hidden_table');
  assert.match(result.reason, /未提供藏干表/);
});

test('非月柱地支非法时报出具体柱位，且不继续算分', () => {
  const badHour = { ...SAMPLE, hour: { stem: '乙', branch: 'Z' } };
  const result = judgeStrength(badHour, { branchHidden: hiddenStems });
  assert.equal(result.status, 'undetermined');
  assert.equal(result.missing, 'invalid_branch');
  assert.deepEqual(result.invalidPillars, ['hour']);
  assert.match(result.reason, /柱位地支非法：时/);
});

test('四柱齐备且合法时仍照常给结论，守卫不误伤正常盘', () => {
  const result = judgeStrength(SAMPLE, { branchHidden: hiddenStems });
  assert.equal(result.status, 'weak');
  assert.equal(result.missing, undefined);
  assert.ok(typeof result.score === 'number');
  // 正常盘须带上「分值属程序设定」的限度声明，不能只给一个强弱标签。
  assert.match(result.limitation ?? '', /分值/);
  assert.match(result.limitation ?? '', /非古籍原定/);
});
