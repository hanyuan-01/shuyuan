import { validatePatternInput } from './input-validation.mjs';
import { computeNatalFacts } from './natal-facts.mjs';
import { analyzeWholeChart } from './whole-chart.mjs';
import { useByClimate } from './use-god.mjs';
import { analyzeLuck } from './luck-analysis.mjs';
import { assessTransits } from './transit-assessment.mjs';
import { collectPillarEvidence } from './pillar-evidence.mjs';
import { selectClimateRule } from './climate-rules.mjs';
import { QIONGTONG_SOURCE } from './qiongtong-table.mjs';
import calendar from './vendor/lunar-javascript-1.7.7.cjs';

const COLD = '亥子丑';
const HOT = '巳午未';
const CLIMATE_STATUS = {
  supported: '已具备所列条件', contested: '有牵制', visible_without_root: '透而同类根尚待',
  hidden_only: '目前只见藏支', absent: '已知范围未见', placement_missing: '已有此干，透藏位置条件未满足',
  condition_missing: '前置条件未满足', condition_unknown: '前置条件待核', reference_only: '条文候选待核',
};
const name = star => `${star.position}${star.branch && star.position.endsWith('柱支') ? star.branch + '藏' : ''}${star.stem}`;
const join = list => list.length ? list.join('、') : '未见';
const unique = list => [...new Set(list)];
const PHASE_TERMS = { 乙酉: '秋分', 丙子: '冬至', 癸辰: '谷雨' };
const HALF_MONTH = new Set(['乙午', '壬丑', '癸未']);
const BRANCH_GROUPS = { 木: ['亥卯未', '寅卯辰'], 火: ['寅午戌', '巳午未'],
  金: ['巳酉丑', '申酉戌'], 水: ['申子辰', '亥子丑'], 土: ['辰戌丑未'] };

function climatePhase(facts, options) {
  const cell = facts.dayStem + facts.month.branch;
  const term = PHASE_TERMS[cell];
  if (!term && !HALF_MONTH.has(cell)) return null;
  if (!term) {
    const day = facts.month.dayInMonth;
    return { phase: day == null ? null : day <= 15 ? 'before' : 'after',
      label: '原条分上下半月。本项目以交节第1至15日为前段，第16日起为后段。' };
  }
  const boundaries = [options.birthAt, options.birthAtThrough ?? options.birthAt];
  const phases = boundaries.map(value => {
    const match = typeof value === 'string' && /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)\+08:00$/u.exec(value);
    if (!match || !Number.isFinite(Date.parse(value))) return null;
    const solar = calendar.Solar.fromYmdHms(...match.slice(1).map(Number));
    const lunar = solar.getLunar();
    if (solar.toYmdHms() !== value.slice(0, 19).replace('T', ' ')
      || lunar.getMonthZhiExact() !== facts.month.branch) return null;
    const termAt = lunar.getJieQiTable()[term]?.toYmdHms();
    return termAt ? { termAt, phase: solar.toYmdHms() < termAt ? 'before' : 'after' } : null;
  });
  const sameTerm = phases[0] && phases[1] && phases[0].termAt === phases[1].termAt;
  return {
    phase: sameTerm && boundaries[0] <= boundaries[1] && phases[0].phase === phases[1].phase ? phases[0].phase : null,
    label: `原条按${term}交节分段。${phases[0] ? `${term} ${phases[0].termAt}（北京时间）。` : '缺可核对的北京时间。'}`,
  };
}

function evaluateDependency(test, { stars, hidden, complete, phase, rows }) {
  if (test.startsWith('#')) {
    const wanted = test.slice(1);
    return { pass: phase?.phase ? phase.phase === wanted : null, detail: wanted === 'before' ? '须出生在前段' : '须出生在后段' };
  }
  const match = /^(!?)([@+?^%]?)(.+)$/u.exec(test);
  const [, negative, kind, value] = match;
  const present = kind === '@' ? BRANCH_GROUPS[value].some(group => [...group].every(branch => hidden.some(star => star.branch === branch)))
    : kind === '%' ? [...value].every(branch => hidden.some(star => star.branch === branch))
    : kind === '+' ? stars.some(star => value.includes(star.stem))
      : kind === '?' || negative && !kind ? [...stars, ...hidden].some(star => value.includes(star.stem))
        : kind === '^' ? stars.some(star => value.includes(star.stem) && star.availableRoots.length)
          : rows.some(row => row.stem === value && row.status === 'supported');
  const detail = kind === '@' ? `${value}局支位须${negative ? '未齐' : '齐备'}`
    : kind === '%' ? `${value}支位须${negative ? '未齐' : '齐备'}`
    : kind === '+' ? (negative ? `无${value}透干` : `见${value}之一透干`)
      : kind === '^' ? `${value}透且有可列根位`
        : negative ? `全盘未见${value}` : kind === '?' ? `见${value}之一透或藏` : `${value}先满足取用条件`;
  if (!kind && !negative && !present && rows.some(row => row.stem === value && row.status === 'condition_unknown')) {
    return { pass: null, detail };
  }
  return { pass: present ? !negative : complete ? Boolean(negative) : null, detail };
}

