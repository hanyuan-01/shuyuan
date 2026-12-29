import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { classicsArchive, classicsLibrary } from '../packages/bazi/classics-library.mjs';
import { loadCases } from '../packages/bazi/case-library.mjs';
import { loadShenshaIndex } from '../packages/bazi/shensha-index.mjs';

test('公开版保留书目索引，命例和离线原文从空库启动', async () => {
  assert.ok(classicsLibrary().sources.length > 0);
  assert.deepEqual(classicsArchive('sanming'), []);
  assert.deepEqual((await loadCases()).cases, []);
  assert.deepEqual(await loadShenshaIndex(), []);
});

test('无模型密钥也能通过相对路径取得完整的报告证据', () => {
  const runner = fileURLToPath(new URL('../.dsh/skills/shuyuan-bazi/scripts/read-chart.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [runner], {
    cwd: fileURLToPath(new URL('.', import.meta.url)), encoding: 'utf8',
    input: JSON.stringify({ calendar: 'gregorian', date: '2000-06-18', hourBranch: 'you', sex: 'female', year: 2027 }),
  });
  assert.equal(result.status, 0, result.stdout || result.stderr);
  const { ok, chart, reading } = JSON.parse(result.stdout);
  assert.equal(ok, true);
  assert.equal(chart.focusYear, 2027);
  assert.ok(chart.luckPillar);
  const ids = new Set(reading.evidence.map(row => row.id));
  assert.ok(ids.size > 0);
  for (const row of reading.evidence) if (row.natalEvidenceId) assert.ok(ids.has(row.natalEvidenceId));
});
