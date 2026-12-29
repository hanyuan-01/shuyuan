// 《子平真诠》第二十一篇：同样的透干十神，先后可改变作用解释。
// 本模块只核柱位顺序和来源分路，不以顺序本身判成败或岁运事件。

const POSITION = Object.freeze({ year: 0, month: 1, hour: 3 });
const POSITION_NAME = Object.freeze({ year: '年干', month: '月干', hour: '时干' });
const SOURCE = Object.freeze({
  book: '子平真诠', chapter: '论生克先后分吉凶',
  locator: 'knowledge/classics/sources/ziping-wz/chapter-021.txt',
  textLayer: '电子录文候选，正文与注文未校定',
});

const ROUTES = Object.freeze([
  { families: ['正官格'], firstGod: '伤官', secondGod: ['正财', '偏财'],
    firstBefore: 'ZQ21-A02', secondBefore: 'ZQ21-A03',
    firstText: '丁先戊后，则以财为解伤', secondText: '戊先而丁后时，则为官遇财生，而后因伤破' },
  { families: ['正印格', '偏印格'], firstGod: '正财', secondGod: ['正印', '偏印'],
    firstBefore: 'ZQ21-A04', secondBefore: 'ZQ21-A05',
    firstText: '己先癸后', secondText: '癸先而己在时' },
  { families: ['食神格'], firstGod: '偏印', secondGod: ['正财', '偏财'],
    firstBefore: 'ZQ21-A06', secondBefore: 'ZQ21-A07',
    firstText: '庚先丙后', secondText: '丙先而庚在时' },
  { families: ['七杀格'], firstGod: '正财', secondGod: ['食神'],
    firstBefore: 'ZQ21-A08', secondBefore: 'ZQ21-A09',
    firstText: '癸先辛后，则为财以助用，而后煞用食制',
    secondText: '辛先而癸在时，则煞逢食制，而财转食党煞' },
]);

const visibleOf = (facts, gods) => (facts?.visible ?? [])
  .filter(item => gods.includes(item.tenGod) && POSITION[item.key] != null);

const TEXT_EXAMPLES = Object.freeze([
  { id: 'ZQ21-A10', dayStem: '丙', monthStem: '辛', monthBranch: '酉',
    stems: { year: '癸', hour: '己' },
    sourceExample: '丙生辛酉，年癸时己，伤因财间，伤之无力',
    unresolved: '辛财是否实际隔开伤官与正官、官是否得存' },
  { id: 'ZQ21-A12', dayStem: '辛', monthBranch: '申',
    stems: { year: '壬', month: '戊', hour: '丙' },
    sourceExample: '辛生申月，年壬月戊，时上丙官，不愁隔戊之壬',
    unresolved: '戊印是否实际隔壬伤官、丙官是否得存' },
  { id: 'ZQ21-A13', dayStem: '辛', monthBranch: '申',
    stems: { year: '丙', month: '壬', hour: '戊' },
    sourceExample: '年丙月壬而时戊，则壬能克丙',
    unresolved: '壬伤官是否实际克年干丙官、戊印能否制伤' },
  { id: 'ZQ21-A14', dayStem: '辛', monthBranch: '申',
    stems: { year: '戊', month: '丙', hour: '壬' },
    sourceExample: '年戊月丙而时壬，则壬能克丙',
    unresolved: '时干壬伤官是否实际克月干丙官、戊印能否制伤' },
]);

export function reviewPatternSequence(facts, patternName) {
  const family = String(patternName ?? '').replace(/（(?:杂气|杂气会支)）$/u, '');
  const routes = ROUTES.filter(route => route.families.includes(family));
  const comparisons = routes.flatMap(route => {
    const first = visibleOf(facts, [route.firstGod]);
    const second = visibleOf(facts, route.secondGod);
    return first.flatMap(a => second.filter(b => a.key !== b.key).map(b => {
      const firstBefore = POSITION[a.key] < POSITION[b.key];
      return {
        ruleId: firstBefore ? route.firstBefore : route.secondBefore,
        source: { ...SOURCE, ruleId: firstBefore ? route.firstBefore : route.secondBefore },
        family,
        order: firstBefore ? 'first_before_second' : 'second_before_first',
        first: { stem: a.stem, tenGod: a.tenGod, position: a.key, label: POSITION_NAME[a.key] },
        second: { stem: b.stem, tenGod: b.tenGod, position: b.key, label: POSITION_NAME[b.key] },
        sourceExample: firstBefore ? route.firstText : route.secondText,
        status: 'order_observed_effect_undetermined',
        ruleNature: 'source_example_analogy',
        checked: [
          { condition: `${a.tenGod}与${b.tenGod}均透干`, status: 'present',
            evidence: [`${POSITION_NAME[a.key]}${a.stem}`, `${POSITION_NAME[b.key]}${b.stem}`] },
          { condition: '两神先后', status: 'present',
            evidence: [firstBefore ? `${POSITION_NAME[a.key]}在${POSITION_NAME[b.key]}前`
              : `${POSITION_NAME[b.key]}在${POSITION_NAME[a.key]}前`] },
          { condition: '原文所述解、破或生克作用实际发生', status: 'undetermined' },
        ],
        limitation: '原文以指定日主和月令举例；对其他天干只作十神关系类比，不据顺序直接判格成、格败或现实事件。',
      };
    }));
  });
  const sourceExamples = TEXT_EXAMPLES.filter(example =>
    facts?.dayStem === example.dayStem
    && facts?.branches?.month === example.monthBranch
    && (!example.monthStem || facts?.stems?.month === example.monthStem)
    && Object.entries(example.stems).every(([key, stem]) => facts?.stems?.[key] === stem))
    .map(example => ({
      ruleId: example.id,
      source: { ...SOURCE, ruleId: example.id },
      sourceExample: example.sourceExample,
      status: 'example_structure_observed_effect_undetermined',
      checked: [
        { condition: '原文所列日主、月支和透干顺序', status: 'present',
          evidence: [facts.dayStem, `${POSITION_NAME.month}${facts.stems.month}`,
            ...Object.entries(example.stems).map(([key, stem]) => `${POSITION_NAME[key]}${stem}`)] },
        { condition: example.unresolved, status: 'undetermined' },
      ],
      limitation: '仅匹配原文例式中的已列要素；缺完整四柱，不能据此断贵贱、子息、寿夭或格局成败。',
    }));
  return {
    source: SOURCE,
    patternFamily: family,
    status: !routes.length && !sourceExamples.length ? 'not_applicable'
      : !routes.length && sourceExamples.length ? 'source_example_candidates'
      : !comparisons.length ? 'no_exposed_pair'
        : new Set(comparisons.map(item => item.order)).size > 1 ? 'competing_orders' : 'order_candidates',
    comparisons,
    sourceExamples,
    unresolved: comparisons.length || sourceExamples.length
      ? ['作用对象、位置、力度和救应是否足以改变原格成败'] : [],
  };
}