function seasonalEvidence(facts, observed) {
  const branch = facts.month.branch;
  const baseline = COLD.includes(branch) ? '冬令偏寒' : HOT.includes(branch) ? '夏令偏热'
    : branch === '寅' ? '初春，仍要核余寒' : '春秋过渡，寒热须看全盘';
  const evidence = element => ({
    exposed: observed.stars.filter(star => star.element === element).map(name),
    connected: observed.stars.filter(star => star.element === element &&
      star.availableRoots.length && !star.combinations.length).map(name),
    hidden: observed.hidden.filter(star => star.element === element).map(name),
  });
  const warming = evidence('火');
  const cooling = evidence('水');
  const wetEarth = observed.hidden.filter(star => '辰丑'.includes(star.branch) && star.level === '本气').map(name);
  const dryEarth = observed.hidden.filter(star => '未戌'.includes(star.branch) && star.level === '本气').map(name);
  const heat = warming.connected.length ? `见透火 ${join(warming.connected)} 及可列根位` : warming.exposed.length
    ? `见透火 ${join(warming.exposed)}，根位或合牵仍须核对`
    : warming.hidden.length ? '火主要见于藏支' : '日干以外未见明火或藏火';
  const water = cooling.connected.length ? `见透水 ${join(cooling.connected)} 及可列根位` : cooling.exposed.length
    ? `见透水 ${join(cooling.exposed)}，根位或合牵仍须核对`
    : cooling.hidden.length ? '水主要见于藏支' : '日干以外未见明水或藏水';
  return { baseline, warming, cooling, wetEarth, dryEarth, dayStem: facts.dayStem,
    summary: `${baseline}。日干${facts.dayStem}单列。暖源${heat}；冷润线索${water}。辰丑湿土参照 ${join(wetEarth)}；未戌燥土参照 ${join(dryEarth)}。`,
    scope: '寒暖以节令为起点，结合原局火水的透藏、同类根位及牵制。湿燥土为项目参照，调候取用还须据本日月条文。' };
}

