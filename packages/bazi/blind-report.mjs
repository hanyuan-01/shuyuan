import { validatePatternInput } from './input-validation.mjs';
import { computeNatalFacts } from './natal-facts.mjs';
import { analyzeWholeChart } from './whole-chart.mjs';
import { analyzeLuck } from './luck-analysis.mjs';
import { assessTransits } from './transit-assessment.mjs';
import { tenGodGroup } from './stem-branch.mjs';
import { LU_BRANCH } from './month-command.mjs';
import { BLIND_PALACES, buildBlindActions } from './blind-actions.mjs';

const SOURCE = {
  book: '段氏理象学：盲派命理研究', author: '段建业', edition: '中国商业出版社，ISBN 9787504474575',
  locator: '第四章四柱宫位与岁运、第五章宾主体用与干支配置、第六章论命方法',
  url: 'https://www.yuntaigo.com/book.action?recordid=YWxobWJuemM5Nzg3NTA0NDc0NTc1',
  evidenceLevel: '公开书目与章节目录',
};
const ROLE = { self: '主体', peer: '体', resource: '体', wealth: '用', officer: '用', output: '随作用链定体用' };
const ACTION_STATUS = { linked: '方向与根位已见', conditional: '作用须核', contested: '有牵制', pressure: '见宾对主位之体的制向' };
const TRANSITION = { introduced: '期间新增', constrained: '原线受牵制', changed: '原线证据有变化', repeated: '同干或同支重临' };
const join = items => items.length ? items.join('、') : '未见';
const stemText = star => `${star.position}${star.stem}（${star.tenGod}）`;

function compareBlindPeriod(row, facts, pillars, base, cycle = null) {
  if (!row.incoming) return row;
  const graph = buildBlindActions(facts, pillars, cycle ? [cycle, row] : [row]);
  const previous = new Map(base.candidates.map(action => [action.id, action]));
  const repeats = Object.entries(pillars).flatMap(([key, value]) => value ? [
    ...(value.stem === row.pillar[0] ? [{ column: key, layer: 'stem', text: `${row.scope}干重见${BLIND_PALACES[key][0]}干${value.stem}` }] : []),
    ...(value.branch === row.pillar[1] ? [{ column: key, layer: 'hidden', text: `${row.scope}支重见${BLIND_PALACES[key][0]}支${value.branch}` }] : []),
  ] : []);
  const changes = graph.candidates.flatMap(action => {
    const before = previous.get(action.id);
    if (!before) return action.members.includes(row.id) ? [{ kind: 'introduced', action }] : [];
    const factsChanged = action.status !== before.status || action.hazards.some(item => !before.hazards.includes(item));
    if (factsChanged) return [{ kind: action.status === 'contested' ? 'constrained' : 'changed', prior: before.status, action }];
    const repeat = repeats.filter(item => action.participants.some(participant => participant.column === item.column && participant.layer === item.layer));
    return repeat.length ? [{ kind: 'repeated', action, repeats: repeat.map(item => item.text) }] : [];
  });
  const contacts = graph.relations.filter(item => item.columns.includes(row.id) &&
    ['天干五合', '六合', '六冲', '相刑', '六害', '相破'].includes(item.type));
  return { ...row, graph, contacts, repeats, changes };
}

