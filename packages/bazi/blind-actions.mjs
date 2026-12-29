import { listNatalRelations } from './relations-trial.mjs';
import { elementGenerates, elementOvercomes, tenGodGroup } from './stem-branch.mjs';
import { LU_BRANCH } from './month-command.mjs';
import { listCombinations } from './pattern.mjs';

export const BLIND_PALACES = {
  year: ['年柱', '宾', '祖辈、早年家庭背景及外部环境'],
  month: ['月柱', '宾', '父母与同辈、所处组织和成长环境'],
  day: ['日柱', '主', '日干为本人，日支看近身生活与关系'],
  hour: ['时柱', '主', '子女、晚辈、作品及长期安排'],
};
const BODY = ['self', 'peer', 'resource'];
const USE = ['wealth', 'officer'];
const DISTURB = new Set(['六冲', '六害', '相刑', '相破']);
const CONTROL = { 'self:wealth': '取财', 'peer:wealth': '比劫制财', 'officer:peer': '官杀制比劫',
  'output:officer': '食伤制官杀', 'resource:output': '印制食伤' };
const STORES = { 亥: ['未', '木'], 寅: ['戌', '火'], 巳: ['丑', '金'], 申: ['辰', '水'] };
const FORMS = { control: '制用', conversion: '化用', generation: '生用或泄用', combination: '合用', storage: '墓用线索', compound: '复合做功' };
const split = pillar => ({ stem: pillar[0], branch: pillar[1] });
const display = item => item.layer === 'stem' ? `${item.position}${item.stem}`
  : `${item.columnLabel}${item.branch}藏${item.stem}`;

function pairFacts(columns) {
  return columns.flatMap((left, index) => columns.slice(index + 1).flatMap(right =>
    listNatalRelations({ year: left.pillar, month: right.pillar }).filter(relation => relation.columns === '年柱 × 月柱')
      .map(relation => ({ ...relation, columns: [left.id, right.id], text: `${left.label}与${right.label}${relation.characters}${relation.type}` }))));
}