function evaluateClimate(rule, source, observed, complete, phase) {
  const { stars, hidden } = observed;
  if (!rule) {
    return (source.candidates ?? []).map(stem => ({
      key: `reference-${stem}`, stem, role: '条文候选', status: 'reference_only',
      meaning: '本条尚无经核定的完整取用判据',
      exposed: stars.filter(star => star.stem === stem).map(name),
      concealed: hidden.filter(star => star.stem === stem).map(name), contacts: [], evidence: [],
    }));
  }
  const rows = [];
  for (const [index, [stem, role, meaning, placement, dependency, rootBranches]] of rule.wants.entries()) {
    const exposed = stars.filter(star => star.stem === stem);
    const concealed = hidden.filter(star => star.stem === stem);
    const reversals = stars.filter(star => rule.blockers[stem]?.includes(star.stem));
    const candidates = exposed.map(star => ({
      name: name(star), roots: star.availableRoots.filter(root => !rootBranches || rootBranches.includes(root.branch)).map(name),
      contacts: [
        ...star.combinations.map(relation => ({ text: `${name(star)}见${relation.characters}五合`, columns: relation.columns })),
        ...(star.roots.length && !star.availableRoots.length ? [{
          text: `${name(star)}同类根位均见冲刑害破`,
          columns: unique(star.roots.flatMap(root => root.disturbedBy.flatMap(relation => relation.columns))),
        }] : []),
      ],
    }));
    const controls = reversals.map(star => ({ text: `${name(star)}透，有制${stem}方向`, columns: [star.id] }));
    const placed = placement === 'hidden' ? concealed.some(star =>
      !star.disturbedBy.length && (!rootBranches || rootBranches.includes(star.branch)))
      : candidates.some(star => !star.contacts.length && (placement === 'visible' || star.roots.length));
    const any = exposed.length || concealed.length;
    const rootRisks = placement === 'hidden' ? concealed.flatMap(star => star.disturbedBy.map(relation =>
      ({ text: `${name(star)}见${relation.characters}${relation.type}`, columns: relation.columns }))) : [];
    const contacts = [...controls, ...candidates.flatMap(star => star.contacts), ...rootRisks];
    const conditions = (Array.isArray(dependency) ? dependency : dependency ? [dependency] : [])
      .map(condition => evaluateDependency(condition, { stars, hidden, complete, phase, rows }));
    const condition = [...conditions.map(item => item.detail), ...(rootBranches ? [`根位限定在${rootBranches}`] : [])].join('，');
    const status = conditions.some(item => item.pass === false) ? 'condition_missing'
        : conditions.some(item => item.pass === null) ? 'condition_unknown'
        : placement === 'review' ? 'reference_only'
        : !any ? complete ? 'absent' : 'condition_unknown'
          : controls.length || !placed && contacts.length ? 'contested'
            : placed && complete ? 'supported' : placed ? 'condition_unknown'
              : exposed.length ? placement === 'hidden' ? 'placement_missing' : 'visible_without_root' : 'hidden_only';
    rows.push({ key: `${rule.id}-${index}`, stem, role, status, meaning, condition, conditions,
      exposed: exposed.map(name), concealed: concealed.map(name), evidence: unique(candidates.flatMap(star => star.roots)),
      contacts, columns: unique([...exposed.map(star => star.id), ...concealed.map(star => star.column)]),
      source: rule.source });
  }
  return rows;
}

function comparePeriod(facts, rule, source, period, before, active, phase) {
  if (!period.incoming) return period;
  const observed = collectPillarEvidence(facts, active);
  const readings = evaluateClimate(rule, source, observed, facts.complete, phase);
  const changes = readings.flatMap(item => {
    const prior = before.find(other => other.key === item.key);
    const touched = item.columns?.includes(period.id) || item.contacts.some(contact => contact.columns.includes(period.id));
    if (prior.status !== item.status) return [{ ...item, prior: prior.status, kind: 'state_change' }];
    if (touched) return [{ ...item, prior: prior.status, kind: 'placement_touch' }];
    return [];
  });
  const exposures = observed.stars.filter(star => star.id === period.id && ['水', '火'].includes(star.element)).map(name);
  const reserves = observed.hidden.filter(star => star.column === period.id && ['水', '火'].includes(star.element)).map(name);
  const climate = seasonalEvidence(facts, observed);
  return { ...period, climate, readings, changes, exposures, reserves };
}

function climateMatters(period, facts, sex) {
  if (!facts.complete || !/^\d+(?:–\d+)?$/u.test(period.when)) return [];
  const turning = (period.changes ?? []).filter(change => change.kind === 'state_change' &&
    (change.status === 'supported' || change.prior === 'supported'));
  if (!turning.length) return [];
  const topics = [
    ['学业与训练', ['正印', '偏印'], ['support', 'control'],
      '若已有课程、备考或技能计划，核对师资、时间和训练安排能否接续。'],
    ['事业与考核', ['正官', '七杀'], ['support', 'control'],
      '若已有工作职责或考核，核对任务要求与可用资源能否匹配。'],
    ['项目交付', ['食神', '伤官'], ['support', 'control'],
      '若已有项目或作品，核对产出节奏、审核和交付条件。'],
    ['经营与资源安排', ['正财', '偏财'], ['support', 'control'],
      '若已有经营或收入安排，核对交付条件、资源投入和收支周期。'],
  ];
  const changes = turning.map(change => ({
    stem: change.stem, meaning: change.meaning, before: change.prior, after: change.status, source: change.source,
  }));
  const base = { scope: period.scope, when: period.when, pillar: period.pillar, status: 'conditional_scenario',
    basis: '项目事项映射', changes };
  const matters = topics.flatMap(([topic, gods, actions, interpretation]) => {
    const impacts = period.impacts.filter(impact => gods.includes(impact.targetGod) && actions.includes(impact.stem.status));
    if (!impacts.length) return [];
    return [{ ...base, topic, interpretation, effects: impacts.map(impact => impact.stem.text) }];
  });
  const partnerStars = sex === 'male' ? ['正财', '偏财'] : sex === 'female' ? ['正官', '七杀'] : [];
  const partner = facts.hidden.byPillar.day.filter(star => partnerStars.includes(star.tenGod));
  const contacts = period.impacts.find(impact => impact.key === 'day').relations
    .filter(relation => relation.type === '六合' || relation.type === '六冲');
  if (partner.length && contacts.length) {
    matters.push({ ...base, topic: '关系与共同安排',
      interpretation: '若已有伴侣或共同生活计划，可核对时间分配、相处安排与分工。',
      effects: [...partner.map(star => `${name(star)}为${star.tenGod}`),
        ...contacts.map(relation => `岁运与日支见${relation.characters}${relation.type}`)] });
  }
  return matters;
}

