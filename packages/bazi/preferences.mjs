import { STEMS, STEM_ELEMENT, tenGod, tenGodGroup } from './stem-branch.mjs';

// Each row is a conditional direction under its own method, not a universal
// label for a stem. Pattern directions follow the existing pattern rules.
const PATTERN = {
  正官: [['wealth', '财能生所用之官'], ['resource', '印能护官且不被财破'], ['伤官', '伤官实际克所用之官'], ['七杀', '七杀杂官且未取清']],
  财: [['output', '食伤生财且日主能任财'], ['officer', '官能护财且日主能承受，七杀须另核是否党杀'], ['peer', '比劫实际争夺所用之财']],
  印: [['officer', '官杀能生所用之印'], ['peer', '比劫能护印'], ['wealth', '财实际破坏所用之印，印重用财另看']],
  食神: [['peer', '日主得扶而能泄秀'], ['wealth', '食神能生财且财有承接'], ['偏印', '偏印实际夺食且无救']],
  七杀: [['output', '食伤有力且适度制杀'], ['wealth', '财助杀而无制化'], ['resource', '印夺所用之食而护杀，杀印相生另论']],
  伤官: [['resource', '佩印能制伤并扶身'], ['wealth', '伤官有气且生财可承接'], ['正官', '所用官实际受伤且无救，金水用官等例外另论']],
  阳刃: [['officer', '官杀有力制刃'], ['condition', '官杀全无或制刃无力时，制刃路线不能成立']],
  禄劫: [['officer', '官能制劫，七杀须有制化'], ['wealth', '财可立且有食伤化劫生财'], ['output', '食伤确能化劫泄秀'], ['peer', '用财时比劫直接争财而无转化']],
};
const POSITIVE_COUNT = { 正官: 2, 财: 2, 印: 2, 食神: 2, 七杀: 1, 伤官: 2, 阳刃: 1, 禄劫: 3 };
const GROUP = { peer: '比劫', resource: '印星', output: '食伤', wealth: '财星', officer: '官杀' };
const BODY_EFFECT = { peer: '帮身', resource: '生身', output: '泄身', wealth: '耗身', officer: '制身' };
const familyOf = name => ['正财', '偏财'].includes(name) ? '财' : ['正印', '偏印'].includes(name) ? '印'
  : ['建禄', '月劫'].includes(name) ? '禄劫' : name;

