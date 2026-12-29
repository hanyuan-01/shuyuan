// 子平解盘链：把「排盘 → 月令司令 → 藏干 → 旺衰 → 格局 → 成败救应 → 八法用神 → 岁运」
// 串成一条可追溯的链，每一步只引用上一步的输出，不重复计算、不互相覆盖。
//
// 关键约束（对应项目要求）：
//   - 每一步都返回自己的 status；任一步为「未定」，下游不得凭空补结论；
//   - 每一步都带 sources（书/篇/url/原句）与 evidence（本次计算的实际依据）；
//   - 八法用神并列，不合成单一用神评分；
//   - 全链只做「命理判断」，不做吉凶断语；吉凶须另行论证。
import { judgeStrength } from './strength.mjs';
import { resolvePattern, judgePurity, compareHiddenTables, explainUseDirection } from './pattern.mjs';
import { judgePatternQuality, finalizePatternFormation, attachRuleEvaluationEffects, PATTERN_QUALITY_RULE_INDEX } from './pattern-quality.mjs';
import { judgePatternRank } from './pattern-rank.mjs';
import { resolveUseGods } from './use-god.mjs';
import { hiddenStems, tenGod, STEM_ELEMENT, BRANCH_ELEMENT, DEFAULT_HIDDEN_RULE } from './stem-branch.mjs';
import { validatePatternInput } from './input-validation.mjs';
import { computeNatalFacts } from './natal-facts.mjs';
import { buildPatternSelection } from './pattern-selection.mjs';
import { judgeOfficerPattern } from './officer-pattern.mjs';
import { assessOfficerRank } from './officer-interactions.mjs';
import { summarizeBasicPattern } from './basic-pattern.mjs';
import { applyOuterFormationPriority } from './outer-patterns.mjs';

const KEYS = ['year', 'month', 'day', 'hour'];
const LABEL = { year: '年', month: '月', day: '日', hour: '时' };

const pillarList = pillars => KEYS.filter(key => pillars?.[key]?.stem).map(key => ({ key, label: LABEL[key], ...pillars[key] }));

// Only resolve the 建禄/月劫“透财逢食伤” high-low route when the成败
// index has exactly one confirmed success rule and the selected財/食伤 pair
// is itself unique. This turns explicit source evidence into rank inputs;
// it does not infer a 格名 or choose among competing routes.
function withResolvedLuJieUseRoute(pattern, quality) {
  const hits = quality?.hits?.成 ?? [];
  if (hits.length !== 1) return pattern;
  const candidates = pattern?.alternativeUse?.candidates ?? [];
  if (hits[0]?.id === 'cheng-lu-guan-cai-yin') {
    const officers = candidates.filter(item => item.tenGod === '正官');
    if (officers.length !== 1) return pattern;
    return {
      ...pattern,
      rankUseResolution: {
        id: 'lu-jie-use-officer-route',
        sourceRuleId: hits[0].id,
        source: hits[0].source ?? quality.source ?? null,
        quote: hits[0].text,
        detail: hits[0].detail,
        useGod: '正官',
        useGodStem: officers[0].stem,
      },
    };
  }
  if (hits[0]?.id !== 'cheng-lu-cai-shi-shang') return pattern;
  const wealth = candidates.filter(item => ['正财', '偏财'].includes(item.tenGod));
  const food = candidates.filter(item => ['食神', '伤官'].includes(item.tenGod));
  if (wealth.length !== 1 || food.length !== 1) return pattern;
  return {
    ...pattern,
    rankUseResolution: {
      id: 'lu-jie-use-wealth-with-food',
      sourceRuleId: hits[0].id,
      source: hits[0].source ?? quality.source ?? null,
      quote: hits[0].text,
      detail: hits[0].detail,
      useGod: wealth[0].tenGod,
      useGodStem: wealth[0].stem,
      partnerGods: [food[0].tenGod],
      partnerStem: food[0].stem,
    },
  };
}

export const CHAIN_STEPS = Object.freeze([
  '排盘', '月令司令', '藏干', '旺衰', '格局', '成败救应', '格局高低', '用神八法', '干支关系',
]);

