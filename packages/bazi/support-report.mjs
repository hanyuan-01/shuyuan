import { validatePatternInput } from './input-validation.mjs';
import { computeNatalFacts } from './natal-facts.mjs';
import { judgeStrength } from './strength.mjs';
import { analyzeWholeChart } from './whole-chart.mjs';
import { useBySupport } from './use-god.mjs';
import { assessPreferences } from './preferences.mjs';
import { analyzeLuck } from './luck-analysis.mjs';
import { assessTransits, transitAssessmentLines } from './transit-assessment.mjs';
import { elementGenerates, hiddenStems, tenGod, tenGodGroup } from './stem-branch.mjs';
import { assessSupportActions, compareSupportActions } from './support-actions.mjs';

const SUPPORT = new Set(['peer', 'resource']);
const ROOT_RISKS = new Set(['六冲', '六害', '相破', '相刑']);
const POSITIONS = { year: '年', month: '月', day: '日', hour: '时' };
const starText = star => `${star.position}${star.stem}${star.tenGod}`;
const rootText = root => `${root.position}${root.branch}藏${root.stem}（${root.level}）`;
const show = items => items.length ? items.join('、') : '未见';

const EFFECTS = {
  peer: ['比劫帮身', '原局有财时，帮身与争财须分开看'],
  resource: ['印星生身', '印受制或被合牵时，须核能否接续生身'],
  output: ['食伤泄身', '泄身后若转而生财，须同时核日主能否任财'],
  wealth: ['财星耗身', '财若生杀或克印，须把杀与印的处境一起看'],
  officer: ['官杀制身', '有印接续或食伤制约时，须看制身是否转为生扶或受到缓解'],
};

function explainRoutes(whole, method, relations) {
  if (!method.rows.length) return [];
  return whole.groups.map(group => {
    const [effect, condition] = EFFECTS[group.id];
    const rule = method.rows.find(row => row.stems.some(stem => tenGodGroup(tenGod(whole.dayMaster.stem, stem)) === group.id));
    const exposed = group.exposed.map(star => ({
      ...star,
      rootPositions: star.root.sameElementRoots,
      interference: whole.checks.filter(check => check.pair.to === star.key),
      combinations: relations.filter(relation => relation.type === '天干五合' && relation.columns.includes(star.position.slice(0, 2))),
    }));
    return { id: group.id, effect, condition, direction: rule.direction, elements: rule.elements, exposed, hidden: group.hidden };
  });
}

function supportChange(row, state, facts, natalActions, cycle) {
  if (!row.incoming) return row;
  const classify = stars => new Set(stars.map(star => SUPPORT.has(tenGodGroup(star.tenGod)) ? '扶' : '克泄耗'));
  const active = [...(cycle?.incoming ?? []), ...row.incoming];
  const visible = [...classify(active.filter(star => star.layer === 'stem'))];
  const hidden = [...classify(active.filter(star => star.layer === 'hidden'))];
  const rootContacts = row.impacts.flatMap(impact => impact.affectedRoots.length
    ? impact.relations.filter(relation => ROOT_RISKS.has(relation.type))
      .map(relation => ({ relation, roots: impact.affectedRoots })) : []);
  const all = new Set([...visible, ...hidden]);
  const direction = all.size > 1 ? '扶身与克泄耗并见' : all.has('扶') ? '生扶日主' : '克泄耗日主';
  const bias = state.direction === '扶' ? '本局偏弱，克泄耗须先核承受条件。'
    : state.direction === '抑' ? '本局偏强，须看新增的克泄耗能否落实。'
      : '原局扶抑取向未定，岁运作用先分列。';
  const actions = assessSupportActions(facts, state.direction, cycle ? [cycle, row] : [row]);
  const changes = compareSupportActions(cycle?.bodyChange.actions ?? natalActions, actions);
  return { ...row, bodyChange: { visible, hidden, rootContacts, direction, actions, changes,
    cyclePillar: cycle?.pillar ?? null,
    summary: `${cycle ? '运岁合看' : row.scope + '对原局'}，天干见${show(visible)}，地支藏干见${show(hidden)}。${direction}。${bias}` } };
}

