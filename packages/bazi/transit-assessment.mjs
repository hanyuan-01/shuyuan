import { BRANCH_ELEMENT, STEM_ELEMENT, elementRelation, hiddenStems, tenGod } from './stem-branch.mjs';
import { pillarPosition } from './sexagenary.mjs';
import { listNatalRelations } from './relations-trial.mjs';
import { listCombinations } from './pattern.mjs';

const POSITIONS = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
const DIRECTIONS = {
  same: ['同类相助', 'support'], generates: ['岁运生原局', 'support'],
  overcomes: ['岁运克原局', 'control'], controlledBy: ['原局克岁运', 'reverse_control'],
  generatedBy: ['原局生岁运，原局有泄气方向', 'drain'],
};
const PERTURBATIONS = new Set(['六合', '六冲', '六害', '相破', '相刑', '天干五合']);

function parsePillar(text) {
  if (typeof text !== 'string' || text.length !== 2) return null;
  const [stem, branch] = text;
  return pillarPosition(stem, branch) == null ? null : { stem, branch };
}

function direction(from, to, fromName, toName, peer = '原局') {
  const [label, status] = DIRECTIONS[elementRelation(from, to)];
  const wording = peer === '大运' ? label.replaceAll('原局', '大运').replaceAll('岁运', '流年') : label;
  return { status, direction: wording, text: `${fromName}与${toName}，${wording}` };
}

function pairRelations(first, second) {
  return listNatalRelations({ year: first, month: second })
    .filter(item => item.columns === '年柱 × 月柱' && PERTURBATIONS.has(item.type))
    .map(({ type, characters }) => ({ type, characters }));
}

function assessLayer({ scope, row, index, pillars, whole, preferences, hiddenRule, cycles }) {
  const transit = parsePillar(row.pillar);
  const id = `${scope === '大运' ? 'cycle' : 'year'}-${index}`;
  const when = scope === '大运' ? `${row.startYear ?? '起年未给'}–${row.endYear ?? '止年未给'}` : String(row.year ?? '年份未给');
  if (!transit) return { id, scope, when, status: 'invalid_input', summary: `${scope}${when}的干支无效` };
  const dayStem = whole.dayMaster.stem;
  const incoming = [
    { stem: transit.stem, layer: 'stem', position: `${scope}天干` },
    ...hiddenStems(transit.branch, hiddenRule).map(item => ({ ...item, layer: 'hidden', position: `${scope}${transit.branch}支藏` })),
  ].map(item => ({ ...item, element: STEM_ELEMENT[item.stem], tenGod: tenGod(dayStem, item.stem) }));
  const daySupport = incoming.filter(item => item.layer === 'hidden' && item.element === whole.dayMaster.element)
    .map(item => ({ ...item, exact: item.stem === dayStem }));
  const impacts = Object.entries(POSITIONS).flatMap(([key, position]) => {
    const natal = pillars[key];
    if (!natal) return [];
    const relations = pairRelations(natal, transit);
    const stem = direction(STEM_ELEMENT[transit.stem], STEM_ELEMENT[natal.stem], `${scope}干${transit.stem}`, `${position}干${natal.stem}`);
    const branch = direction(BRANCH_ELEMENT[transit.branch], BRANCH_ELEMENT[natal.branch], `${scope}支${transit.branch}`, `${position}支${natal.branch}`);
    const roots = whole.dayMaster.root?.sameElementRoots?.filter(root => root.key === key) ?? [];
    const affectedRoots = relations.some(item => PERTURBATIONS.has(item.type) && item.type !== '天干五合') ? roots : [];
    return [{ key, position, stem, branch, relations, affectedRoots,
      targetGod: key === 'day' ? '日主' : tenGod(dayStem, natal.stem),
      natalStructures: [...new Set(whole.routes.filter(route => route.steps.some(step =>
        [step.from, step.to].includes(key) || key === 'month' && [step.from, step.to].includes('month-main-qi'))).map(route => route.name))] }];
  });
  const methods = (preferences?.methods ?? []).map(method => ({ id: method.id, name: method.name,
    matches: incoming.flatMap(star => method.rows.filter(rule => rule.stems.includes(star.stem)).map(rule => ({
      star, direction: rule.direction, condition: rule.reason,
      status: star.layer === 'hidden' || rule.status === 'candidate' ? 'candidate' : 'conditional',
      source: method.id === 'climate' ? method.sources.at(-1) : method.sources[0],
    }))),
  }));
  const disagreements = incoming.flatMap(star => {
    const favor = methods.filter(method => method.matches.some(row => row.star === star && row.direction === 'favor')).map(method => method.name);
    const avoid = methods.filter(method => method.matches.some(row => row.star === star && row.direction === 'avoid')).map(method => method.name);
    return favor.some(name => avoid.some(other => other !== name)) ? [{ star, favor, avoid }] : [];
  });
  const year = row.year == null ? NaN : Number(row.year);
  const covering = scope === '流年' ? cycles.filter(cycle => cycle.startYear != null && cycle.endYear != null
    && Number.isInteger(year) && year >= cycle.startYear && year <= cycle.endYear) : [];
  const cycle = covering.length === 1 ? parsePillar(covering[0].pillar) : null;
  const context = scope === '流年' ? {
    status: cycle ? 'available' : covering.length > 1 ? 'overlapping_cycles' : 'missing_cycle',
    pillar: cycle ? covering[0].pillar : null,
    startYear: cycle ? covering[0].startYear : null,
    endYear: cycle ? covering[0].endYear : null,
    relations: cycle ? pairRelations(cycle, transit) : [],
    stemDirection: cycle ? direction(STEM_ELEMENT[transit.stem], STEM_ELEMENT[cycle.stem], '岁干' + transit.stem, '运干' + cycle.stem, '大运') : null,
    branchDirection: cycle ? direction(BRANCH_ELEMENT[transit.branch], BRANCH_ELEMENT[cycle.branch], '岁支' + transit.branch, '运支' + cycle.branch, '大运') : null,
  } : null;
  const jointImpacts = cycle ? impacts.flatMap(impact => ['stem', 'branch'].map(layer => {
    const elements = layer === 'stem' ? STEM_ELEMENT : BRANCH_ELEMENT;
    const part = layer === 'stem' ? '干' : '支';
    const natal = pillars[impact.key];
    const luckEffect = direction(elements[cycle[layer]], elements[natal[layer]], `运${part}${cycle[layer]}`, `${impact.position}${part}${natal[layer]}`);
    const yearEffect = impact[layer];
    const compared = [luckEffect.status, yearEffect.status];
    const status = compared.every(item => item === 'support') ? 'joint_support'
      : compared.every(item => item === 'control') ? 'joint_control'
        : compared.includes('support') && compared.includes('control') ? 'mixed_support_control' : null;
    return { position: impact.position, part, status, luckEffect, yearEffect };
  })).filter(item => item.status) : [];
  const branches = Object.fromEntries(Object.entries(POSITIONS).flatMap(([key, label]) => pillars[key] ? [[label, pillars[key].branch]] : []));
  const before = { ...branches, ...(cycle ? { 大运: cycle.branch } : {}) };
  const prior = new Set(listCombinations(before).filter(item => item.complete).map(item => item.name));
  const newGroups = listCombinations({ ...before, [scope]: transit.branch }).filter(item => item.complete
    && item.positions.includes(scope) && !prior.has(item.name));
  return { id, scope, when, pillar: row.pillar, status: whole.status === 'partial_input' ? 'partial_input' : 'assessed',
    incoming, daySupport, impacts, methods, disagreements, context, jointImpacts, newGroups,
    conditionChanges: row.activeConditionChanges ?? [],
    summary: `${scope}${when} ${row.pillar}，干为${incoming[0].tenGod}${scope === '大运' ? '，着重看支' : '，着重看干'}`,
    limitations: [
      ...(whole.status === 'partial_input' ? ['时柱缺失，作用范围限于已知三柱'] : []),
      '同类、生、克均按方向列出。地支五行关系与支藏十神分列。合冲、齐局及喜忌触及需结合原局条件判断实际作用。',
    ],
  };
}