export function assessPreferences({ whole, basic, strength, systems }) {
  const dayStem = whole?.dayMaster?.stem;
  if (!dayStem) return null;
  const chartStars = whole.groups.flatMap(group => [...group.exposed, ...group.hidden]);
  const byName = name => systems.find(item => item.system === name);
  const fromRule = (target, reason, direction, status = 'conditional') => {
    const stems = STEMS.filter(stem => tenGod(dayStem, stem) === target
      || tenGodGroup(tenGod(dayStem, stem)) === target);
    return { target: GROUP[target] ?? (target === 'condition' ? '制刃条件' : target), direction,
      status, reason, stems, elements: [...new Set(stems.map(stem => STEM_ELEMENT[stem]))],
      placements: chartStars.filter(star => stems.includes(star.stem)).map(star => `${star.position}${star.stem}`) };
  };
  const pattern = byName('格局取用');
  const normalize = name => name?.replace(/（.*）$/u, '').replace(/^杂气/u, '').replace(/格$/u, '');
  const original = normalize(basic?.monthBase ?? basic?.name);
  const selected = normalize(basic?.mainUse?.name);
  const family = familyOf(original || selected);
  const patternMissing = basic?.mainUse?.status === 'competing' || pattern?.status !== 'ok';
  const patternRows = (PATTERN[family] ?? []).map(([target, reason], index) =>
    fromRule(target, reason, index < POSITIVE_COUNT[family] ? 'favor' : 'avoid', patternMissing ? 'candidate' : 'conditional'));
  const secondaryFamily = familyOf(selected);
  if (original && secondaryFamily && secondaryFamily !== family && PATTERN[secondaryFamily]) {
    for (const [index, [target, reason]] of PATTERN[secondaryFamily].entries()) {
      patternRows.push(fromRule(target, `${basic.mainUse.name}另取路线：${reason}`,
        index < POSITIVE_COUNT[secondaryFamily] ? 'favor' : 'avoid', 'candidate'));
    }
  }
  const support = byName('扶抑');
  const normalStrength = ['偏强', '偏弱'].includes(strength?.label) && whole.status === 'assessed';
  const strong = strength?.label === '偏强';
  const supportRows = normalStrength ? [
    ...['peer', 'resource'].map(key => fromRule(key, strong ? `${BODY_EFFECT[key]}可能加重偏强` : `身势偏弱，取其${BODY_EFFECT[key]}`, strong ? 'avoid' : 'favor')),
    ...['officer', 'wealth', 'output'].map(key => fromRule(key, strong ? `可${BODY_EFFECT[key]}，须结合全盘承接条件` : `${BODY_EFFECT[key]}可能加重负担，须看有无生扶承接`, strong ? 'favor' : 'avoid')),
  ] : [];
  const climate = byName('调候');
  const climateRows = [];
  const clauseOf = (body, offset) => {
    const before = body.slice(0, offset);
    const start = Math.max(before.lastIndexOf('。'), before.lastIndexOf('；'), before.lastIndexOf('\n')) + 1;
    return body.slice(start).split(/[。；\n]/u, 1)[0].trim();
  };
  const climateRow = (stem, direction, phrase, context) => ({ target: `${stem}${STEM_ELEMENT[stem]}`, direction,
    status: 'candidate', stems: [stem], elements: [STEM_ELEMENT[stem]], phrase,
    reason: `本月条文明说「${phrase}」，适用条件见「${context || phrase}」`,
    placements: chartStars.filter(star => star.stem === stem).map(star => `${star.position}${stem}`) });
  const monthly = climate?.precision?.startsWith('逐月');
  if (monthly) {
    const body = climate.text ?? '';
    const distinct = new Set();
    const add = (stem, direction, phrase, offset) => {
      const context = clauseOf(body, offset);
      const key = `${stem}/${direction}/${context}`;
      if (distinct.has(key)) return;
      distinct.add(key);
      climateRows.push(climateRow(stem, direction, phrase, context));
    };
    for (const entry of climate.candidateEvidence ?? []) add(entry.stem, 'favor', entry.phrase, entry.offset);
    for (const match of body.matchAll(/(?:最忌|切忌|忌见|忌用|忌逢|忌)([甲乙丙丁戊己庚辛壬癸])(?:木|火|土|金|水)?/gu)) {
      if (/[不无毋勿非]$/u.test(body.slice(0, match.index))) continue;
      add(match[1], 'avoid', match[0], match.index);
    }
  }
  const methods = [
    { id: 'pattern', name: '格局', rows: patternRows, sources: pattern?.sources ?? [],
      reason: `月令本格${basic?.monthBase ?? basic?.name ?? '未定'}${selected && selected !== original ? `，另见${basic.mainUse.name}取用` : ''}，下列方向以月令本格为依据，另取路线须另核。${patternMissing ? '取用有未决条件，以下仅列本格参考。' : ''}` },
    { id: 'support', name: '扶抑', rows: supportRows, sources: support?.sources ?? [],
      reason: normalStrength ? `${whole.summary}按现有旺衰模型取${strong ? '抑' : '扶'}的方向。`
        : `${whole.summary}${support?.reason ?? '当前身势或特殊格线索不足以选定扶抑方向。'}` },
    { id: 'climate', name: '调候', rows: climateRows, sources: climate?.sources ?? [],
      reason: `${whole.season}生。${climate?.heading ?? ''}${climate?.reason ?? '本月调候依据待核。'}`,
      order: monthly ? climate.explicitOrder ?? null : null },
  ];
  const disagreements = STEMS.flatMap(stem => {
    const views = methods.flatMap(method => method.rows.filter(row => row.stems.includes(stem))
      .map(row => ({ method: method.name, direction: row.direction, status: row.status, reason: row.reason })));
    const favor = views.filter(view => view.direction === 'favor');
    const avoid = views.filter(view => view.direction === 'avoid');
    if (!favor.some(up => avoid.some(down => down.method !== up.method))) return [];
    return [{ stem, element: STEM_ELEMENT[stem], status: 'conditional_disagreement', favor, avoid }];
  });
  return { methods, disagreements };
}
