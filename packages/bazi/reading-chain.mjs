import { analyzeWholeChart } from './whole-chart.mjs';
import { assessPreferences } from './preferences.mjs';
import { assessTransits, transitAssessmentLines } from './transit-assessment.mjs';
import { inferTimedMatters } from './matter-rules.mjs';
import { applyNatalTopicTransits, inferNatalTopics } from './natal-topics.mjs';

// Compose already-computed results into a reading; never reclassify a chart.
const MATTERS = Object.freeze({
  career: ['岗位职责、任职安排或考核', '制度要求、资格及工作压力'],
  wealth: ['收入来源、回款或支出安排', '合作分配、资金占用与财务承受能力'],
  marriage: ['伴侣互动、关系协商与共同安排', '相处压力或关系变化'],
  study: ['学习培训、考试准备或资格申请', '知识技能与支持资源的变化'],
  children: ['子女相处、教育与家庭责任'],
  parents: ['父母互动、照料及家庭支持安排'],
  people: ['同辈合作、竞争与资源分配'],
});
const CONDITIONAL_FOCUS = Object.freeze({
  'career-guan-strong': { aspect: '承接条件', text: '职责承担、任职资格或组织内的发展安排' },
  'career-guan-weak': { aspect: '承受约束', text: '工作要求与个人负荷、支持资源是否匹配' },
  'wealth-can-bear': { aspect: '承接条件', text: '收入承接、经营资源配置与资金使用安排' },
  'wealth-cannot-bear': { aspect: '承受约束', text: '回款周转、投入支出与财务负荷' },
  'study-seal-guan': { aspect: '条件线索', text: '资格要求、学习资源与考核之间的联系' },
  'study-seal-wealth': { aspect: '竞争线索', text: '学习投入与工作、资金安排之间的协调' },
});
const source = { book: '枢元解读链', chapter: '原局—方法—岁运—事项',
  locator: 'packages/bazi/reading-chain.mjs', textLayerStatus: 'project_interpretation' };

function timelineRows(section) {
  const rows = [];
  const add = (scope, values, when) => {
    for (const row of values ?? []) rows.push({ scope, when: when(row), row });
  };
  add('大运', section?.luck, row => `${row.startYear ?? '起年未给'}—${row.endYear ?? '止年未给'}`);
  add('流年', section?.years, row => String(row.year));
  add('流月', section?.flowMonths?.months, row => row.beginsAt ?? row.name);
  add('流日', (section?.flowDays?.days ?? []).filter(row => row.date === section.flowDays.date),
    row => row.beginsAt ?? row.date);
  add('流时', section?.flowHours?.hours, row => row.beginsAt);
  return rows;
}

