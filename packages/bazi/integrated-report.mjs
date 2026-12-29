const NAMES = { ziping: '子平格局', support: '扶抑', climate: '调候', blind: '盲派' };
const POSITIONS = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
const STATUS = {
  supported: '所列条件已具备', contested: '有牵制', conditional: '条件待核', linked: '方向与根位已见',
  pressure: '有制向', reference_only: '参酌', condition_unknown: '有未定条件',
  condition_missing: '前提不足', visible_without_root: '已透，根位待核', hidden_only: '只见藏支',
  placement_missing: '透藏位置未满足', absent: '已知范围未见',
};
const asStatus = status => STATUS[status] ?? '须核具体条件';
const section = (report, title) => report.sections.find(item => (item.title ?? item.section) === title);
const data = (report, title) => section(report, title)?.data;
const validYear = value => /^\d+$/u.test(String(value ?? '')) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
const strings = values => values.flat().filter(value => typeof value === 'string' && value.trim());

function sourceLines(sources) {
  const seen = new Set();
  return sources.flatMap(source => {
    if (!source?.book) return [];
    const text = strings([source.author, source.book, source.chapter ?? source.heading, source.edition, source.locator,
      source.line ? '录文第 ' + source.line + ' 行' : null, source.textLayerNote ?? source.evidenceLevel ?? source.level, source.url]).join(' · ');
    if (seen.has(text)) return [];
    seen.add(text);
    return [text];
  });
}

