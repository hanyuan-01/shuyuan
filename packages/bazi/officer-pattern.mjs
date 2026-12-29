// 正官格的独立判定路径。输入只取排盘事实；条文定位沿用项目已有判定规格。
// “成立”仅指本路径列出的可观察条件齐备，不推断现实经历或贵贱。
import { hiddenFactsIntegrity } from './pattern.mjs';
import { officerActionContext, OFFICER_ACTION_POLICY } from './officer-actions.mjs';
import { STEMS, STEM_ELEMENT, tenGod } from './stem-branch.mjs';
import { reviewOfficerInteractions } from './officer-interactions.mjs';

const RULE_SET = 'docs/domain/BAZI_PATTERN_DECISION_SPEC.md';
const SPEC_SOURCE = Object.freeze({
  book: '枢元格局判定规格', chapter: '正官格路线', locator: RULE_SET,
  textLayerStatus: 'project_rule_spec',
});
const POSITIONS = { year: '年干', month: '月干', hour: '时干' };
const BRANCH_POSITIONS = { year: '年支', month: '月支', day: '日支', hour: '时支' };
const COLUMNS = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
const ADVERSE_BRANCH = new Set(['六冲', '相刑', '相破']);
const GODS = {
  wealth: ['正财', '偏财'], seal: ['正印', '偏印'],
  officer: ['正官'], hurt: ['伤官'], killing: ['七杀'],
};

const visible = (facts, names) => (facts.visible ?? [])
  .filter(item => names.includes(item.tenGod))
  .map(item => ({ stem: item.stem, tenGod: item.tenGod, key: item.key,
    position: POSITIONS[item.key] ?? item.key }));
const hidden = (facts, names) => Object.entries(facts.hidden ?? {}).flatMap(([key, rows]) =>
  rows.filter(item => names.includes(item.tenGod)).map(item => ({
    stem: item.stem, tenGod: item.tenGod, key, position: BRANCH_POSITIONS[key] ?? key,
  })));
const names = rows => rows.map(item => `${item.position}${item.stem}（${item.tenGod}）`);
const monthAffected = relations => (relations ?? []).filter(item =>
  ADVERSE_BRANCH.has(item.type) && String(item.columns ?? '').includes('月柱'));
const atColumns = (relation, from, to) => {
  const columns = String(relation.columns ?? '').split('×').map(value => value.trim());
  return from.key !== to.key && columns.length === 2
    && columns.includes(COLUMNS[from.key]) && columns.includes(COLUMNS[to.key]);
};
const stemPairs = (relations, sources, targets, type = '天干相克') => (relations ?? [])
  .filter(item => item.field === 'stem' && item.type === type)
  .flatMap(relation => sources.flatMap(from => targets
    .filter(to => relation.label === `${from.stem}克${to.stem}` && atColumns(relation, from, to))
    .map(to => ({ from, to, relation }))));
const combinationsFor = (relations, stems) => (relations ?? [])
  .filter(item => item.type === '天干五合'
    && stems.some(stem => String(item.characters ?? '').includes(stem.stem)
      && String(item.columns ?? '').split('×').map(value => value.trim()).includes(COLUMNS[stem.key])));

function route(id, name, required, blocked, unresolved = []) {
  return {
    id, name, ruleSet: RULE_SET, source: SPEC_SOURCE,
    status: required.some(item => item.status === 'absent') ? 'not_matched'
      : blocked.length ? 'blocked' : unresolved.length ? 'undetermined'
        : required.every(item => item.status === 'present') ? 'supported' : 'undetermined',
    required, blocked, unresolved,
  };
}

/**
 * 对已选定的正官月令格执行项目规格中的五路判定。
 * 不把藏干共见、五合共见或刑冲共见自动算成实际救应。
 */
