// 基础取格的产品出口。复用已有取格结果，不读取成败/高低来决定格名。
export function summarizeBasicPattern(resolved, selection = null, hiddenComparison = null) {
  if (!resolved || resolved.status === 'invalid_input') return {
    status: 'invalid_input', name: null, summary: resolved?.reason ?? '缺少有效四柱',
    reviewReasons: [], sources: [],
  };
  const base = resolved.basePattern;
  const candidate = resolved.patternCandidate;
  const pattern = resolved.pattern;
  const competing = candidate?.kind === 'competing_candidates';
  const namedBase = base?.name ?? null;
  const selectedUse = resolved.status === 'resolved' ? pattern?.useName ?? null : null;
  const rawMethodName = !namedBase && resolved.status === 'resolved' ? pattern?.name ?? null : null;
  const methodName = rawMethodName?.startsWith('杂气格') ? null : rawMethodName;
  const name = namedBase ?? methodName;
  const structuralCandidates = competing ? candidate.candidates ?? []
    : candidate?.name ? [{ name: candidate.name, basis: candidate.basis }] : [];
  const warnings = [];
  if (competing) warnings.push('多种透干取用并列，保留月令本格，暂不选唯一取用主线');
  if (!name) warnings.push(base?.god
    ? `月令本气${base.god}已知，但本气不单立格名，另取用神尚未定`
    : '月令本格尚无法确定');
  if (base?.storeMonth && resolved.status !== 'resolved') warnings.push('四库杂气的透干或会支取用尚未择定');
  const exceptional = (selection?.specialRoutes ?? []).filter(route =>
    route.candidates?.length || route.programFilter).map(route => ({
    family: route.family, system: route.system, status: route.status,
    candidates: route.candidates ?? [],
  }));
  if (exceptional.length) warnings.push('有从、化或专旺候选，当前格名只表示月令本格，不将特殊格候选写成定论');
  const outer = (selection?.outerRoutes ?? []).filter(route => ['candidate', 'candidate_only'].includes(route.status));
  if (outer.length) warnings.push('另有外格候选，与月令本格分别保留');
  if (hiddenComparison?.status === 'diverge') warnings.push('不同藏干表取格分道，按所选口径显示，另一口径并列保留');
  const baseKnown = Boolean(name);
  const needsReview = warnings.length > 0 || resolved.status !== 'resolved';
  return {
    status: baseKnown ? needsReview ? 'identified_with_review' : 'identified' : 'needs_review',
    name, monthBase: namedBase, monthBranch: base?.monthBranch ?? null,
    monthMainGod: base?.god ?? base?.monthMainGod ?? null,
    classification: base?.yangRenMonth ? '阳刃' : base?.luMonth ? '建禄'
      : base?.monthRobbery ? '月劫' : base?.storeMonth ? '杂气月令' : '普通月令',
    mainUse: { status: competing ? 'competing' : selectedUse ? 'selected_by_method' : 'not_selected',
      name: selectedUse, stem: selectedUse ? pattern?.useGodStem ?? null : null,
      basis: selectedUse ? pattern?.basis ?? null : null },
    majorStructure: !competing ? candidate?.name ?? null : null,
    structuralCandidates, exceptionalCandidates: exceptional, outerCandidates: outer,
    reviewReasons: warnings,
    alternateTables: hiddenComparison?.status === 'diverge' ? hiddenComparison.tables ?? [] : [],
    summary: `${name ? `基础取格：${name}` : `基础取格需复核（月令本气${base?.god ?? '未定'}）`}`
      + `${selectedUse && selectedUse !== name ? `；取用：${selectedUse}` : ''}`
      + `${!competing && candidate?.name && candidate.name !== name ? `；结构线索：${candidate.name}` : ''}`
      + `${needsReview ? `；${warnings.join('；') || '取用主线尚未定'}` : ''}。`
      + '取到格名不等于成格或高格，不影响继续分析全盘与岁运。',
    basis: base?.basis ?? null,
    sources: [base?.source, pattern?.source].filter(Boolean),
    scope: '按当前选定口径给月令本格和主要取用结构，不承诺所有异说盘均有唯一格名',
  };
}