export function buildClimateReport(pillars, options = {}) {
  const school = 'climate';
  const input = validatePatternInput(pillars, options);
  if (input.status !== 'ok') return { school, ...input, sections: [] };
  const facts = computeNatalFacts(pillars, input.patternOptions);
  const source = useByClimate(pillars);
  const rule = selectClimateRule(facts.dayStem, facts.month.branch, source);
  const phase = climatePhase(facts, options);
  const observed = collectPillarEvidence(facts, []);
  const whole = seasonalEvidence(facts, observed);
  const readings = evaluateClimate(rule, source, observed, facts.complete, phase);
  const years = Array.isArray(options.years) ? options.years.filter(row => row != null && row !== '') : [];
  if (Number.isInteger(options.flowYear) && !years.some(row => Number(row?.year ?? row) === options.flowYear)) years.push(options.flowYear);
  const cycles = Array.isArray(options.cycles) ? options.cycles.filter(Boolean) : [];
  const schedule = analyzeLuck(pillars, cycles, { years });
  const transits = assessTransits({ pillars, whole: analyzeWholeChart({ facts }), luckSection: schedule, hiddenRule: facts.hidden.rule });
  const luck = transits.luck.map(row => comparePeriod(facts, rule, source, row, readings, [row], phase));
  const annual = transits.years.map(row => {
    const cycle = row.context?.status === 'available' ? luck.find((item, index) =>
      item.pillar === row.context.pillar && schedule.luck[index].startYear != null && schedule.luck[index].endYear != null
      && Number(row.when) >= schedule.luck[index].startYear && Number(row.when) <= schedule.luck[index].endYear) : null;
    return comparePeriod(facts, rule, source, row, cycle?.readings ?? readings, cycle ? [cycle, row] : [row], phase);
  });
  const matters = [...luck, ...annual].flatMap(row => climateMatters(row, facts, options.sex));
  const pending = [
    ...(!facts.complete ? ['时柱未知，已知三柱用于列证据，完整取用条件须补时柱后核对。'] : []),
    ...(phase && !phase.phase ? ['出生时刻的节气前后段未核定，依赖分段的取用分别保留。'] : []),
    ...(!rule ? ['所用条文尚未建立逐项可执行条件。原局和岁运寒暖可列，条文候选仅供核对。'] : []),
    ...(annual.some(row => row.context?.status === 'overlapping_cycles') ? ['有流年落在重叠大运，先保留流年单独作用。'] : []),
    ...(annual.some(row => row.context?.status === 'missing_cycle') ? ['有流年未匹配大运，先保留流年单独作用。'] : []),
    ...(schedule.issues ?? []).map(issue => issue.message),
    '调候以节令及条文条件作传统解读。结构变化落实到实际事项，须同时有盘面专题触及和现实条件。',
  ];
  return { school, title: '调候派综合报告', status: rule && facts.complete && (!phase || phase.phase) ? 'assessed' : 'conditional', sections: [
    { title: '排盘与口径', data: { pillars, basis: input.basis, facts } },
    { title: '月令调候依据', data: { source, rule, phase } },
    { title: '全盘寒暖燥湿', data: whole },
    { title: '调候取用与牵制', data: readings },
    { title: '大运流年调候变化', data: { luck, years: annual, focusYear: options.flowYear ?? null } },
    { title: '具体事项', data: matters },
    { title: '结论与待确认', data: pending },
  ] };
}