export function buildIntegratedReport(pillars, options, buildSchool) {
  const requested = Array.isArray(options.years) ? options.years : [];
  const yearOf = item => typeof item === 'object' && item !== null ? item.year : item;
  const focusYear = validYear(options.flowYear) ? Number(options.flowYear)
    : requested.map(yearOf).find(validYear);
  const selectedYear = focusYear === undefined ? null : Number(focusYear);
  const matchingYear = requested.find(item => Number(yearOf(item)) === selectedYear);
  const shared = { ...options, years: selectedYear == null ? [] : [matchingYear ?? selectedYear],
    flowYear: undefined, flowDate: undefined, flowMonthIndex: undefined };
  const z = buildSchool(pillars, { ...shared, school: 'ziping' });
  if (z.status !== 'ok') return { school: 'integrated', ...z, evidence: [] };
  const s = buildSchool(pillars, { ...shared, school: 'support' });
  const c = buildSchool(pillars, { ...shared, school: 'climate' });
  const b = buildSchool(pillars, { ...shared, school: 'blind' });
  const evidence = [];
  const add = (view, title, summary, details = [], sources = [], rule = {}) => {
    const id = String(evidence.length + 1);
    const record = { id, school: view, title, summary, details: strings(details), sources: sourceLines(sources), ...rule };
    evidence.push(record);
    return record;
  };
  const facts = z.natalFacts;
  const base = z.basicPattern;
  const formation = section(z, '格局成败救应');
  const fundamental = add(null, '原局与排盘口径',
    `${facts.dayStem}日，${facts.month.branch}月，本气${facts.month.mainQi.stem}为${facts.month.mainQi.tenGod}。`, [
      ...Object.entries(POSITIONS).filter(([key]) => pillars[key]).map(([key, label]) =>
        `${label}${pillars[key].stem}${pillars[key].branch}，藏干 ${facts.hidden.byPillar[key].map(item => item.stem + item.tenGod + '（' + item.level + '）').join('、')}。`),
      `日主同类根：${facts.roots.dayMaster.sameElementRoots.map(root => root.position + root.branch + '藏' + root.stem).join('、') || '已知范围未见'}。`,
      ...facts.relations.map(relation => `${relation.columns}见${relation.characters}${relation.label ?? relation.type}。`),
      ...(!facts.complete ? ['时柱未知，涉及完整四柱的判断保留限制。'] : []),
    ]);
  const shape = z.readingChain.wholeChart.synthesis;
  const support = data(s, '扶抑取法');
  const useSupport = data(s, '扶抑喜忌');
  const climate = data(c, '全盘寒暖燥湿');
  const { rule: climateRule, source: climateSource, phase } = data(c, '月令调候依据');
  const climateUses = data(c, '调候取用与牵制');
  const blind = data(b, '做功路径与受制');

  const overview = [
    add('ziping', '月令取格与全盘主线',
      [base?.monthBase ? `月令本格 ${base.monthBase}。` : base?.summary,
        base?.majorStructure ? `结构线索 ${base.majorStructure}。` : null, formation?.label].filter(Boolean).join(' '), [
        base?.mainUse?.basis, ...shape.routes.map(route => route.text), ...shape.checks.map(check => check.text),
        ...(formation?.formation?.candidates ?? []).map(item => item.detail ?? item.reason),
      ], [...(base?.sources ?? []), ...(formation?.formation?.candidates ?? []).map(item => item.source)]),
    add('support', '身势与取用主次', support.reason + ' ' + useSupport.actions.summary,
      [...support.evidence.map(item => item.reason), ...useSupport.actions.chains.map(item => item.text),
        ...useSupport.actions.routes.map(item => item.name + item.label + '。' + strings([item.reasons, item.conflicts.map(conflict => conflict.text)]).join('；'))],
      [...support.evidence.map(item => item.source), ...useSupport.sources]),
    add('climate', '寒暖燥湿与条文条件', climateRule?.purpose ?? climateSource.reason,
      [climate.summary, phase?.label, ...climateUses.map(item =>
        `${item.role}${item.stem} ${asStatus(item.status)}。 ${strings([item.condition, item.exposed, item.concealed, item.contacts.map(contact => contact.text)]).join('；')}`)],
      [climateRule?.source, ...(climateSource.sources ?? [])]),
    add('blind', '主位作用和实际接点',
      blind.actions.length ? `盘中可查到${[...new Set(blind.actions.map(item => item.formLabel))].join('、')}等路径。`
        : '已知柱位未连出可列做功路径。',
      blind.actions.map(item => `${item.label}（${asStatus(item.status)}）：${[...item.evidence, ...item.hazards].join('；')}。`),
      [data(b, '排盘与取法').source]),
  ];

  const method = section(z, '用神忌神')?.systems.find(item => item.system === '格局取用');
  const stem = [method?.candidateGod?.stem, climateUses.find(item => item.role === '主用')?.stem, method?.useGod?.stem]
    .find(value => value && facts.visible.some(item => item.stem === value)) ?? facts.dayStem;
  const comparison = stem ? [
    add('ziping', `${stem}在月令格局中`, method?.candidateGod?.stem === stem
      ? `${stem}为${method.candidateGod.god}的另取候选，本格为${base?.monthBase ?? '待核'}。`
      : method?.useGod?.stem === stem ? `${stem}对应${method.useGod.god}的取用段。` : '本格取用未单独确定此干。',
      [base?.mainUse?.basis], base?.sources ?? []),
    add('support', `${stem}怎样影响身势`, useSupport.actions.routes.filter(item => item.name.endsWith(stem))
      .map(item => item.name + item.label + '（' + asStatus(item.status) + '）').join('、') || support.reason),
    add('climate', `${stem}是否达到调候条件`, climateUses.filter(item => item.stem === stem)
      .map(item => item.role + item.stem + '（' + asStatus(item.status) + '）').join('、') || '调候条文未将此干单列取用。',
      climateUses.filter(item => item.stem === stem).flatMap(item => [item.condition, ...item.contacts.map(contact => contact.text)]),
      [climateRule?.source]),
    add('blind', `${stem}参与哪条主位作用`, data(b, '体用与干支虚实').visible.filter(item => item.stem === stem)
      .map(item => item.position + item.stem + '列' + item.roleLabel).join('、'),
      blind.actions.filter(item => item.participants.some(part => part.text.endsWith(stem)))
        .map(item => [...item.evidence, ...item.hazards].join('；'))),
  ] : [];

  const belongs = row => selectedYear != null && Number(row.when) === selectedYear;
  const zy = z.readingChain.transitAssessment?.years.find(belongs);
  const sy = data(s, '大运流年').years.find(belongs);
  const cy = data(c, '大运流年调候变化').years.find(belongs);
  const by = data(b, '大运流年引动').years.find(belongs);
  const monthDayDetails = row => (row?.impacts ?? []).filter(impact => ['day','month'].includes(impact.key))
    .map(impact => `${impact.stem.text}；${impact.branch.text}${impact.relations.length ? '，见' + impact.relations.map(rel => rel.characters + rel.type).join('、') : ''}。`);
  const timeline = [];
  if (zy?.incoming) {
    timeline.push(
      add('ziping', `${selectedYear}年对子平主线的作用`,
        `${zy.incoming[0].stem}${zy.incoming[0].tenGod}临岁干。${zy.impacts.find(impact => impact.key === 'day')?.stem.text ?? ''}。`,
        [...monthDayDetails(zy), ...zy.newGroups.map(group => group.name + '支位齐，合化另核。'),
          ...zy.conditionChanges.map(change => change.summary ?? change.note ?? change.detail)],
        section(z, '大运流年趋势')?.sources ?? []),
      add('support', `${selectedYear}年扶身与克泄耗`, sy.bodyChange.summary,
        [...monthDayDetails(sy), ...sy.bodyChange.changes.flatMap(item =>
          [item.route.name + item.route.label, ...item.evidence.map(event => event.text), ...(item.addedRoots ?? []), ...(item.lostRoots ?? [])])]),
      add('climate', `${selectedYear}年暖源与取用变化`, cy.climate.summary,
        [`本期水火透干：${cy.exposures.join('、') || '无新增'}；支藏：${cy.reserves.join('、') || '无新增'}。`,
          ...cy.changes.map(item => `${item.stem}${item.meaning}：${asStatus(item.prior)} → ${asStatus(item.status)}。`),
          ...cy.changes.flatMap(item => item.contacts.map(contact => contact.text))], [climateRule?.source]),
      add('blind', `${selectedYear}年主位引动`,
        by.contacts.length ? by.contacts.map(item => item.text).join('、') + '。' : '本期未查到合冲刑害破直接触及原局或所属大运。',
        [...by.contacts.map(item => item.text), ...by.changes.filter(item => item.kind !== 'repeated')
          .map(item => [...item.action.evidence, ...item.action.hazards].join('；'))]),
    );
  }

  const labelOf = text => /事业|工作|考核/.test(text) ? '事业与工作'
    : /财运|财务|经营|收入|分账/.test(text) ? '财务与经营'
      : /婚姻|感情|关系与/.test(text) ? '感情与共同生活'
        : /学习|学业|资质/.test(text) ? '学习与能力'
          : /父母|子女/.test(text) ? '家庭' : text;
  const matters = new Map();
  for (const [school, records] of [
    ['ziping', z.readingChain.matters], ['support', data(s, '具体事项')],
    ['climate', data(c, '具体事项')], ['blind', data(b, '具体事项')],
  ]) {
    const localEvidence = new Map(z.readingChain.evidence.map(item => [item.id, item]));
    for (const item of records.filter(item => item.scope === '流年' && belongs(item))) {
      const topic = labelOf(item.topic);
      const references = (item.reasoning ?? []).flatMap(stage => stage.evidenceIds).map(id => localEvidence.get(id)).filter(Boolean);
      const line = add(school, `${selectedYear}年 · ${item.topic}`, item.text ?? item.inference ?? item.interpretation,
        [item.evidence ?? [], item.effects ?? [], item.hazards ?? [], item.constraints ?? [], item.verify, item.conditions,
          item.missingContext, ...(item.unresolved ?? []), ...references.map(entry => entry.text)],
        [item.source, ...references.map(entry => entry.source)]);
      if (!matters.has(topic)) matters.set(topic, []);
      matters.get(topic).push(line);
    }
  }
  const luckDescription = selectedYear == null ? '选定流年后可查看本年四派的原局接点。'
    : !zy?.incoming ? `${selectedYear}年的干支输入无效或缺失，未形成流年分析。`
      : `${selectedYear}年 ${zy.pillar}${zy.context?.status === 'available' ? '，所属大运 ' + zy.context.pillar
        : zy.context?.status === 'overlapping_cycles' ? '，有多个大运区间覆盖此年' : '，未提供所属大运'}。`;
  const natalEntries = new Map();
  const natalGroups = z.readingChain.natalTopics.map(topic => ({
    title: topic.title, pending: topic.pending,
    entries: topic.findings.map(item => {
      const entry = add('ziping', topic.title, item.summary, [
        ...item.evidence.map(text => `依据：${text}`),
        ...item.counterevidence.map(text => `反证或限制：${text}`),
        `反证判据：${item.counterCriteria}`,
      ], [item.source], { status: item.status, ruleId: item.id, counterCriteria: item.counterCriteria });
      natalEntries.set(item.id, entry);
      return entry;
    }),
  }));
  const currentCycle = zy?.context?.status === 'available' ? zy.context : null;
  const natalChanges = z.readingChain.natalTopicTransits.filter(item => item.scope === '流年' ? belongs(item)
    : currentCycle && item.when === `${currentCycle.startYear}–${currentCycle.endYear}` && item.pillar === currentCycle.pillar)
    .map(item => {
      const natalEvidenceId = natalEntries.get(item.natalId).id;
      return add('ziping', item.topic, item.summary, [
        ...item.evidence, ...item.counterevidence.map(text => `反证或限制：${text}`),
        `对应原局依据 ${natalEvidenceId}。`,
      ], [item.source], { ruleId: item.natalId, natalEvidenceId, counterCriteria: item.counterCriteria });
    });
  const readings = [
    { title: '本命总览', introduction: Object.keys(POSITIONS).map(key => pillars[key]
      ? `${POSITIONS[key]}${pillars[key].stem}${pillars[key].branch}` : `${POSITIONS[key]}未知`).join('　'), entries: [fundamental, ...overview] },
    { title: '原局四个专题', groups: natalGroups },
    ...(comparison.length ? [{ title: `同一个${stem}，四派怎么看`, entries: comparison }] : []),
    { title: '所选流年', introduction: luckDescription, entries: [...timeline, ...natalChanges] },
    { title: '本年事项', introduction: matters.size ? undefined : '本年未列出满足条件的具体事项候选。',
      groups: [...matters].map(([title, entries]) => ({ title, entries })) },
  ];
  return { school: 'integrated', status: 'ok', focusYear: selectedYear, yearPillar: zy?.pillar ?? null,
    luckPillar: zy?.context?.pillar ?? null,
    luckPeriod: zy?.context?.status === 'available' ? { startYear: zy.context.startYear, endYear: zy.context.endYear } : null,
    sections: readings, evidence,
    notes: ['四派各自依据其取法，事项为传统解释中的核对方向。', ...(section(z, '大运流年趋势')?.inputIssues ?? []).map(issue => issue.message)] };
}