export function judgeOfficerPattern(pattern, facts, relations = []) {
  const name = pattern?.name ?? pattern?.useName ?? '';
  const normalizedName = name.replace(/（(?:杂气|杂气会支)）$/u, '');
  const selected = normalizedName === '正官格'
    || (!normalizedName || normalizedName === '杂气格') && pattern?.useName === '正官格';
  if (!selected) return null;
  const integrity = hiddenFactsIntegrity(facts);
  if (!integrity.complete) return {
    family: '正官格', status: 'undetermined', ruleSet: RULE_SET, source: SPEC_SOURCE,
    routes: [], blockers: [integrity.reason], reasons: ['四柱藏干事实不完整，不能判正官格成败。'],
  };

  const officer = hidden(facts, GODS.officer).filter(item => item.key === 'month');
  const wealth = visible(facts, GODS.wealth);
  const seals = visible(facts, GODS.seal);
  const hurts = visible(facts, GODS.hurt);
  const killings = visible(facts, GODS.killing);
  const exposedOfficer = visible(facts, GODS.officer);
  const hiddenWealth = hidden(facts, GODS.wealth);
  const hiddenSeal = hidden(facts, GODS.seal);
  const hiddenHurt = hidden(facts, GODS.hurt);
  const hurtOfficer = stemPairs(relations, hurts, exposedOfficer);
  const sealControlsHurt = stemPairs(relations, seals, hurts);
  const wealthControlsSeal = stemPairs(relations, wealth, seals);
  const officerCombines = combinationsFor(relations, exposedOfficer);
  const officerDayCombines = officerCombines.filter(item => String(item.columns).includes('日柱'));
  const officerOtherCombines = officerCombines.filter(item => !String(item.columns).includes('日柱'));
  const killingCombines = combinationsFor(relations, killings);
  const branchRisk = monthAffected(relations);
  const actions = officerActionContext(facts, relations);
  const killingReviews = killings.map(star => ({ star, ...actions.binding(star) }));
  const remainingKillings = killingReviews.filter(item => item.status !== 'bound');
  const wealthSealReviews = wealthControlsSeal.map(pair => ({ ...pair,
    action: actions.control(pair.from, pair.to) }));
  const blockers = [];
  if (!officer.length) blockers.push('月支藏干未见正官，本格身份与实际藏干不一致。');
  if (killings.length) blockers.push(`七杀透出（${names(killings).join('、')}），须另判合杀留官或官杀取清。`);
  if (hurtOfficer.length) blockers.push('透伤官与透正官构成直接克向，须判伤官是否损官及有无针对性救应。');
  else if (hurts.length && officer.length) blockers.push('伤官透出、正官藏于月令；藏透能否形成伤克尚待核。');
  if (officerDayCombines.length) blockers.push('正官与日主五合；另查合官向身与合绊，不按旁干合去官处理。');
  if (officerOtherCombines.length) blockers.push('正官与旁干五合；合绊与合去结果未核，不能直接当作官星仍可用。');
  if (branchRisk.length) blockers.push(`月支逢${branchRisk.map(item => item.type).join('、')}；是否损及格神待核。`);

  const wealthRequired = [
    { id: 'month-officer', status: officer.length ? 'present' : 'absent', evidence: names(officer) },
    { id: 'wealth-exposed', status: wealth.length ? 'present' : 'absent', evidence: names(wealth),
      hiddenEvidence: names(hiddenWealth) },
  ];
  const sealRequired = [
    { id: 'month-officer', status: officer.length ? 'present' : 'absent', evidence: names(officer) },
    { id: 'seal-exposed', status: seals.length ? 'present' : 'absent', evidence: names(seals),
      hiddenEvidence: names(hiddenSeal) },
  ];
  const both = wealth.length && seals.length;
  const routes = [
    route('ZQ32-02', '财生官', wealthRequired,
      killings.length ? ['财可能转滋七杀，所生官星主线未清。'] : [],
      hurts.length ? ['伤官透出，须判断财能否解伤且官仍存。'] : []),
    route('ZQ32-08', '正官配印', sealRequired,
      wealthControlsSeal.length ? ['财透克印，印能否继续护官须重算。'] : [],
      hurts.length ? ['印是否制住伤官并保存同一官星须核。'] : []),
    route('cheng-guan-cai-yin', '财印双辅', [...wealthRequired, sealRequired[1]],
      wealthControlsSeal.length ? ['财印透干相克，不能仅凭二者俱见判相辅。'] : [],
      both && branchRisk.length ? ['月支受刑冲破后财印是否仍可辅官须核。'] : []),
    route('OFFICER-ROUTE-TRANSFORM-TO-SEAL', '官化印', [
      { id: 'officer-exposed', status: exposedOfficer.length ? 'present' : 'absent', evidence: names(exposedOfficer) },
      sealRequired[1],
    ], [], exposedOfficer.length && seals.length ? ['官生印的承接与官星是否仍为所用待核。'] : []),
    route('ZQ32-09', '合杀留官', [
      { id: 'killing-exposed', status: killings.length ? 'present' : 'absent', evidence: names(killings) },
      { id: 'killing-combined', status: killingCombines.length ? 'present' : 'absent',
        evidence: killingCombines.map(item => `${item.characters}（${item.columns}）`) },
      { id: 'officer-retained', status: officer.length ? 'present' : 'absent', evidence: names(officer) },
    ], [], killingCombines.length ? ['五合存在不等于七杀已去；须核合去方向与官星存留。'] : []),
  ];
  // Link every rescue to the particular attacker and officer. A seal that
  // controls another occurrence of the same stem is not this failure's rescue.
  const damageReviews = hurtOfficer.map((damage, index) => {
    const rescuers = sealControlsHurt.filter(action => action.to.key === damage.from.key);
    const rescueOptions = rescuers.map(action => {
      const counteractions = wealthSealReviews.filter(counter => counter.to.key === action.from.key
        && actions.binding(counter.from).status !== 'bound');
      const effect = actions.control(action.from, action.to, counteractions);
      return {
        ruleId: 'jiu-guan-shang-yin', actor: action.from,
        controlledAttacker: action.to, preservedOfficer: damage.to,
        status: effect.status === 'effective' ? 'effective_under_policy' : 'obstructed_candidate',
        counteractions, combinations: actions.combos(action.from),
        requiredResult: '印制住本条伤官，且同一正官仍可用',
        actionVerified: effect.status === 'effective', action: effect,
      };
    });
    const damageAction = actions.control(damage.from, damage.to);
    const rescued = rescueOptions.some(option => option.actionVerified)
      && !officerCombines.length;
    return {
      id: `officer-damage-${index + 1}`, ruleId: 'bai-guan-shang',
      cause: 'stem_hurt_officer', status: rescued ? 'rescued_under_policy'
        : damageAction.status === 'effective' && !rescueOptions.length
          ? 'damaged_under_policy' : 'effect_undetermined',
      attacker: damage.from, target: damage.to,
      source: SPEC_SOURCE,
      rescueOptions, damageAction,
      unresolved: rescued ? [] : [...damageAction.unresolved,
        ...rescueOptions.filter(option => !option.actionVerified).flatMap(option => option.action.unresolved)],
    };
  });
  const hurtStem = STEMS.find(stem => tenGod(facts.dayStem, stem) === '伤官');
  const branchHurt = (facts.combinations ?? []).filter(item => item.complete
    && ['三合', '三会'].includes(item.type)
    && item.element === STEM_ELEMENT[hurtStem]);
  for (const [index, bureau] of branchHurt.entries()) {
    const target = officer[0];
    if (!target) continue;
    const attacker = { stem: hurtStem, tenGod: '伤官', key: 'month', position: `${bureau.name ?? bureau.type}支局` };
    const rescueOptions = seals.map(seal => {
      const counteractions = wealthSealReviews.filter(counter => counter.to.key === seal.key
        && actions.binding(counter.from).status !== 'bound');
      const unresolved = [
        ...(!actions.rooted(seal) ? ['制局之印未见同干藏根'] : []),
        ...(actions.combos(seal).length ? ['制局之印另参与五合'] : []),
        ...(counteractions.length ? ['同一制局印受财牵制'] : []),
        '印是否足以制住整个食伤局并保存同一官星尚未核定',
      ];
      return { ruleId: 'jiu-guan-shang-yin', actor: seal, controlledAttacker: attacker,
        preservedOfficer: target, counteractions, combinations: actions.combos(seal),
        actionVerified: unresolved.length === 0,
        status: unresolved.length ? 'obstructed_candidate' : 'effective_under_policy',
        action: { status: unresolved.length ? 'undetermined' : 'effective', unresolved,
          policy: OFFICER_ACTION_POLICY },
      };
    });
    const rescued = rescueOptions.some(option => option.actionVerified);
    damageReviews.push({ id: `officer-branch-damage-${index + 1}`, ruleId: 'ZQ32-08',
      cause: 'complete_bureau_hurt_officer', attacker, target, bureau, source: SPEC_SOURCE,
      status: rescued ? 'rescued_under_policy' : 'effect_undetermined',
      rescueOptions,
      unresolved: rescued ? [] : ['完整会伤局已识别，是否损官及印制局的相对作用尚未确定'],
    });
  }
  const rootEvidence = (facts.roots?.byVisibleStem ?? []).filter(item =>
    [...GODS.officer, ...GODS.wealth, ...GODS.seal, '日主'].includes(item.tenGod))
    .map(item => ({ key: item.key, stem: item.stem, tenGod: item.tenGod,
      exactRoots: item.exactRoots, sameElementRoots: item.sameElementRoots,
      evidenceComplete: item.evidenceComplete }));
  // Visible 克向 identifies the route, but by itself does not prove that the
  // officer was damaged or that the seal fully removed the damaging star.
  // Keep both outcomes open until an action result is supported independently.
  const hurtRoute = hurtOfficer.length > 0
    ? sealControlsHurt.length ? 'rescue_candidate' : 'failure_candidate' : 'not_triggered';
  const clean = officer.length && !killings.length && !hurts.length
    && !officerCombines.length && !branchRisk.length
    && !wealthControlsSeal.length && !branchHurt.length;
  const allHurtRescued = damageReviews.length > 0
    && damageReviews.every(item => item.status === 'rescued_under_policy');
  const activeFailure = damageReviews.some(item => item.status === 'damaged_under_policy');
  const unresolvedDamage = damageReviews.some(item => item.status === 'effect_undetermined');
  const killCleared = killings.length > 0 && remainingKillings.length === 0;
  // The recorded sequence rule distinguishes hurt -> wealth -> officer from
  // wealth first and hurt later. Record the concrete stars, not only labels.
  const wealthBridge = hurts.flatMap(hurt => wealth
    .filter(finance => hurt.key === 'year' && finance.key === 'month')
    .map(finance => ({
      ruleId: 'ZQ21-A02', hurt, finance, officer,
      rootedWealth: actions.rooted(finance),
      financeCombined: actions.combos(finance),
      status: 'undetermined',
      policy: OFFICER_ACTION_POLICY,
      limitation: '本项按年伤月财的生克先后作结构解释，不把同见伤官与财当作自动救应。',
    })));
  const bridgeSupported = wealthBridge.some(item => item.status === 'supported_under_policy');
  routes.push(route('ZQ21-A02', '财解伤而生官', [
    { id: 'hurt-before-wealth', status: wealthBridge.length ? 'present' : 'absent',
      evidence: wealthBridge.map(item => `${item.hurt.position}${item.hurt.stem}→${item.finance.position}${item.finance.stem}→月令官`) },
  ], [], wealthBridge.length && !bridgeSupported ? ['财根、财合或伤官直接克官存在未解条件'] : []));
  if (bridgeSupported) {
    const bridge = routes.at(-1);
    bridge.status = 'supported';
    bridge.ruleNature = OFFICER_ACTION_POLICY.nature;
    bridge.actionEvidence = wealthBridge;
  }
  const clearedKillRoute = routes.find(item => item.id === 'ZQ32-09');
  if (killCleared && !officerCombines.length) {
    clearedKillRoute.status = 'supported';
    clearedKillRoute.unresolved = [];
    clearedKillRoute.actionEvidence = killingReviews;
    clearedKillRoute.ruleNature = OFFICER_ACTION_POLICY.nature;
  }
  if (allHurtRescued) {
    const sealRoute = routes.find(item => item.id === 'ZQ32-08');
    sealRoute.status = 'supported';
    sealRoute.blocked = [];
    sealRoute.unresolved = [];
    sealRoute.actionEvidence = damageReviews;
    sealRoute.ruleNature = OFFICER_ACTION_POLICY.nature;
  }
  const wealthSealBindings = wealth.flatMap(star => {
    const binding = actions.binding(star);
    return binding.status === 'bound' && binding.actors.some(actor =>
      seals.some(seal => seal.key === actor.key)) ? [{ star, ...binding }] : [];
  });
  if (wealthSealBindings.length) {
    const dual = routes.find(item => item.name === '财印双辅');
    dual.status = 'blocked';
    dual.blocked.push('财印互合，按独立合绊口径不再计作双辅。');
    dual.actionEvidence = wealthSealBindings;
  }
  routes.push({
    ...route('ZQ32-04', '财印相合失辅', [
      { id: 'wealth-seal-bound', status: wealthSealBindings.length ? 'present' : 'absent',
        evidence: wealthSealBindings.flatMap(item => item.pairs.map(pair => pair.characters)) },
    ], []),
    effect: '只否定受合财印的双辅路线，不把全盘自动判为格败',
    ruleNature: OFFICER_ACTION_POLICY.nature,
    actionEvidence: wealthSealBindings,
  });
  const rescueCounteractions = damageReviews.flatMap(damage => damage.rescueOptions
    .flatMap(option => option.counteractions.map(counter => ({
      damageId: damage.id, seal: option.actor, finance: counter.from,
      action: counter.action,
    }))));
  routes.push({
    ...route('ZQ32-10', '印救伤官受财牵制', [
      { id: 'seal-rescue-present', status: damageReviews.some(item => item.rescueOptions.length) ? 'present' : 'absent' },
      { id: 'same-seal-targeted-by-wealth', status: rescueCounteractions.length ? 'present' : 'absent' },
    ], [], rescueCounteractions.filter(item => item.action.status !== 'effective')
      .flatMap(item => item.action.unresolved)),
    effect: '财必须指向同一救印；未解财破印时不认定该印已救官',
    actionEvidence: rescueCounteractions,
    ruleNature: OFFICER_ACTION_POLICY.nature,
  });
  const splitRescues = damageReviews.flatMap(damage => damage.rescueOptions
    .filter(option => option.actionVerified).flatMap(option => wealthSealBindings
      .filter(binding => binding.actors.every(actor => actor.key !== option.actor.key))
      .map(binding => ({ damageId: damage.id, binding,
        controllingSeal: option.actor, controlledHurt: option.controlledAttacker,
        preservedOfficer: option.preservedOfficer }))));
  routes.push({
    ...route('ZQ32-11', '合财与制伤分工', [
      { id: 'independent-seals-remove-wealth-and-control-hurt',
        status: splitRescues.length ? 'present' : 'absent' },
    ], []),
    actionEvidence: splitRescues,
    effect: '不同印星分别合绊财与制同一伤官，禁止同一颗印同时承担已受绊和有效制伤',
    ruleNature: OFFICER_ACTION_POLICY.nature,
    limitation: '仅为透干作用结构；原文会伤之支局必须另外满足，半合不代替完整会局。',
  });
  const transformRoute = routes.find(item => item.name === '官化印');
  const useSeal = ['正印格', '偏印格'].includes(pattern?.useName);
  if (useSeal && seals.some(actions.rooted) && !hurts.length && !remainingKillings.length
      && !wealthControlsSeal.length && !officerOtherCombines.length && !branchRisk.length) {
    transformRoute.status = 'undetermined';
    transformRoute.unresolved = ['已见取用转移及印根；官是否实际化而为印、财是否适用尚未核定'];
    transformRoute.transition = { from: '正官格', to: pattern.useName,
      nature: '取用转移，非天干五合化气', source: SPEC_SOURCE };
  }
  // A route must satisfy the actual action clause, not just star coexistence.
  const effectRequirements = {
    'ZQ32-02': '财实际生助所用正官',
    'ZQ32-08': '印实际护住所用正官',
    'cheng-guan-cai-yin': '财生同一官、印护同一官且两不相碍',
  };
  for (const item of routes) {
    if (!effectRequirements[item.id]) continue;
    item.required.push({ id: 'effective-action-chain', requirement: effectRequirements[item.id],
      status: 'undetermined', evidence: { monthOfficer: names(officer),
        wealth: names(wealth), seal: names(seals) },
      reason: '透干、根气和五行方向均已记录，不能仅凭共见判实际作用成立' });
    if (item.status === 'supported') item.status = 'undetermined';
    if (item.status !== 'not_matched') item.unresolved.push(effectRequirements[item.id]);
  }
  const supported = routes.filter(item => item.status === 'supported');
  const clearGate = officer.length && !remainingKillings.length && !officerCombines.length && !branchRisk.length;
  const status = clearGate && allHurtRescued ? 'rescued'
    : clearGate && activeFailure && !unresolvedDamage ? 'unformed'
      : clearGate && killCleared && !hurts.length ? 'rescued'
        : clearGate && bridgeSupported ? 'rescued'
        : clean && supported.length ? 'formed' : 'undetermined';
  const reasons = status === 'formed'
    ? [`月令正官见${supported.map(item => item.name).join('、')}的透干辅佐；未见本路径所列透伤、透杀、官合及月支刑冲破。`]
    : status === 'rescued' ? [bridgeSupported ? '年伤月财、财有根且未合绊，按先后转生口径列财解伤生官。'
      : killCleared ? '按独立无争合的合绊口径去杀留官。'
      : '每一条已识别的伤官克官路线均有针对同一伤官的有效印制，未见未解破因。']
      : status === 'unformed' ? ['按位置与根气作用口径，伤官有效克官且无对应有效印救。']
        : [...blockers, ...routes.filter(item => item.status === 'undetermined')
          .map(item => `${item.name}：${[...item.required.filter(check => check.status === 'undetermined')
            .map(check => check.requirement ?? check.id), ...item.unresolved].filter((value, index, all) => all.indexOf(value) === index).join('；')}`)];
  return {
    family: '正官格', status, ruleSet: RULE_SET, source: SPEC_SOURCE, routes,
    interactions: reviewOfficerInteractions(facts, relations),
    evidence: {
      monthOfficer: names(officer), exposedOfficer: names(exposedOfficer),
      wealth: names(wealth), seal: names(seals), hurt: names(hurts),
      hiddenHurt: names(hiddenHurt), killing: names(killings),
      hurtOfficer: hurtOfficer.map(item => `${item.from.stem}克${item.to.stem}`),
      sealControlsHurt: sealControlsHurt.map(item => `${item.from.stem}克${item.to.stem}`),
      wealthControlsSeal: wealthControlsSeal.map(item => `${item.from.stem}克${item.to.stem}`),
      branchRisk: branchRisk.map(item => `${item.type}（${item.columns}）`),
      branchHurt: branchHurt.map(item => ({ type: item.type, element: item.element, name: item.name })),
    },
    hurtRoute, damageReviews, killingReviews, wealthSealReviews, rootEvidence, blockers, reasons,
    operationalPolicy: OFFICER_ACTION_POLICY, wealthSealBindings, wealthBridge,
    unresolvedCriteria: routes.filter(item => item.status === 'undetermined').map(item => ({
      ruleId: item.id, route: item.name,
      required: item.required.filter(check => check.status === 'undetermined'),
      unresolved: item.unresolved,
    })),
    conclusionNature: ['rescued', 'unformed'].includes(status)
      ? 'program_operational_interpretation' : 'registered_route_conditions',
    combinationReview: { officerWithDayMaster: officerDayCombines,
      officerWithOtherStems: officerOtherCombines, killingCombinations: killingCombines },
    limitations: [
      '透藏与五行生克是结构事实；定性轻重及实际作用仍按各条未决条件保留。',
      '藏伤与藏杀不直接计作透伤破官或透杀混官；岁运另行重算。',
    ],
  };
}