export function climateReportToText(report) {
  if (report.status === 'invalid_input') return `【调候派综合报告】\n${report.reason}`;
  const [chart, { rule, source, phase }, whole, readings, transits, matters, pending] = report.sections.map(section => section.data);
  const route = item => `${item.role}${item.stem}（${item.meaning}）${CLIMATE_STATUS[item.status]}。`
    + `透 ${join(item.exposed)}，藏 ${join(item.concealed)}${item.evidence.length ? '，可列同类根 ' + join(item.evidence) : ''}。`
      + `${item.conditions?.length ? item.conditions.map(check => check.detail + '（'
        + (check.pass === null ? '待核' : check.pass ? '满足' : '未满足') + '）').join('，') + '。'
        : item.condition ? item.condition + '。' : ''}${item.contacts.map(contact => contact.text + '。').join('')}`;
  const place = rule?.source ?? { ...QIONGTONG_SOURCE, heading: source.heading, line: source.line, level: source.precision };
  const periodLines = row => [
    `── ${row.scope} ${row.when}${row.pillar ? ' ' + row.pillar : ''}`,
    ...(row.climate ? [
      row.context?.status === 'available' ? `与${row.context.pillar}大运合看。` : '',
      row.climate.summary,
      `本期水火线索：透干 ${join(row.exposures)}，支藏 ${join(row.reserves)}。`,
      ...row.changes.map(item => item.kind === 'state_change'
        ? `${item.stem}由「${CLIMATE_STATUS[item.prior]}」转为「${CLIMATE_STATUS[item.status]}」。${route(item)}`
        : `本期触及${item.stem}，当前条件状态延续。${route(item)}`),
      ...(!row.changes.length ? ['本期未见已登记调候条件发生变化。'] : []),
    ] : [row.summary]), '',
  ];
  const content = [
    [Object.entries({year:'年',month:'月',day:'日',hour:'时'}).map(([key, label]) =>
      `${label}柱 ${chart.pillars[key] ? chart.pillars[key].stem + chart.pillars[key].branch : '未知'}`).join('　'),
    `藏干表 ${chart.basis.hiddenRule}。月令用节气月。${chart.basis.dayInMonth ? '交节后第 ' + chart.basis.dayInMonth + ' 日。' : ''}`],
    [rule?.purpose ?? source.reason, ...(phase ? [phase.label, `出生分段：${phase.phase === 'before' ? '前段' : phase.phase === 'after' ? '后段' : '待核'}。`] : []),
      `出处：${place.book} ${place.heading ?? ''} ${place.edition} ${place.level ?? ''}${place.line ? '，录文第 ' + place.line + ' 行' : ''}。`,
      ...(rule ? [`条文定位「${rule.anchor}」。`, ...(rule.seasonal && source.precision === '逐月' ? ['本月专段另论其特定条件，当前条目引自季节合论。'] : [])]
        : (source.candidateEvidence ?? []).map(item => `候选「${item.phrase}」，上下文适用条件待核。`))],
    [whole.summary, whole.scope, `明透火 ${join(whole.warming.exposed)}，支藏火 ${join(whole.warming.hidden)}。`,
      `明透水 ${join(whole.cooling.exposed)}，支藏水 ${join(whole.cooling.hidden)}。`],
    readings.length ? readings.map(route) : ['现有资料未提供可列的逐月取用候选。'],
    [...(Number.isInteger(transits.focusYear) ? [`当前选中流年 ${transits.focusYear}（以立春分年）。`] : []),
      ...(transits.luck.length ? transits.luck.flatMap(periodLines) : ['未提供大运。']),
      ...(transits.years.length ? transits.years.flatMap(periodLines) : ['未提供流年。'])],
    matters.length ? matters.flatMap(item => [
      `── ${item.scope} ${item.when} ${item.pillar} · ${item.topic}`,
      `调候引动 ${item.changes.map(change => `${change.stem}${change.meaning}由「${CLIMATE_STATUS[change.before]}」转为「${CLIMATE_STATUS[change.after]}」`).join('、')}。`,
      `原局接点 ${item.effects.join('。')}。`, item.interpretation, '',
    ]) : ['本次未同时命中明确调候条件变化与独立事项接点，岁运解读保留在结构层面。'],
    pending,
  ];
  return [report.title, '', ...report.sections.flatMap((section, index) => [
    `【${section.title}】`, ...content[index].filter(Boolean), '',
  ])].join('\n');
}