export function integratedReportToText(report) {
  if (report.status !== 'ok') return '报告未生成：' + (report.reason ?? report.status);
  const entry = item => `  · ${item.school ? NAMES[item.school] + ' ' : ''}${item.summary} [依据 ${item.id}]`;
  return ['枢元综合解读', '',
    ...report.sections.flatMap(item => [`【${item.title}】`, item.introduction, ...(item.entries ?? []).map(entry),
      ...(item.groups ?? []).flatMap(group => [`  〔${group.title}〕`, ...(group.entries.length ? group.entries.map(entry) : [group.pending])]), '']),
    '【阅读说明】', ...report.notes,
  ].filter(line => line !== undefined).join('\n');
}

export function userReportToText(report) {
  if (report.status !== 'ok') return `暂时无法生成解读报告。${report.reason ?? '请核对排盘资料。'}`;
  const overview = section(report, '本命总览');
  const timing = section(report, '所选流年');
  const matters = section(report, '本年事项')?.groups ?? [];
  const natal = section(report, '原局四个专题')?.groups ?? [];
  const entries = (overview?.entries ?? []).filter(item => ['ziping', 'support', 'climate'].includes(item.school));
  const heading = ['格局与主要结构', '身势与喜忌', '寒暖与调候'];
  const cite = item => `[依据 ${item.id}]`;
  const ending = value => /[。！？]$/u.test(value) ? value : `${value}。`;
  const readable = value => String(value ?? '')
    .replace(/存在未完整实现的规则候选，成败待核/gu, '这条结构已经看得出来，格局成败还需要核对')
    .replace(/月令本格\s*/gu, '这张盘的月令本格是')
    .replace(/结构线索\s*/gu, '可以重点看')
    .replace(/在临界带|落在临界带/gu, '处在强弱之间')
    .replace(/身势取向未定，生克与承接分开列/gu, '哪些力量能帮到日主，还要结合它们有没有根、彼此会不会牵制')
    .replace(/^流年\s*\d+\s*[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]的事项候选是/u, '这一年可以留意')
    .replace(/按现有专题口径作/gu, '在传统命理中代表')
    .replace(/([。；，])\s*\1+/gu, '$1').trim();
  const describe = (entry, label) => `${label ? `${label}　` : ''}${ending(readable(entry.summary))} ${cite(entry)}`;
  const yearTitle = report.focusYear ? `${report.focusYear}年值得关注的事` : '值得关注的事';
  return [
    '枢元 · 命盘解读', '',
    '【先看全盘】', overview?.introduction,
    ...entries.map((item, index) => describe(item, heading[index])), '',
    '【原局四个专题】',
    ...natal.flatMap(group => [`  〔${group.title}〕`, ...(group.entries.length
      ? group.entries.map(item => describe(item, item.status === 'qualified' ? '有条件的倾向' : null)) : [group.pending]), '']),
    `【${yearTitle}】`, timing?.introduction,
    ...(matters.length ? matters.flatMap(group => [
      `  〔${group.title}〕`,
      ...group.entries.filter((item, index, rows) => rows.findIndex(row => row.summary === item.summary) === index)
        .map(item => describe(item, group.entries.length > 1 ? NAMES[item.school] : null)), '',
    ]) : [report.focusYear ? '这一年暂时没有足够依据细断具体事项。可查看下面的大运和流年作用。' : '选定年份后可查看对应事项。', '']),
    '【大运与流年】',
    report.luckPeriod ? `${report.luckPeriod.startYear}—${report.luckPeriod.endYear}年　${report.luckPillar}大运` : null,
    ...(timing?.entries?.length ? timing.entries.map(item => describe(item, NAMES[item.school])) : ['选定年份后可查看该年的作用。']), '',
    '【怎么看这些判断】',
    '事项提示说明这一年哪些方面值得留意。点击文中的依据，可查看四柱、门派取法和仍需核对的条件。',
  ].filter(line => line !== undefined && line !== null).join('\n');
}