/**
 * 解盘链主入口。
 * @param pillars 四柱 {year,month,day,hour} 各含 stem/branch
 * @param options.monthCommandRule 月令司令口径（默认 DEFAULT_MONTH_COMMAND_RULE）
 * @param options.luck 可选，岁运数据（由 luck-trial 产出），此处只做「原局×大运」的接口预留
 */
export function buildChartChain(pillars, options = {}) {
  const validated = validatePatternInput(pillars, options);
  if (validated.status !== 'ok') return {
    status: 'invalid_input', reason: validated.reason, issues: validated.issues, steps: [],
  };
  const list = pillarList(pillars);

  const steps = [];
  const push = step => { steps.push(step); return step; };
  const patternOptions = validated.patternOptions;
  const branchHidden = branch => hiddenStems(branch, patternOptions.hiddenRule);
  const natalFacts = computeNatalFacts(pillars, patternOptions);

  // ── 1. 排盘 ──────────────────────────────────────────────
  const dayStem = pillars.day.stem;
  push({
    step: '排盘',
    status: 'ok',
    inputBasis: validated.basis,
    pillars: list.map(item => ({
      position: item.label,
      stem: item.stem,
      branch: item.branch,
      stemElement: STEM_ELEMENT[item.stem],
      branchElement: BRANCH_ELEMENT[item.branch],
      tenGod: item.key === 'day' ? '日主' : tenGod(dayStem, item.stem),
    })),
    dayMaster: { stem: dayStem, element: STEM_ELEMENT[dayStem] },
    evidence: `日主${dayStem}（${STEM_ELEMENT[dayStem]}），四柱 ${list.map(item => item.stem + item.branch).join(' ')}。`,
  });

  // ── 2. 月令司令 ──────────────────────────────────────────
  const commandRule = natalFacts.month.commandRule;
  const monthBranch = natalFacts.month.branch;
  const table = natalFacts.month.table;
  // 司令之神按「交节后第几日」定位，缺日数就只能列分日表，不能指认当月司事者。
  const dayInMonth = natalFacts.month.dayInMonth;
  const commander = natalFacts.month.commander;
  push({
    step: '月令司令',
    status: commander.status === 'ok' ? 'ok' : commander.status,
    monthBranch,
    mainQi: natalFacts.month.mainQi,
    commanderInHiddenTable: natalFacts.month.commanderInHiddenTable,
    rule: commandRule,
    table,
    commander,
    evidence: commander.status === 'ok'
      ? `交节后第${dayInMonth}日，当值${commander.commander.stem}（${commander.phase}），月令${monthBranch}分日：${table.entries.map(entry => entry.stem + entry.days + '日').join('、')}。`
      : `${monthBranch}月分日：${table ? table.entries.map(entry => `${entry.stem}${entry.days}日`).join('、') : '未得表'}；司事之神待交节日数确定。`,
    // 两套口径（叙述式与表列式）日数不同，故原样并列，不取其一。
    alternateRules: natalFacts.month.alternatives.map(alt => ({
      rule: alt.rule,
      entries: alt.table.entries.map(entry => `${entry.stem}${entry.days}日`),
      differs: JSON.stringify(alt.table.entries) !== JSON.stringify(table.entries),
      commander: alt.commander,
    })),
    sources: [table?.source ?? {
      book: '三命通会', chapter: '卷二〈论人元司事〉',
      url: 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷02',
    }, {
      book: '渊海子平', chapter: '论月令',
      url: 'https://zh.wikisource.org/wiki/淵海子平',
      quote: '月为提纲，带官星印綬，则慷慨聪明、见识高人。',
    }],
  });

  // ── 3. 藏干 ──────────────────────────────────────────────
  const hidden = {};
  for (const item of list) {
    hidden[item.label] = natalFacts.hidden.byPillar[item.key];
  }
  // 藏干表本身存在版本分歧，把两表对照一并列出。
  const hiddenCompare = compareHiddenTables(pillars, patternOptions);
  push({
    step: '藏干',
    status: 'ok',
    byPillar: hidden,
    tables: {
      used: patternOptions.hiddenRule ?? DEFAULT_HIDDEN_RULE,
      comparison: hiddenCompare,
    },
    roots: natalFacts.roots,
    evidence: list.map(item => `${item.label}支${item.branch}藏${branchHidden(item.branch).map(entry => entry.stem + '(' + entry.level + ')').join('')}`).join('；'),
    note: hiddenCompare.status === 'diverge'
      ? '两套藏干表在本盘取格上结论不同，已并列，未取其一。'
      : '两套藏干表在本盘取格上结论一致。',
  });

  // ── 4. 旺衰 ──────────────────────────────────────────────
  const strength = judgeStrength(pillars, { branchHidden, dayStem });
  push({
    step: '旺衰',
    status: strength.status === 'undetermined' ? 'undetermined' : 'ok',
    result: strength,
    evidence: `日主${strength.label ?? '未定'}，得分 ${strength.score ?? '—'}，生扶占比 ${strength.supportRatio != null ? (strength.supportRatio * 100).toFixed(0) + '%' : '—'}，置信 ${strength.confidence ?? '—'}。`,
    note: strength.status === 'balanced_region'
      ? '得分落在临界区，按《神峰通考》「纯然不旺不弱……平常人也」不强断强弱。'
      : '评分权重集中在 strength.mjs 顶部 WEIGHTS，属本版程序口径，非古籍原定数值。',
    sources: strength.sources ?? [],
  });

  // ── 5. 格局 ──────────────────────────────────────────────
  // 司令分日必须使用排盘层真实给出的交节后天数，并与上一步使用同一口径。
  const resolved = resolvePattern(pillars, patternOptions);
  const pattern = resolved.pattern ?? null;
  const purity = pattern ? (resolved.purity ?? judgePurity(pattern, resolved.facts)) : null;
  const patternStep = push({
    step: '格局',
    status: resolved.status === 'resolved' ? 'ok' : resolved.status,
    pattern,
    useDirectionExplanation: pattern ? explainUseDirection(pattern.useDirection) : null,
    basePattern: resolved.basePattern ?? null,
    patternExistence: resolved.patternExistence ?? null,
    exposedStars: resolved.exposedStars ?? [],
    localCombinations: resolved.localCombinations ?? [],
    patternCandidate: resolved.patternCandidate ?? null,
    patternStatus: resolved.patternStatus ?? null,
    outerPatternReview: resolved.outerPatternReview ?? null,
    purity,
    candidates: resolved.candidates,
    notes: resolved.notes,
    evidence: pattern
      ? resolved.patternExistence?.status === 'known_without_named_pattern'
        ? `月令本气为${resolved.patternExistence.god}，该神不单立十神格名；另取格候选「${pattern.useName ?? pattern.name}」。月令${pattern.monthBranch}，${pattern.basis}；成败状态另按专条判定。`
        : `本格已定为「${resolved.patternExistence?.name ?? (Object.hasOwn(pattern, 'baseName') ? pattern.baseName : pattern.name)}」；月令${pattern.monthBranch}，${pattern.basis}；成格状态另按本格成败条文判定。`
      : resolved.status === 'undetermined' ? '取格待定；透干与局部关系作为候选保留，不据此判成败或高低。' : '取格未成。',
    sources: [
      ...(pattern?.source ? [pattern.source, ...(pattern.crossQuotes ?? []), explainUseDirection(pattern.useDirection).source] : []),
      ...(resolved.outerPatternReview?.gate?.source ? [resolved.outerPatternReview.gate.source] : []),
      ...(resolved.outerPatternReview?.specialPatternReviews ?? [])
        .filter(item => item.structureMatched)
        .flatMap(item => item.views.map(view => view.source)),
    ],
  });

  // ── 6. 成败救应 ──────────────────────────────────────────
  const relations = natalFacts.relations;
  const candidateRoutes = resolved.patternCandidate?.kind === 'competing_candidates'
    ? (resolved.patternCandidate.candidates ?? []).filter(item => item.name).map(item => {
      const candidatePattern = {
        name: item.name, useName: item.name,
        baseName: resolved.basePattern?.name ?? null,
        monthBranch: resolved.basePattern?.monthBranch ?? pillars.month.branch,
        useGodStem: item.stem ?? null,
        source: resolved.basePattern?.source ?? null,
      };
      const review = judgePatternQuality(candidatePattern, resolved.facts, relations, {
        formation: {
          status: 'undetermined', formationEligible: false,
          patternResolutionStatus: 'undetermined',
          patternCandidate: { kind: 'competing_candidates' },
        },
        strength,
      });
      return {
        name: item.name, stem: item.stem ?? null, tenGod: item.tenGod ?? null,
        exposedAt: item.exposedAt ?? [],
        status: 'candidate',
        officerDecision: judgeOfficerPattern(candidatePattern, resolved.facts, relations),
        applicableRules: review.ruleEvaluations ?? [],
        matchedConditions: (review.candidates ?? []).map(candidate => ({
          id: candidate.id, kind: candidate.kind, detail: candidate.detail,
          reason: candidate.reason, source: candidate.source,
          verifiedSubconditions: candidate.verifiedSubconditions ?? [],
        })),
        limitation: '取用主次未定；逐路条件只作候选事实，不据此判格成、格败或高低。',
      };
    }) : [];
  patternStep.candidateRoutes = candidateRoutes;
  const formationInput = {
    ...(resolved.patternStatus ?? {}),
    patternResolutionStatus: resolved.status ?? null,
    patternCandidate: resolved.patternCandidate ?? null,
    patternExistence: resolved.patternExistence ?? null,
  };
  let quality = pattern
    ? judgePatternQuality(pattern, resolved.facts, relations, {
      formation: formationInput,
      strength,
    })
    : {
      status: 'undetermined', reason: '取格未能给出可命名格局，成败规则适用性未评。',
      ruleCoverage: {
        scope: 'current_pattern_quality_index_only',
        totalIndexedRules: PATTERN_QUALITY_RULE_INDEX.length,
        applicableRules: null,
        applicableByImplementation: null,
        matchedRules: null,
        unmatchedApplicableRuleIds: [],
        status: 'pattern_unresolved_rules_not_assessed',
        limitation: '取格尚未得到可命名格局，无法确定哪些成败规则适用；这不等于无格，也不等于古籍没有对应规则。',
      },
    };
  if (quality.purity && resolved.purity) quality = { ...quality, purity: resolved.purity };
  if (resolved.patternStatus?.status === 'unformed') {
    quality = {
      ...quality,
      status: 'unformed',
      label: '未成格',
      counts: { ...(quality.counts ?? {}), cheng: 0 },
      formation: resolved.patternStatus,
      note: '局部组合与成格规则命中分列；主线冲突时不得累计为成格。',
    };
  }
  let formation = finalizePatternFormation(formationInput, quality);
  const officerDecision = pattern
    ? judgeOfficerPattern(pattern, resolved.facts, relations) : null;
  if (officerDecision) {
    quality.officerDecision = officerDecision;
    if (officerDecision.status === 'undetermined' && formation.status === 'formed'
        && (quality.hits?.成 ?? []).every(item => item.id === 'cheng-guan-cai-yin')) {
      formation = { ...formation, status: 'undetermined',
        finalLabel: '正官生护作用未核全', evidenceType: 'officer_action_conditions_unresolved',
        reasons: ['旧成格索引只确认财印俱见与月支关系；财生官、印护官及两不相碍尚未全部证明'],
        officerDecision };
    }
    // The officer-specific path tests the chosen route and its blockers as a
    // whole. The older clause index remains visible as evidence; incomplete
    // matches in that index do not erase a completed officer-route decision.
    if (resolved.status === 'resolved' && resolved.patternStatus?.status !== 'unformed'
        && !(quality.hits?.败?.length)
        && ['formed', 'unformed', 'rescued'].includes(officerDecision.status)) {
      const labels = { formed: '正官格成', unformed: '正官格未成', rescued: '正官格败中有救' };
      formation = {
        ...formation, status: officerDecision.status,
        finalLabel: labels[officerDecision.status],
        evidenceType: 'officer_pattern_rule_path',
        reasons: officerDecision.reasons,
        conclusionNature: officerDecision.conclusionNature,
        operationalPolicy: officerDecision.operationalPolicy,
        officerDecision,
      };
      quality = { ...quality, status: officerDecision.status,
        label: labels[officerDecision.status] };
    }
  }
  const scopedRescues = (quality.candidates ?? []).filter(item => item.sourceDecision?.status === 'rescued');
  const verifiedRescues = quality.rescueAssessment?.verifiedPairs ?? [];
  if (scopedRescues.length || verifiedRescues.length) {
    formation = { ...formation, rescueScope: {
      status: formation.status === 'rescued' ? 'whole_pattern_confirmed' : 'local_only',
      localRuleIds: [...new Set(scopedRescues.map(item => item.id))],
      verifiedPairs: verifiedRescues,
      unresolvedFailures: (quality.rescueAssessment?.failureActions ?? []).filter(item => item.status !== 'verified'),
    } };
  }
  resolved.patternStatus = formation;
  patternStep.patternStatus = formation;
  resolved.outerPatternReview = applyOuterFormationPriority(resolved.outerPatternReview, formation);
  patternStep.outerPatternReview = resolved.outerPatternReview;
  if (quality.status !== 'unformed' || formation.status !== 'unformed') {
    quality = {
      ...quality,
      status: ['formed', 'rescued'].includes(formation.status)
        ? (['undetermined', 'unformed'].includes(quality.status) ? formation.status : quality.status) : formation.status,
      label: formation.finalLabel ?? quality.label,
      ...(quality.status === 'unformed' && formation.status === 'formed'
        ? { counts: { ...quality.counts, cheng: quality.hits?.成?.length ?? 0 } } : {}),
      formation,
      finalStatus: formation.status,
    };
  } else {
    quality = { ...quality, formation, finalStatus: formation.status };
  }
  quality.ruleEvaluations = attachRuleEvaluationEffects(quality.ruleEvaluations, formation);
  quality.candidateRoutes = candidateRoutes;
  push({
    step: '成败救应',
    status: quality.status === 'undetermined' ? 'undetermined' : 'ok',
    result: quality,
    evidence: quality.label ?? quality.reason ?? '未判。',
    note: '只按《论用神成败救应》所列条件逐条核对，位置妥贴与权轻权重须人读，程序只给事实。',
    sources: quality.source ? [quality.source] : [],
  });

  // ── 6b. 格局高低 ─────────────────────────────────────────
  // 与成败救应分开：成败问格成立否，高低问既成之格气象厚薄如何，两节不同轴。
  const rankPattern = officerDecision && pattern
    ? { ...pattern, useGodStem: resolved.facts.monthHidden.find(item => item.tenGod === '正官')?.stem
      ?? pattern.useGodStem }
    : pattern ? withResolvedLuJieUseRoute(pattern, quality) : null;
  const assessedRank = pattern
    ? judgePatternRank(rankPattern, resolved.facts, {
      strength,
      formationHits: quality.hits?.成 ?? [],
      formationStatus: resolved.patternStatus?.status ?? 'undetermined',
      formationReasons: [
        ...(resolved.patternStatus?.reasons ?? []),
        ...(resolved.patternStatus?.uncertainties ?? []).map(item => item.detail ?? item.reason).filter(Boolean),
      ],
      formationCautions: [
        ...(quality.hits?.带忌 ?? []).map(item => item.detail ?? item.text).filter(Boolean),
        // 已有明确成格条成立时，另一条尚不完整的「成格路线」只是备选解释，
        // 不应被误当成带忌/败格证据而封锁高低评定；真正的主线冲突由
        // resolvePattern 的 patternStatus 检测，带忌、败格与救应候选仍需传入。
        ...(quality.pendingCandidates ?? []).filter(item => item.kind !== '成'
          && !(officerDecision?.status === 'formed'
            && ['bai-guan-shang', 'ji-guan-cai-shang'].includes(item.id)
            && officerDecision.evidence.hurt.length === 0))
          .map(item => item.detail ?? item.reason).filter(Boolean),
      ],
      lowReview: options.lowReview ?? null,
    })
    : judgePatternRank(null, resolved.facts, {
      formationStatus: resolved.patternStatus?.status ?? 'undetermined',
      patternExistence: resolved.patternExistence ?? null,
    });
  const rank = !['formed', 'rescued'].includes(resolved.patternStatus?.status)
    ? { ...assessedRank, status: 'undetermined', level: null, label: '高低未定', basis: null,
      reason: resolved.patternStatus?.status === 'unformed'
        ? '格局未成，不进入格局高低评定。'
        : assessedRank.reason ?? '格局成败待定，不进入格局高低评定。',
      formationStatus: resolved.patternStatus?.status ?? 'undetermined',
      formationLabel: resolved.patternStatus?.finalLabel ?? '成败待定',
      blockingReasons: [
        ...(resolved.patternStatus?.reasons ?? []),
        ...(resolved.patternStatus?.uncertainties ?? []).map(item => item.detail ?? item.reason).filter(Boolean),
      ].filter((value, index, all) => value && all.indexOf(value) === index),
      formationEvidenceType: resolved.patternStatus?.evidenceType ?? null,
    }
    : assessedRank;
  if (officerDecision) {
    officerDecision.detailedRank = assessOfficerRank(officerDecision, resolved.facts, formation.status, rank);
    officerDecision.rankReview = {
      eligible: ['formed', 'rescued'].includes(formation.status),
      status: rank.status, level: rank.level ?? null,
      reason: rank.reason ?? rank.basis ?? null,
      affection: rank.qing ?? rank.unrankedEvidence?.qing ?? null,
      force: rank.li ?? rank.unrankedEvidence?.li ?? null,
      adverseAffection: rank.wuQing ?? null,
      adverseForce: rank.wuLi ?? null,
      limitations: rank.limitations ?? [],
    };
  }
  const rankStep = push({
    step: '格局高低',
    status: rank.status === 'judged' ? 'ok' : 'undetermined',
    result: rank,
    rescueScope: formation.rescueScope ?? null,
    evidence: rank.label
      ? `${rank.label}（${rank.family}类）：${rank.basis}`
      : rank.reason ?? '未判。',
    note: '只按〈论用神格局高低〉「有情无情、有力无力」四类事实判，不折分数、不作吉凶断语；原文自谓「此特大略而已」。',
    sources: rank.source ? [rank.source] : [],
  });

  // ── 7. 用神八法 ──────────────────────────────────────────
  // 与「格局」步共用 options.patternOptions：藏干表、月令司令口径必须一致。
  const useGods = resolveUseGods(pillars, { strength, patternOptions, useGod: options.useGod });
  const patternSelection = buildPatternSelection(resolved, useGods.systems);
  rankStep.alternativeJudgments = patternSelection.alternativeJudgments;
  const basicPattern = summarizeBasicPattern(resolved, patternSelection, useGods.hiddenTables?.comparison);
  patternStep.basicPattern = basicPattern;
  patternStep.selection = patternSelection;
  push({
    step: '用神八法',
    status: useGods.applicableCount > 0 ? 'ok' : 'undetermined',
    systems: useGods.systems,
    applicableCount: useGods.applicableCount,
    hiddenRule: useGods.hiddenRule,
    hiddenTables: useGods.hiddenTables,
    pointer: useGods.指向,
    evidence: useGods.systems
      .map(item => `${item.system}：${item.status}${item.conclusion ? '，' + item.conclusion.slice(0, 40) : item.reason ? '，' + item.reason : ''}`)
      .join('；'),
    note: useGods.note + (useGods.hiddenTables?.diverge
      ? ' 另：两套藏干表在本盘取格上分道，八法结论随之分道，已并列，未取其一。'
      : ''),
  });

  // ── 8. 干支关系 ──────────────────────────────────────────
  push({
    step: '干支关系',
    status: 'ok',
    relations,
    evidence: relations.length
      ? relations.map(item => `${item.type}（${item.columns}：${item.characters}${item.label && item.label !== item.type ? '·' + item.label : ''}）`).join('；')
      : '四柱之间未见已实现之刑冲合害破。',
    note: '关系只列事实与出处，是否成局、是否破格交由格局与成败救应判断。',
  });

  return {
    status: 'ok',
    inputBasis: validated.basis,
    natalFacts,
    patternSelection,
    basicPattern,
    dayMaster: { stem: dayStem, element: STEM_ELEMENT[dayStem] },
    order: CHAIN_STEPS,
    steps,
    // 汇总：只把各步状态列出，便于一眼看出链在哪一环断了。
    trace: steps.map(step => ({ step: step.step, status: step.status })),
    undetermined: steps.filter(step => step.status === 'undetermined').map(step => step.step),
    note: '全链为命理判断。各项结论按自身依赖标明未决条件；格局高低未定只限制等级，不阻塞全盘、分法喜忌和岁运分析。',
  };
}