export function buildReadingChain({ pillars, chain, useGods, topics, luckSection, sex }) {
  if (chain?.status !== 'ok') return { status: 'invalid_input', stages: [], matters: [], evidence: [] };
  const evidence = [];
  const add = (id, kind, text, originalSource = null) => {
    evidence.push({ id, kind, text, source: originalSource });
    return id;
  };
  const pattern = chain.steps.find(step => step.step === '格局');
  const strength = chain.steps.find(step => step.step === '旺衰')?.result;
  const relations = chain.steps.find(step => step.step === '干支关系')?.relations ?? [];
  const patternId = add('reading-pattern', '取格',
    chain.basicPattern?.summary ?? `月令本格${pattern?.basePattern?.name ?? '未命名'}；取用结构${pattern?.patternCandidate?.name ?? pattern?.pattern?.useName ?? '尚未择定'}；成败${pattern?.patternStatus?.status ?? '未定'}`,
    pattern?.basePattern?.source);
  const strengthId = add('reading-strength', '全盘身势',
    `${strength?.label ?? '身势未判'}；${strength?.command?.supported === true ? '月令生扶日主' : strength?.command?.supported === false ? '月令未直接生扶日主' : '得令状态未判'}；${strength?.root?.detail ?? '根气待核'}。${strength?.limitation ?? ''}`,
    strength?.sources?.[0]);
  const relationIds = relations.map((item, index) => add(`reading-relation-${index}`, '原局关系',
    `${item.columns}：${item.characters}${item.type}${item.label ? `，${item.label}` : ''}`));
  const climate = (useGods.systems ?? []).find(item => item.system === '调候');
  const climateId = add('reading-climate', '季候', climate?.conclusion ?? climate?.reason
    ?? '季候取用尚未定；不从五行数量代推寒暖燥湿', climate?.sources?.[0]);
  const synthesis = analyzeWholeChart({ facts: chain.natalFacts, strength, climate, basicPattern: chain.basicPattern });
  const preferences = assessPreferences({ whole: synthesis, basic: chain.basicPattern, strength, systems: useGods.systems ?? [] });
  const transitAssessment = assessTransits({ pillars, whole: synthesis, preferences, luckSection,
    hiddenRule: chain.natalFacts?.hidden?.rule });
  const natalTopics = inferNatalTopics(chain.natalFacts, sex);
  const natalTopicTransits = applyNatalTopicTransits(natalTopics, transitAssessment, pillars);
  const transitIds = [];
  for (const row of [...(transitAssessment?.luck ?? []), ...(transitAssessment?.years ?? [])]) {
    for (const [index, line] of transitAssessmentLines(row).entries()) {
      transitIds.push(add(`reading-transit-${row.id}-${index}`, '岁运综合', index === 0 ? line : `${row.summary}。${line}`));
    }
  }
  const preferenceIds = [];
  for (const method of preferences?.methods ?? []) {
    preferenceIds.push(add(`reading-preference-${method.id}`, `${method.name}喜忌依据`, method.reason, method.sources[0]));
    for (const [index, row] of method.rows.entries()) {
      preferenceIds.push(add(`reading-preference-${method.id}-${index}`, `${method.name}分法喜忌`,
        `${row.direction === 'favor' ? '喜' : '忌'}${row.target}（${row.elements.join('、') || '结构条件'}），${row.status === 'candidate' ? '候选' : '有条件'}。${row.reason}。盘中位置：${row.placements.join('、') || '未见'}。`,
        method.id === 'climate' ? method.sources.at(-1) : method.sources[0]));
    }
  }
  for (const item of preferences?.disagreements ?? []) {
    preferenceIds.push(add(`reading-preference-disagreement-${item.stem}`, '喜忌分歧',
      `${item.stem}${item.element}：${item.favor.map(view => `${view.method}列为喜向（${view.reason}）`).join('、')}；${item.avoid.map(view => `${view.method}列为忌向（${view.reason}）`).join('、')}。两边各有适用条件。`));
  }
  const synthesisIds = synthesis ? [
    add('reading-whole-summary', '全盘综合', synthesis.summary, synthesis.source),
    ...synthesis.routes.map((route, index) => add(`reading-whole-route-${index}`, '结构主线', route.text, synthesis.source)),
    ...synthesis.checks.map((check, index) => add(`reading-whole-control-${index}`, '制化关系', check.text, synthesis.source)),
    ...synthesis.branchFindings.map((item, index) => add(`reading-whole-branch-${index}`, '地支结构', item.text, synthesis.source)),
    ...synthesis.caveats.map((note, index) => add(`reading-whole-limit-${index}`, '全盘限制', note, synthesis.source)),
  ] : [];
  const methods = (useGods.systems ?? []).map((method, index) => ({
    system: method.system, status: method.status,
    scope: method.system === '格局取用' ? '本格取用方法，不能代替整盘成格或全局喜忌'
      : '仅在本方法的适用条件下解释，不与其他方法投票合并',
    conclusion: method.conclusion ?? method.reason ?? '本法尚无结论',
    useGod: method.status === 'ok' ? method.useGod ?? null : null,
    support: method.support ?? method.useGod?.support ?? [], avoid: method.avoid ?? method.useGod?.avoid ?? [],
    candidates: method.candidates ?? method.candidateDirections ?? [],
    candidateGod: method.status !== 'ok' ? method.candidateGod ?? method.useGod ?? null : null,
    pendingConditions: method.pendingConditions ?? [],
    evidenceId: add(`reading-method-${index}`, '喜忌方法',
      `${method.system}［${method.status}］：${method.conclusion ?? method.reason ?? '未定'}；${method.caveat ?? method.limitation ?? ''}`,
      method.sources?.[0]),
  }));
  const topicRows = (topics.topics ?? []).map(topic => ({
    id: topic.id, name: topic.name, status: topic.status,
    findings: (topic.findings ?? []).map((finding, index) => ({ ...finding,
      evidenceId: add(`reading-topic-${topic.id}-${index}`, '专题条件',
        `${topic.name}［${finding.kind}］：${finding.text}`, finding.source) })),
    mainStars: topic.mainStars ?? [], limits: topic.limits ?? [],
  }));
  const matters = inferTimedMatters({ assessment: transitAssessment, whole: synthesis, topics: topicRows,
    addEvidence: add, strengthId });
  for (const [timeIndex, time] of timelineRows(luckSection).entries()) {
    const { row, scope, when } = time;
    if (transitAssessment && ['大运', '流年'].includes(scope)) continue;
    const relationEffects = row.toNatal?.effects ?? [];
    const themes = [...(row.themeCandidates ?? [])];
    // A topic with an explicit natal condition can form a separate application
    // route. It does not require a recognized pattern or a pattern-rank result.
    for (const topic of topicRows) {
      if (themes.some(theme => theme.topicId === topic.id)) continue;
      const premise = topic.findings.find(item => item.kind === '条件成立' && item.source);
      if (!premise || !(topic.mainStars ?? []).includes(row.tenGod)
          || !relationEffects.some(effect => effect.items?.length)) continue;
      themes.push({ topicId: topic.id, topicEvidence: premise.text, topicSource: premise.source,
        ruleEffects: [{ ruleId: `TOPIC-APPLICATION-${topic.id}`,
          effectStatus: 'conditional_topic_application',
          source,
          note: '项目事项映射：原局专题条件、同层主星与原局作用相接；不据此确认吉凶或现实事件',
        }] });
    }
    for (const theme of themes) {
      const topic = topicRows.find(item => item.id === theme.topicId);
      if (!topic || !MATTERS[topic.id]) continue;
      // Require an additional actual natal interaction, not only a recurring star.
      if (!relationEffects.some(effect => effect.items?.length)) continue;
      const matches = (theme.ruleEffects ?? []).filter(effect => effect.ruleId);
      if (!matches.length) continue;
      const triggerId = add(`reading-trigger-${timeIndex}-${topic.id}`, '岁运触发',
        `${scope}${when} ${row.pillar}：${row.toNatal?.summary ?? ''}；规则${matches.map(item => item.ruleId).join('、')}；${theme.topicEvidence}`,
        theme.topicSource);
      const knownConditions = topic.findings.filter(item => item.kind === '条件成立');
      const focused = knownConditions.filter(item => CONDITIONAL_FOCUS[item.id])
        .map(item => ({ ...CONDITIONAL_FOCUS[item.id], premiseId: item.evidenceId }));
      const interpretation = focused.length ? [...new Set(focused.map(item => item.text))] : MATTERS[topic.id];
      const boundaries = [row.toMonth, row.toYear].filter(item =>
        item?.status === 'crosses_month_boundary' || item?.status === 'crosses_year_boundary');
      matters.push({
        id: `matter-${timeIndex}-${topic.id}`, topic: topic.name, topicId: topic.id,
        scope, when, endsBefore: row.endsBefore ?? null, pillar: row.pillar,
        status: boundaries.length ? 'boundary_split_required' : 'conditional_scenario',
        boundaries,
        ruleNature: 'project_topic_interpretation',
        matters: interpretation,
        conditionalFocus: focused,
        precision: 'topic_timing_hint',
        text: `${scope}${when}${boundaries.length ? '所在时段跨交节，须先分段；' : ''}仅见${topic.name}细层触及线索，可参看${interpretation.join('、')}。`,
        reasoning: [
          { stage: '原局专题', evidenceIds: topic.findings.filter(item => ['事实', '条件成立', '门派'].includes(item.kind)).map(item => item.evidenceId),
            status: knownConditions.length ? 'conditional_findings' : 'facts_only' },
          { stage: '身势依据', evidenceIds: [strengthId], status: 'program_strength_context' },
          { stage: '方法喜忌背景', evidenceIds: methods.map(item => item.evidenceId), status: 'parallel_context_not_event_cause' },
          { stage: '岁运作用', evidenceIds: [triggerId], status: 'trigger_observed' },
        ],
        natalInteractions: relationEffects, ruleEffects: matches,
        prerequisites: knownConditions.map(item => item.text),
        unresolved: [...(theme.topicSources?.length ? ['专题门派取法尚须分别解释'] : []),
          ...boundaries.map(item => item.reason),
          '既有专题条件含程序身势或星曜共见解释，仍需核实际生克；不据此确认事项发生',
          ...matches.filter(item => !['verified', 'established'].includes(item.effectStatus))
            .map(item => `${item.ruleId}：${item.note ?? '规则仅被触及，实际成败变化尚未确认'}`),
          ...(topic.limits ?? [])],
        missingContext: '实际职业、关系、学习或家庭处境未提供，不能从命盘确认对应哪件现实事情',
      });
    }
  }
  const timed = timelineRows(luckSection).length;
  return {
    status: 'ok', source, pillars,
    pattern: { base: pattern?.basePattern ?? null, selectedUse: pattern?.pattern?.useName ?? null,
      basic: chain.basicPattern ?? null,
      candidates: pattern?.patternCandidate ?? null, formation: pattern?.patternStatus ?? null },
    wholeChart: {
      synthesis,
      strength: { status: strength?.status, label: strength?.label,
        nature: 'program_strength_model', limitation: strength?.limitation },
      monthCommand: strength?.command ?? null, roots: chain.natalFacts?.roots ?? null,
      exposedStars: chain.natalFacts?.visible ?? [],
      hiddenStems: chain.natalFacts?.hidden ?? null, relations,
      climate: climate ? { status: climate.status, conclusion: climate.conclusion ?? climate.reason,
        candidates: climate.candidates ?? [], candidateEvidence: climate.candidateEvidence ?? [] } : null,
      inputLimitations: chain.inputBasis?.pillarCompleteness === 'hour_unknown' ? ['时柱未知，保留三柱分析，不能当作完整八字'] : [],
    },
    stages: [
      { id: 'pattern', name: '取格与结构', status: 'available', evidenceIds: [patternId] },
      { id: 'whole', name: '八字整体分析', status: synthesis?.status ?? 'input_missing',
        evidenceIds: [...synthesisIds, strengthId, climateId, ...relationIds] },
      { id: 'preferences', name: '分法喜忌', status: 'available', evidenceIds: [...preferenceIds, ...methods.map(item => item.evidenceId)] },
      { id: 'transits', name: '岁运作用', status: timed ? 'available' : 'input_missing',
        evidenceIds: transitIds,
        missing: timed ? [] : ['未提供大运、流年或流日流时数据'] },
      { id: 'matters', name: '事项推演', status: matters.length ? 'conditional_scenarios' : 'insufficient_linked_evidence',
        reason: matters.length ? null : '尚无同时具备专题、规则触及与原局作用的事项链，不以单一十神填充事件' },
    ],
    methods, preferences, transitAssessment, topics: topicRows, natalTopics, natalTopicTransits, matters, evidence,
    independentOfPatternRank: true,
    limitations: ['格局高低未定只限制等级评价，不阻塞全盘事实、分法喜忌与岁运分析',
      '事项推演是命理解释候选，尚未验证现实事件预测准确率'],
  };
}
