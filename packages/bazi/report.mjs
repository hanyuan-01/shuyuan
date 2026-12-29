// 综合报告：把解盘链（chart-chain）、八法用神（use-god）、六亲（six-relatives）、
// 专题（topics）、岁运（luck-analysis）五路结果汇编成固定 14 节的报告。
//
// 设计原则：
//   1. 本模块只做「汇编与措辞」，不新增任何命理判断；任何一节缺上游结果就整节标
//      status='upstream_missing'，并写明缺哪一步，绝不凭题名自己补结论。
//   2. 每节都带 sources（书/篇/url/原句）；同一节若两家取法冲突，两家并列，
//      在「门派分歧」节集中登记，不在正文里悄悄选边。
//   3. 报告不产出吉凶断语。凡原文本身是吉凶判断的，只作为「条件→原文」引用。
//   4. 第 14 节「不确定性与待核实」由程序按实际缺口自动生成，不写死。
import { buildChartChain } from './chart-chain.mjs';
import { resolveUseGods } from './use-god.mjs';
import { locateRelatives, childStarSchools } from './six-relatives.mjs';
import { analyzeTopics } from './topics.mjs';
import { analyzeLuck, analyzeFlowMonths, analyzeFlowDays, analyzeFlowHours } from './luck-analysis.mjs';
import { judgePatternQuality } from './pattern-quality.mjs';
import { resolvePattern, explainUseDirection } from './pattern.mjs';
import { listNatalRelations } from './relations-trial.mjs';
import { judgeStrength } from './strength.mjs';
import { hiddenStems, DEFAULT_HIDDEN_RULE, STEM_ELEMENT, tenGod } from './stem-branch.mjs';
import { validatePatternInput } from './input-validation.mjs';
import { editionsOfBook } from './classics-library.mjs';
import { listFlowMonths } from './flow-trial.mjs';
import { buildReadingChain } from './reading-chain.mjs';
import { transitAssessmentLines } from './transit-assessment.mjs';
import { buildSupportReport, supportReportToText } from './support-report.mjs';
import { buildClimateReport, climateReportToText } from './climate-report.mjs';
import { buildBlindReport, blindReportToText } from './blind-report.mjs';
import { buildIntegratedReport, integratedReportToText } from './integrated-report.mjs';

export const REPORT_SECTIONS = Object.freeze([
  '整体概况', '月令格局', '日主旺衰', '五行干支关系', '用神忌神',
  '格局成败救应', '十神六亲', '事业财运', '婚姻感情', '学业专题',
  '大运流年趋势', '古籍依据', '门派分歧', '不确定性与待核实',
]);

const KEYS = ['year', 'month', 'day', 'hour'];
const LABEL = { year: '年', month: '月', day: '日', hour: '时' };

function solarYearAtStartOfDate(date, ruleVersion) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !ruleVersion) return null;
  const civilYear = Number(date.slice(0, 4));
  for (const year of [civilYear - 1, civilYear]) {
    try {
      if (listFlowMonths(year, ruleVersion).some(month =>
        month.beginsAt <= `${date} 00:00:00` && `${date} 00:00:00` < month.endsBefore)) return year;
    } catch { /* 试算范围之外的年份仍由流月入口给出具体错误。 */ }
  }
  return civilYear;
}

const src = (book, chapter, url, quote) => ({ book, chapter, url, ...(quote ? { quote } : {}) });

function section(name, body, extra = {}) {
  return { section: name, status: extra.status ?? 'ok', ...body, ...extra };
}

/** 把一条 source 去重后收进总表，键为 书|篇。 */
function collectSources(target, list) {
  for (const item of list) {
    if (!item || !item.book) continue;
    const key = item.book + '|' + (item.chapter ?? '');
    const previous = target.get(key);
    if (!previous) target.set(key, item);
    else if (!previous.quote && item.quote) target.set(key, { ...previous, ...item });
  }
}

/** 从八法结果里抽出「该法给出的用神」，不跨法合并。 */
function useGodOf(system) {
  if (!system || system.status !== 'ok') return null;
  const out = { system: system.system, conclusion: system.conclusion };
  const god = system.useGod;
  if (god) {
    if (typeof god === 'string') out.god = god;
    else {
      if (god.god ?? god.name) out.god = god.god ?? god.name;
      if (god.stem) out.stem = god.stem;
      if (god.element) out.element = god.element;
      if (Array.isArray(god.want)) out.want = god.want;
      if (Array.isArray(god.candidates)) out.candidates = god.candidates;
    }
  }
  if (Array.isArray(system.support) && system.support.length) out.support = system.support;
  if (Array.isArray(system.avoid) && system.avoid.length) out.avoid = system.avoid;
  return out;
}

/** 候选不是用神：单列一层，标 star:false，避免报告层把候选写成已定用神。 */
function candidateGodOf(system) {
  if (!system) return null;
  if (system.system === '调候' && Array.isArray(system.candidates) && system.candidates.length) {
    return {
      system: system.system,
      status: 'candidate',
      established: false,
      candidates: system.candidates,
      candidateEvidence: system.candidateEvidence ?? [],
      precision: system.precision ?? null,
    };
  }
  if (Array.isArray(system.candidateDirections) && system.candidateDirections.length) {
    return {
      system: system.system,
      status: system.status,
      established: false,
      candidates: system.candidateDirections,
    };
  }
  const god = system.useGod;
  if (!god) return null;
  const out = { system: system.system, status: system.status, established: system.established ?? false };
  if (god.element) out.element = god.element;
  if (Array.isArray(god.want)) out.want = god.want;
  if (Array.isArray(god.avoid)) out.avoid = god.avoid;
  if (god.caution) out.caution = god.caution;
  return out;
}
/**
 * 生成 14 节综合报告。
 * @param pillars 四柱
 * @param options {sex, dayInMonth, monthCommandRule, patternOptions, cycles, years, context}
 */
