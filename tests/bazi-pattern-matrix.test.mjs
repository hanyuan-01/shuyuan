import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolvePattern } from '../packages/bazi/pattern.mjs';
import { BRANCHES, STEMS } from '../packages/bazi/stem-branch.mjs';
import { judgePatternRank } from '../packages/bazi/pattern-rank.mjs';
import { buildChartChain } from '../packages/bazi/chart-chain.mjs';

function monthStemForYear甲(branch) {
  // 五虎遁：甲年丙寅起月，逐月顺推。
  const branchOffset = (BRANCHES.indexOf(branch) - BRANCHES.indexOf('寅') + 12) % 12;
  return STEMS[(STEMS.indexOf('丙') + branchOffset) % STEMS.length];
}

function hourStemForDay(dayStem, branch) {
  // 五鼠遁：甲己日起甲子，乙庚日起丙子……
  const dayStart = (STEMS.indexOf(dayStem) % 5) * 2;
  return STEMS[(dayStart + BRANCHES.indexOf(branch)) % STEMS.length];
}

test('月令取格矩阵覆盖十日干乘十二月支，未定不得伪装成无格', () => {
  const seen = new Set();
  const unresolved = [];

  for (const dayStem of STEMS) {
    for (const monthBranch of BRANCHES) {
      const monthKey = `${dayStem}${monthBranch}`;
      const dayBranch = BRANCHES[STEMS.indexOf(dayStem) % 2];
      const pillars = {
        year: { stem: '甲', branch: '子' },
        month: { stem: monthStemForYear甲(monthBranch), branch: monthBranch },
        day: { stem: dayStem, branch: dayBranch },
        hour: { stem: hourStemForDay(dayStem, '寅'), branch: '寅' },
      };

      const result = resolvePattern(pillars);
      seen.add(monthKey);
      assert.ok(result.basePattern, `${monthKey}: 必须保留月令本格事实`);
      assert.ok(['resolved', 'undetermined'].includes(result.status), `${monthKey}: 非法取格状态`);
      assert.ok(['formed', 'unformed', 'undetermined'].includes(result.patternStatus?.status),
        `${monthKey}: 必须返回明确的成败状态`);

      const rank = judgePatternRank(result.pattern, result.facts, {
        formationStatus: result.patternStatus.status,
      });
      assert.ok([null, 'highest', 'second', 'low'].includes(rank.level),
        `${monthKey}: level 只能存等级值或 null，未定状态不能伪装成一个等级`);
      if (rank.status === 'undetermined') {
        assert.equal(rank.level, null, `${monthKey}: 未定须由 status 表达，等级字段留空`);
      }
      if (result.patternStatus.status !== 'formed') {
        assert.equal(rank.status, 'undetermined', `${monthKey}: 未成或待定不得评出高低`);
        assert.equal(rank.level, null, `${monthKey}: 未成或待定不得留下等级`);
      }

      if (result.status === 'undetermined') {
        assert.ok(result.patternStatus.status === 'undetermined',
          `${monthKey}: 取格未定时不能被下游伪装成成格/格败`);
        unresolved.push(monthKey);
      }

      if (result.patternExistence?.status === 'known_without_named_pattern'
          && result.patternCandidate?.status === 'candidate') {
        const chain = buildChartChain(pillars);
        const formation = chain.steps.find(step => step.step === '成败救应');
        assert.equal(formation.result.formation.status, 'undetermined',
          `${monthKey}: 未选定的杂气取用候选不得在整条分析链中升级成格或格败`);
      }
    }
  }

  assert.equal(seen.size, 120);
  // These cases have no usable month-main ten-god and no proved mixed-month
  // route. They must remain explicitly undetermined instead of inventing a格名.
  for (const key of ['戊戌', '己丑']) assert.ok(unresolved.includes(key), `${key} must remain undecided`);
});
