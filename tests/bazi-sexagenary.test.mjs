import test from 'node:test';
import assert from 'node:assert/strict';
import { pillarAt, pillarPosition } from '../packages/bazi/sexagenary.mjs';

test('all 60 positions produce unique, reversible pairs', () => {
  const pairs = new Set();
  for (let position = 0; position < 60; position++) {
    const { stem, branch } = pillarAt(position);
    pairs.add(stem + branch);
    assert.equal(pillarPosition(stem, branch), position);
  }
  assert.equal(pairs.size, 60);
});

test('the cycle wraps in both directions', () => {
  assert.deepEqual(pillarAt(0), { stem: '甲', branch: '子' });
  assert.deepEqual(pillarAt(60), pillarAt(0));
  assert.deepEqual(pillarAt(-1), { stem: '癸', branch: '亥' });
});

test('invalid input is rejected without inventing a cycle position', () => {
  assert.equal(pillarPosition('甲', '丑'), null);
  assert.equal(pillarPosition('甲子', ''), null);
  assert.throws(() => pillarAt(1.5), TypeError);
});