export function buildReport(pillars, options = {}) {
  if (options.school === 'integrated') return buildIntegratedReport(pillars, options, buildReport);
  if (options.school === 'support') return buildSupportReport(pillars, options);
  if (options.school === 'climate') return buildClimateReport(pillars, options);
  if (options.school === 'blind') return buildBlindReport(pillars, options);
  if (options.school != null && options.school !== 'ziping') {
    return { status: 'invalid_input', reason: '无法识别所选解盘门派。', sections: [] };
  }
  const validated = validatePatternInput(pillars, options);
  if (validated.status !== 'ok') return {
    status: 'invalid_input', reason: validated.reason, issues: validated.issues, sections: [],
  };
  if (options.sex !== undefined && !['male', 'female'].includes(options.sex)) return {
    status: 'invalid_input', reason: '性别口径必须为 male 或 female。',
    issues: [{ field: 'sex', code: 'invalid_sex', message: '性别口径必须为 male 或 female。' }],
    sections: [],
  };
  const sex = options.sex === 'female' ? 'female' : 'male';
  const dayStem = pillars.day.stem;
  const patternOptions = validated.patternOptions;

  // ── 上游：解盘链 ──────────────────────────────────────────
  const chain = buildChartChain(pillars, {
    monthCommandRule: options.monthCommandRule,
    patternOptions,
    lowReview: options.lowReview,
  });
  if (chain.status === 'invalid_input') {
    return { status: 'invalid_input', reason: chain.reason, sections: [] };
  }
  const step = name => chain.steps.find(item => item.step === name) ?? null;
  const stepPattern = step('格局');
  const stepStrength = step('旺衰');
  const stepQuality = step('成败救应');
  const stepRank = step('格局高低');
  const stepCommand = step('月令司令');
  const stepHidden = step('藏干');
  const stepRelations = step('干支关系');

  const pattern = stepPattern?.pattern ?? null;
  const patternSelection = chain.patternSelection ?? null;
  const basicPattern = chain.basicPattern ?? null;
  const quality = stepQuality?.result ?? null;
  const rank = stepRank?.result ?? null;
  const strength = stepStrength?.result ?? null;

  // ── 上游：八法、六亲、专题、岁运 ──────────────────────────
  // 专题需要盘面事实（facts.tenGods 等），chain 的藏干步不含该结构，故在此按同一
  // 口径重算一次；重算只取事实，不取格名，格名仍以 chain 的「格局」步为准。
  const resolved = resolvePattern(pillars, patternOptions);
  const outerReview = resolved.outerPatternReview ?? null;
  const outerReviewText = outerReview
    ? `外格审查：${outerReview.conclusion}`
      + (outerReview.matched?.length
        ? ` 候选：${outerReview.candidates.filter(item => item.matched).map(item => item.name).join('、')}。`
        : '')
      + (outerReview.specialPatternReviews ?? []).filter(item => item.structureMatched)
        .map(item => ` ${item.name}：${item.conclusion}`
        + ` 各家核对：${item.views.map(view => `${view.name}=${view.status}`).join('；')}。`).join('')
    : '';
  const patternCandidateNames = resolved.patternCandidate?.candidates?.length > 1
    ? resolved.patternCandidate.candidates.map(item => item.name).join('、')
    : resolved.patternCandidate?.name ?? null;
  // 解盘链把取格层的初判与本格专属成败条文合并为最终成败状态；报告全文统一使用此结论。
  if (stepPattern?.patternStatus) resolved.patternStatus = stepPattern.patternStatus;
  // 八法与主格局必须用同一份藏干表声明，否则同一张盘出现两套取格口径。
  const useGods = resolveUseGods(pillars, { strength, patternOptions, useGod: options.useGod });
  const relatives = locateRelatives(pillars, { sex });
  // 明确指定的 flowYear 是用户选中的节令年；只在未指定时依据日期推导。
  const dateSolarYear = Number.isInteger(options.flowYear) ? options.flowYear
    : solarYearAtStartOfDate(options.flowDate, options.ruleVersion);
  // 流年、流月、流日可单独指定；大运缺席只影响「流年与大运」这一层。
  // 只给 flowYear/flowDate 时也要排出所属流年，不能让岁运整节空缺。
  const requestedYears = [
    ...(Array.isArray(options.years) ? options.years : []),
    ...(Number.isInteger(options.flowYear) ? [options.flowYear] : []),
    ...(dateSolarYear !== null ? [dateSolarYear] : []),
  ];
  const yearsByNumber = new Map();
  for (const item of requestedYears) {
    const number = typeof item === 'object' && item !== null ? Number(item.year) : Number(item);
    // 显式给出的流年柱优先；推算年份只补缺，不覆盖用户指定的干支。
    if (Number.isInteger(number) && !yearsByNumber.has(number)) yearsByNumber.set(number, item);
  }
  const years = [...yearsByNumber.values()];
  const cycles = Array.isArray(options.cycles) ? options.cycles : [];
  const luckContext = { pattern, quality, useGods, outerPatternReview: outerReview,
    hiddenRule: patternOptions.hiddenRule ?? DEFAULT_HIDDEN_RULE };
  const luck = cycles.length || years.length
    ? analyzeLuck(pillars, cycles, {
      years,
      context: luckContext,
    })
    : null;
  // 专题须在 luck 之后算：专题的第五层取材就是岁运，先算专题再算 luck 会让该层永远为空。
  const topics = analyzeTopics(pillars, {
    sex,
    strength,
    pattern,
    quality,
    facts: resolved.facts,
    relations: stepRelations?.relations ?? listNatalRelations(pillars),
    luck,
  });
  // 只有格局规则触及与专题主星同在一个岁运层级时，才给主题候选。
  // 专题的原文证据与格局规则证据分别保留，不能推出具体事件或吉凶。
  const themeCandidatesFor = (row, scope) => {
    const ruleHits = (row?.touchDetails?.hits ?? row?.touch?.hits ?? []).filter(hit => hit.ruleId);
    if (!ruleHits.length) return [];
    return (topics.topics ?? []).flatMap(topic => {
      // 支藏干触发的规则按真正触发的藏干十神匹配专题；不能要求它与
      // 运干十神相同，也不能把支藏官杀错配给运干印星的学业专题。
      const topicRuleHits = ruleHits.filter(hit => hit.transitEvidence?.hidden?.length
        ? hit.transitEvidence.hidden.some(entry => (topic.mainStars ?? []).includes(entry.tenGod))
        : (topic.mainStars ?? []).includes(row.tenGod));
      if (!topicRuleHits.length) return [];
      const hiddenRelated = topicRuleHits.some(hit => hit.transitEvidence?.hidden?.some(entry =>
        (topic.mainStars ?? []).includes(entry.tenGod)));
      const related = hiddenRelated || (['流月', '流日', '流时'].includes(scope)
        ? (topic.mainStars ?? []).includes(row.tenGod)
        : (topic.luck?.rows ?? []).some(entry => entry.scope === scope
          && entry.pillar === row.pillar
          && (scope !== '流年' || entry.years === String(row.year))));
      if (!related) return [];
      const triggerGods = [...new Set(topicRuleHits.flatMap(hit =>
        hit.transitEvidence?.hidden?.length
          ? hit.transitEvidence.hidden.map(entry => entry.tenGod)
          : [row.tenGod]).filter(Boolean))];
      const natalTopicEvidence = (topic.findings ?? []).find(entry => entry.source
        && ['事实', '条件成立'].includes(entry.kind));
      const transitTopicEvidence = triggerGods.some(god => topic.mappingSources?.[god])
        ? { text: `岁运${hiddenRelated ? '支藏' : '天干'}${triggerGods.join('、')}对应${topic.name}主题；仅为触及线索，须另核原局条件及岁运作用。`,
          source: triggerGods.map(god => topic.mappingSources?.[god]).find(Boolean) }
        : null;
      const schoolEvidence = topic.status === 'divergent'
        ? (topic.findings ?? []).filter(entry => entry.kind === '门派' && entry.source)
        : [];
      const topicEvidence = schoolEvidence.length
        ? { text: '本专题有并列门派取法；岁运只记十神触及，须按所选门派分别解释。', source: null }
        : (hiddenRelated || !natalTopicEvidence)
          ? (transitTopicEvidence ?? natalTopicEvidence) : natalTopicEvidence;
      if (!topicEvidence) return [];
      return [{ topic: topic.name, topicId: topic.id, status: 'candidate',
        ruleIds: [...new Set(topicRuleHits.map(hit => hit.ruleId))],
        ruleEffects: topicRuleHits.map(hit => ({ ruleId: hit.ruleId,
          kind: hit.kind, effectStatus: hit.effectStatus ?? 'trigger_candidate',
          conditionAssessment: hit.conditionAssessment ?? null,
          transitEvidence: hit.transitEvidence ?? null,
          note: hit.note ?? null, source: hit.source ?? null })),
        triggerTenGods: triggerGods,
        natalRuleEvidence: topicRuleHits.map(hit => hit.natalEvidence).filter(Boolean),
        transit: row.pillar, tenGod: row.tenGod,
        topicEvidence: topicEvidence.text, topicSource: topicEvidence.source,
        topicSources: schoolEvidence.map(entry => entry.source),
        limitation: schoolEvidence.length
          ? '子息两派取星不同，本条只作共同十神触及线索；未选门派前不推断子女性别、数量或事件。'
          : '只确认同一岁运层级触及格局条文与专题主星，不据此断现实事件或吉凶。' }];
    });
  };
  // 流月引动：只在给出「流月之年 + 流运规则」时算，缺一即不生成，不以流年干代流月。
  // 所在大运与流年一并传入：流月不只是一月对原局，还要与运、年发生关系。
  const flowYear = Number.isInteger(options.flowYear) ? options.flowYear
    : dateSolarYear;
  const flowLuckPillar = luck?.luck?.find(row => row.startYear != null && flowYear >= row.startYear && flowYear <= row.endYear)?.pillar ?? null;
  const flowYearPillar = luck?.years?.find(row => row.year === flowYear)?.pillar ?? null;
  const flowMonths = flowYear && options.ruleVersion
    ? analyzeFlowMonths(pillars, flowYear, options.ruleVersion, {
      ...luckContext,
      luckPillar: flowLuckPillar ? { stem: flowLuckPillar[0], branch: flowLuckPillar[1] } : null,
      yearPillar: flowYearPillar ? { stem: flowYearPillar[0], branch: flowYearPillar[1] } : null,
    })
    : null;
  const flowDate = typeof options.flowDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(options.flowDate)
    ? options.flowDate : null;
  const flowDateYear = flowDate ? (dateSolarYear ?? Number(flowDate.slice(0, 4))) : null;
  const flowMonthIndex = Number.isInteger(options.flowMonthIndex) ? options.flowMonthIndex : null;
  const dateLuckPillar = luck?.luck?.find(row => row.startYear != null
    && flowDateYear >= row.startYear && flowDateYear <= row.endYear)?.pillar ?? null;
  const dateYearPillar = luck?.years?.find(row => row.year === flowDateYear)?.pillar ?? null;
  const dateMonthPillar = flowDateYear === flowYear && flowMonthIndex != null
    ? flowMonths?.months?.[flowMonthIndex]?.pillar ?? null : null;
  const asPillar = value => typeof value === 'string' && value.length === 2
    ? { stem: value[0], branch: value[1] } : null;
  const flowDays = flowDate && options.ruleVersion && flowMonthIndex != null
    ? analyzeFlowDays(pillars, flowDateYear, flowMonthIndex, options.ruleVersion, {
      ...luckContext,
      monthPillar: asPillar(dateMonthPillar), yearPillar: asPillar(dateYearPillar),
      luckPillar: asPillar(dateLuckPillar),
    }) : null;
  const dateDayPillar = flowDays?.days?.find(row => row.date === flowDate)?.pillar ?? null;
  const flowHours = flowDate && options.ruleVersion
    ? analyzeFlowHours(pillars, flowDate, options.ruleVersion, {
      ...luckContext,
      dayPillar: asPillar(dateDayPillar), monthPillar: asPillar(dateMonthPillar),
      yearPillar: asPillar(dateYearPillar), luckPillar: asPillar(dateLuckPillar),
    }) : null;

  const sources = new Map();
  const divergences = [];
  const uncertain = (luck?.issues ?? []).map(issue => issue.message);

  // ═══ 1. 整体概况 ══════════════════════════════════════════
  const fourPillars = KEYS
    .filter(key => pillars[key]?.stem)
    .map(key => ({ position: LABEL[key] + '柱', ...pillars[key], tenGod: key === 'day' ? '日主' : tenGod(dayStem, pillars[key].stem) }));
  const overview = section('整体概况', {
    pillars: fourPillars,
    inputBasis: chain.inputBasis,
    natalFacts: chain.natalFacts,
    dayMaster: { stem: dayStem, element: STEM_ELEMENT[dayStem] },
    sex,
    headline: [
      `日主${dayStem}（${STEM_ELEMENT[dayStem]}）`,
      resolved.status === 'undetermined'
        ? (resolved.basePattern?.name ? `月令本格${resolved.basePattern.name}；取用主次待定` : '取格待定')
        : pattern ? `取${pattern.name}` : '取格未成',
      strength?.label ? `日主${strength.label}` : '旺衰未定',
      quality?.label ? `成败：${quality.label}` : '成败未判',
    ].join('；') + '。',
    text: '本节只列已算定的事实与各步结论标签，不含吉凶断语。以下各节分别展开依据。',
  });

  // ═══ 2. 月令格局 ══════════════════════════════════════════
  let patternSection;
  if (!pattern) {
    patternSection = section('月令格局', {
      reason: stepPattern?.notes?.join('；') ?? '取格未成。',
      basePattern: resolved.basePattern ?? null,
      patternExistence: resolved.patternExistence ?? null,
      exposedStars: resolved.exposedStars ?? [],
      localCombinations: resolved.localCombinations ?? [],
      patternCandidate: resolved.patternCandidate ?? null,
      selection: patternSelection,
      patternStatus: resolved.patternStatus ?? null,
      outerPatternReview: resolved.outerPatternReview ?? null,
      specialPatternReviews: (outerReview?.specialPatternReviews ?? []).filter(item => item.structureMatched),
      candidates: stepPattern?.candidates ?? [],
      candidateRoutes: stepPattern?.candidateRoutes ?? [],
      text: (resolved.status === 'undetermined'
        ? `月令本格：${resolved.basePattern?.name ?? '未定'}。透干及局部组合保留为候选；主次未定，不据此判成败或格局高低。`
        : '本盘未取到明确格名，故不列格局判断。') + outerReviewText,
    }, { status: resolved.status === 'undetermined' ? 'undetermined' : 'unformed' });
    uncertain.push('月令格局未定，下游「成败救应」「用神·格局取用」两节随之未定。');
  } else {
    patternSection = section('月令格局', {
      name: pattern.name,
      // 本格名与用神名分层：古书分篇所据者多为本格，实际取用之神可与之异名。
      // 只报一个 name 会把「格」与「用」混为一谈，读者无法与原文篇题对照。
      // 显式 baseName:null 表示月令本气已知，但不单立十神格名；不能用取用格名补回去。
      baseName: Object.hasOwn(pattern, 'baseName') ? pattern.baseName : pattern.name,
      useName: Object.hasOwn(pattern, 'useName') ? pattern.useName : pattern.name,
      basePattern: resolved.basePattern ?? null,
      patternExistence: resolved.patternExistence ?? null,
      exposedStars: resolved.exposedStars ?? [],
      localCombinations: resolved.localCombinations ?? [],
      patternCandidate: resolved.patternCandidate ?? null,
      selection: patternSelection,
      candidateRoutes: stepPattern?.candidateRoutes ?? [],
      patternStatus: resolved.patternStatus ?? null,
      outerPatternReview: resolved.outerPatternReview ?? null,
      nameLayer: pattern.nameLayer ?? null,
      nameLayerNote: pattern.nameLayerNote ?? null,
      family: pattern.family,
      monthBranch: pattern.monthBranch,
      monthMainGod: pattern.monthMainGod,
      useDirection: pattern.useDirection,
      useDirectionExplanation: explainUseDirection(pattern.useDirection),
      useGodStem: pattern.useGodStem ?? null,
      changed: pattern.changed === true,
      originalGod: pattern.originalGod ?? null,
      dayRen: pattern.dayRen ?? false,
      dayRenNote: pattern.dayRenNote ?? null,
      alternativeUse: pattern.alternativeUse ?? null,
      basis: pattern.basis,
      // 每节都须有可直接展示的正文：此前本节的 text 缺失，只有 procedure，
      // 读 section.text 的调用方（含界面摘要）拿到空串，等于本节没有结论。
      // 正文只给结论与变格缘由，取格过程由 procedure 逐条展开，不复述。
      text: (resolved.patternExistence?.status === 'known_without_named_pattern'
        ? `月令本气：${resolved.patternExistence.god}（本气事实已知，不单立十神格名）；`
        : `月令本格：${resolved.basePattern?.name ?? (Object.hasOwn(pattern, 'baseName') ? pattern.baseName : pattern.name) ?? '待定'}。`)
        + (resolved.patternExistence?.status === 'known_without_named_pattern'
          ? `另取格候选：${pattern.name}；`
          : '')
        + `透干十神：${(resolved.exposedStars ?? []).map(item => item.tenGod).join('、') || '未见'}。`
        + `局部组合：${(resolved.localCombinations ?? []).map(item => item.name).join('、') || '未见'}。`
        + `格局成败：${resolved.patternStatus?.finalLabel ?? '未定'}。`
        + (pattern.family === 'mixed' && pattern.useDirectionTarget
          ? `杂气取用对象为${pattern.useDirectionTargetStem}（${pattern.useDirectionTarget}），按该十神的分类为${pattern.useDirection}；“杂气”本身不判顺逆。`
          : '')
        + (resolved.patternStatus?.status === 'unformed' ? '按本格败格条文判未成，不进入格局高低评定。'
          : resolved.patternStatus?.status === 'undetermined' ? '本气或取格事实已如上分层列出；现有成败条文不足以作成/败结论。'
            : pattern.family === 'mixed' && pattern.useDirectionTarget
              ? ''
              : `本盘取「${pattern.name}」，${pattern.useDirection}。`)
        + (patternCandidateNames ? `格局候选：${patternCandidateNames}${resolved.patternCandidate?.kind === 'competing_candidates' ? '（并列待核，不择主线）' : ''}。` : '')
        + (resolved.patternStatus?.status === 'unformed'
          ? `未成原因：${(resolved.patternStatus.reasons ?? []).join('；')}。` : '')
        + `顺逆用法说明：${explainUseDirection(pattern.useDirection).meaning}`
        + (pattern.nameLayer === 'use'
          ? `本格仍为「${pattern.baseName}」，与取用之神异名，不可混称。`
          : '')
        + outerReviewText,
      // 取格过程必须完整可见：月令 → 藏干 → 透干 → 变化 → 结论。
      procedure: [
        `月令${pattern.monthBranch}，本气${pattern.monthMainGod}。`,
        stepHidden ? `藏干：${Object.entries(stepHidden.byPillar).map(([k, v]) => `${k}${v.map(x => x.stem + '(' + x.level + ')').join('')}`).join('、')}。` : null,
        pattern.basis,
        patternCandidateNames ? `透干与局部关系形成候选「${patternCandidateNames}」，不覆盖月令本格${resolved.patternCandidate?.kind === 'competing_candidates' ? '；多个方向并见，暂不择主线' : ''}。` : null,
        resolved.patternStatus?.status === 'undetermined' && !pattern.useName
          ? `月令本格列为「${pattern.name}」，但透干取用主次未定，暂不择一。`
        : pattern.family === 'mixed' && pattern.useDirectionTarget
          ? `故以${pattern.useDirectionTargetStem}（${pattern.useDirectionTarget}）为杂气取用对象，按该十神分类${pattern.useDirection}；这不是说「杂气格」本身顺用或逆用。`
          : `故取「${pattern.name}」，${pattern.useDirection}。`,
        pattern.nameLayer === 'use'
          ? `本格仍为「${pattern.baseName}」：原文分篇所据者多为此格，与取用之神不必同名。`
          : null,
        pattern.dayRen ? '日支为刃（日刃），《渊海子平》另立一目，本版只记事实不改格。' : null,
        outerReviewText || null,
      ].filter(Boolean),
      purity: stepPattern.purity ?? null,
      specialPatternReviews: (outerReview?.specialPatternReviews ?? [])
        .filter(item => item.structureMatched),
      source: pattern.source,
      crossQuotes: pattern.crossQuotes ?? [],
      // 藏干表分歧会直接改变取格结论，必须在本节显形，不能只写在第 14 节。
      hiddenTableAlternatives: stepHidden?.tables?.comparison?.status === 'diverge'
        ? {
          status: 'divergent',
          tables: stepHidden.tables.comparison.tables,
          note: '两套藏干表在本盘取格上结论不同，本节只呈现默认表（tongxing-v1）的结论；'
            + '另一表所得格名并列于此，未取其一。',
        }
        : null,
      command: stepCommand ? {
        status: stepCommand.status,
        commander: stepCommand.commander ?? null,
        table: stepCommand.table ?? null,
        alternateRules: stepCommand.alternateRules ?? [],
      } : null,
    }, stepHidden?.tables?.comparison?.status === 'diverge'
      ? { status: 'divergent' }
      : resolved.patternStatus?.status === 'unformed' ? { status: 'unformed' }
        : resolved.patternStatus?.status === 'undetermined' ? { status: 'undetermined' } : {});
    const directionSource = explainUseDirection(pattern.useDirection);
    collectSources(sources, [pattern.source, ...(pattern.crossQuotes ?? []), directionSource.source, ...(stepCommand?.sources ?? [])]);
    if (stepHidden?.tables?.comparison?.status === 'diverge') {
      const tables = stepHidden.tables.comparison.tables;
      divergences.push({
        item: '藏干表版本',
        detail: tables.map(table => `${table.rule}：${table.pattern}`).join(' ／ '),
        handling: '两表未取其一。取格结论因此有两个可能，须由调用方声明所据版本。',
      });
      uncertain.push(`取格结论受藏干表版本影响：${tables.map(table => table.rule + '→' + table.pattern).join(' ／ ')}。`);
    }
    if (pattern.crossQuotes?.length) {
      divergences.push({
        item: '阳刃定义',
        detail: pattern.crossQuotes.map(q => `${q.book}〈${q.chapter}〉：${q.quote}`).join(' ／ '),
        handling: '两书同旨异文，分别登记，不合并为一句。',
      });
    }
  }
  for (const review of outerReview?.specialPatternReviews ?? []) {
    if (!review.structureMatched) continue;
    collectSources(sources, (review.views ?? []).map(view => view.source).filter(Boolean));
    if (review.zipingSchoolDisposition) collectSources(sources, [review.zipingSchoolDisposition.source]);
  }
  if (outerReview?.gate?.source) collectSources(sources, [outerReview.gate.source]);

  patternSection.basicPattern = basicPattern;
  patternSection.basicPatternStatus = basicPattern?.status ?? 'needs_review';
  // The detailed formation section retains its own state; the basic name is
  // independently available even when formation or rank is unresolved.
  if (basicPattern) patternSection.text = basicPattern.summary + '\n' + patternSection.text;

  // ═══ 3. 日主旺衰 ══════════════════════════════════════════
  const strengthSection = section('日主旺衰', {
    status: strength?.status === 'undetermined' ? 'undetermined' : 'ok',
    label: strength?.label ?? null,
    grade: strength?.grade ?? null,
    score: strength?.score ?? null,
    supportRatio: strength?.supportRatio ?? null,
    confidence: strength?.confidence ?? null,
    command: strength?.command ?? null,
    root: strength?.root ?? null,
    force: strength?.force ?? null,
    items: strength?.items ?? [],
    limitation: strength?.limitation ?? null,
    weights: strength?.weights ?? null,
    text: strength
      ? `日主${strength.label}（得分 ${strength.score}，生扶占比 ${(strength.supportRatio * 100).toFixed(0)}%，置信 ${strength.confidence}）。`
      : '旺衰未判。',
    dispute: '旺衰评分权重为本版程序口径，非古籍原定数值；古籍只言「得令、得地、得势」与「太过与不及同」，不给分数。故本节分数只作排序参考，结论以 label 为准。',
  });
  collectSources(sources, strength?.sources ?? []);

  // ═══ 4. 五行干支关系 ══════════════════════════════════════
  const elementCount = {};
  for (const item of fourPillars) {
    elementCount[STEM_ELEMENT[item.stem]] = (elementCount[STEM_ELEMENT[item.stem]] ?? 0) + 1;
  }
  const relationSection = section('五行干支关系', {
    visibleElements: elementCount,
    hidden: stepHidden?.byPillar ?? null,
    hiddenTableNote: stepHidden?.note ?? null,
    relations: stepRelations?.relations ?? [],
    text: (stepRelations?.relations?.length
      ? `四柱之间：${stepRelations.relations.map(item => item.type + '（' + item.columns + '）').join('、')}。`
      : '四柱之间未见已实现之刑冲合害破。') + '关系只列事实与出处；是否成局、是否破格交由格局与成败救应判断。',
  });

  // ═══ 5. 用神忌神 ══════════════════════════════════════════
  // 「候选」不是「成立」：八法里 status 为 candidate 者（专旺已过程序阈值但格未立、
  // 从格成势而会局未齐）只能进 candidateGod，不能进 useGod，也不计入 applicableCount。
  const systems = useGods.systems.map(item => ({
    system: item.system,
    status: item.status,
    applicable: item.status === 'ok',
    candidate: item.status === 'candidate',
    basePattern: item.basePattern ?? null,
    patternExistence: item.patternExistence ?? null,
    exposedStars: item.exposedStars ?? [],
    formation: item.formation ?? null,
    evidence: item.evidence ?? null,
    candidates: item.candidates ?? [],
    candidateEvidence: item.candidateEvidence ?? [],
    mentionedStems: item.mentionedStems ?? [],
    precision: item.precision ?? null,
    fullText: item.fullText ?? null,
    ruleNature: item.ruleNature ?? null,
    transformCandidates: item.transformCandidates ?? [],
    conclusion: item.conclusion ?? null,
    reason: item.reason ?? null,
    useGod: useGodOf(item),
    candidateGod: item.candidateUse ?? (item.status === 'candidate' ? candidateGodOf(item) : null),
    conditions: (item.conditions ?? []).map(condition => ({
      item: condition.item,
      pass: condition.pass,
      threshold: condition.threshold ?? null,
      ruleNature: condition.ruleNature ?? 'text_explicit',
      note: condition.note ?? null,
    })),
    pendingConditions: item.pendingConditions ?? null,
    classicalRoutes: item.classicalRoutes ?? [],
    sourceRoutes: item.sourceRoutes ?? [],
    sourceComparisons: item.sourceComparisons ?? [],
    // 病药三组结果须逐条留档：已成立之病、仅过阈值之候、因未确认用神而未判者，
    // 三者的可信度不同，只留一句 conclusion 会被读成「都已成立」。
    diseases: (item.diseases ?? []).map(entry => ({
      id: entry.id, disease: entry.disease, 药: entry.药,
      ruleNature: entry.ruleNature ?? 'text_explicit', quote: entry.quote ?? null,
    })),
    candidateDiseases: (item.candidates ?? []).map(entry => ({
      id: entry.id, disease: entry.disease, 药: entry.药,
      ruleNature: entry.ruleNature ?? 'program_threshold', basis: entry.basis ?? null,
    })),
    confirmedUseGod: item.confirmedUseGod ?? null,
    unjudged: item.unjudged ?? null,
    limitation: item.limitation ?? null,
    reasoning: item.reasoning ?? [],
    caveat: item.caveat ?? null,
    sources: item.sources ?? [],
  }));
  const candidateCount = systems.filter(item => item.candidate).length;
  const useGodSection = section('用神忌神', {
    systems,
    applicableCount: useGods.applicableCount,
    candidateCount,
    undetermined: useGods.未定 ?? [],
    notApplicable: useGods.未适用 ?? [],
    insufficient: useGods.信息不足 ?? [],
    hiddenRule: useGods.hiddenRule,
    hiddenTables: useGods.hiddenTables,
    pointer: useGods.指向,
    text: [
      useGods.applicableCount > 0
        ? `八法各自成立者 ${useGods.applicableCount} 法，逐法列于 systems。八法不折算成单一用神，也不投票取多；`
          + '调用方须声明所据何法，不同法得出的结论若相左，属理论分歧，已登记于第 13 节。'
        : '八法在本盘均无「成立」者，故不给用神。',
      candidateCount > 0
        ? `另有 ${candidateCount} 法只得候选（${systems.filter(item => item.candidate).map(item => item.system).join('、')}）：`
          + '惟已过本版程序筛选条件，古籍所载的具体格局条件尚未核完，候选不等于已定用神。'
        : '',
      ...systems.filter(item => item.system === '从格' || item.system === '从化')
        .flatMap(item => item.sourceComparisons ?? [])
        .filter(item => item.note || item.citedExample?.tension || item.crossSourceNote)
        .map(item => {
          const roots = (item.criteria?.rootEvidence ?? []).map(actor => {
            const locations = actor.nativeRoots.map(root => `${LABEL[root.key]}支${root.branch}（${root.level}）`);
            return `${LABEL[actor.key]}干${actor.stem}${locations.length ? `根在${locations.join('、')}` : '未见同干藏根'}`;
          });
          return `${item.type}古籍对照：${item.citedExample?.tension ?? item.note ?? item.crossSourceNote}${roots.length ? ` 同干根：${roots.join('；')}。` : ''}`;
        }),
      (useGods.未定?.length ?? 0) > 0
        ? `另有 ${useGods.未定.length} 法适用但当前依据未定（${useGods.未定.map(item => item.system).join('、')}），已保留本格事实和候选，不视为“不适用”。`
        : '',
      (useGods.未适用?.length ?? 0) > 0
        ? `本盘不适用的方法：${useGods.未适用.map(item => item.system).join('、')}。`
        : '',
      useGods.hiddenTables?.diverge
        ? '藏干两表在本盘取格上结论不同，八法结论随之分道，已并列于 hiddenTables，未取其一。'
        : '',
    ].filter(Boolean).join(''),
    note: useGods.note + ' ' + (useGods.statusNote ?? ''),
  }, { status: useGods.applicableCount > 0 ? 'ok' : 'undetermined' });
  for (const item of useGods.systems) {
    collectSources(sources, item.sources ?? []);
    collectSources(sources, [...(item.classicalRoutes ?? []), ...(item.sourceRoutes ?? [])]
      .filter(route => !['not_detected', 'source_condition_failed'].includes(route.status))
      .map(route => route.source));
  }

  // ═══ 6. 格局成败救应 ══════════════════════════════════════
  // 成败与高低同列一节（用户所列 14 项中「格局成败救应」为一项），但两者不同轴，
  // 分别成字段：status/label 是成败，rank 是高低，不得互相顶替。
  const unresolvedOfficerCauses = (quality?.rescueAssessment?.unmatchedFailureCauses ?? [])
    .filter(item => item.id === 'bai-guan-shang' && item.cause)
    .map(item => item.cause === 'month_branch_clash' ? '月支刑冲' :
      item.cause === 'stem_hurt_officer' ? '透伤克官' : '伤官损官待核');
  const unresolvedWealthKill = (quality?.rescueAssessment?.unmatchedFailureCauses ?? [])
    .filter(item => item.id === 'bai-cai-tou-sha' && item.cause === 'wealth_exposed_with_kill')
    .flatMap(item => item.targets ?? [])
    .map(target => ({ 'stem:year': '年干七杀', 'stem:month': '月干七杀',
      'stem:hour': '时干七杀' })[target] ?? target);
  const qualitySection = section('格局成败救应', {
    status: resolved.patternStatus?.status === 'unformed'
      ? 'unformed' : quality?.status === 'undetermined' ? 'undetermined' : 'ok',
    label: quality?.label ?? null,
    counts: quality?.counts ?? null,
    hits: quality?.hits ?? null,
    candidates: quality?.candidates ?? [],
    purity: quality?.purity ?? null,
    formation: resolved.patternStatus ?? null,
    rescueAssessment: quality?.rescueAssessment ?? resolved.patternStatus?.rescueAssessment ?? null,
    cautionAssessment: quality?.cautionAssessment ?? null,
    checked: quality?.checked ?? [],
    ruleEvaluations: quality?.ruleEvaluations ?? [],
    officerDecision: quality?.officerDecision ?? null,
    candidateRoutes: quality?.candidateRoutes ?? [],
    ruleCoverage: quality?.ruleCoverage ?? null,
    sequenceReview: quality?.sequenceReview ?? null,
    storehouseClashReview: quality?.storehouseClashReview ?? null,
    hurtOfficerCaution: quality?.hurtOfficerCaution ?? null,
    limitations: quality?.limitations ?? [],
    rank: rank?.status === 'judged'
      ? {
        status: rank.status,
        level: rank.level,
        label: rank.label,
        assessmentNature: rank.assessmentNature,
        calibrationStatus: rank.calibrationStatus,
        patternName: rank.patternName,
        basePatternName: rank.basePatternName,
        usePatternName: rank.usePatternName,
        family: rank.family,
        basis: rank.basis,
        specializedEvidence: rank.specializedEvidence ?? null,
        articleEvidence: rank.articleEvidence ?? null,
        qing: rank.qing,
        wuQing: rank.wuQing,
        li: rank.li,
        wuLi: rank.wuLi,
        unrankedEvidence: rank.unrankedEvidence ?? null,
        weakerQing: rank.weakerQing,
        adjudication: rank.adjudication ?? null,
        quote: rank.quote ?? null,
        limitations: rank.limitations,
        source: rank.source,
      }
      : { status: rank?.status ?? 'undetermined', level: rank?.level ?? null, label: rank?.label ?? '高低未判',
        assessmentNature: rank?.assessmentNature ?? null, calibrationStatus: rank?.calibrationStatus ?? null,
        patternName: rank?.patternName ?? null, basePatternName: rank?.basePatternName ?? null,
        usePatternName: rank?.usePatternName ?? null, family: rank?.family ?? null,
        basis: rank?.basis ?? null, specializedEvidence: rank?.specializedEvidence ?? null,
        articleEvidence: rank?.articleEvidence ?? null,
        qing: rank?.qing ?? null, wuQing: rank?.wuQing ?? null,
        li: rank?.li ?? null, wuLi: rank?.wuLi ?? null, weakerQing: rank?.weakerQing ?? false,
        unrankedEvidence: rank?.unrankedEvidence ?? null,
        formationStatus: rank?.formationStatus ?? null,
        formationLabel: rank?.formationLabel ?? null,
        formationEvidenceType: rank?.formationEvidenceType ?? null,
        blockingReasons: rank?.blockingReasons ?? [],
        reason: rank?.reason ?? '高低依据不足，暂未定级。',
        adjudication: rank?.adjudication ?? null, quote: rank?.quote ?? null,
        limitations: rank?.limitations ?? [], source: rank?.source ?? null },
    text: [
      quality?.label ?? quality?.reason ?? '未判。',
      quality?.rescueAssessment?.status === 'unlinked'
        ? '败条与救应条同时出现，但对应破因的作用链尚未核定，不能据共现判为“败中有救”。' : null,
      quality?.cautionAssessment?.matchedPairs?.some(pair =>
        pair.failureId === 'ji-sha-shi-zhi-you-yin' && pair.rescueId === 'jiu-sha-shi-zhi-yin-hu')
        ? '七杀格带忌“印碍食制杀”与“财去印存食”已找到针对同一透印的候选关系；实际去印、存食和制杀效果尚未核定。' : null,
      unresolvedOfficerCauses.length && !(quality?.officerDecision?.status === 'formed'
        && quality.officerDecision.evidence.hurt.length === 0)
        ? `尚无对应救应线索的正官格破因：${[...new Set(unresolvedOfficerCauses)].join('、')}；不得由另一破因的救应候选代替。` : null,
      unresolvedWealthKill.length
        ? `财格透杀候选仍有未对应的七杀：${[...new Set(unresolvedWealthKill)].join('、')}；其他柱的制杀或合杀候选不能代替。` : null,
      quality?.candidates?.length
        ? `${quality?.officerDecision?.status === 'formed' ? '其他规则索引待核条目（不覆盖已成立的正官专路）' : '待核候选'}：${quality.candidates.map(item => `${item.text}（${item.detail}${item.openQuestions?.length ? `；待裁：${item.openQuestions.join('、')}` : ''}）`).join('；')}。` : null,
      rank?.patternName ? `高低评定对象：${rank.patternName}${rank.basePatternName && rank.basePatternName !== rank.patternName ? `（月令本格：${rank.basePatternName}）` : ''}${rank.usePatternName && rank.usePatternName !== rank.patternName ? `（取用候选：${rank.usePatternName}）` : ''}` : null,
      rank?.status === 'judged' ? `高低：${rank.assessmentNature === 'provisional_program_mapping' ? '程序暂定、未校准；' : rank.assessmentNature === 'reviewer_qualitative_adjudication' ? '外部定性复核、程序未独立验证；' : ''}${rank.level === 'second' ? '中等成格' : rank.label}——${rank.basis}`
        : rank?.level === 'undetermined' ? `高低：${rank.label ?? '高低未定'}——${rank.basis ?? rank.reason}`
          : rank?.reason ?? null,
      rank?.status !== 'judged' && rank?.formationLabel ? `当前成败状态：${rank.formationLabel}` : null,
      rank?.status !== 'judged' && rank?.blockingReasons?.length
        ? `高低评定待核项：${rank.blockingReasons.join('；')}` : null,
      rank?.unrankedEvidence
        ? `高低事实线索（格局成败未确认，仅供复核，不作等级结论）：${[
          ['有情', rank.unrankedEvidence.qing],
          ['无情', rank.unrankedEvidence.wuQing],
          ['有力', rank.unrankedEvidence.li],
          ['无力', rank.unrankedEvidence.wuLi],
        ].filter(([, item]) => item).map(([name, item]) => `${name}[${item.status ?? '待核'}] ${item.detail ?? '未提供说明'}`).join('；')}。`
        : null,
      rank?.level === 'undetermined' && rank?.li?.items?.length
        ? `高低事实核对：${rank.li.items.map(item => `${item.item}：${item.detail}`).join('；')}` : null,
    ].filter(Boolean).join('　'),
    note: '只按《论用神成败救应》所列条件逐条核对；「位置妥贴」「权轻权重」须人读，程序只给事实，不给吉凶。',
    rankNote: '高低另依〈论用神格局高低〉，只判「有情无情、有力无力」四类事实，不折分数；原文自谓「此特大略而已」。当前等级映射是程序暂定归纳，尚无独立命例校准，不是古籍明定的通用算法；与成败不同轴。',
    sourceLayerNote: rank?.source?.textLayerNote ?? null,
  });
  if (quality?.source) collectSources(sources, [quality.source]);
  collectSources(sources, [
    ...(quality?.sequenceReview?.comparisons ?? []),
    ...(quality?.sequenceReview?.sourceExamples ?? []),
  ]
    .map(item => ({ ...item.source, quote: item.sourceExample })));
  if (quality?.storehouseClashReview?.status === 'applied') {
    collectSources(sources, [quality.storehouseClashReview.source]);
    collectSources(sources, quality.storehouseClashReview.chapter17Examples?.map(item => item.source) ?? []);
  }
  if (quality?.hurtOfficerCaution) collectSources(sources, [quality.hurtOfficerCaution.source]);
  if (quality) {
    const qualityEvidence = [
      ...(quality.candidates ?? []),
      ...Object.values(quality.hits ?? {}).flat(),
    ];
    for (const item of qualityEvidence) {
      if (item.source) collectSources(sources, [{ ...item.source, quote: item.text ?? null }]);
      if (item.sourceReferences?.length) collectSources(sources, item.sourceReferences);
    }
  }
  if (rank?.source) collectSources(sources, [rank.source]);
  if (rank?.qing?.source) collectSources(sources, [{ ...rank.qing.source, quote: rank.qing.quote ?? null }]);
  // When formation is not confirmed, high/low clues remain unranked. Preserve
  // their citations as evidence references without presenting them as a grade.
  for (const item of Object.values(rank?.unrankedEvidence ?? {})) {
    if (item?.source) collectSources(sources, [{ ...item.source, quote: item.quote ?? null }]);
  }
  if (rank?.status === 'undetermined' && rank.level === 'undetermined') {
    uncertain.push(`格局高低未定：${rank.basis}`);
  }

  // ═══ 7. 十神六亲 ══════════════════════════════════════════
  const relativeSection = section('十神六亲', {
    palace: relatives.palace ?? null,
    star: relatives.star ?? null,
    located: relatives.located ?? null,
    childSchools: childStarSchools(),
    text: '宫位法只定「哪一柱管哪一亲」，用神（星）法定「哪个十神代表哪一亲」；两法并用，不互相替代。吉凶须与用神合看，本模块不判。',
  });
  for (const row of relatives.palace?.rows ?? []) {
    if (row.agree === false) {
      divergences.push({
        item: '六亲宫位·' + row.palace,
        detail: `《子平真诠》作「${row.ziping}」，《渊海子平》作「${row.yuanhai}」。`,
        handling: row.note,
      });
    }
  }
  const childSchoolInfo = childStarSchools();
  divergences.push({
    item: '子息取法',
    detail: childSchoolInfo.schools
      .map(school => `${school.school}：男取${school.male}、女取${school.female}`)
      .join(' ／ '),
    handling: childSchoolInfo.note,
  });
  for (const item of relatives.palace?.sources ?? []) collectSources(sources, [item]);
  for (const item of relatives.star?.sources ?? []) collectSources(sources, [item]);

  // ═══ 8. 事业财运 ══════════════════════════════════════════
  const career = topics.topics.find(item => item.id === 'career');
  const wealth = topics.topics.find(item => item.id === 'wealth');
  const careerWealth = section('事业财运', {
    career,
    wealth,
    text: '事业取官杀，财运取财星；两者均须与格局成败、旺衰、岁运合看。本节只列条件与原文。',
  }, { status: (career?.status === 'ok' || wealth?.status === 'ok') ? 'ok' : 'undetermined' });
  for (const topic of [career, wealth]) {
    for (const finding of topic?.findings ?? []) {
      collectSources(sources, [finding.source, finding.also].filter(Boolean));
      if (finding.kind === '分歧') {
        divergences.push({
          item: '财运·财与官并见',
          detail: `${finding.source.book}〈${finding.source.chapter}〉：${finding.source.quote} ／ ${finding.also.book}〈${finding.also.chapter}〉：${finding.also.quote}`,
          handling: '两说并存，须依格局定夺，报告不选边。',
        });
      }
    }
  }

  // ═══ 9. 婚姻感情 ══════════════════════════════════════════
  const marriage = topics.topics.find(item => item.id === 'marriage');
  const children = topics.topics.find(item => item.id === 'children');
  const marriageSection = section('婚姻感情', {
    marriage,
    children,
    text: '男以财为妻、女以官为夫；日支为配偶宫。原文自戒「其理不可执一」，故本节只列条件对应，不给婚期、次数、吉凶。',
  }, { status: marriage?.status === 'ok' ? 'ok' : 'undetermined' });
  for (const topic of [marriage, children]) {
    for (const finding of topic?.findings ?? []) collectSources(sources, [finding.source, finding.also].filter(Boolean));
  }

  // ═══ 10. 学业专题 ═════════════════════════════════════════
  const study = topics.topics.find(item => item.id === 'study');
  const parents = topics.topics.find(item => item.id === 'parents');
  const people = topics.topics.find(item => item.id === 'people');
  const studySection = section('学业专题', {
    study,
    parents,
    people,
    text: '学业取印星，兼看科甲歌所列条件；父母与人事两节附带于此，因原文同属「六亲总篇」一系。',
  }, { status: study?.status === 'ok' ? 'ok' : 'undetermined' });
  for (const topic of [study, parents, people]) {
    for (const finding of topic?.findings ?? []) collectSources(sources, [finding.source, finding.also].filter(Boolean));
  }

  // ═══ 11. 大运流年趋势 ═════════════════════════════════════
  let luckSection;
  if (!luck) {
    luckSection = section('大运流年趋势', {
      reason: '未提供大运/流年数据（options.cycles / options.years），本节不生成趋势。',
      text: '岁运推演须由 luck-trial 排出大运干支后传入，缺数据即不生成，不以原局代拟。',
    }, { status: 'upstream_missing' });
    uncertain.push('未提供大运流年数据，第 11 节空缺。');
  } else {
    luckSection = section('大运流年趋势', {
      order: luck.order,
      inputIssues: luck.issues,
      luck: luck.luck.map(row => ({
        index: row.index,
        pillar: row.pillar,
        tenGod: row.tenGod,
        startYear: row.startYear,
        endYear: row.endYear,
        toNatal: row.toNatal,
        touch: row.touch,
        themeCandidates: themeCandidatesFor(row, '大运'),
        relatedYears: row.relatedYears,
      })),
      years: luck.years.map(row => ({ ...row, themeCandidates: themeCandidatesFor(row, '流年') })),
      // 流月引动是本节的第五层。原文未立按月断吉凶之条，故只列引动与触及。
      flowMonths: flowMonths?.status === 'ok' ? {
        year: flowMonths.year,
        touchedCount: flowMonths.touchedCount,
        layers: flowMonths.layers,
        months: flowMonths.months.map(month => ({
          name: month.name,
          pillar: month.pillar,
          tenGod: month.tenGod,
          beginsAt: month.beginsAt,
          summary: month.toNatal?.summary ?? null,
          toNatal: month.toNatal,
          // 与所在大运、所在流年的作用，缺层时给出明确状态，不留空。
          toLuck: month.toLuck?.status === 'ok' ? month.toLuck.summary : (month.toLuck?.reason ?? null),
          toYear: month.toYear?.status === 'ok' ? month.toYear.summary : (month.toYear?.reason ?? null),
          touch: month.touch?.status === 'ok' ? month.touch.summary : null,
          touchDetails: month.touch ?? null,
          activeConditionChanges: month.activeConditionChanges ?? [],
          themeCandidates: themeCandidatesFor(month, '流月'),
        })),
        note: flowMonths.note,
      } : null,
      flowMonthReason: flowMonths ? null
        : (flowYear ? '未提供流运规则版本（options.ruleVersion），流月干支无从排出。'
          : '未指定流月之年（options.flowYear），本节只到大运与流年两层。'),
      flowDays: flowDays?.status === 'ok' ? {
        date: flowDate, monthIndex: flowMonthIndex, layers: flowDays.layers,
        touchedCount: flowDays.touchedCount,
        days: flowDays.days.map(row => ({ ...row, themeCandidates: themeCandidatesFor(row, '流日') })),
      } : null,
      flowDayReason: flowDate && flowMonthIndex == null
        ? '已指定日期，但未指定所属节令月序号（flowMonthIndex）；流日不能套用公历月份。'
        : flowDays?.status === 'invalid_input' ? flowDays.reason : null,
      flowHours: flowHours?.status === 'ok' ? {
        date: flowDate, layers: flowHours.layers, touchedCount: flowHours.touchedCount,
        hours: flowHours.hours.map(row => ({ ...row, themeCandidates: themeCandidatesFor(row, '流时') })),
      } : null,
      flowHourReason: flowHours?.status === 'invalid_input' ? flowHours.reason : null,
      text: '岁运按「原局 → 大运作用于原局 → 流年作用于原局 → 流年与大运 → 流月引动」逐层列作用关系与触及点。'
        + '「触及」不等于吉凶：须结合该条件原本是成是败、所触之神是喜是忌再论。'
        + (flowDate ? '已按指定日期展开流日、流时；交节跨时段单列边界。'
          : '流日、流时须先指定具体日期，按需另调 flowAnalysisDays / flowAnalysisHours。'),
      note: luck.note,
    });
    collectSources(sources, luck.sources ?? []);
  }

  // ═══ 12. 古籍依据 ═════════════════════════════════════════
  const sourceList = [...sources.values()];
  const byBook = new Map();
  for (const item of sourceList) {
    if (!byBook.has(item.book)) byBook.set(item.book, []);
    const list = byBook.get(item.book);
    if (!list.some(entry => entry.chapter === item.chapter)) list.push(item);
  }
  const sourceSection = section('古籍依据', {
    total: sourceList.length,
    byBook: [...byBook.entries()].map(([book, chapters]) => ({
      book,
      // 作者与版本取自 catalog 登记，不在报告里另抄：抄一份就有两份会各自走样。
      // 一书可能有多条登记（正文、评注、不同版本），故全部列出，不擅自挑一条。
      // 查不到时 registry.found 为 false，报告须明说，不得静默留白。
      registry: editionsOfBook(book),
      chapters: chapters.map(item => ({
        chapter: item.chapter,
        url: item.url,
        locator: item.locator ?? null,
        quote: item.quote ?? null,
        edition: item.edition ?? null,
        textLayerStatus: item.textLayerStatus ?? null,
        textLayerNote: item.textLayerNote ?? null,
      })),
    })),
    text: '书、作者与版本、篇、原句四级分开登记：同一书的不同篇各自成条，不得合并；同一篇只登记一次。'
      + '来源可按网址或本地原文定位回查。',
    note: '未能回查的转写文字不得进入本节。作者与版本取自 knowledge/classics/catalog.json，'
      + '一书有多条登记（正文／评注／异本）时全部列出，不代读者择一。',
  });

  // ═══ 13. 门派分歧 ═════════════════════════════════════════
  if (pattern) {
    const purity = stepPattern.purity;
    if (purity && purity.verdict === 'impure') {
      divergences.push({
        item: '用神纯杂',
        detail: `本盘判为「杂」：${purity.pairs?.map(pair => pair.note).filter(Boolean).join('；') ?? ''}`,
        handling: '纯杂依〈论用神纯杂〉逐对判，不合成总评；杂不等于败，须再看救应。',
      });
    }
  }
  const divergenceSection = section('门派分歧', {
    items: divergences,
    text: '本节集中登记本盘涉及的门派、注家、版本分歧。凡两家说法不同，报告并列原句与出处，不擅自统一，也不以「多数」定是非。',
  }, { status: divergences.length ? 'ok' : 'none' });

  // ═══ 14. 不确定性与待核实 ═════════════════════════════════
  // 由程序按实际缺口生成，不写死条目。
  if (chain.undetermined.length) {
    uncertain.push(`解盘链未定环节：${chain.undetermined.join('、')}。只限制依赖这些条件的结论；格局高低未定不阻塞全盘、分法喜忌和岁运分析。`);
  }
  if (stepCommand?.status === 'need_day_in_month') {
    uncertain.push('未提供交节后天数，月令司令之神无法定位，只能给分日表；格局取格的「司令」一路因此留空。');
  }
  if (stepHidden?.tables?.comparison?.status === 'diverge') {
    uncertain.push(`藏干表分歧：${stepHidden.tables.comparison.tables.map(table => table.rule + '→' + table.pattern).join(' ／ ')}。两表未取其一，取格结论随之有两个可能。`);
  }
  if (strength?.status === 'balanced_region') {
    uncertain.push('旺衰得分落在临界区，按《神峰通考》「纯然不旺不弱……平常人也」不强断强弱；扶抑、病药两法的成立条件因此存疑。');
  }
  for (const item of useGods.systems) {
    if (item.status === 'not_applicable' && item.reason) {
      uncertain.push(`用神·${item.system}：${item.reason}`);
    }
  }
  // 候选与未判须单列：它们不是「不适用」，也不是「成立」，混进上面一条会被读成已定。
  for (const item of useGods.systems) {
    if (item.status === 'candidate') {
      const pending = (item.pendingConditions ?? []).filter(text => typeof text === 'string');
      uncertain.push(`用神·${item.system}（候选，未成立）：${item.reason ?? item.caveat ?? '条件未核完。'}`
        + (pending.length ? ` 尚缺：${pending.join('；')}` : ''));
    }
  }
  for (const item of useGods.systems) {
    if (item.system !== '病药') continue;
    for (const entry of item.unjudged ?? []) {
      uncertain.push(`用神·病药未判（${entry.disease}）：${entry.reason}`);
    }
    for (const entry of item.candidates ?? []) {
      uncertain.push(`用神·病药候选（${entry.disease}）：${entry.basis ?? '原文条件未字面满足。'}`);
    }
  }
  if (quality?.status === 'undetermined') {
    uncertain.push('成败救应未判：' + (quality.reason ?? '成败状态未定，暂无进一步判定原因。'));
  }
  for (const item of quality?.candidates ?? []) {
    uncertain.push(`格局成败候选待核：${item.text}（${item.detail}）；${item.reason}`);
  }
  for (const topic of topics.topics) {
    if (topic.status === 'divergent') {
      uncertain.push(`专题「${topic.name}」两派取法冲突，未定。`);
    }
    if (topic.status === 'insufficient') {
      uncertain.push(`专题「${topic.name}」主星不足，未生成判断。`);
    }
  }
  uncertain.push('旺衰权重、通关阈值、专旺占比等数值均为本版程序口径，古籍只给定性描述，须以命例复核后再定。');
  uncertain.push('神煞在本项目中定位为辅助，本报告未以神煞参与任何一节的主判断。');
  const uncertainSection = section('不确定性与待核实', {
    items: uncertain,
    count: uncertain.length,
    text: '本节所列均为程序实际未能判定或存在分歧之处，不是免责声明。凡此处列出的条目，对应各节均未给出结论。',
  }, { status: uncertain.length ? 'ok' : 'none' });

  const sections = [
    overview, patternSection, strengthSection, relationSection, useGodSection,
    qualitySection, relativeSection, careerWealth, marriageSection, studySection,
    luckSection, sourceSection, divergenceSection, uncertainSection,
  ];

  const readingChain = buildReadingChain({ pillars, chain, useGods, topics, luckSection, sex: options.sex });
  luckSection.transitAssessment = readingChain.transitAssessment;
  const mattersByPeriod = new Map();
  for (const matter of readingChain.matters) {
    if (!matter.periodId) continue;
    if (!mattersByPeriod.has(matter.periodId)) mattersByPeriod.set(matter.periodId, []);
    mattersByPeriod.get(matter.periodId).push(matter);
  }
  luckSection.periodReadings = {
    luck: (luckSection.luck ?? []).map((row, index) => ({ index, pillar: row.pillar, startYear: row.startYear,
      matters: mattersByPeriod.get(`cycle-${index}`) ?? [] }))
      .sort((a, b) => (a.startYear ?? Infinity) - (b.startYear ?? Infinity)),
    years: (luckSection.years ?? []).map((row, index) => ({ index, year: row.year, pillar: row.pillar,
      matters: mattersByPeriod.get(`year-${index}`) ?? [] })).sort((a, b) => Number(a.year) - Number(b.year)),
    timingHints: readingChain.matters.filter(matter => matter.precision === 'topic_timing_hint'),
  };
  const overviewLead = [`四柱：${fourPillars.map(pillar => `${pillar.position}${pillar.stem}${pillar.branch}`).join('、')}`,
    ...(fourPillars.length < 4 ? ['时柱未提供，以下按已知三柱解读'] : [])];
  if (basicPattern?.name) overviewLead.push(`月令本格与取用：${basicPattern.summary}`);
  const preferences = readingChain.preferences;
  if (preferences) {
    useGodSection.preferences = preferences;
    const directions = preferences.methods.flatMap(method => {
      const lines = [`${method.name}：${method.reason}`];
      for (const [direction, label] of [['favor', '喜'], ['avoid', '忌']]) {
        const rows = method.rows.filter(item => item.direction === direction);
        lines.push(rows.length ? `${label}向：${rows.map(item => `${item.target}${item.elements.length && method.id !== 'climate' ? `（${item.elements.join('、')}）` : ''}，${item.reason}${item.status === 'candidate' ? '（候选）' : ''}`).join('；')}`
          : `${label}向：当前条件或条文不足，暂不指定。`);
      }
      if (method.order) lines.push(`条文次序：${method.order.join(' → ')}，须核适用条件。`);
      return lines;
    });
    const conflicts = preferences.disagreements.map(item =>
      `分歧：${item.stem}${item.element}，${[...new Set(item.favor.map(view => view.method))].join('、')}列为喜向，${[...new Set(item.avoid.map(view => view.method))].join('、')}列为忌向，按各自条件解释。`);
    useGodSection.text = [...directions, ...conflicts, useGodSection.text].filter(Boolean).join('\n');
  }
  const synthesis = readingChain.wholeChart?.synthesis;
  if (synthesis) {
    overview.wholeChartSynthesis = synthesis;
    overview.text = [...overviewLead, synthesis.summary, ...synthesis.routes.map(route => route.text),
      ...synthesis.checks.map(check => check.text),
      ...synthesis.branchFindings.map(item => item.text),
      ...synthesis.caveats, overview.text].filter(Boolean).join('\n');
  }
  return {
    status: 'ok',
    inputBasis: chain.inputBasis,
    readingChain,
    natalFacts: chain.natalFacts,
    patternSelection,
    basicPattern,
    order: REPORT_SECTIONS,
    sections,
    trace: sections.map(item => ({ section: item.section, status: item.status })),
    counts: {
      ok: sections.filter(item => item.status === 'ok').length,
      undetermined: sections.filter(item => item.status === 'undetermined').length,
      upstreamMissing: sections.filter(item => item.status === 'upstream_missing').length,
      divergent: sections.filter(item => item.status === 'divergent').length,
    },
    note: '本报告为命理判断汇编，不含吉凶断语；每一节的依据均可回查至书、篇、原句。'
      + '每项结论只依赖对应的输入与条件，格局高低未定不阻塞其他分析。',
  };
}

