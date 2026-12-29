// Older rule-isolation tests use parity-impossible pairs to force rare
// combinations. Keep those tests for rule behavior while the public entry
// rejects the same input. Only known stems/branches with the wrong pairing
// receive the explicit fixture marker; malformed data still reaches the gate.
import { STEMS, BRANCHES } from '../../packages/bazi/stem-branch.mjs';
import { pillarPosition } from '../../packages/bazi/sexagenary.mjs';
import { SYNTHETIC_PILLAR_FIXTURE } from '../../packages/bazi/input-validation.mjs';

export function legacyFixtureOptions(pillars, options = {}) {
  if (!pillars || typeof pillars !== 'object') return options;
  const values = ['year', 'month', 'day', 'hour'].map(key => pillars[key]).filter(Boolean);
  const impossible = values.some(pillar => STEMS.includes(pillar?.stem)
    && BRANCHES.includes(pillar?.branch)
    && pillarPosition(pillar.stem, pillar.branch) === null);
  return impossible ? { ...options, [SYNTHETIC_PILLAR_FIXTURE]: true } : options;
}