function matterCandidates(row, whole, state, sex) {
  if (!row.incoming || !/^\d+(?:–\d+)?$/u.test(row.when)) return [];
  const incoming = row.incoming[0];
  const group = tenGodGroup(incoming.tenGod);
  const day = row.impacts.find(impact => impact.key === 'day');
  const { actions, changes } = row.bodyChange;
  const incomingRoute = actions.routes.find(route => route.id === row.id);
  const changed = changes.filter(change => change.evidence.some(evidence =>
    evidence.from === row.id || evidence.columns?.includes(row.id)) || change.route.id === row.id);
  const constraints = [...new Set([
    ...incomingRoute.conflicts.map(item => item.text),
    ...changed.filter(change => change.kind.endsWith('contested')).flatMap(change => change.evidence.map(item => item.text)),
  ])];
  const hasRootEvidence = incomingRoute.backing.length > 0 || incomingRoute.conflicts.some(item => item.kind === '根位全受触及');
  const source = { kind: 'project_interpretation', method: '扶抑', module: 'support-report.mjs' };
  const result = [];
  const add = (id, topic, evidence, effect, inference, verify) => {
    result.push({ id, topic, scope: row.scope, when: row.when, pillar: row.pillar, status: 'candidate',
      evidence, effect, inference, verify, source, bodyContext: row.bodyChange.summary, constraints,
      changedRoutes: changed.map(change => ({ kind: change.kind, role: change.route.role, position: change.route.name })),
      sustainingCycle: row.context?.pillar ?? null });
  };
  const strike = target => row.impacts.filter(impact =>
    tenGodGroup(impact.targetGod) === target && impact.stem.status === 'control');
  const exposed = target => whole.groups.find(item => item.id === target).exposed;
  const participating = target => exposed(target).filter(star => elementGenerates(incoming.element, star.element));
  const weak = state.direction === '扶';
  const strong = state.direction === '抑';
  const canDiscussCapacity = weak || strong;
  const bodyCondition = weak ? '原局偏弱，先查印比能否分担，及根气是否受扰。'
    : '原局偏强，仍须核克泄耗是否同来过重及日主根气是否受扰。';
  if (canDiscussCapacity && group === 'officer' && day.stem.status === 'control' && (hasRootEvidence || strike('peer').length)) {
    const relief = actions.chains.filter(chain => chain.id === 'officer_resource' && chain.from === row.id);
    add('FY-CAREER-01', '事业与考核', [day.stem.text, ...relief.map(chain => chain.text)],
      relief.length ? '官杀制身，同时有通根的印承接官杀并生身。' : '官杀制身，目前缺少已经排开牵制的生印承接。',
      weak ? relief.length ? '若这段正接新职责或参加考核，可核是否有明确指导、资源和授权接住要求。'
        : '若这段正接新职责或参加考核，重点是要求是否超过现有支持。'
        : '若这段正承担明确职责，可看权责能否落实，仍须看资源和约束是否匹配。',
      `${bodyCondition}核对是否确有职责、考核周期及可调用资源。`);
  }
  if (canDiscussCapacity && group === 'wealth' && day.stem.status === 'reverse_control' && (hasRootEvidence || strike('resource').length)) {
    const stars = exposed('wealth');
    const blocked = strike('resource');
    const losingResource = changed.some(change => change.kind === 'primary_contested' && change.route.role === 'resource');
    add('FY-WEALTH-01', '财务与经营', [day.stem.text, ...stars.map(starText), ...blocked.map(item => item.stem.text),
      ...changed.filter(change => change.kind === 'primary_contested').flatMap(change => change.evidence.map(item => item.text))],
      `财气到干，日主克财时存在耗身方向。${blocked.length ? '同时见岁运财克原局透印。' : ''}${losingResource ? '原先优先取用的印路转为受牵制。' : ''}`,
      weak ? losingResource ? '若已有业务或资金承诺，同时核现金流和原有支持是否中断，有无替代人手或备用资源。'
        : '若已有业务或资金承诺，重点核现金流、人手及兑现成本。'
        : '若已有收入渠道，可看业务承接和周转条件，并核新增投入是否拖累现有安排。',
      `${bodyCondition}核对是否实际有合同、收入渠道及到期支出。`);
  }
  if (canDiscussCapacity && group === 'peer' && day.stem.status === 'support' && strike('wealth').length) {
    add('FY-WEALTH-02', '合作分工与分账', [day.stem.text, ...strike('wealth').map(item => item.stem.text)],
      '岁运比劫一面帮身，一面对原局透财形成克制方向。',
      weak ? '有合作时既可见人手分担，也要看利润分配和垫资由谁承担。'
        : '有合作时先看资源重叠，以及岗位、客户或收益如何分配。',
      '核对是否实际存在合作、共有客户、垫资或分账安排。');
  }
  if (canDiscussCapacity && group === 'resource' && day.stem.status === 'support' && hasRootEvidence) {
    add('FY-STUDY-01', '学业、培训与资质', [day.stem.text, ...exposed('resource').map(starText)],
      incomingRoute.status === 'contested' ? '岁运印星有生身方向，也有被克、合或根位牵制的证据，先核资源能否实际到位。'
        : weak ? '岁运印星生身，仍须核实这条支持能否落实。' : '岁运印星继续生身，须看吸收与输出能否接续。',
      weak ? '若正上课、备考或补技能，可核老师指导、时间和训练条件是否能到位。'
        : '若已有学习资源，可看能否转成作业、证书或项目成果，避免只累积材料。',
      '核对是否有实际课业或备考计划，及时间资源是否到位。');
  }
  if (canDiscussCapacity && group === 'output' && day.stem.status === 'drain' && hasRootEvidence && participating('wealth').length) {
    const handoffs = actions.chains.filter(chain => chain.id === 'output_wealth' && chain.from === row.id);
    add('FY-WORK-01', '项目、作品与交付', [day.stem.text, ...participating('wealth').map(star => `岁运食伤生${starText(star)}`),
      ...handoffs.map(chain => chain.text)],
      handoffs.length ? '岁运食伤泄身，有通根的财承接这一方向。'
        : '岁运食伤泄身，财有相生方向，但承接还缺足够的根气或受牵制。',
      strong && handoffs.length ? '若有在做的作品或业务，可看产出、交付和收益能否接起来。'
        : '若有在做的作品或业务，先核项目工期、人手及交付渠道，再看收益承接。',
      '核对是否确有项目、交付对象和可兑现的收益安排。');
  }
  const partnerContacts = day.relations.filter(relation => ['六合', '六冲'].includes(relation.type));
  const partnerRole = sex === 'male' ? 'wealth' : sex === 'female' ? 'officer' : null;
  const partnerPalace = whole.groups.find(item => item.id === partnerRole)?.hidden.filter(star => star.key === 'day') ?? [];
  const partnerTouched = partnerRole ? strike(partnerRole) : [];
  const partnerPresent = partnerRole && whole.groups.some(item => item.id === partnerRole && (item.exposed.length || item.hidden.length));
  if (partnerContacts.length && (partnerPalace.length || partnerTouched.length || partnerPresent && group === partnerRole && hasRootEvidence)) {
    add('FY-RELATION-01', '感情与共同生活', [...partnerContacts.map(relation => `岁运与日支${relation.characters}${relation.type}`),
      ...partnerPalace.map(starText), ...partnerTouched.map(impact => impact.stem.text),
      ...(group === partnerRole ? [starText(incoming)] : [])],
      '日支关系受引动，需结合当期扶身和克泄耗的变化看日常安排。',
      '若关系已经存在，可核双方相处安排、承诺或居住分工是否因此进入协商。若没有关系事实，保留日支引动。',
      '核对既有关系、共同安排与是否有现实变动。');
  }
  return result;
}