/**
 * 渲染出处。
 * 原句缺失时只写书与篇，绝不印出「undefined」——那会让人以为原文如此。
 * 本报告有硬规：未能回查的转写文字不得冒充原句。
 */
export function alternativeFormationLines(routes = []) {
  return routes.map(route => {
    const decision = route.formation;
    const evidence = decision.failed.map(check => check.condition ?? check.item).filter(Boolean).join('、');
    const from = route.source?.book ? `（${route.source.book}〈${route.source.chapter}〉）` : '';
    const verifiedRescue = decision.rescue?.status === 'verified';
    const conclusion = decision.status === 'formed'
      ? `按该来源${verifiedRescue ? '经救应后' : ''}成格${decision.rank.label ? `，${decision.rank.label}` : '，高低无已核定专条'}`
      : decision.status === 'unformed'
        ? `按该来源不成${evidence ? `，未满足或触发破项：${evidence}` : ''}`
        : `版本或条文异说并列${decision.pending.length ? `，${decision.pending.map(item => typeof item === 'string' ? item : item.condition).filter(Boolean).join('；')}` : ''}`;
    const scope = decision.status === 'formed' ? route.source?.scope ?? route.note : null;
    return `${route.name}${from}：${conclusion}。${verifiedRescue ? ` 救应：${decision.rescue.detail}` : ''}${scope ? ` 判定范围：${scope}` : ''}`;
  });
}