function inferBlindMatters(row, facts, sex) {
  if (!facts.complete || !/^\d+(?:–\d+)?$/u.test(row.when)) return [];
  const serious = (row.changes ?? []).filter(({ kind, action }) =>
    kind !== 'repeated' && (action.status !== 'conditional' || action.form === 'conversion' || action.form === 'generation')
    && !action.relationOnly && action.participants.some(item => facts.observedColumns.includes(item.column) && item.side === '主'));
  const matters = [];
  function add(topic, effects, candidates, self, conditions) {
    if (!effects.length || !candidates.length) return;
    const traced = candidates.map(item => ({ item, matched: effects.filter(effect =>
      item.action.participants.some(participant => participant.column === effect.column && participant.layer === effect.layer)) }))
      .filter(item => item.matched.length);
    const trace = traced.find(item => item.matched.some(effect => effect.layer === 'stem' &&
      row.contacts.some(contact => contact.type === '天干五合' && contact.columns.includes(effect.column))))
      ?? traced.find(item => item.item.action.status === 'linked') ?? traced[0];
    if (!trace) return;
    const selected = trace.item;
    matters.push({ topic, when: row.when, scope: row.scope, pillar: row.pillar, status: 'conditional_scenario',
      relatedCycle: row.context?.pillar ?? null, origin: selected.kind, actionId: selected.action.id,
      evidence: [...selected.action.evidence, ...trace.matched.map(effect => effect.text)], hazards: selected.action.hazards,
      interpretation: self, conditions, ruleNature: 'project_interpretation' });
  }
  const matching = predicate => serious.filter(item => predicate(item.action));
  const impacts = (roles, statuses) => row.impacts.filter(impact => roles.includes(tenGodGroup(impact.targetGod)) &&
    statuses.includes(impact.stem.status)).map(impact => ({ text: impact.stem.text, column: impact.key, layer: 'stem' }));
  const aimedAt = (action, role) => action.participants.some(item => item.role === role);
  add('工作职责与考核', impacts(['officer', 'resource'], ['control', 'support']),
    matching(action => aimedAt(action, 'officer') && ['conversion', 'control'].includes(action.form)),
    '已有职责或资格要求时，核要求通过指导、授权和资源回到主位，还是需要额外分担。',
    '核对具体岗位、权限、考核节点与可用支持。');
  add('项目输出与收入承接', impacts(['output', 'wealth'], ['control', 'support', 'reverse_control']),
    matching(action => action.form === 'generation' && aimedAt(action, 'wealth')),
    '已有作品、业务或兼职时，依次核输出、交付和回收。牵制处优先查合作分配、定价或兑现条件。',
    '核对是否已有项目、客户或实际收支安排。');
  add('学习、培训与资格', impacts(['resource', 'output'], ['control', 'support', 'drain']),
    matching(action => action.form === 'conversion' || action.form === 'generation' && aimedAt(action, 'output')),
    '已有学习计划时，核支持资源能否形成持续练习、成果或资格准备。',
    '核对课程、时间、老师指导与交付要求。');
  const partnerRole = sex === 'male' ? 'wealth' : sex === 'female' ? 'officer' : null;
  const dayContacts = (row.contacts ?? []).filter(item => item.columns.includes('day') && ['六合', '六冲'].includes(item.type));
  const partnerOnDay = facts.hidden.byPillar.day.some(item => tenGodGroup(item.tenGod) === partnerRole);
  if (partnerRole && partnerOnDay && dayContacts.length) {
    add('感情与共同安排', dayContacts.map(item => ({ text: item.text, column: 'day', layer: 'hidden' })),
      matching(action => action.members.includes('day') && aimedAt(action, partnerRole)),
      '已有关系时，核相处安排、时间分配及共同决定。',
      '核对实际关系状态与已发生的共同安排。');
  }
  return matters;
}

export function buildBlindReport(pillars, options = {}) {
  const school = 'blind';
  const input = validatePatternInput(pillars, options);
  if (input.status !== 'ok') return { school, ...input, sections: [] };
  const facts = computeNatalFacts(pillars, input.patternOptions);
  const natal = buildBlindActions(facts, pillars);
  const years = Array.isArray(options.years) ? options.years.filter(row => row != null && row !== '') : [];
  if (Number.isInteger(options.flowYear) && !years.some(row => Number(row?.year ?? row) === options.flowYear)) years.push(options.flowYear);
  const cycles = Array.isArray(options.cycles) ? options.cycles.filter(Boolean) : [];
  const schedule = analyzeLuck(pillars, cycles, { years });
  const transits = assessTransits({ pillars, whole: analyzeWholeChart({ facts }), luckSection: schedule, hiddenRule: facts.hidden.rule });
  const luck = transits.luck.map(row => compareBlindPeriod(row, facts, pillars, natal));
  const annual = transits.years.map(row => {
    const cycle = row.context?.status === 'available' ? luck.find((item, index) =>
      item.pillar === row.context.pillar && schedule.luck[index].startYear != null && schedule.luck[index].endYear != null
      && Number(row.when) >= schedule.luck[index].startYear && Number(row.when) <= schedule.luck[index].endYear) : null;
    return compareBlindPeriod(row, facts, pillars, cycle?.graph ?? natal, cycle);
  });
  const matters = [...luck, ...annual].flatMap(row => inferBlindMatters(row, facts, options.sex));
  const cases = natal.candidates.filter(item => item.status === 'linked');
  const notes = [
    cases.length ? '以下可确认具体位置及作用方向，是否落实到现实仍按事项条件核对。'
      : '原局目前以条件性作用、牵制和宫位关系为主，保留现有主位证据。',
    ...(!facts.complete ? ['时柱未知，日时主位不全，保留已知三柱；暂不生成具体事项。'] : []),
    ...(annual.some(row => row.context?.status === 'overlapping_cycles') ? ['部分流年对应多个大运区间，先列流年对原局的作用。'] : []),
    ...(annual.some(row => row.context?.status === 'missing_cycle') ? ['部分流年缺对应大运，先列流年对原局的作用。'] : []),
    ...(schedule.issues ?? []).map(issue => issue.message),
    '合化是否成立、冲刑穿制的实际强弱、入墓取出及做功等级仍须更细的专条和例证。',
  ];
  return { school, title: '盲派综合报告（段氏思路）', status: facts.complete ? 'assessed' : 'partial_input',
    sections: [
      { title: '排盘与取法', data: { basis: input.basis, pillars, source: SOURCE } },
      { title: '宫位与宾主', data: natal.columns.map(item => ({
        key: item.id, palace: item.label, side: item.side, scope: BLIND_PALACES[item.id][2],
        centralSide: item.id === 'day' ? '日柱为核心' : '日柱核心层的外位',
        lu: item.pillar.branch === LU_BRANCH[facts.dayStem], visible: item.visible, hidden: item.hidden,
      })) },
      { title: '体用与干支虚实', data: { visible: natal.visible.map(star => ({ ...star, roleLabel: ROLE[star.role] })),
        hidden: natal.hidden.map(star => ({ ...star, roleLabel: ROLE[star.role] })) } },
      { title: '做功路径与受制', data: { actions: natal.candidates, criterion: natal.criterion } },
      { title: '大运流年引动', data: { luck, years: annual, focusYear: options.flowYear ?? null } },
      { title: '具体事项', data: matters },
      { title: '结论与待确认', data: notes },
    ] };
}