export function buildSupportReport(pillars, options = {}) {
  const school = 'support';
  const input = validatePatternInput(pillars, options);
  if (input.status !== 'ok') return { school, ...input, sections: [] };
  const facts = computeNatalFacts(pillars, input.patternOptions);
  const strength = judgeStrength(pillars, { branchHidden: branch => hiddenStems(branch, facts.hidden.rule) });
  const whole = analyzeWholeChart({ facts, strength });
  const ordinary = facts.complete && ['偏强', '偏弱'].includes(strength.label);
  const support = useBySupport(pillars, strength, input.patternOptions);
  const method = assessPreferences({ whole, strength, systems: [support] }).methods.find(item => item.id === 'support');
  const balance = {
    status: ordinary ? 'assessed' : 'undetermined', label: facts.complete ? strength.label : '时柱未知，身势只作初判',
    direction: ordinary ? support.direction : null, evidence: strength.items ?? [], limitation: strength.limitation,
    specialCandidates: facts.complete ? strength.special?.candidates ?? [] : [],
    reason: !facts.complete ? '补时柱后再核通根和透干，当前不取扶抑方向。'
      : ordinary ? `${strength.label}，取${support.direction}的方向。`
        : strength.status === 'balanced_region' ? '得令、根气和生克两端牵制，现有旺衰口径落在临界带。'
          : '存在从格或专旺线索，普通扶抑方向暂缓。须先核该结构的必要条件。',
  };
  const natalActions = assessSupportActions(facts, balance.direction);
  const preferences = { ...method, reason: balance.reason, routes: explainRoutes(whole, method, facts.relations), actions: natalActions };
  const years = Array.isArray(options.years) ? options.years.filter(row => row !== null && row !== '') : [];
  if (Number.isInteger(options.flowYear) && !years.some(row => Number(row?.year ?? row) === options.flowYear)) years.push(options.flowYear);
  const cycles = Array.isArray(options.cycles) ? options.cycles.filter(Boolean) : [];
  const schedule = analyzeLuck(pillars, cycles, { years });
  const transits = assessTransits({ pillars, whole, preferences: { methods: [preferences] },
    luckSection: schedule, hiddenRule: facts.hidden.rule });
  const luck = transits.luck.map(row => supportChange(row, balance, facts, natalActions));
  const annual = transits.years.map(row => {
    const cycle = row.context?.status === 'available' ? luck.find((item, index) =>
      item.pillar === row.context.pillar && schedule.luck[index].startYear != null && schedule.luck[index].endYear != null
      && Number(row.when) >= schedule.luck[index].startYear && Number(row.when) <= schedule.luck[index].endYear) : null;
    return supportChange(row, balance, facts, natalActions, cycle);
  });
  const matters = [...luck, ...annual].flatMap(row => matterCandidates(row, whole, balance, options.sex));
  const pending = [...new Set([
    ...(ordinary ? [] : [balance.reason]), ...whole.caveats,
    ...(!annual.length ? ['未给有效流年，暂无按年的推演。'] : []),
    ...(annual.some(row => row.context?.status === 'overlapping_cycles') ? ['部分流年落在重叠的大运区间，须先确认所属大运。'] : []),
    ...(annual.some(row => row.context?.status === 'missing_cycle') ? ['部分流年缺对应大运，现仅列其对原局的作用。'] : []),
    ...(schedule.issues ?? []).map(issue => issue.message),
  ])];
  const sections = [
    { title: '排盘与口径', data: { pillars, basis: input.basis, ruleVersion: options.ruleVersion ?? null, facts } },
    { title: '扶抑取法', data: balance },
    { title: '全盘身势', data: whole },
    { title: '扶抑喜忌', data: preferences },
    { title: '大运流年', data: { status: transits.status, luck, years: annual, focusYear: options.flowYear ?? null } },
    { title: '具体事项', data: matters },
    { title: '结论与待确认', data: { conclusion: balance.reason, pending } },
  ];
  return { school, title: '扶抑派综合报告', status: ordinary ? 'assessed' : 'undetermined', sections };
}