export function buildBlindActions(facts, pillars, periods = []) {
  const columns = [
    ...facts.visible.map(item => ({ id: item.key, label: BLIND_PALACES[item.key][0], side: BLIND_PALACES[item.key][1],
      pillar: pillars[item.key], visible: item, hidden: facts.hidden.byPillar[item.key] })),
    ...periods.map(row => ({ id: row.id, label: row.scope, side: '岁运',
      pillar: split(row.pillar), visible: row.incoming[0], hidden: row.incoming.slice(1) })),
  ];
  const relations = pairFacts(columns);
  const hidden = columns.flatMap(column => column.hidden.map(item => ({
    ...item, id: `${column.id}-hidden-${item.stem}`, column: column.id, columnLabel: column.label,
    side: column.side, layer: 'hidden', branch: column.pillar.branch, role: tenGodGroup(item.tenGod),
    disturbed: relations.filter(row => DISTURB.has(row.type) && row.columns.includes(column.id)),
  })));
  const visible = columns.map(column => {
    const item = column.visible;
    const roots = hidden.filter(root => root.element === item.element);
    const usableRoots = roots.filter(root => !root.disturbed.length);
    const sameSeat = column.hidden.find(root => root.element === item.element);
    const seatSource = column.hidden.find(root => root.level === '本气' && elementGenerates(root.element, item.element));
    return { ...item, id: column.id, column: column.id, side: column.side, layer: 'stem',
      role: column.id === 'day' ? 'self' : tenGodGroup(item.tenGod),
      roots: usableRoots.map(display), touchedRoots: roots.filter(root => root.disturbed.length).map(display),
      rootContacts: roots.flatMap(root => root.disturbed),
      seat: sameSeat ? '坐支同类' : seatSource ? '坐支本气生干' : '坐支未见同类或本气生扶',
      luPositions: columns.filter(position => position.pillar.branch === LU_BRANCH[item.stem]).map(position => position.label),
      combinations: relations.filter(row => row.type === '天干五合' && row.columns.includes(column.id)),
    };
  });
  const nodes = [...visible, ...hidden];
  const candidates = [];
  const add = (form, label, participants, evidence, extra = {}) => {
    const touchesHost = participants.some(item => item.side === '主');
    if (!touchesHost) return;
    const members = [...new Set(participants.map(item => item.column))];
    const interference = participants.flatMap(item => item.combinations ?? item.disturbed ?? [])
      .filter(row => !(extra.explicitRelation && row.text === extra.explicitRelation.text));
    const targeted = ['conversion', 'generation', 'compound'].includes(form)
      ? participants.filter(item => item.layer === 'stem' && ['resource', 'output'].includes(item.role)) : [];
    const checks = targeted.flatMap(item => visible.filter(other => other.role !== 'self' && other.roots.length
      && other.id !== item.id && elementOvercomes(other.element, item.element)).map(other => `${display(other)}克${display(item)}`));
    const noCleanRoot = participants.filter(item => item.layer === 'stem' && !item.roots.length);
    const rootEvidence = noCleanRoot.map(item => ({ column: item.column, actor: display(item),
      contacts: [...new Set(item.rootContacts.map(row => row.text))],
      text: item.rootContacts.length ? `${display(item)}可查同类根位均受触及` : `${display(item)}未查到可列的同类根位` }));
    const hazards = [...new Set([...interference.map(row => row.text), ...checks,
      ...rootEvidence.filter(item => item.contacts.length).flatMap(item => [item.text, ...item.contacts])])];
    const status = extra.reverse ? 'pressure' : hazards.length ? 'contested'
      : extra.relationOnly || rootEvidence.length || participants.some(item => item.layer === 'hidden') ? 'conditional' : 'linked';
    candidates.push({ id: `${form}:${label}:${participants.map(item => item.id).join('/')}`,
      form, label, formLabel: FORMS[form], status, members, participants: participants.map(item => ({
        id: item.id, column: item.column, side: item.side, role: item.role, layer: item.layer, text: display(item),
      })), evidence, hazards, rootEvidence, ...extra });
  };

  for (const from of visible) for (const to of visible) {
    if (!elementOvercomes(from.element, to.element)) continue;
    const name = CONTROL[`${from.role}:${to.role}`];
    const pressure = to.side === '主' && BODY.includes(to.role) && from.side !== '主';
    if (name || pressure) add('control', name ?? '宾制主位体', [from, to],
      [`${display(from)}克${display(to)}`], { reverse: pressure });
  }
  const relayNodes = [...visible, ...hidden.filter(item => item.level === '本气')];
  for (const via of visible) {
    if (via.role === 'resource') {
      const self = visible.find(item => item.id === 'day');
      if (!elementGenerates(via.element, self.element)) continue;
      for (const source of relayNodes.filter(item => item.role === 'officer' && elementGenerates(item.element, via.element))) {
        add('conversion', '官杀生印回主', [source, via, self],
          [`${display(source)}生${display(via)}`, `${display(via)}生${display(self)}`]);
      }
    }
    if (via.role === 'output') {
      const actors = visible.filter(item => item.side === '主' && BODY.includes(item.role) && elementGenerates(item.element, via.element));
      for (const actor of actors) {
        const stores = relayNodes.filter(item => item.role === 'wealth' && elementGenerates(via.element, item.element));
        if (!stores.length) add('generation', '主位泄用', [actor, via], [`${display(actor)}生${display(via)}`]);
        for (const store of stores) add('generation', '主位食伤生财', [actor, via, store],
          [`${display(actor)}生${display(via)}`, `${display(via)}生${display(store)}`]);
      }
    }
  }

  for (const relation of relations) {
    const [left, right] = relation.columns;
    const stem = relation.type === '天干五合';
    if (!stem && relation.type !== '六合' && !DISTURB.has(relation.type)) continue;
    const pool = stem ? visible : hidden.filter(item => item.level === '本气');
    const pair = [left, right].map(column => pool.find(item => item.column === column));
    if (!pair.every(Boolean)) continue;
    if (stem || relation.type === '六合') {
      add('combination', pair.some(item => USE.includes(item.role)) ? '合见财官' : '位置相合', pair, [relation.text],
        { explicitRelation: relation, relationOnly: true });
    } else {
      add('control', relation.type === '六害' ? '穿制待核' : `${relation.type}制约待核`, pair, [relation.text],
        { explicitRelation: relation, relationOnly: true });
    }
  }

  for (const source of columns) {
    const rule = STORES[source.pillar.branch];
    if (!rule) continue;
    const [branch, element] = rule;
    const entered = hidden.find(item => item.column === source.id && item.element === element);
    if (!entered) continue;
    for (const store of columns.filter(item => item.pillar.branch === branch)) {
      const receiving = hidden.find(item => item.column === store.id && item.element === element);
      if (!receiving) continue;
      add('storage', `${element}气见相应墓库`, [entered, receiving],
        [`${source.label}${source.pillar.branch}与${store.label}${branch}同见，内藏${element}有可查位置`], { relationOnly: true });
    }
  }
  const groups = listCombinations(Object.fromEntries(columns.map(column => [column.id, column.pillar.branch])));
  for (const group of groups.filter(item => item.complete)) {
    const members = hidden.filter(item => item.level === '本气' && group.positions.includes(item.column));
    add('combination', `${group.type}支位齐备`, members,
      [`${members.map(item => item.columnLabel).join('、')}见${group.name}支位，化气和归属待核`], { relationOnly: true });
  }

  // A composite must reuse the same concrete node. Shared five elements or
  // coincident column labels alone do not connect two different actors.
  const conversions = candidates.filter(item => item.form === 'conversion');
  const generations = candidates.filter(item => item.form === 'generation');
  for (const first of conversions) for (const second of generations) {
    if (first.participants.at(-1).id !== second.participants[0].id) continue;
    const participants = [...new Set([...first.participants, ...second.participants].map(item => item.id))]
      .map(id => nodes.find(item => item.id === id));
    add('compound', '官印回主接食伤输出', participants, [...first.evidence, ...second.evidence],
      { parentIds: [first.id, second.id] });
  }
  return { columns, visible, hidden, relations, candidates, criterion: '枢元按柱位、透藏、根位和作用方向作的结构判据' };
}