export function blindReportToText(report) {
  if (report.status === 'invalid_input') return `【盲派综合报告】\n${report.reason}`;
  const [chart, palaces, roles, work, timing, matters, notes] = report.sections.map(item => item.data);
  const actionText = item => `${item.formLabel} · ${item.label}（${ACTION_STATUS[item.status]}）。${item.evidence.join('；')}。`
    + (item.hazards.length ? `另见 ${join(item.hazards)}。` : '')
    + (item.rootEvidence.some(root => !root.contacts.length) ? `${item.rootEvidence.filter(root => !root.contacts.length).map(root => root.text).join('。')}。` : '');
  const periodText = row => {
    const changes = row.changes ?? [];
    const relevant = matters.filter(item => item.scope === row.scope && item.when === row.when && item.pillar === row.pillar);
    const summary = new Map();
    for (const item of [...changes.filter(change => relevant.some(matter => matter.actionId === change.action.id)),
      ...changes.filter(change => change.kind !== 'repeated')]) {
      const key = item.action.form + item.kind;
      if (!summary.has(key)) summary.set(key, item);
    }
    return [
      `── ${row.scope} ${row.when}${row.pillar ? ' ' + row.pillar : ''}`,
      ...(row.context?.status === 'available' ? [`所属大运 ${row.context.pillar}，以下比较加入流年前后的作用线。`] : []),
      ...(row.contacts?.length ? [`宫位接触 ${join(row.contacts.map(item => item.text))}。`] : []),
      ...(row.repeats?.length ? [`重临 ${join(row.repeats.map(item => item.text))}。`] : []),
      ...[...summary.values()].slice(0, 5).map(item => `${TRANSITION[item.kind]} ${actionText(item.action)}`),
      ...(summary.size > 5 ? [`其余触及按上列宫位和事项条件核对，本期共记录 ${changes.length} 条作用变化或重临线索。`] : []),
      ...(!row.graph ? [row.summary] : []), '',
    ];
  };
  const content = [
    [Object.entries(BLIND_PALACES).map(([key, [label]]) =>
      `${label} ${chart.pillars[key] ? chart.pillars[key].stem + chart.pillars[key].branch : '未知'}`).join('　'),
    `藏干口径 ${chart.basis.hiddenRule}。参考 ${chart.source.author}《${chart.source.book}》，${chart.source.edition}。`,
    `${chart.source.locator}。可核对范围为${chart.source.evidenceLevel}。`],
    ['以日柱为核心，四柱分内外时日时列主、年月列宾，大运流年作为外来引动看。',
      ...palaces.map(item => `${item.palace}列${item.side}。${item.scope}。${item.lu ? '该支见日干禄位。' : ''}透见${item.visible.stem}${item.visible.tenGod}，藏见${join(item.hidden.map(star => star.stem + star.tenGod))}。`)],
    [...roles.visible.map(item => `${stemText(item)}列${item.roleLabel}。${item.seat}，全盘可列同类根 ${join(item.roots)}。`
      + (item.luPositions.length ? `该干禄位见于 ${join(item.luPositions)}。` : '')
      + (item.touchedRoots.length ? `另有受触及根 ${join(item.touchedRoots)}。` : '')),
      ...roles.hidden.map(item => `${item.columnLabel}${item.branch}藏${item.stem}${item.tenGod}（${item.level}），列${item.roleLabel}。`)],
    [work.criterion, ...(work.actions.length ? work.actions.map(actionText) : ['已知柱位未连出可列做功路径。'])],
    [...(Number.isInteger(timing.focusYear) ? [`当前选中流年 ${timing.focusYear}（以立春分年）。`] : []),
      ...(timing.luck.length ? timing.luck.flatMap(periodText) : ['未给大运。']),
      ...(timing.years.length ? timing.years.flatMap(periodText) : ['未给流年。'])],
    matters.length ? matters.flatMap(item => [
      `── ${item.scope} ${item.when} ${item.pillar} · ${item.topic}`,
      `引动 ${item.relatedCycle ? item.relatedCycle + '大运。' : ''}${TRANSITION[item.origin]}，${item.evidence.join('；')}。`,
      ...(item.hazards.length ? [`牵制 ${join(item.hazards)}。`] : []),
      item.interpretation, item.conditions, '',
    ]) : ['已列宫位和作用线。当前未同时识别出明确主位路径和相应时段的事项触及。'],
    notes,
  ];
  return [report.title, '', ...report.sections.flatMap((section, index) =>
    [`【${section.title}】`, ...content[index].filter(line => line !== undefined), ''])].join('\n');
}