export function supportReportToText(report) {
  if (report.status === 'invalid_input') return `【扶抑派综合报告】\n${report.reason}`;
  const [chart, balance, whole, preferences, transits, matters, closing] = report.sections.map(section => section.data);
  const groups = whole.groups.map(group => `${group.label}。透干 ${show(group.exposed.map(starText))}。藏支 ${show(group.hidden.map(star => `${starText(star)}（${star.level}）`))}。`);
  const commander = chart.facts.month.commander;
  const actionLine = route => `${route.name}${route.label}：${[...route.reasons, ...route.conflicts.map(item => item.text)].join('。')}。`;
  const changeLine = ({ kind, route, evidence = [], addedRoots = [], lostRoots = [] }) => {
    const label = { primary_contested: '原先主路受牵制', priority_shift: '主次调整', primary_added: '本期进入主线',
      primary_reopened: '原受牵制路径有新根可接续',
      route_contested: '原有路径新增牵制', root_changed: '根位证据变化' }[kind];
    return `${label}：${route.name}${route.label}。${[
      ...evidence.map(item => item.text), ...addedRoots.map(root => `新见${root}`),
      ...lostRoots.map(root => `${root}由可单列转为受触及`),
    ].join('。')}${evidence.length || addedRoots.length || lostRoots.length ? '。' : ''}`;
  };
  const formatPeriods = (rows, empty) => rows.length ? rows.flatMap(row => [
    `── ${row.scope} ${row.when}${row.pillar ? ' ' + row.pillar : ''}`, ...transitAssessmentLines(row),
    ...(row.bodyChange ? [row.bodyChange.summary, row.bodyChange.actions.summary,
      ...row.bodyChange.changes.map(changeLine), ...row.bodyChange.rootContacts.map(contact =>
      `${contact.relation.characters}${contact.relation.type}触及${show(contact.roots.map(rootText))}，仍须看其他根能否承接。`)] : []), '',
  ]) : [empty];
  const formatMatter = item => [
    `── ${item.scope} ${item.when} ${item.pillar} · ${item.topic}`,
    `引动 ${item.evidence.join('、')}。`, `作用 ${item.effect}`,
    `身势 ${item.sustainingCycle ? item.sustainingCycle + '大运。' : ''}${item.bodyContext}`,
    ...(item.constraints.length ? [`牵制 ${item.constraints.join('。')}。`] : []),
    `可对照 ${item.inference}`, `还须确认 ${item.verify}`, '',
  ];
  const content = [
    [Object.entries(POSITIONS).map(([key, label]) => `${label}柱 ${chart.pillars[key] ? chart.pillars[key].stem + chart.pillars[key].branch : '未知'}`).join('　'),
      `藏干口径 ${chart.basis.hiddenRule}，司令口径 ${chart.basis.monthCommandRule}${chart.ruleVersion ? '，排盘规则 ' + chart.ruleVersion : ''}。`,
      commander.status === 'ok' ? `交节后第${chart.basis.dayInMonth}日，司令${commander.commander.stem}。身势得令先看月令本气。` : commander.reason],
    [balance.reason, ...balance.evidence.filter(item => chart.facts.complete || item.item !== '无根').map(item => `${item.item}：${item.reason}`), balance.limitation],
    [whole.summary, ...groups, ...new Set([...whole.routes, ...whole.checks, ...whole.branchFindings].map(item => item.text))],
    [preferences.reason, preferences.actions.summary,
      ...preferences.actions.chains.map(chain => chain.text),
      ...[...preferences.actions.primary, ...preferences.actions.secondary, ...preferences.actions.conditional, ...preferences.actions.competing].map(actionLine),
      ...(preferences.actions.competing.length ? ['偏强局中，官杀同时生印的路径须核制身与增扶的主次。'] : []),
      ...(preferences.actions.latent.length ? [`只见于支藏的取用候选：${show(preferences.actions.latent.map(starText))}。`] : []),
      preferences.actions.limitation, ...preferences.routes.map(route =>
      `${route.effect}，${route.elements.join('、')}列${route.direction === 'favor' ? '喜向' : '忌向'}。${route.condition}。透干 ${show(route.exposed.map(star =>
        `${starText(star)}，同类根 ${show(star.rootPositions.map(rootText))}${star.interference.length ? '，另见' + show(star.interference.map(item => item.pair.text)) : ''}${star.combinations.length ? '，合的线索' + show(star.combinations.map(item => item.characters)) : ''}`))}。藏支 ${show(route.hidden.map(starText))}。`),
      ...preferences.sources.map(source => `出处：${source.book} ${source.chapter ?? ''} ${source.text ?? source.quote ?? ''}`)],
    [...(Number.isInteger(transits.focusYear) ? [`当前选中流年 ${transits.focusYear}（以立春分年）。`, ''] : []),
      ...formatPeriods(transits.luck, '未提供有效大运。'), ...formatPeriods(transits.years, '未提供有效流年。')],
    matters.length ? matters.flatMap(formatMatter) : ['当前时段未触发有足够结构依据的事项推演。'],
    [closing.conclusion, ...closing.pending, '事项推演按盘面关系和时段提出核对方向，现实结果须由实际情况确认。'],
  ];
  return [report.title, '', ...report.sections.flatMap((section, index) =>
    [`【${section.title}】`, ...content[index].filter(line => line !== undefined), ''])].join('\n');
}