export function rankArticleLines(article) {
  if (!article) return [];
  const conditionNames = {
    'wealth-exposed': '财透干', 'wealth-root': '财有根',
    'body-root': '日主有根', 'body-strong': '身强', 'food-prosperous': '食旺',
    'seal-exposed': '印透干', 'seal-root': '印有根',
    'hurting-prosperous': '伤官旺', 'body-slightly-weak': '身稍弱',
    'hurting-not-exposed': '伤官不透', 'officer-not-mixed-with-kill': '官不混杀',
    'heavy-body-light-seal': '身重印轻', 'light-body-heavy-seal': '身轻印重',
    'kill-seal-share-month-root': '杀印同通月令', 'seal-protects-kill': '印实际护杀',
  };
  const conditionStatuses = { present: '已见', absent: '未满足', undetermined: '待核' };
  const strengthHints = { strong: '偏强', weak: '偏弱', balanced: '中和', borderline: '临界' };
  const routeNote = article.routeStatus === 'visible_route_candidate' ? '（关系主线待核）' : '';
  return [
    `本格专篇 ${article.ruleId}${routeNote}（${article.source.book}〈${article.source.chapter}〉；${article.textLayer}）`,
    ...article.conditions.map(condition => {
      const hint = strengthHints[condition.programHint];
      const evidence = (condition.evidence ?? []).join('、');
      const details = [evidence, condition.reason, hint ? `程序旺衰提示${hint}` : null].filter(Boolean);
      return `  ${condition.requirement ?? conditionNames[condition.id] ?? condition.id}：${conditionStatuses[condition.status] ?? condition.status}`
        + (details.length ? `（${details.join('；')}）` : '');
    }),
    `  原文节录：${article.quote}`,
    ...(article.sourceAssessment ? [`  专篇层次：${article.sourceAssessment}`] : []),
    `  判定范围：${article.limitation}`,
    ...(article.highRankCautions ?? []).map(caution => `  专篇限制：${caution}`),
  ];
}

