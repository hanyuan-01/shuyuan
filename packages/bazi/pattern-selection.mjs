// Collect the existing month, exceptional and outer-pattern routes without
// allowing any candidate to replace the month base or imply formation.
const SPECIAL_SYSTEMS = Object.freeze([
  ['专旺', 'dominant'], ['从格', 'follow'], ['从化', 'transform'],
]);

function sourceFormation(route) {
  const conditions = route.required ?? route.conditions ?? route.checks ?? [];
  const conditionValue = check => check.met ?? check.pass ?? check.present;
  const failed = [...conditions.filter(check => conditionValue(check) === false),
    ...(route.forbidden ?? []).filter(check => conditionValue(check) === true)];
  const state = route.established === true ? 'formed'
    : ['source_condition_failed', 'blocked_candidate'].includes(route.status) ? 'unformed'
      : ['textual_conflict', 'source_disagreement', 'source_note_only', 'undetermined'].includes(route.status) ? 'undetermined'
        : ['not_matched', 'not_applicable', 'not_detected', 'rejected_by_source', 'blocked_by_month_pattern', 'blocked_by_visible_wealth'].includes(route.status)
          ? 'not_applicable' : 'candidate';
  return {
    status: state,
    failed,
    pending: [...(route.unresolved ?? []), ...conditions.filter(check => conditionValue(check) == null)],
    rescue: state === 'formed' && route.rescueEvidence?.status === 'verified' ? route.rescueEvidence
      : { status: state === 'formed' || state === 'not_applicable' ? 'not_applicable' : 'not_evaluated' },
    rank: state === 'formed' && route.rank ? route.rank : { status: 'undetermined', level: null },
  };
}

function monthRoutes(resolved) {
  const base = resolved.basePattern;
  const exposed = (base?.monthHidden ?? []).filter(item => item.exposed);
  const selected = resolved.pattern;
  const routes = exposed.map(item => ({
    id: `month-hidden-${item.stem}`,
    kind: 'month_exposure',
    name: item.tenGod,
    stem: item.stem,
    positions: item.exposedAt,
    isMainQi: item.stem === base.stem,
    status: 'observed',
    source: base.source,
    evidence: `${base.monthBranch}月藏${item.stem}（${item.tenGod}）透于${item.exposedAt.join('、')}。`,
  }));
  for (const item of selected?.alternativeUse?.candidates ?? []) {
    routes.push({
      id: `alternative-use-${item.stem}-${item.tenGod}`,
      kind: 'lu_jie_alternative', name: item.tenGod, stem: item.stem,
      positions: item.exposedAt ?? item.positions ?? [],
      status: 'candidate', source: selected.source,
      evidence: `${selected.name}另取${item.tenGod}（${item.stem}）为用的候选。`,
    });
  }
  return routes;
}

function specialRoutes(systems) {
  return SPECIAL_SYSTEMS.map(([systemName, family]) => {
    const system = systems.find(item => item.system === systemName);
    if (!system) return {
      family, system: systemName, status: 'not_evaluated', candidates: [],
      reason: '对应方法未执行，不能据缺席排除该格类。',
    };
    const sourceRoutes = [...(system.classicalRoutes ?? []), ...(system.sourceRoutes ?? [])]
      .map(route => ({ ...route, formation: sourceFormation(route) }));
    const sourceCandidates = sourceRoutes.filter(route =>
      ['candidate', 'conditions_matched', 'candidate_only'].includes(route.status));
    const transformCandidates = (system.transformCandidates ?? []).filter(item =>
      !sourceRoutes.some(route => route.formation.status === 'formed' && route.id === `ZQ48-04-${item.positions}`)).map(item => ({
      id: `transform-${item.pair}-${item.positions}`,
      name: `${item.pair}化${item.element}`,
      status: 'candidate',
      source: system.sources ?? [],
      conditions: item.checks,
      unresolved: [item.zipingSpecific?.status, item.competition?.status]
        .filter(value => value && value !== 'no_visible_competitor_found'),
      evidence: item.positions,
    }));
    const candidates = [
      ...sourceCandidates.map(route => ({
        id: route.id, name: route.name, status: route.formation.status, source: route.source,
        formation: route.formation,
        conditions: route.required ?? route.conditions ?? [],
        forbidden: route.forbidden ?? [], unresolved: route.unresolved ?? [],
        evidence: route.note ?? null,
      })),
      ...transformCandidates,
    ];
    return {
      family, system: systemName,
      status: candidates.some(route => route.formation?.status === 'formed') ? 'source_formed'
        : candidates.length ? 'candidate' : system.status === 'candidate'
        ? 'program_filter_only' : system.status,
      candidates,
      sourceRoutes,
      reason: system.reason ?? system.conclusion ?? null,
      // The existing proportion thresholds are a screening aid only.
      programFilter: system.status === 'candidate' && candidates.length === 0,
    };
  });
}