export function assessTransits({ pillars, whole, preferences, luckSection, hiddenRule }) {
  if (!whole) return null;
  const cycles = luckSection?.luck ?? [];
  const years = luckSection?.years ?? [];
  const run = (scope, rows) => rows.map((row, index) => assessLayer({ scope, row, index,
    pillars, whole, preferences, hiddenRule, cycles }));
  const luck = run('大运', cycles);
  const annual = run('流年', years);
  return { status: !luck.length && !annual.length ? 'input_missing'
    : [...luck, ...annual].some(row => row.status !== 'invalid_input') ? 'assessed' : 'invalid_input', luck, years: annual };
}

export function transitAssessmentLines(row) {
  if (row.status === 'invalid_input') return [row.summary];
  const lines = [row.summary, ...row.impacts.map(item => `${item.stem.text}，对象为${item.targetGod}。${item.branch.text}`
    + (item.relations.length ? `，并见${item.relations.map(relation => `${relation.characters}${relation.type}`).join('、')}` : '')
    + (item.affectedRoots.length ? `，涉及日主同类根${item.affectedRoots.map(root => root.branch + '藏' + root.stem).join('、')}，根的实际受损待核` : '')
    + (item.natalStructures.length ? `，触及${item.natalStructures.join('、')}的原局位置` : ''))];
  if (row.daySupport.length) {
    lines.push(`${row.daySupport.map(item => `${item.position}${item.stem}（${item.exact ? '与日主同干' : '与日主同五行'}）`).join('、')}，提供本时段帮身线索，实际力道须与原局根气同看`);
  }
  for (const method of row.methods) {
    lines.push(`${method.name}：${method.matches.map(({ star, direction: polarity, condition, status }) =>
      `${star.position}${star.stem}${star.tenGod}触及${polarity === 'favor' ? '喜向' : '忌向'}（${status === 'candidate' ? '候选，' : ''}${condition}）`).join('；') || '未比对到已列喜忌条件'}`);
  }
  for (const { star, favor, avoid } of row.disagreements) {
    lines.push(`分歧：${star.position}${star.stem}，${favor.join('、')}列喜向，${avoid.join('、')}列忌向`);
  }
  const { context } = row;
  if (context?.status === 'available') {
    lines.push(`运岁合看（${context.pillar}大运）：${context.stemDirection.text}；${context.branchDirection.text}${context.relations.map(item => `；${item.characters}${item.type}`).join('')}`);
  } else if (context) {
    lines.push(context.status === 'overlapping_cycles' ? '该年对应多个大运区间，运岁合看需先确定所属大运' : '该年缺所属大运，保留流年对原局的独立判断');
  }
  for (const item of row.jointImpacts) {
    const relation = { joint_support: '运岁同向生助', joint_control: '运岁同向克制',
      mixed_support_control: '运岁一助一制，各自力道待核' }[item.status];
    lines.push(`${item.position}${item.part}${relation}（${item.luckEffect.text}；${item.yearEffect.text}）`);
  }
  for (const group of row.newGroups) lines.push(`${group.positions.join('、')}补成${group.name}的支位条件，实际化气待核`);
  return [...lines, ...row.limitations];
}
