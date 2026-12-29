import { tenGodGroup } from './stem-branch.mjs';

const rootRisks = new Set(['六冲', '六害', '相破', '相刑']);
const keysOf = relation => relation.columns.split(/\s*[×、]\s*/u);

export function collectPillarEvidence(facts, periods) {
  const columns = facts.visible.map(star => ({
    id: star.key, label: star.position.slice(0, 2),
    stem: star.exposed ? star : null, hidden: facts.hidden.byPillar[star.key],
    branch: facts.hidden.byPillar[star.key][0].branch,
  }));
  const contacts = facts.relations.flatMap(relation => {
    if (!rootRisks.has(relation.type) && relation.type !== '天干五合') return [];
    return [{ ...relation, columns: columns.filter(column => keysOf(relation).includes(column.label)).map(column => column.id) }];
  });
  for (const period of periods) {
    const { id, incoming, impacts, context, pillar } = period;
    columns.push({ id, stem: incoming[0], hidden: incoming.slice(1), branch: pillar[1] });
    for (const impact of impacts) {
      contacts.push(...impact.relations.map(relation => ({ ...relation, columns: [impact.key, id] })));
    }
    if (periods.length === 2 && context?.status === 'available') {
      contacts.push(...context.relations.map(relation => ({ ...relation, columns: [periods[0].id, id] })));
    }
  }
  const hidden = columns.flatMap(column => column.hidden.map(star => ({
    ...star, column: column.id, branch: column.branch,
    disturbedBy: contacts.filter(relation => rootRisks.has(relation.type) && relation.columns.includes(column.id)),
  })));
  const stars = columns.filter(column => column.stem).map(({ id, stem }) => {
    const roots = hidden.filter(root => root.element === stem.element);
    return { ...stem, id, role: tenGodGroup(stem.tenGod), roots,
      availableRoots: roots.filter(root => !root.disturbedBy.length),
      combinations: contacts.filter(relation => relation.type === '天干五合' && relation.columns.includes(id)),
    };
  });
  return { stars, hidden };
}