function renderSource(source) {
  if (!source) return '';
  const head = `出处：${source.book ?? ''}${source.chapter ? '〈' + source.chapter + '〉' : ''}`;
  if (source.quote) return `${head}「${source.quote}」`;
  return head + '（本条目未附原句，只有篇目定位；不得据此转写原文）';
}

/** 把报告压成便于人读的纯文本（用于命令行与本地窗口预览）。 */
export function reportToText(report) {
  if (!report) return '报告未生成：缺少本地报告。';
  if (report.school === 'integrated') return integratedReportToText(report);
  if (report.school === 'support') return supportReportToText(report);
  if (report.school === 'climate') return climateReportToText(report);
  if (report.school === 'blind') return blindReportToText(report);
  if (report.status !== 'ok') return '报告未生成：' + (report.reason ?? report.status);
  const lines = [];
  const topicBlock = topic => {
    if (!topic) return;
    lines.push(`  〔${topic.name}｜${topic.status}〕主星：${(topic.mainStars ?? []).join('、') || '无'}`);
    for (const finding of topic.findings ?? []) {
      lines.push(`    · [${finding.kind}] ${finding.text}`);
      if (finding.source) lines.push('      ' + renderSource(finding.source));
      if (finding.also) lines.push('      另说：' + renderSource(finding.also).replace(/^出处：/, ''));
    }
    for (const limit of topic.limits ?? []) lines.push('    限制：' + limit);
    // 岁运一层：只列本专题主星临于运年者。未接入时明说，不留空让人误以为「岁运无事」。
    if (topic.luck) {
      if (topic.luck.status === 'unavailable') {
        lines.push('    岁运：' + topic.luck.reason);
      } else if (topic.luck.status === 'no_meeting') {
        lines.push('    岁运：' + topic.luck.reason);
      } else {
        lines.push('    岁运：');
        for (const row of topic.luck.rows) {
          lines.push(`      · ${row.scope} ${row.pillar}（${row.tenGod}）${row.years ?? ''}`
            + (row.touch ? `　触及：${row.touch}` : '　未触及用神'));
        }
        if (topic.luck.note) lines.push('      ' + topic.luck.note);
      }
    }
  };
  const ruleTouchLines = (touch, indent = '    ') => {
    for (const hit of touch?.hits ?? []) {
      if (!hit.ruleId) continue;
      const transit = hit.transitEvidence;
      const trigger = hit.matchedBy === 'follow_metal_bureau_clash' ? `大运${transit?.stem ?? ''}${transit?.branch ?? ''}干支`
        : hit.matchedBy === 'decade_fire_branch' ? `大运支${transit?.branch ?? ''}`
        : hit.matchedBy === 'outer_pattern_transit_branch' ? `岁运支${transit?.branch ?? ''}`
        : transit?.hidden?.length
        ? `${transit.branch}支藏${transit.hidden.map(item => `${item.stem}（${item.tenGod}，${item.level}）`).join('、')}`
        : `${transit?.stem ?? ''}${transit?.branch ?? ''}天干${transit?.tenGod ?? '十神待定'}`;
      const effect = hit.sourceConditionReview?.status === 'source_condition_failed' ? '本层专条条件不满足'
        : hit.sourceConditionReview?.status === 'source_disagreement' ? '本层保留来源异说'
        : hit.sourceConditionReview?.status === 'local_support' ? '本层局部增援，整格救应待判'
        : hit.effectStatus === 'trigger_candidate' ? '仅为触发候选，尚未判成败变化'
        : hit.effectStatus === 'condition_change_candidate' ? '原局条件变化候选，须重新核对成败'
        : hit.effectStatus ?? '待核';
      lines.push(`${indent}规则 ${hit.ruleId}（${hit.kind}）：${trigger}触及原局条文；作用状态：${effect}。`);
      if (hit.note) lines.push(`${indent}${hit.note}`);
      if (hit.natalEvidence) lines.push(`${indent}原局依据：${hit.natalEvidence}`);
      if (hit.source) lines.push(`${indent}${renderSource(hit.source)}`);
    }
  };
  const themeLines = (candidates, indent = '    ') => {
    for (const item of candidates ?? []) {
      lines.push(`${indent}主题候选·${item.topic}：运岁${item.transit}（干为${item.tenGod}；规则触发十神${item.triggerTenGods?.join('、') || '待核'}）触及格局规则 ${item.ruleIds.join('、')} 与本专题主星。`);
      for (const effect of item.ruleEffects ?? []) {
        lines.push(`${indent}规则 ${effect.ruleId}：${effect.effectStatus}；${effect.note ?? '仅有触及线索，尚未重判成败。'}`);
      }
      lines.push(`${indent}专题依据：${item.topicEvidence}`);
      if (item.topicSource) lines.push(`${indent}${renderSource(item.topicSource)}`);
      for (const source of item.topicSources ?? []) lines.push(`${indent}并列门派：${renderSource(source)}`);
      lines.push(`${indent}${item.limitation}`);
    }
  };
  const writePeriodMatters = period => {
    if (!period?.matters) return;
    if (!period.matters.length) {
      lines.push('    · 事项候选：本时段未见满足具体事项规则的组合。');
      return;
    }
    for (const matter of period.matters) {
      lines.push(`    · ${matter.topic}事项候选：${matter.matters.join('、')}`);
      lines.push(`      引动：${matter.triggers.map(trigger => trigger.text).join('；')}。`);
      lines.push(`      判读依据：${matter.anchor}。`);
      for (const view of matter.preferences ?? []) {
        lines.push(`      ${view.method}：${view.position}${view.stem}触及${view.direction === 'favor' ? '喜' : '忌'}向（${view.status === 'candidate' ? '候选' : '有条件'}），${view.condition}。`);
      }
      for (const entry of matter.combined ?? []) {
        const direction = { joint_support: '运岁同助', joint_control: '运岁同制', mixed_support_control: '运岁一助一制' }[entry.status];
        lines.push(`      运岁同看：${entry.position}${entry.part}${direction}（${entry.luckEffect.text}；${entry.yearEffect.text}）。`);
      }
      lines.push(`      现实条件：${matter.missingContext}。`);
      for (const limit of matter.unresolved ?? []) lines.push(`      待确认：${limit}。`);
    }
  };
  for (const item of report.sections) {
    const displayStatus = item.section === '月令格局' && item.basicPattern?.name
      ? item.basicPattern.status === 'identified_with_review' ? '基础格已识别，取用或例外需复核' : '基础格已识别'
      : item.status === 'ok' ? '' : item.status;
    lines.push('【' + item.section + '】' + (displayStatus ? '（' + displayStatus + '）' : ''));
    if (item.section === '整体概况' && report.readingChain?.status === 'ok') {
      const missing = report.readingChain.stages.filter(stage => stage.status === 'input_missing');
      for (const stage of missing) lines.push(`  · ${stage.name}缺项：${stage.missing.join('、')}。`);
    }
    if (item.section === '整体概况' && item.inputBasis) {
      const basis = item.inputBasis;
      lines.push(`计算口径：藏干表 ${basis.hiddenRule}；月令司令 ${basis.monthCommandRule}；交节后日数 ${basis.dayInMonth ?? '未提供'}。`);
      lines.push(`输入完整性：${basis.pillarCompleteness === 'hour_unknown' ? '时柱未知，只能核对前三柱' : '四柱齐全'}；手工四柱的历法换算未核验。`);
      const facts = item.natalFacts;
      if (facts) {
        const commander = facts.month.commander;
        lines.push(`月令本气：${facts.month.mainQi.stem}（${facts.month.mainQi.tenGod}）；当日司令：${commander.status === 'ok' ? commander.commander.stem + '（' + commander.phase + '）' : '交节后日数未定'}。`);
        const root = facts.roots.dayMaster;
        lines.push(`日主同干之根：${root.exactRoots.map(entry => entry.position + entry.branch + '藏' + entry.stem).join('、') || (root.exactRootStatus === 'unknown' ? '已知三柱未见，时柱待核' : '四支未见')}。`);
      }
    }
    if (item.text) lines.push(item.text);
    if (item.headline) lines.push(item.headline);
    if (item.procedure) for (const line of item.procedure) lines.push('  · ' + line);
    if (item.reason) lines.push('  · ' + item.reason);
    if (item.section === '月令格局' && item.name) {
      // 格与用分列：只印一个格名会让读者以为「格名即用神名」，
      // 而古书分篇所据者多为本格，实际取用之神常与之异名。
      lines.push(`  · 本格：${item.baseName ?? item.name}　用神：${item.useName ?? item.name}`
        + (item.changed ? '（本气不透，用神已变）' : '（格正未变）'));
      if (item.dayRen) lines.push('  · 日刃：日支为刃，《渊海子平》另立一目；本版不改格，只记事实。');
    }
    if (item.section === '月令格局') {
      for (const review of item.specialPatternReviews ?? []) {
        const reviewLabel = review.status === 'source_note_only' ? '日时原文附注' : '日时与外格候选';
        lines.push(`  · ${reviewLabel} ${review.name}［${review.status}］：${review.conclusion}`);
        if (review.category) lines.push(`    类别：${review.category}`);
        if (review.zipingSchoolDisposition?.status === 'rejected_as_independent_pattern') {
          lines.push(`    子平真诠 ${review.zipingSchoolDisposition.ruleId}：${review.zipingSchoolDisposition.listedName}不另立格；${review.zipingSchoolDisposition.effect}`);
        }
        for (const view of review.views ?? []) {
          lines.push(`    ${view.source?.book ?? '来源待核'}〈${view.source?.chapter ?? ''}〉［${view.status}］${view.source?.locator ?? ''}`);
          if (view.source?.quote) lines.push(`      原文节录：${view.source.quote}`);
          for (const check of view.checks ?? []) {
            lines.push(`      ${check.met === true ? '已见' : check.met === false ? '未满足' : '待核'}：${check.condition}${check.detail ? `；${check.detail}` : ''}`);
            if (check.source?.quote) lines.push(`        依据 ${check.source.book} ${check.source.chapter}：${check.source.quote}［${check.source.locator}］`);
          }
          if (view.note) lines.push(`      未决：${view.note}`);
        }
      }
    }
    if (item.section === '月令格局' && item.selection) {
      const routes = item.selection;
      const special = routes.specialRoutes.flatMap(group => group.candidates
        .filter(candidate => candidate.status !== 'formed')
        .map(candidate => `${candidate.name}〔${candidate.id}，候选〕`));
      const outer = routes.outerRoutes.filter(route =>
        ['candidate_only', 'candidate'].includes(route.status))
        .map(route => `${route.name}〔${route.id}，来源条件待核〕`);
      if (special.length || outer.length) lines.push(`  · 其他取格路径：${[...special, ...outer].join('、')}；均不覆盖月令本格。`);
      for (const line of alternativeFormationLines(routes.alternativeJudgments)) lines.push(`  · ${line}`);
      if (routes.status === 'competing_month_uses') {
        const alternatives = (routes.monthCandidate?.candidates ?? [])
          .map(candidate => `${candidate.stem ?? '干未定'}（${candidate.tenGod ?? candidate.name ?? '十神未定'}）`);
        lines.push(`  · 月令透干并列取用：${alternatives.join('、') || '候选待列'}；主次未定。`);
      }
    }
    if (item.section === '月令格局') {
      for (const route of item.candidateRoutes ?? []) {
        lines.push(`  · 并列取用候选 ${route.name}${route.stem ? `（${route.stem}）` : ''}：逐路核对 ${route.applicableRules.length} 条适用规则；成败仍待定。`);
        for (const evaluation of route.applicableRules) {
          if (!['candidate', 'condition_hit', 'rejected'].includes(evaluation.status)) continue;
          lines.push(`    规则 ${evaluation.id}［${evaluation.status}］：${evaluation.reason ?? '仅列已核条件，未择主线。'}`);
        }
        lines.push(`    ${route.limitation}`);
      }
    }
    if (item.section === '用神忌神') {
      for (const system of item.systems) {
        lines.push(`  · ${system.system}［${system.status}］${system.conclusion ?? system.reason ?? ''}`);
        if (system.system === '调候') {
          const phrases = [...new Set((system.candidateEvidence ?? []).map(entry => entry.phrase))];
          lines.push(`      原文候选：${system.candidates?.join('、') || '未能定出'}；取用语句：${phrases.join('、') || '未见可直接提取的语句'}；条文精度：${system.precision ?? '未定'}。候选未核本盘条件，不作已定用神。`);
        }
        for (const route of system.classicalRoutes ?? []) {
          if (route.status === 'not_detected') continue;
          const matched = route.required.filter(part => part.present).map(part => part.condition);
          const missing = route.required.filter(part => !part.present).map(part => part.condition);
          const breaks = route.forbidden.filter(part => part.present).map(part => part.condition);
          lines.push(`      ${route.name}［${route.status}］依据：${route.source.book}〈${route.source.chapter}〉（${route.source.textLayer}，${route.source.locator}）；已见：${matched.join('、') || '无'}；未见：${missing.join('、') || '无'}；破项：${breaks.join('、') || '无'}。`);
          if (route.unresolved.length) lines.push(`      未决：${route.unresolved.join('；')}。`);
        }
        for (const route of system.sourceRoutes ?? []) {
          if (route.status === 'source_condition_failed') continue;
          const describe = ({ condition, evidence }) => {
            const details = (Array.isArray(evidence) ? evidence : [evidence]).flatMap(detail => {
              if (typeof detail === 'string' || typeof detail === 'number') return [detail];
              if (detail?.label) return [`${detail.columns ? `${detail.columns} ` : ''}${detail.label}`];
              return [];
            }).join('、');
            return details ? `${condition}（${details}）` : condition;
          };
          const matched = route.conditions.filter(part => part.met === true)
            .map(describe);
          const missing = route.conditions.filter(part => part.met !== true)
            .map(describe);
          lines.push(`      ${route.name}［${route.status}］依据：${route.source.book}〈${route.source.chapter}〉（${route.source.textLayer}，${route.source.locator}）；已核：${matched.join('、') || '无'}；未满足或未核：${missing.join('、') || '无'}。`);
          if (route.unresolved.length) lines.push(`      未决：${route.unresolved.join('；')}。`);
        }
        for (const source of system.sources ?? []) {
          if (source.quote) lines.push('      ' + renderSource(source));
        }
      }
    }
    if (item.section === '格局成败救应') {
      if (item.officerDecision) {
        lines.push(`  · 正官格逐路判定［${item.officerDecision.status}］：${item.officerDecision.reasons.join('；')}`);
        if (item.officerDecision.conclusionNature === 'program_operational_interpretation') {
          lines.push(`    判断口径：${item.officerDecision.operationalPolicy.description}这是程序对作用条件的解释，尚非经现实反馈校准的结论。`);
        }
        for (const route of item.officerDecision.routes) {
          if (route.status === 'not_matched') continue;
          lines.push(`    ${route.name}［${route.id}，${route.status}］：已满足 ${route.required.filter(check => check.status === 'present').map(check => check.id).join('、') || '无'}；${[...route.blocked, ...route.unresolved].join('；') || '未见本路线的待核项'}。`);
        }
        for (const damage of item.officerDecision.damageReviews ?? []) {
          lines.push(`    伤官作用：${damage.attacker.position}${damage.attacker.stem}克${damage.target.position}${damage.target.stem}；${damage.status === 'rescued_under_policy' ? '按本程序口径已获印救' : damage.status === 'damaged_under_policy' ? '按本程序口径损官且未见对应印救' : '实际作用待判'}。`);
          for (const rescue of damage.rescueOptions) {
            lines.push(`      印制伤：${rescue.actor.position}${rescue.actor.stem}制${rescue.controlledAttacker.position}${rescue.controlledAttacker.stem}，所护为${rescue.preservedOfficer.position}${rescue.preservedOfficer.stem}；${rescue.actionVerified ? '本程序位置与根气条件满足' : rescue.action?.unresolved?.join('、') || '作用尚待判'}。`);
          }
        }
        for (const relation of item.officerDecision.interactions?.branchReviews ?? []) {
          const affected = relation.affectedRoots.map(star => `${star.branch}藏${star.stem}${star.tenGod}`).join('、');
          lines.push(`    合冲根气：${relation.characters}${relation.type}；涉及${affected || '其他藏气'}；${relation.decision}。`);
        }
        for (const star of item.officerDecision.interactions?.hidden ?? []) {
          if (!['正官', '七杀', '伤官', '正印', '偏印', '正财', '偏财'].includes(star.tenGod)) continue;
          lines.push(`    藏透：${({ year: '年支', month: '月支', day: '日支', hour: '时支' })[star.key]}${star.branch}藏${star.stem}${star.tenGod}；${star.note}。`);
        }
        const detailedRank = item.officerDecision.detailedRank;
        if (detailedRank) {
          lines.push(`    正官格情力评定：${detailedRank.conclusion}。`);
          for (const star of detailedRank.force?.exposedStars ?? []) {
            lines.push(`      ${star.stem}${star.tenGod}：同干根${star.exactRoots.map(root => `${root.position}${root.branch}`).join('、') || '未见'}；${star.status === 'root_supported' ? '存在未受本次关系触及的根' : star.status === 'all_exact_roots_at_risk' ? '已见根均被刑冲破害关系触及，不能直接当作全失根' : star.status === 'no_exact_root' ? '不能凭无同干根直接断全无气' : '根气资料未全'}。`);
          }
          for (const limitation of detailedRank.limitations ?? []) lines.push(`      层次限制：${limitation}。`);
        }
      }
      if (item.sourceLayerNote) lines.push(`  · 本篇引文层级：${item.sourceLayerNote}`);
      if (item.storehouseClashReview?.status === 'applied') {
        const guard = item.storehouseClashReview;
        lines.push(`  · 四库刑冲 ${guard.ruleId}：月支${guard.monthBranch}${guard.clashes.length ? `见${guard.clashes.map(clash => `${clash.type}${clash.characters}`).join('、')}` : '未见六冲'}；${guard.decision}`);
        for (const example of guard.chapter17Examples ?? []) {
          lines.push(`  · 杂气例式 ${example.ruleId}：${example.checked.filter(check => check.status === 'present').map(check => check.condition).join('、')}；${example.checked.find(check => check.status === 'undetermined')?.condition ?? '作用链'}仍待核，不据结构共见断格败。`);
        }
      }
      if (item.hurtOfficerCaution) {
        lines.push(`  · 伤官伤尽辨误 ${item.hurtOfficerCaution.ruleId}：${item.hurtOfficerCaution.decision}`);
      }
      for (const comparison of item.sequenceReview?.comparisons ?? []) {
        const before = comparison.order === 'first_before_second'
          ? `${comparison.first.label}${comparison.first.stem}${comparison.first.tenGod}先于${comparison.second.label}${comparison.second.stem}${comparison.second.tenGod}`
          : `${comparison.second.label}${comparison.second.stem}${comparison.second.tenGod}先于${comparison.first.label}${comparison.first.stem}${comparison.first.tenGod}`;
        lines.push(`  · 透干先后 ${comparison.ruleId}：${before}；对应第21篇“${comparison.sourceExample}”。作用是否成立仍待核，不据此断成败或岁运事件。`);
      }
      for (const example of item.sequenceReview?.sourceExamples ?? []) {
        lines.push(`  · 先后例式 ${example.ruleId}：盘中出现第21篇“${example.sourceExample}”所列结构；${example.checked[1].condition}仍待核，不据此断现实结局。`);
      }
      for (const checked of item.checked?.filter(entry => entry.rejected) ?? []) {
        const unmet = checked.verifiedSubconditions?.filter(condition => condition.status === 'absent')
          .map(condition => condition.requirement).join('、');
        lines.push(`  · 专篇条件未满足 ${checked.id}：${unmet || checked.detail || '必要条件未满足'}；本条不计成格。`);
      }
      for (const hit of item.hits?.成 ?? []) lines.push(`  · 成：${hit.text}（${hit.detail}）`);
      for (const hit of item.hits?.败 ?? []) lines.push(`  · 败：${hit.text}（${hit.detail}）`);
      for (const hit of item.hits?.带忌 ?? []) lines.push(`  · 带忌：${hit.text}（${hit.detail}）`);
      for (const hit of item.hits?.救应 ?? []) lines.push(`  · 救应：${hit.text}（${hit.detail}）`);
      if (item.formation?.rescueScope?.status === 'local_only') {
        lines.push('  · 已核实局部救应。整盘成败继续核其他破因，高低依整盘结论进入评定。');
      }
      for (const route of item.candidates ?? []) {
        const decision = route.sourceDecision;
        if (decision?.status === 'rescued') {
          lines.push(`  · ${route.id} 局部救应：${decision.cause}；${decision.action}。${decision.scope}`);
        } else if (route.verifiedSubconditions?.some(check => check.id === 'independent-killing-root')) {
          lines.push(`  · ${route.id} 去杀留官待核：${route.detail}`);
        }
      }
      const actionPositions = {
        'stem:year': '年干', 'stem:month': '月干', 'stem:day': '日干', 'stem:hour': '时干',
        'branch:year': '年支', 'branch:month': '月支', 'branch:day': '日支', 'branch:hour': '时支',
      };
      for (const [index, action] of (item.rescueAssessment?.failureActions ?? []).entries()) {
        const details = [
          ['已核实救应', action.verifiedTargets],
          ['有对应候选，作用待核', action.candidateTargets],
          ['未找到对应救应', action.unmatchedTargets],
        ].filter(([, targets]) => targets.length > 0)
          .map(([label, targets]) => `${label}（${targets.map(target => actionPositions[target] ?? target).join('、')}）`);
        if (details.length) lines.push(`  · 破因 ${index + 1}（${action.failureId}）：${details.join('；')}。`);
      }
      // 高低与成败同节但不同轴：成败答「格成立否」，高低答「既成之格气象厚薄」。
      if (item.rank?.label) {
        lines.push(`  · 高低：${item.rank.label}${item.rank.family ? `（${item.rank.family}类）` : ''}——${item.rank.basis ?? item.rank.reason ?? ''}`);
        if (item.rank.li?.items) {
          lines.push('      ' + item.rank.li.items.map(x => `${x.item}${x.ok ? '✓' : '✗'}（${x.detail}）`).join('　'));
        }
      }
      for (const [index, line] of rankArticleLines(item.rank?.articleEvidence).entries()) {
        lines.push(index === 0 ? `  · ${line}` : `    ${line}`);
      }
    }
    if (item.section === '十神六亲') {
      for (const row of item.palace?.rows ?? []) {
        lines.push(`  · ${row.palace}：子平真诠「${row.ziping}」／渊海子平「${row.yuanhai}」${row.agree ? '（一致）' : '（不一致）'}`);
      }
      for (const row of item.star?.rows ?? []) lines.push(`  · ${row.relative}：${row.stars.join('、')}`);
    }
    if (['事业财运', '婚姻感情', '学业专题'].includes(item.section)) {
      for (const key of ['career', 'wealth', 'marriage', 'children', 'study', 'parents', 'people']) topicBlock(item[key]);
    }
    if (item.section === '大运流年趋势' && item.luck) {
      const periods = item.periodReadings ?? {};
      for (const period of periods.luck ?? item.luck.map((_, index) => ({ index }))) {
        const { index } = period;
        const row = item.luck[index];
        const range = row.startYear != null && row.endYear != null ? `${row.startYear}–${row.endYear}` : '起止年待确认';
        lines.push(`  ── 大运 ${range} ${row.pillar ?? '干支待确认'}${row.tenGod ? `（${row.tenGod}）` : ''}`);
        writePeriodMatters(period);
        lines.push(`    · 对原局：${row.toNatal?.summary ?? row.toNatal?.reason ?? '关系待核'}；${row.touch?.summary ?? '触及待核'}`);
        ruleTouchLines(row.touch);
        const assessment = item.transitAssessment?.luck[index];
        if (assessment) lines.push(...transitAssessmentLines(assessment).slice(1).map(line => `    ${line}`));
        themeLines(row.themeCandidates);
      }
      for (const period of periods.years ?? (item.years ?? []).map((_, index) => ({ index }))) {
        const { index } = period;
        const row = item.years[index];
        // 只印 status 会得到「与大运：ok」，读者看不出是战是冲是和是好，故印关系本身。
        const relation = row.toLuck?.relations?.length
          ? row.toLuck.relations.map(hit => hit.type).join('、')
          : (row.toLuck?.reason ?? row.toLuck?.summary ?? row.toLuck?.status ?? '');
        const touch = row.touch?.summary ?? row.touch?.reason ?? '未触及已登记的用神或成败条件';
        lines.push(`  ── 流年 ${row.year ?? '年份待确认'} ${row.pillar}（${row.tenGod}）`);
        writePeriodMatters(period);
        lines.push(`    · 对原局：${row.toNatal?.summary ?? ''}；与大运：${relation}；岁运触及：${touch}`);
        ruleTouchLines(row.touch);
        const assessment = item.transitAssessment?.years[index];
        if (assessment) lines.push(...transitAssessmentLines(assessment).slice(1).map(line => `    ${line}`));
        for (const change of row.activeConditionChanges ?? []) {
          const assessment = change.conditionAssessment === 'violated_by_exposed_stem'
            ? '岁运天干已违反该条缺神前提' : '仅支藏干出现，是否发挥作用待核';
          lines.push(`    合看运岁·规则 ${change.ruleId}：${change.evidence.map(entry => `${entry.scope}${entry.pillar}${entry.matchedBy === 'hidden_absence_requirement' ? '支藏干' : '天干'}`).join('、')}；${assessment}，成败与救应须重核。`);
        }
        themeLines(row.themeCandidates);
      }
      if (periods.timingHints?.length) {
        lines.push('  ── 流月、流日、流时的专题线索');
        for (const hint of periods.timingHints) lines.push(`    · ${hint.text}`);
      }
      if (item.flowMonths) {
        lines.push(`  ── ${item.flowMonths.year} 年流月引动（触及 ${item.flowMonths.touchedCount} 月）`);
        const inherited = (item.flowMonths.months[0]?.activeConditionChanges ?? [])
          .filter(change => change.evidence.some(entry => ['大运', '流年'].includes(entry.scope)));
        if (inherited.length) lines.push(`  · 合看所在运年，以下原局条件仍需逐月重核：${inherited.map(change => change.ruleId).join('、')}。`);
        for (const row of item.flowMonths.months) {
          const mark = row.touch ? `　触及：${row.touch}` : '';
          // 月与运、月与年各自的作用分行印出：合在一行会分不清哪个「生」对哪一层。
          const up = [];
          if (row.toLuck) up.push(`对运 ${row.toLuck}`);
          if (row.toYear) up.push(`对年 ${row.toYear}`);
          const upText = up.length ? `　［${up.join('；')}］` : '';
          lines.push(`    · ${row.name} ${row.pillar}（${row.tenGod}）${row.beginsAt?.slice(0, 10) ?? ''}：${row.summary ?? ''}${upText}${mark}`);
          ruleTouchLines(row.touchDetails, '      ');
          themeLines(row.themeCandidates, '      ');
        }
      } else if (item.flowMonthReason) {
        lines.push('  · 流月：' + item.flowMonthReason);
      }
      if (item.flowDays) {
        lines.push(`  ── 所选节令月流日（触及 ${item.flowDays.touchedCount} 日）`);
        const inherited = (item.flowDays.days[0]?.activeConditionChanges ?? [])
          .filter(change => change.evidence.some(entry => ['大运', '流年', '流月'].includes(entry.scope)));
        if (inherited.length) lines.push(`  · 合看所在运年月，以下原局条件仍需逐日重核：${inherited.map(change => change.ruleId).join('、')}。`);
        for (const row of item.flowDays.days.filter(row => row.date === item.flowDays.date || row.touch)) {
          lines.push(`    · ${row.date} ${row.pillar}（${row.tenGod}）：${row.summary}`);
          ruleTouchLines(row.touchDetails, '      ');
          themeLines(row.themeCandidates, '      ');
        }
      } else if (item.flowDayReason) lines.push('  · 流日：' + item.flowDayReason);
      if (item.flowHours) {
        lines.push(`  ── ${item.flowHours.date} 流时（触及 ${item.flowHours.touchedCount} 时段）`);
        const inherited = (item.flowHours.hours[0]?.activeConditionChanges ?? [])
          .filter(change => change.evidence.some(entry => ['大运', '流年', '流月', '流日'].includes(entry.scope)));
        if (inherited.length) lines.push(`  · 合看首时段所在运年日，以下原局条件仍需逐时重核；交节跨界另分段：${inherited.map(change => change.ruleId).join('、')}。`);
        for (const row of item.flowHours.hours) {
          const boundary = [row.toMonth, row.toYear]
            .filter(relation => relation?.status?.startsWith('crosses_'))
            .map(relation => relation.reason).join('；');
          lines.push(`    · ${row.beginsAt.slice(11, 16)}–${row.endsBefore.slice(11, 16)} ${row.pillar}（${row.tenGod}，日柱${row.dayPillar}）：${row.summary}${boundary ? `；${boundary}` : ''}`);
          ruleTouchLines(row.touchDetails, '      ');
          themeLines(row.themeCandidates, '      ');
        }
      } else if (item.flowHourReason) lines.push('  · 流时：' + item.flowHourReason);
    }
    if (item.section === '门派分歧') for (const row of item.items ?? []) lines.push(`  · ${row.item}：${row.detail} → ${row.handling}`);
    if (item.section === '不确定性与待核实') for (const line of item.items ?? []) lines.push('  · ' + line);
    if (item.section === '古籍依据') {
      for (const group of item.byBook ?? []) {
        lines.push(`  · ${group.book}：${group.chapters.map(chapter => chapter.chapter).join('、')}`);
        for (const chapter of group.chapters) {
          if (chapter.url || chapter.locator) {
            lines.push(`      ${chapter.chapter}回查：${chapter.url ?? chapter.locator}`);
          }
          if (chapter.textLayerNote) {
            lines.push(`      ${chapter.edition ?? '版本待核'}［文本层未定］${chapter.textLayerNote}`);
          }
        }
        // 作者与版本另起一行：合在主行里会挤成一团，读者分不清哪是书名哪是版本。
        if (!group.registry?.found) {
          // 查不到时明说，不留白：留白会被读成「此书无作者无版本」。
          lines.push('      作者与版本：本书未在 catalog 登记，无从列出，须补登记。');
        } else {
          for (const edition of group.registry.editions) {
            const who = edition.author ?? '作者题署待考';
            const which = edition.edition ?? '版本待核';
            const as = edition.registeredAs && edition.registeredAs !== group.book ? `（登记作「${edition.registeredAs}」）` : '';
            lines.push(`      ${who}　${which}${edition.layer ? '　［' + edition.layer + '］' : ''}${as}`);
          }
        }
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}