export function buildPatternSelection(resolved, systems = []) {
  if (!resolved || resolved.status === 'invalid_input') return {
    status: 'invalid_input', base: null, monthRoutes: [], specialRoutes: [], outerRoutes: [],
  };
  const base = resolved.basePattern ?? null;
  const monthCandidate = resolved.patternCandidate ?? null;
  const outer = resolved.outerPatternReview ?? null;
  const special = specialRoutes(systems);
  const outerRoutes = [
    ...(outer?.candidates ?? []).filter(item => item.conditionMatched).map(item => ({
      id: item.id, name: item.name, status: item.status,
      source: item.source ?? outer.gate?.source ?? null,
      conditions: item.checked ?? [],
      formation: sourceFormation({ ...item, conditions: item.checked ?? [],
        unresolved: item.limit ? [item.limit] : [] }),
      unresolved: item.limit ? [item.limit] : [],
      evidence: item.evidence ?? item.conditions ?? null,
      gate: outer.gate,
    })),
    ...(outer?.specialPatternReviews ?? []).filter(item => item.structureMatched).map(item => ({
      id: item.id, name: item.name, status: 'source_review',
      views: (item.views ?? []).map(view => ({ ...view, formation: sourceFormation(view) })), evidence: item.conclusion,
      gate: outer.gate,
    })),
  ];
  const competingMonth = monthCandidate?.kind === 'competing_candidates'
    || resolved.status === 'undetermined' && (monthCandidate?.candidates?.length ?? 0) > 1;
  const routeFamiliesWithCandidates = [
    monthCandidate && !competingMonth ? 'month' : null,
    ...special.filter(item => item.candidates.length).map(item => item.family),
    outerRoutes.some(item => ['candidate_only', 'candidate'].includes(item.status))
      ? 'outer' : null,
  ].filter(Boolean);
  const alternativeJudgments = [
    ...special.flatMap(group => group.sourceRoutes ?? []),
    ...outerRoutes.flatMap(route => route.views ?? [route]),
  ].filter(route => ['formed', 'unformed'].includes(route.formation?.status)
    || route.status === 'textual_conflict');
  return {
    status: competingMonth ? 'competing_month_uses'
      : routeFamiliesWithCandidates.length > 1 ? 'parallel_candidates'
        : monthCandidate || routeFamiliesWithCandidates.length ? 'candidate_routes'
          : base?.name ? 'base_only' : 'no_route_confirmed',
    base: base ? {
      name: base.name, god: base.god, stem: base.stem, monthBranch: base.monthBranch,
      status: base.status, source: base.source, basis: base.basis,
    } : null,
    selectedUse: resolved.pattern?.useName ? {
      name: resolved.pattern.useName,
      stem: resolved.pattern.useGodStem ?? null,
      status: 'candidate',
      rule: resolved.pattern.primaryRule ?? null,
      source: resolved.pattern.source ?? null,
      basis: resolved.pattern.basis ?? null,
    } : null,
    monthCandidate,
    monthRoutes: monthRoutes(resolved),
    specialRoutes: special,
    outerRoutes,
    alternativeJudgments,
    unresolved: [
      ...(resolved.patternStatus?.reasons ?? []),
      ...(competingMonth ? ['月令透干取用主次未定。'] : []),
      ...(routeFamiliesWithCandidates.length > 1 ? ['多种取格路径并列；不得把候选直接合并为成格。'] : []),
    ],
    scope: '仅汇集已执行的取格入口；未命中已登记路线不等于无格，成败与高低另判。',
  };
}
