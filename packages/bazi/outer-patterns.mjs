import { GENERATES, STEM_ELEMENT, tenGod, voidBranches } from './stem-branch.mjs';

const SOURCE = Object.freeze({
  book: '子平真诠（常先电子整理本，版本层级待核）',
  chapter: '论杂格',
  locator: 'knowledge/classics/sources/ziping-wz/chapter-048.txt',
  layerStatus: '电子录文，原文与注文尚未逐段辨明；此处只按所见文字整理，不视为校定正文。',
});
const WEALTH_GATE_SOURCE = Object.freeze({
  ...SOURCE,
  quote: '若透财尚可取格，然财根深，或财透两位，则亦以财为重，不取外格也。',
});
const ZIPING_EXCLUDED_SPECIALS = Object.freeze({
  'gong-lu-gong-gui': '拱禄、拱贵',
  'yuanhai-guilu-short-verse': '归禄',
  'six-yi-shu-gui': '鼠贵',
  'ren-qi-long-bei': '骑龙',
  'SM6-JINSHEN-JI': '金神',
});

function withZipingExclusion(review) {
  const listedName = ZIPING_EXCLUDED_SPECIALS[review.id];
  if (!listedName) return review;
  return { ...review, zipingSchoolDisposition: {
    ruleId: 'ZQ48-23', status: review.structureMatched ? 'rejected_as_independent_pattern' : 'not_applicable',
    listedName,
    source: { ...SOURCE, ruleId: 'ZQ48-23',
      locator: 'knowledge/classics/sources/ziping-wz/chapter-048.txt:23',
      quote: '若夫拱禄、拱贵、趋干、归禄、夹戌、鼠贵、骑龙、日贵、日德、富禄、魁罡、金神、时墓、两干不杂、干支一气、五行俱足之类，一切无理之格，既置勿取。' },
    effect: '仅沈氏此篇的独立立格排除口径；其他书的结构候选与异说继续保留。',
  } };
}
const SIX_YIN_SOURCES = Object.freeze({
  sanming6: {
    book: '三命通会', chapter: '卷六〈六阴朝阳〉',
    locator: 'knowledge/classics/sources/sanming-06.txt:40-41',
  },
  sanming9: {
    book: '三命通会', chapter: '卷九〈六辛日子时断〉',
    locator: 'knowledge/classics/sources/sanming-09.txt:588-613',
  },
  shenfeng: {
    book: '神峰通考', chapter: '〈六阴朝阳格〉楠曰',
    locator: 'knowledge/classics/sources/shenfeng.txt:1441-1447',
  },
  yuanhai: {
    book: '渊海子平', chapter: '六辛日戊子时条',
    locator: 'knowledge/classics/sources/yuanhai.txt:1470,1828',
  },
  ditian: {
    book: '滴天髓阐微（任氏注）', chapter: '相关注文',
    locator: 'knowledge/classics/sources/ditian-cw.txt:2091',
  },
});
const SIX_YI_SOURCES = Object.freeze({
  sanming6: {
    book: '三命通会', chapter: '卷六〈六乙鼠贵〉',
    locator: 'knowledge/classics/sources/sanming-06.txt:42',
  },
  sanming8: {
    book: '三命通会', chapter: '卷八〈六乙日丙子时断〉',
    locator: 'knowledge/classics/sources/sanming-08.txt:295-317',
  },
  shenfeng: {
    book: '神峰通考', chapter: '〈鼠贵格〉楠说及书内批判',
    locator: 'knowledge/classics/sources/shenfeng.txt:47,1419-1434,3647-3649',
  },
  sanming12: {
    book: '三命通会', chapter: '卷十二注文',
    locator: 'knowledge/classics/sources/sanming-12.txt:156',
  },
  yuanhai: {
    book: '渊海子平', chapter: '乙日子时摘句',
    locator: 'knowledge/classics/sources/yuanhai.txt:1454,2328',
  },
  ditian: {
    book: '滴天髓阐微（任氏注）', chapter: '相关注文',
    locator: 'knowledge/classics/sources/ditian-cw.txt:2091',
  },
});
const YAO_SOURCES = Object.freeze({
  sanming6Zi: { book: '三命通会', chapter: '卷六〈子遥巳禄〉', locator: 'knowledge/classics/sources/sanming-06.txt:17-18' },
  shenfengZi: { book: '神峰通考', chapter: '子遥巳格及虚邀类批评', locator: 'knowledge/classics/sources/shenfeng.txt:3671; 卷首相关论述' },
  yuanhaiZi: { book: '渊海子平', chapter: '子遥巳短诀', locator: 'knowledge/classics/sources/yuanhai.txt:1462,2322' },
  sanming6Chou: { book: '三命通会', chapter: '卷六〈丑遥巳禄〉', locator: 'knowledge/classics/sources/sanming-06.txt:19-20' },
  sanming9Chou: { book: '三命通会', chapter: '卷九〈六癸日丑时断〉', locator: 'knowledge/classics/sources/sanming-09.txt:1162-1166' },
  sanming12Chou: { book: '三命通会', chapter: '卷十二子丑遥巳财印条', locator: 'knowledge/classics/sources/sanming-12.txt:157-158' },
  shenfengChou: { book: '神峰通考', chapter: '丑遥巳格附录', locator: 'knowledge/classics/sources/shenfeng.txt:3675' },
  yuanhaiChou: { book: '渊海子平', chapter: '丑遥巳短诀', locator: 'knowledge/classics/sources/yuanhai.txt:1464' },
});
const DAO_CHONG_SOURCES = Object.freeze({
  sanming5: { book: '三命通会', chapter: '卷五〈倒冲禄〉', locator: 'knowledge/classics/sources/sanming-05.txt:164' },
  shenfeng: { book: '神峰通考', chapter: '〈倒冲禄马格〉旧赋及楠说', locator: 'knowledge/classics/sources/shenfeng.txt:1345-1347' },
  yuanhai: { book: '渊海子平', chapter: '倒冲天禄短诀', locator: 'knowledge/classics/sources/yuanhai.txt:2326' },
});
const FEI_TIAN_SOURCES = Object.freeze({
  sanming5: { book: '三命通会', chapter: '卷五〈飞天禄马〉', locator: 'knowledge/classics/sources/sanming-05.txt:162-163' },
  shenfeng: { book: '神峰通考', chapter: '〈飞天禄马格〉楠曰', locator: 'knowledge/classics/sources/shenfeng.txt:1309-1315' },
  yuanhai: { book: '渊海子平', chapter: '飞天禄马短诀', locator: 'knowledge/classics/sources/yuanhai.txt:2320,2324' },
});
const REN_QI_SOURCES = Object.freeze({
  sanming6: { book: '三命通会', chapter: '卷六〈壬骑龙背〉', locator: 'knowledge/classics/sources/sanming-06.txt:15-16' },
  sanming9: { book: '三命通会', chapter: '卷九壬辰日时断', locator: 'knowledge/classics/sources/sanming-09.txt:873,923,965,973' },
  shenfeng: { book: '神峰通考', chapter: '壬骑龙背格及张楠辨说', locator: 'knowledge/classics/sources/shenfeng.txt:1387-1397,3643-3645' },
  yuanhai: { book: '渊海子平', chapter: '壬骑龙背歌诀', locator: 'knowledge/classics/sources/yuanhai.txt:1452,2326,4401' },
});
const GONG_SOURCES = Object.freeze({
  sanming6: { book: '三命通会', chapter: '卷六〈拱禄拱贵〉', locator: 'knowledge/classics/sources/sanming-06.txt:45-46' },
  sanming8: { book: '三命通会', chapter: '卷八指定日时拱格', locator: 'knowledge/classics/sources/sanming-08.txt:495,748,969,1215,1220' },
  shenfeng: { book: '神峰通考', chapter: '拱禄拱贵解释与批例', locator: 'knowledge/classics/sources/shenfeng.txt:809,3479,3677-3679' },
  yuanhai: { book: '渊海子平', chapter: '拱禄拱贵短诀', locator: 'knowledge/classics/sources/yuanhai.txt:1466,2304,4359' },
  ziping: { book: '子平真诠（常先电子整理本，层级待核）', chapter: '论外格用舍第2段', locator: 'knowledge/classics/sources/ziping-wz/chapter-023.txt:02书签' },
});
const GONG_ROUTES = Object.freeze([
  { id: 'sm6-gong-lu-guihai-guichou', type: '拱禄', day: ['癸', '亥'], hour: ['癸', '丑'], target: '子', locator: '卷六45-46' },
  { id: 'sm6-gong-lu-guichou-guihai', type: '拱禄', day: ['癸', '丑'], hour: ['癸', '亥'], target: '子', locator: '卷六45-46' },
  { id: 'sm6-gong-lu-dingsi-dingwei', type: '拱禄', day: ['丁', '巳'], hour: ['丁', '未'], target: '午', locator: '卷六45-46; 卷八969' },
  { id: 'sm6-gong-lu-jiwei-jisi', type: '拱禄', day: ['己', '未'], hour: ['己', '巳'], target: '午', locator: '卷六45-46' },
  { id: 'sm6-gong-lu-wuchen-wuwu', type: '拱禄', day: ['戊', '辰'], hour: ['戊', '午'], target: '巳', locator: '卷六45-46; 卷八1215' },
  { id: 'sm6-gong-gui-jiashen-jiuxu', type: '拱贵', day: ['甲', '申'], hour: ['甲', '戌'], target: '酉', locator: '卷六45-46; 卷八254' },
  { id: 'sm6-gong-gui-yiwei-yiyou', type: '拱贵', day: ['乙', '未'], hour: ['乙', '酉'], target: '申', locator: '卷六45-46; 卷八495' },
  { id: 'sm6-gong-gui-jiayin-jiazi', type: '拱贵', day: ['甲', '寅'], hour: ['甲', '子'], target: '丑', locator: '卷六45-46' },
  { id: 'sm6-gong-gui-wushen-wuwu', type: '拱贵', day: ['戊', '申'], hour: ['戊', '午'], target: '未', locator: '卷六45-46; 卷八1220' },
  { id: 'sm6-gong-gui-xinchou-xinmao', type: '拱贵', day: ['辛', '丑'], hour: ['辛', '卯'], target: '寅', locator: '卷六45-46' },
]);

function reviewShenfengTimeKilling(pillars, facts) {
  const visible = stemGods(facts);
  const hourStem = visible.find(item => item.position === 'hour' && item.tenGod === '七杀');
  const hourHidden = (facts.hidden?.hour ?? []).filter(item => item.tenGod === '七杀');
  const hourMain = hourHidden.find(item => item.level === '本气');
  const otherVisible = visible.filter(item => item.position !== 'hour' && item.tenGod === '七杀');
  const otherHidden = Object.entries(facts.hidden ?? {}).filter(([key]) => key !== 'hour')
    .flatMap(([key, items]) => items.filter(item => item.tenGod === '七杀')
      .map(item => ({ pillar: key, stem: item.stem, level: item.level })));
  const anchor = Boolean(hourStem || hourMain);
  const elementCycle = ['木', '火', '土', '金', '水'];
  const killerStem = hourStem?.stem ?? hourMain?.stem;
  const foodControl = visible.filter(item => ['食神', '伤官'].includes(item.tenGod)
    && elementCycle[(elementCycle.indexOf(STEM_ELEMENT[item.stem]) + 2) % 5]
      === STEM_ELEMENT[killerStem]);
  const stemPartners = { 甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊' };
  const killerCombined = hourStem ? visible.filter(item => item.position !== 'hour'
    && item.stem === stemPartners[hourStem.stem]) : [];
  const killingElement = STEM_ELEMENT[killerStem];
  const killingRoots = Object.entries(facts.hidden ?? {}).flatMap(([pillar, items]) => items
    .filter(item => STEM_ELEMENT[item.stem] === killingElement)
    .map(item => ({ pillar, stem: item.stem, level: item.level })));
  const wealthGeneratingKilling = visible.filter(item => ['正财', '偏财'].includes(item.tenGod)
    && elementCycle[(elementCycle.indexOf(STEM_ELEMENT[item.stem]) + 1) % 5] === killingElement);
  const foodControlKilling = foodControl.filter(item => item.tenGod === '食神');
  const hurtingControlKilling = foodControl.filter(item => item.tenGod === '伤官');
  const sealsTransformingKilling = visible.filter(item => ['正印', '偏印'].includes(item.tenGod)
    && elementCycle[(elementCycle.indexOf(killingElement) + 1) % 5] === STEM_ELEMENT[item.stem]);
  const sealDamagesFood = visible.filter(item => item.tenGod === '偏印'
    && foodControlKilling.some(food => elementCycle[(elementCycle.indexOf(STEM_ELEMENT[item.stem]) + 2) % 5]
      === STEM_ELEMENT[food.stem]));
  const killingDamageRelations = (facts.relations ?? []).filter(relation =>
    ['六冲', '相刑', '三刑', '六害', '相害', '相破', '天克地冲'].includes(relation.type)
    && (String(relation.columns ?? '').includes('时柱')
      || String(relation.columns ?? '').includes('月柱')));
  const mainSource = {
    book: '神峰通考', chapter: '时上一位贵格·楠曰',
    locator: 'knowledge/classics/sources/shenfeng.txt:529-531',
    textLayer: '张楠正文',
    quote: '若日干生旺，时上有杀，则用之为时上一位贵。',
  };
  const supplementSource = {
    book: '神峰通考', chapter: '时上一位贵格·补曰',
    locator: 'knowledge/classics/sources/shenfeng.txt:533,543-547',
    textLayer: '补说与歌诀',
    quote: '透出为妙，只许一位，四柱不许再见。',
  };
  return {
    id: 'shenfeng-hour-one-killing', name: '时上一位杀', category: '时柱格位候选',
    status: !anchor ? 'not_matched' : otherVisible.length ? 'competing_killing' : 'candidate_only',
    structureMatched: anchor, formationStatus: anchor ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed',
    views: [
      {
        id: 'SF-SHI-SHA-ONE', name: '张楠楠曰', source: mainSource,
        status: anchor ? 'candidate_only' : 'not_matched',
        checks: [
          { condition: '时干透七杀', met: Boolean(hourStem), detail: hourStem?.stem ?? '时干未见七杀' },
          { condition: '时支本气藏七杀', met: Boolean(hourMain),
            detail: hourMain ? `${pillars.hour.branch}本气${hourMain.stem}` : '时支本气未见七杀' },
          { condition: '日干生旺，能够任时杀', met: null,
            detail: '原文未给生旺的统一数值门槛；不能据时杀出现判贵。' },
        ],
        note: '楠曰“时上有杀”与补说“透出为妙”“藏在支中”分层记录；不覆盖月令本格。',
      },
      {
        id: 'SF-SHI-SHA-FORM', name: '补说时杀一位', source: supplementSource,
        status: !anchor ? 'not_matched' : otherVisible.length ? 'source_condition_failed' : 'candidate_only',
        checks: [
          { condition: '时柱七杀透干或藏本气', met: anchor },
          { condition: '年、月干不再透七杀', met: otherVisible.length === 0,
            detail: otherVisible.map(item => `${item.position}干${item.stem}`).join('、') || '其他天干未见七杀' },
          { condition: '别柱藏杀是否也计入“一位”', met: null,
            detail: otherHidden.length ? otherHidden.map(item => `${item.pillar}支藏${item.stem}（${item.level}）`).join('、') : '别柱未见藏杀；原文透藏范围仍待辨明' },
          { condition: '制伏得中和', met: null,
            detail: '补说另要求制伏，不以食神或印星共见直接判制化有效。' },
        ],
        note: '本入口只判断时位、一位的明示事实；杀根、日主强弱、制化与岁运须继续逐项推演。',
      },
      {
        id: 'SF-SHI-SHA-ORDER', name: '先安置时杀再论月用',
        source: { ...mainSource,
          quote: '若时上有杀，亦要先安置杀星，或制去之，或合去之，方可用月上用神。' },
        status: anchor ? 'candidate_only' : 'not_matched',
        checks: [
          { condition: '时柱见七杀', met: anchor },
          { condition: '透食伤对时杀有五行克向', met: foodControl.length ? true : null,
            detail: foodControl.length ? foodControl.map(item => `${item.position}干${item.stem}${item.tenGod}克${killerStem}七杀方向`).join('、')
              : '未见透食伤克向；藏干制杀及实际作用未判。' },
          { condition: '时干七杀参与天干五合', met: killerCombined.length ? true : hourStem ? false : null,
            detail: killerCombined.length ? killerCombined.map(item => `${item.position}干${item.stem}合时干${killerStem}`).join('、')
              : hourStem ? '透干未见与时杀相合之干' : '时杀仅藏支，不作天干五合。' },
          { condition: '七杀实际制去或合去，得以转论月令用神', met: null,
            detail: '克向、合干只证明结构；制伏与合去是否完成未核，月令取格仍独立保留。' },
        ],
        note: '这是张楠本篇的推演次序，不跨书改写子平月令本格；岁运后来的制杀不能回填原局。',
      },
      {
        id: 'SF-SHI-SHA-METHOD', name: '时杀制与化的不同路线',
        source: { ...supplementSource,
          locator: 'knowledge/classics/sources/shenfeng.txt:535-541',
          quote: '制杀者，食神也。化杀者，印绶也。制化不可并立。' },
        status: anchor ? 'candidate_only' : 'not_matched',
        checks: [
          { condition: '透食神对时杀有五行克向', met: foodControlKilling.length > 0,
            detail: foodControlKilling.map(item => `${item.position}干${item.stem}食神克${killerStem}七杀`).join('、') || '未见透食神克向' },
          { condition: '透伤官对时杀有五行克向', met: hurtingControlKilling.length > 0,
            detail: hurtingControlKilling.map(item => `${item.position}干${item.stem}伤官克${killerStem}七杀`).join('、') || '未见透伤官克向' },
          { condition: '时杀生透印的化杀方向', met: sealsTransformingKilling.length > 0,
            detail: sealsTransformingKilling.map(item => `${killerStem}七杀生${item.position}干${item.stem}${item.tenGod}`).join('、') || '未见透印化杀方向' },
          { condition: '阳刃合杀与食伤合杀', met: null,
            detail: '须分别核阳刃所在支、阴阳日干与实际合杀对象，不能用“有刃/有伤”替代。' },
          { condition: '制或化实际完成且主次明确', met: null,
            detail: '克向、生向只记录可能作用；制化不可并立的去留尚未判定。' },
        ],
        note: '食神制、伤官制、印化与阳刃合是不同路线，不合并计数，也不推出时杀成格。',
      },
      {
        id: 'SF-SHI-SHA-DAMAGE', name: '制神被损与财生杀风险',
        source: { ...supplementSource,
          locator: 'knowledge/classics/sources/shenfeng.txt:537',
          quote: '食神制杀，不宜逢枭；羊刃合杀，不宜财多。' },
        status: anchor ? 'candidate_only' : 'not_matched',
        checks: [
          { condition: '同盘有透食神克时杀方向', met: foodControlKilling.length > 0 },
          { condition: '透枭有克该食神的五行方向', met: sealDamagesFood.length > 0,
            detail: sealDamagesFood.map(item => `${item.position}干${item.stem}偏印克制杀食神方向`).join('、') || '未见透枭克食神方向' },
          { condition: '透财有生时杀方向', met: wealthGeneratingKilling.length > 0,
            detail: wealthGeneratingKilling.map(item => `${item.position}干${item.stem}${item.tenGod}生${killerStem}七杀`).join('、') || '未见透财生时杀方向' },
          { condition: '枭实际损同一制神，或财实际破羊刃合杀', met: null,
            detail: '仅五行方向不足以证明原有制/合已经成立或被破；无有效链不得断祸。' },
        ],
        note: '两条风险各有前置路线；枭或财单独出现均不自动判败。',
      },
      {
        id: 'SF-SHI-SHA-OVER', name: '制伏过度与岁运反转',
        source: { ...supplementSource,
          locator: 'knowledge/classics/sources/shenfeng.txt:559-561',
          quote: '若有两三位制人太，则为制伏太过，逢杀旺三合，得地之运，其发达也。' },
        status: anchor ? 'candidate_only' : 'not_matched',
        checks: [
          { condition: '时柱七杀入口', met: anchor },
          { condition: '原局透食伤对时杀有克向', met: foodControl.length > 0,
            detail: foodControl.map(item => `${item.position}干${item.stem}${item.tenGod}`).join('、') || '未见透食伤克向' },
          { condition: '制神数量及透藏位置', met: null,
            detail: `已见${foodControl.length}个透干克向线索；“两三位制太过”不按数量直接换算成格败。` },
          { condition: '制伏是否已过及运来杀旺后是否转机', met: null,
            detail: '先判断原局有效制伏与杀根，再逐运核岁运之杀旺，不回填原局。' },
        ],
        note: '原文的“一位杀一位制”是作者语境，不是未经校准的机械计数公式。',
      },
      {
        id: 'SF-SHI-SHA-CLASH', name: '时杀与月杀的刑冲异说',
        source: { ...supplementSource,
          locator: 'knowledge/classics/sources/shenfeng.txt:565',
          quote: '月上偏官，怕刑冲多杀之攒。时上偏官，不怕三刑六害羊刃冲破。' },
        status: anchor ? 'candidate_only' : 'not_matched',
        checks: [
          { condition: '时柱七杀入口', met: anchor },
          { condition: '原局月柱或时柱有刑冲害破', met: killingDamageRelations.length > 0,
            detail: killingDamageRelations.map(item => `${item.type}（${item.columns}，${item.characters ?? ''}）`).join('、') || '未见相关柱位的刑冲害破' },
          { condition: '“不怕”所附身强杀浅条件', met: null,
            detail: '原文限定身强杀浅；不得把时位“不怕冲”推广至月令七杀格或任意身杀关系。' },
        ],
        note: '时杀与月杀分列来源语境，不以刑冲单项推定时杀得用。',
      },
      {
        id: 'SF-SHI-SHA-ROOT', name: '时杀根气与财生杀',
        source: { book: '神峰通考', chapter: '时上一位贵格·补曰',
          locator: 'knowledge/classics/sources/shenfeng.txt:571-573', textLayer: '补说',
          quote: '若时干虚露，既无根气，又无财生，运动杀旺，富贵可得' },
        status: hourStem ? 'candidate_only' : 'not_applicable',
        checks: [
          { condition: '七杀透于时干', met: Boolean(hourStem) },
          { condition: '原局藏干有同五行杀根', met: killingRoots.length > 0,
            detail: killingRoots.map(item => `${item.pillar}支藏${item.stem}（${item.level}）`).join('、') || '未见同五行藏根；长生旺墓的深浅尚未裁定。' },
          { condition: '原局透财具生时杀方向', met: wealthGeneratingKilling.length > 0,
            detail: wealthGeneratingKilling.map(item => `${item.position}干${item.stem}${item.tenGod}生时杀${killerStem}`).join('、') || '未见透财生时杀；支藏财的实际作用未判。' },
          { condition: '杀根深浅、财生杀是否有效及岁运反转', met: null,
            detail: '原文分无根无财与多根财生两路；仅列原局事实，运来杀旺不得回填原局。' },
        ],
        note: '“同五行藏根”是可见的根线索，不等于已按长生、旺、墓校定根气强弱；本入口不推贵贱。',
      },
    ],
    conclusion: !anchor ? '时干未透七杀、时支本气未藏七杀，未入本篇两种时位入口。'
      : otherVisible.length ? '时柱见杀，但别柱又透杀；补说“一位”条件未满足，楠曰入口仍单列，不据此成格。'
        : '时柱见七杀，时干透与时支本气藏的事实已分列；生旺、制化和“一位”的藏干范围未核，不判成格或贵贱。',
  };
}

function reviewShenfengJinshen(pillars, facts) {
  const hour = `${pillars?.hour?.stem ?? ''}${pillars?.hour?.branch ?? ''}`;
  const namedHours = ['癸酉', '乙丑', '己巳'];
  const oldVerseAnchor = namedHours.includes(hour);
  const jiaAnchor = facts.dayStem === '甲' && namedHours.includes(hour);
  // The electronic text says 乙日 but lists the same three hour pillars as
  // 甲日. Under the day-hour stem rule these three cannot occur on an 乙 day.
  // Show that discrepancy without silently emending 乙 to 甲 or 己.
  const yiBranchContext = facts.dayStem === '乙' && ['酉', '丑', '巳'].includes(pillars?.hour?.branch);
  const fireStems = (facts.visible ?? []).filter(item => ['丙', '丁'].includes(item.stem));
  const fireBureaus = (facts.combinations ?? []).filter(item => item.complete && item.element === '火');
  const monthMetal = (facts.hidden?.month ?? []).filter(item => STEM_ELEMENT[item.stem] === '金');
  const source = (layer, locator, quote) => ({ book: '神峰通考', chapter: '金神格',
    locator: `knowledge/classics/sources/shenfeng.txt:${locator}`,
    textLayer: layer, quote });
  const timeMetal = (facts.hidden?.hour ?? []).filter(row => STEM_ELEMENT[row.stem] === '金');
  const otherMetal = Object.entries(facts.hidden ?? {}).some(([key, rows]) => key !== 'hour'
    && rows.some(row => STEM_ELEMENT[row.stem] === '金')) || (facts.visible ?? []).some(row => STEM_ELEMENT[row.stem] === '金');
  const fireControlsTimeMetal = jiaAnchor && hour === '己巳' && pillars?.month?.branch === '午' && fireStems.length > 0
    && fireBureaus.some(item => item.branches?.includes('巳')) && timeMetal.length === 1
    && timeMetal[0].level !== '本气' && !otherMetal && !(facts.visible ?? []).some(row => STEM_ELEMENT[row.stem] === '水');
  return {
    id: 'shenfeng-jinshen-jia-yi', name: '金神格·甲乙日异文', category: '来源分歧候选',
    status: jiaAnchor ? 'candidate_only' : yiBranchContext ? 'textual_conflict'
      : oldVerseAnchor ? 'candidate_only' : 'not_matched',
    structureMatched: jiaAnchor || yiBranchContext || oldVerseAnchor,
    formationStatus: jiaAnchor || yiBranchContext || oldVerseAnchor ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed',
    views: [
      { id: 'SF-JINSHEN-JIA', name: '张楠甲日三时',
        source: source('张楠正文', '1291', '甲日金神格，取癸酉乙丑己巳三个时。'),
        status: jiaAnchor ? 'candidate_only' : 'not_matched',
        checks: [
          { condition: '甲日且时柱为癸酉、乙丑、己巳之一', met: jiaAnchor,
            detail: `日干${facts.dayStem}、时柱${hour}` },
          { condition: '柱中火对金神存在制向', met: null,
            detail: `透火${fireStems.map(item => item.stem).join('、') || '未见'}；完整火局${fireBureaus.map(item => item.name).join('、') || '未见'}。火制是否有效及是否太过均未判。` },
          { condition: '甲日与金神气旺，火制不太过', met: null,
            detail: '原文为定性条件，不设自造数值门槛。' },
        ], note: '只确认甲日三时入口；原文另有金神弱而火制太过反喜金水的分支，不推出一律喜火。' },
      ...(fireControlsTimeMetal ? [{
        id: 'SF-JINSHEN-JIA-EXCESS-FIRE', name: '张楠甲日金神·火制过度',
        source: source('张楠正文', '1291', '若金神气轻，柱中有火制之太过，大畏火乡太制其金神，又喜金水以助其金神出。'),
        status: 'source_condition_failed',
        checks: [{ condition: '己巳内金神另有足以承接火制的金根', met: false,
          detail: `时巳仅藏${timeMetal[0].stem}${timeMetal[0].level}；余柱透藏无同类金，午月火透、火局齐见，未见透水缓火。按项目充分条件核火制过度。` }],
        note: '此支排除按张楠“金神气旺、宜火制”取用；原文金水之喜为该支条件所附，卷六其他金神条件独立。',
      }] : []),
      { id: 'SF-JINSHEN-YI', name: '电子录文乙日三时',
        source: source('张楠正文·字形待校', '1293', '乙日金神，乙丑、己巳、癸酉三时也'),
        status: yiBranchContext ? 'textual_conflict' : 'not_matched',
        checks: [
          { condition: '乙日与录文所列三时同时成立', met: facts.dayStem === '乙' && namedHours.includes(hour),
            detail: `乙日${hour}；录文所列乙丑、己巳、癸酉均不符合乙日推时干的干支序列。` },
          { condition: '核对乙日字形与影印版本', met: null,
            detail: '不擅自改为甲日或己日，也不把不可能的组合判成命盘事实。' },
        ], note: '这是文本层冲突记录，不是乙日金神已成格。' },
      { id: 'SF-JINSHEN-OLD', name: '旧赋三时与火局',
        source: source('旧赋/古歌转引', '1295', '夫金神者，只有三时乙丑、己巳、癸酉是也'),
        status: oldVerseAnchor ? 'candidate_only' : 'not_matched',
        checks: [
          { condition: '时柱为旧赋所列三时之一', met: oldVerseAnchor,
            detail: `时柱${hour}；旧赋不在此句限定日干。` },
          { condition: '原局有完整火局', met: fireBureaus.length > 0,
            detail: fireBureaus.map(item => item.name).join('、') || '原局未见完整火局；旧赋另及行火运，不回填原局。' },
          { condition: '月令通金局或有金气', met: null,
            detail: `月支${pillars?.month?.branch ?? '未定'}藏金${monthMetal.map(item => item.stem).join('、') || '未见'}；“通金局／有金气”的强弱标准未定。` },
          { condition: '火制有效且不过度', met: null,
            detail: '旧赋喜火制，张楠又举金神轻而火制太过的相反分支；两层不得合成统一喜忌。' },
        ], note: '旧赋与楠曰分列；命中时柱和火局仍不判成格或岁运吉凶。' },
    ],
    conclusion: jiaAnchor ? '甲日命中楠曰所列三时之一；火制、气旺及反转条件未核，只列来源候选。'
      : yiBranchContext ? '乙日时支触及录文列举范围，但三个所列时柱与乙日时干不相容；需校底本，不判乙日金神。'
        : oldVerseAnchor ? '命中旧赋三时之一；火局、月令金气与作者反转条件仍分层待核。'
        : '未命中甲日三时入口，也不在乙日录文争议的时支范围。',
  };
}

function reviewYuanhaiHeLu(pillars, facts) {
  const anchor = facts.dayStem === '戊' && pillars?.hour?.stem === '庚'
    && pillars?.hour?.branch === '申';
  const blockers = ['year', 'month'].flatMap(position => {
    const pillar = pillars?.[position];
    return [
      ...(['甲', '丙'].includes(pillar?.stem) ? [{ position, character: pillar.stem, layer: '天干' }] : []),
      ...(['寅', '卯'].includes(pillar?.branch) ? [{ position, character: pillar.branch, layer: '地支' }] : []),
    ];
  });
  return {
    id: 'yuanhai-wu-gengshen-helu', name: '戊日庚申时合禄', category: '渊海内外格同文短诀',
    status: !anchor ? 'not_matched' : blockers.length ? 'source_condition_failed' : 'candidate_only',
    structureMatched: anchor, formationStatus: anchor ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed',
    views: [{ id: 'YH-INNER-HELU', name: '戊日庚申时合禄短诀',
      source: { book: '渊海子平', chapter: '合禄格短诀',
        locator: 'knowledge/classics/sources/yuanhai.txt:1446', textLayer: '电子录文短诀',
        quote: '庚申时逢戊日，名食神干旺之方；岁月犯甲丙卯寅，此乃遇而不遇。' },
      status: !anchor ? 'not_matched' : blockers.length ? 'source_condition_failed' : 'candidate_only',
      checks: [
        { condition: '戊日庚申时', met: anchor },
        { condition: '岁月天干不见甲丙、地支不见寅卯', met: blockers.length === 0,
          detail: blockers.map(item => `${item.position}${item.layer}${item.character}`).join('、') || '年、月柱未见短诀列忌字' },
        { condition: '合禄虚邀作用与月令取用能否成立', met: null,
          detail: '短诀只列日时配对及岁月忌字；不得据此直接判合禄成格。' },
      ],
      note: '同书 yuanhai.txt:2338 再见“戊见申时，怕甲丙亦忌寅卯”，属于复现，不计第二独立证据。',
    }],
    conclusion: !anchor ? '未见戊日庚申时。'
      : blockers.length ? `日时入口具备，但岁月见短诀所忌${blockers.map(item => item.character).join('、')}；不判合禄。`
        : '日时入口及短诀岁月排除条件已核；虚邀作用和月令改路未判，只列候选。',
  };
}

function reviewYuanhaiGuiLu(pillars, facts, visibleGods) {
  const luBranch = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳',
    己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' }[facts.dayStem];
  const atHour = Boolean(luBranch && pillars?.hour?.branch === luBranch);
  const visibleOfficer = visibleGods.filter(item => ['正官', '七杀'].includes(item.tenGod));
  return {
    id: 'yuanhai-guilu-short-verse', name: '归禄短诀', category: '渊海内格短诀',
    status: !atHour ? 'not_matched' : visibleOfficer.length ? 'source_condition_failed' : 'candidate_only',
    structureMatched: atHour, formationStatus: atHour ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed',
    views: [{ id: 'YH-INNER-GUILU', name: '日禄居时无官星',
      source: { book: '渊海子平', chapter: '格局短诀',
        locator: 'knowledge/classics/sources/yuanhai.txt:1450', textLayer: '电子录文短诀',
        quote: '日禄居时没官星，号「青云得路」。（归禄格）' },
      status: !atHour ? 'not_matched' : visibleOfficer.length ? 'source_condition_failed' : 'candidate_only',
      checks: [
        { condition: '日主之禄位在时支', met: atHour,
          detail: `${facts.dayStem}禄在${luBranch ?? '未定'}，时支${pillars?.hour?.branch ?? '缺'}` },
        { condition: '官杀不透干', met: visibleOfficer.length === 0,
          detail: visibleOfficer.map(item => `${item.position}${item.stem}${item.tenGod}`).join('、') || '年、月、时干未见官杀' },
        { condition: '“没官星”是否兼指藏干及岁运，短诀未说明', met: null },
        { condition: '归禄与月令本格的取舍及完整成败', met: null },
      ],
      note: '只按短诀检查日禄在时与官杀透干；藏官、岁运与专篇异说未核，不以此判格成。',
    }],
    conclusion: !atHour ? '时支不在日禄位。'
      : visibleOfficer.length ? '时支见日禄，但官杀透干，不满足短诀“没官星”的最小条件。'
        : '日禄在时且官杀未透；“没官星”的藏透范围未定，仅列候选。',
  };
}

function reviewYuanhaiYinShou(pillars, facts, visibleGods) {
  const monthMain = facts.hidden?.month?.[0] ?? null;
  const monthBirthsDay = Boolean(monthMain && ['正印', '偏印'].includes(monthMain.tenGod));
  const visibleWealth = visibleGods.filter(item => ['正财', '偏财'].includes(item.tenGod));
  const status = !monthBirthsDay ? 'not_matched'
    : visibleWealth.length ? 'source_condition_failed' : 'candidate_only';
  return {
    id: 'yuanhai-month-births-day-yinshou', name: '月生日干印绶短诀',
    category: '渊海内格短诀', status,
    structureMatched: monthBirthsDay,
    formationStatus: monthBirthsDay ? 'undetermined' : 'not_assessed', rankStatus: 'not_assessed',
    views: [{ id: 'YH-INNER-YINSHOU', name: '月生日干无天财', status,
      source: { book: '渊海子平', chapter: '格局短诀',
        locator: 'knowledge/classics/sources/yuanhai.txt:1448', textLayer: '电子录文短诀',
        quote: '月生日干无天财，乃印綬之名。（印綬格）' },
      checks: [
        { condition: '月令本气生扶日主，属印星', met: monthBirthsDay,
          detail: `${pillars?.month?.branch ?? '缺'}月本气${monthMain?.stem ?? '未定'}${monthMain?.tenGod ?? ''}` },
        { condition: '干头不见财星', met: visibleWealth.length === 0,
          detail: visibleWealth.map(item => `${item.position}${item.stem}${item.tenGod}`).join('、') || '年、月、时干无财' },
        { condition: '“天财”是否限透干、是否包括财根', met: null },
        { condition: '印绶格的完整成败及月令取用', met: null },
      ],
      note: '“无天财”只按干头无财记录最小事实；短诀未给出财根范围，不能替代印格成败专条。',
    }],
    conclusion: !monthBirthsDay ? '月令本气不属生日主的印星。'
      : visibleWealth.length ? '月令印星可见，但天干有财，不合短诀最小条件。'
        : '月令本气生扶日主且财未透；只列印绶短诀候选，不判格局成立。',
  };
}

function reviewYuanhaiXingHe(pillars, facts) {
  const anchor = facts.dayStem === '癸' && pillars?.hour?.branch === '寅';
  const blockers = ['year', 'month'].filter(key => ['戊', '己'].includes(pillars?.[key]?.stem))
    .map(key => ({ position: key, stem: pillars[key].stem }));
  const status = !anchor ? 'not_matched' : blockers.length ? 'source_condition_failed' : 'candidate_only';
  return {
    id: 'yuanhai-gui-yin-xinghe', name: '六癸寅时刑合短诀', category: '渊海内格短诀',
    status, structureMatched: anchor,
    formationStatus: anchor ? 'undetermined' : 'not_assessed', rankStatus: 'not_assessed',
    views: [{ id: 'YH-INNER-XINGHE', name: '六癸日时逢寅位', status,
      source: { book: '渊海子平', chapter: '格局短诀',
        locator: 'knowledge/classics/sources/yuanhai.txt:1460', textLayer: '电子录文短诀',
        quote: '六癸日时逢寅位，岁月怕戊己二方。（刑合格）' },
      checks: [
        { condition: '癸日且时支寅', met: anchor },
        { condition: '年、月干不见戊己', met: blockers.length === 0,
          detail: blockers.map(item => `${item.position}干${item.stem}`).join('、') || '年、月干未见戊己' },
        { condition: '“岁月”是否还包含岁运及藏干', met: null },
        { condition: '寅刑巳、虚邀财官的实际作用', met: null },
      ],
      note: '短诀只确定癸日寅时及年、月戊己忌项；与《子平真诠》癸日甲寅时的窄条件分列。',
    }],
    conclusion: !anchor ? '癸日寅时条件不见。'
      : blockers.length ? '癸日寅时可见，但年、月干有戊己，触短诀忌项。'
        : '癸日寅时且年、月干无戊己；刑合的虚邀作用未核，只列候选。',
  };
}

function reviewZiYaoSi(pillars, facts, visibleGods, basePattern) {
  const anchor = facts.dayStem === '甲' && pillars?.day?.branch === '子'
    && pillars?.hour?.stem === '甲' && pillars?.hour?.branch === '子';
  const branches = Object.values(pillars ?? {}).map(pillar => pillar?.branch).filter(Boolean);
  const visible = visibleGods.map(item => item.stem);
  const noGengXin = !visible.some(stem => ['庚', '辛'].includes(stem));
  const noTargetFill = !branches.some(branch => ['申', '酉', '巳'].includes(branch));
  const noZiBlock = !branches.some(branch => ['午', '丑'].includes(branch));
  const checksFor = (checks) => !anchor ? 'not_matched'
    : checks.some(item => item.met === false) ? 'source_condition_failed' : 'candidate_only';
  const sanmingChecks = [
    { condition: '甲子日、甲子时（双子结构）', met: anchor },
    { condition: '不见庚辛透干', met: anchor ? noGengXin : null },
    { condition: '不见申酉巳填实/牵制', met: anchor ? noTargetFill : null },
    { condition: '不见午冲子、丑绊子', met: anchor ? noZiBlock : null },
    { condition: '月令是否改取正官/印绶等常格', met: null,
      detail: `月令本格为${basePattern?.name ?? '未定'}；卷六要求依月令与全局决定路由，不以遥邀格名覆盖。` },
  ];
  const shenfengChecks = [
    ...sanmingChecks.slice(0, 4),
    { condition: '附录条件与卷首对虚邀类的批评并存', met: null },
  ];
  const yuanhaiChecks = [
    { condition: '甲子日再逢子时', met: anchor },
    { condition: '短诀所列丑午忌项', met: anchor ? !branches.some(branch => ['丑', '午'].includes(branch)) : null },
    { condition: '短诀另列丑午、庚辛壬癸亥子等忌项；因其中含起局所需子字，不将整串直接当作否定门槛', met: null },
  ];
  const views = [
    { id: 'sanming-vol-6-ziyao', name: '《三命通会》卷六遥邀口径', source: YAO_SOURCES.sanming6Zi,
      status: checksFor(sanmingChecks), checks: sanmingChecks,
      note: '卷六载有不止一种暗邀解释；应分别保留，不把不同作用链合并。' },
    { id: 'shenfeng-ziyao', name: '《神峰通考》附录条件与批评并列', source: YAO_SOURCES.shenfengZi,
      status: checksFor(shenfengChecks), checks: shenfengChecks,
      note: '其附录列候选条件，书中另有对虚邀类的质疑；录文“冲克甲运”等疑有讹脱。' },
    { id: 'yuanhai-ziyao', name: '《渊海子平》短诀', source: YAO_SOURCES.yuanhaiZi,
      status: checksFor(yuanhaiChecks), checks: yuanhaiChecks,
      note: '短诀忌项包含起局所需子字，待校断句与作用对象，不自动用作破格结论。' },
  ];
  return {
    id: 'zi-yao-si', name: '子遥巳禄', status: anchor ? 'source_disagreement' : 'not_matched',
    structureMatched: anchor, formationStatus: anchor ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed', views,
    conclusion: anchor
      ? '命中甲子日、甲子时的子遥巳候选结构；暗邀解释、月令改路和短诀忌项存在层次差异，只列各家条件，不判成格或高低。'
      : '未命中甲子日、甲子时这一卷六主结构；不据此排除其他来源对相近虚邀结构的另名或另法。',
    scope: '来源分列的旧法候选核对；不自动判虚邀实际成立，不覆盖月令本格。',
  };
}

function reviewChouYaoSi(pillars, facts, visibleGods, allGods, basePattern) {
  const anchor = ['辛', '癸'].includes(facts.dayStem) && pillars?.day?.branch === '丑';
  const branches = Object.values(pillars ?? {}).map(pillar => pillar?.branch).filter(Boolean);
  const visible = visibleGods.map(item => item.stem);
  const chouCount = branches.filter(branch => branch === '丑').length;
  const noVisibleOfficer = !visibleGods.some(item => ['正官', '七杀'].includes(item.tenGod));
  const checksFor = checks => !anchor ? 'not_matched'
    : checks.some(item => item.met === false) ? 'source_condition_failed' : 'candidate_only';
  const sanmingChecks = [
    { condition: '辛丑日或癸丑日', met: anchor },
    { condition: '丑支数量', met: null,
      detail: `当前见丑${chouCount}处；原文“丑多”未给数值门槛，本程序不设阈值，也不据单一计数断格。` },
    { condition: '不见子羁绊、未冲、巳填实', met: anchor
      ? !branches.some(branch => ['子', '未', '巳'].includes(branch)) : null },
    { condition: '月令改路及辛日/癸日季令分支', met: null,
      detail: `月令本格为${basePattern?.name ?? '未定'}；卷六对辛丑、癸丑另有季节与常格改路，不作统一准入。` },
  ];
  const shenfengNanChecks = [
    { condition: '限辛丑、癸丑日', met: anchor },
    { condition: '四柱无官星（本版按透干可见事实检查）', met: anchor ? noVisibleOfficer : null },
    { condition: '楠曰不见巳填实、寅羁绊', met: anchor
      ? !branches.some(branch => ['巳', '寅'].includes(branch)) : null,
      detail: '同篇另引子巳虚名虚利，仍与楠说分列。',
      source: { book: '神峰通考', chapter: '〈丑遥巳格〉楠曰', locator: 'knowledge/classics/sources/shenfeng.txt:1375-1377',
        quote: '畏有巳字填实，畏有寅字绊了丑，不能遥' } },
    { condition: '篇内子巳引语按岁时查验', met: anchor ? !['子', '巳'].includes(pillars.hour?.branch) : null,
      detail: '原局这里只检查时支；岁运见子巳的专条复判待接入。' },
  ];
  const shenfengAppendixChecks = [
    { condition: '限辛丑、癸丑日', met: anchor },
    { condition: '四柱官杀未透', met: anchor ? noVisibleOfficer : null,
      detail: '目前核透干；“无一点官星”的透藏范围及附录所列命例仍须对读。' },
    { condition: '附录不见巳填实、子羁绊', met: anchor ? !branches.some(branch => ['巳', '子'].includes(branch)) : null },
    { condition: '申或酉合支', met: anchor ? branches.some(branch => ['申', '酉'].includes(branch)) : null,
      detail: '申或酉是喜项，从不见申酉仅能确认缺少这一加项。' },
  ];
  const shortChecks = [
    { condition: '辛/癸日丑支结构', met: anchor },
    { condition: '短诀称丑多、不喜官星；“多”与官星透藏范围待校', met: null },
  ];
  const views = [
    { id: 'sanming-vol-6-chouyao', name: '《三命通会》卷六丑遥巳口径', source: YAO_SOURCES.sanming6Chou,
      status: checksFor(sanmingChecks), checks: sanmingChecks,
      note: '辛丑、癸丑分论，季令和月令常格另有路由；不把丑多改成程序数量阈值。' },
    { id: 'shenfeng-chouyao', name: '《神峰通考》丑遥巳附录', source: YAO_SOURCES.shenfengChou,
      status: checksFor(shenfengAppendixChecks.slice(0, 3)), checks: shenfengAppendixChecks,
      note: '其“无官星”透藏边界尚待原文校核；与卷六的全局分支不合并。' },
    { id: 'shenfeng-nan-chouyao', name: '《神峰通考》丑遥巳楠说',
      source: { ...YAO_SOURCES.shenfengChou, chapter: '〈丑遥巳格〉楠曰', locator: 'knowledge/classics/sources/shenfeng.txt:1375-1377' },
      status: checksFor(shenfengNanChecks), checks: shenfengNanChecks,
      note: '楠说以寅绊为忌，同段引子巳岁时语。附录另以子绊为忌。' },
    { id: 'yuanhai-chouyao', name: '《渊海子平》短诀', source: YAO_SOURCES.yuanhaiChou,
      status: checksFor(shortChecks), checks: shortChecks,
      note: '短诀不足以裁定丑支数量、子/巳作用方向或格名切换。' },
  ];
  if (anchor) {
    const xin = facts.dayStem === '辛';
    const month = pillars.month?.branch;
    const join = ['申', '酉'].includes(month);
    const forbiddenStems = xin ? ['丙', '丁'] : ['戊', '己'];
    const checks = [
      { condition: '辛丑取秋月，癸丑取冬月，并核指定月令改取', met: xin ? join : month === '亥',
        detail: `月支${month ?? '缺失'}。癸丑亥月在本条保留；子受羁绊，丑月改论杂气。` },
      { condition: '年月日时齐全，其他三柱至少两丑，时支不属改格诸时（项目确认范围）',
        met: branches.length === 4 && chouCount === 3 && pillars.hour?.branch === '丑',
        detail: `共${chouCount}丑。两丑或其他时支按各条继续核。` },
      { condition: '子、未、巳、午未见，忌干未透', met: !branches.some(branch => ['子', '未', '巳', '午'].includes(branch))
        && !visible.some(stem => forbiddenStems.includes(stem)),
        detail: `当前查${forbiddenStems.join('、')}透干；丑内藏干不作透出。` },
      { condition: '金水见势，且无原局刑冲害破作用于丑或月令',
        met: visible.every(stem => ['庚', '辛', '壬', '癸', '戊', '己'].includes(stem))
          && visible.some(stem => ['庚', '辛', '壬', '癸'].includes(stem))
          && !(facts.relations ?? []).some(row => ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type)
            && (row.characters?.includes('丑') || (month && row.characters?.includes(month)))),
        detail: join ? `${month}为卷六列出的合支，记录为加项。` : '申酉合支为喜项，未列为必要条件。' },
    ];
    const established = checks.every(check => check.met === true);
    const source = { ...YAO_SOURCES.sanming6Chou,
      quote: '辛丑日宜生秋月癸丑日宜生冬月柱中金水多方合此局……再無衝絆為人淳厚富貴䨇全' };
    views.push({ id: xin ? 'SM6-CHOUYAO-XIN-CLEAN' : 'SM6-CHOUYAO-GUI-CLEAN',
      name: `丑遥巳禄·${facts.dayStem}丑清局`, source, checks, established,
      status: established ? 'conditions_matched' : checks[2].met === false ? 'source_condition_failed' : 'candidate_only',
      transitBreaks: { 子: '子合丑羁绊', 未: '未冲丑', 巳: '巳填实虚邀' },
      rank: established ? { status: 'source_assessment', level: null, label: '卷六清局附评「富貴䨇全」，项目不折通用等级', source } : null,
      note: `按卷六主段单列虚巳${xin ? '丙' : '戊'}官；轻损条、卷九异说及岁运另核。` });
    const disturbances = (facts.relations ?? []).filter(row => ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type));
    const peripheralHarm = disturbances.length === 1 && disturbances[0].type === '六害'
      && disturbances[0].characters?.includes('申') && disturbances[0].characters?.includes('亥');
    const supportRoles = [['财', ['正财', '偏财']], ['印', ['正印', '偏印']]].map(([role, gods]) => {
      const exposed = visibleGods.filter(star => gods.includes(star.tenGod));
      const roots = Object.entries(facts.hidden ?? {}).flatMap(([key, items]) => items
        .filter(root => exposed.some(star => star.stem === root.stem))
        .map(root => ({ key, stem: root.stem, level: root.level, branch: pillars[key]?.branch })));
      const clean = roots.filter(root => !disturbances.some(row => row.characters?.includes(root.branch)));
      return { role, exposed, roots, clean };
    });
    const supportChecks = supportRoles.map(({ role, exposed, roots, clean }) => ({
      condition: `${role}星透干且保有未受刑冲害破的同干根`, met: clean.length > 0,
      detail: `${exposed.length ? exposed.map(star => `${star.position}${star.stem}`).join('、') : '未见透干'}。${roots.length
        ? roots.map(root => `${root.key}支${root.branch}藏${root.stem}${root.level}（${clean.includes(root) ? '保留' : '受扰'}）`).join('、') : '无透干同干根'}。`,
    }));
    if (supportRoles.some(role => role.exposed.length)) {
      const supported = supportChecks.every(check => check.met);
      views.push({ id: 'SM12-CHOUYAO-CAI-YIN', name: '卷十二·丑遥巳财印相助',
        source: { ...YAO_SOURCES.sanming12Chou, quote: '子丑遥巳二格要柱有財印必貴無則否' },
        status: supported ? 'source_note_only' : 'candidate_only', established: false,
        checks: [...supportChecks, { condition: '财印是否解除原局同一羁绊、冲伤或填实', met: null,
          detail: '本条讲财印辅助，所引文字未给出处理特定破因的作用链。' }],
        note: '透干同根且未受扰是项目用于确认财印俱见的范围，伏藏财印与实际解损分开核对。' });
    }
    const xinAutumnWithHarm = xin && month === '申' && pillars.year?.branch === '亥' && branches.length === 4
      && pillars.hour?.branch === '丑' && checks[2].met && peripheralHarm
      && visible.every(stem => ['庚', '辛', '壬', '癸', '戊', '己'].includes(stem))
      && visible.some(stem => ['庚', '辛', '壬', '癸'].includes(stem));
    if (xinAutumnWithHarm) {
      const lightDamageSource = { ...YAO_SOURCES.sanming6Chou, quote: '畧見損傷亦主富足' };
      views.push({ id: 'SM6-CHOUYAO-XIN-PARTIAL-DAMAGE', name: '丑遥巳禄·申亥受损附评',
        status: 'source_note_only', established: false, source: lightDamageSource,
        checks: [
          { condition: '辛丑日、申月、年亥、丑时，卷六明列忌干未透', met: true },
          { condition: '仅年月申亥相害，两丑未受破坏，申是被害的合支', met: true,
            detail: '定位到年亥害月申，原局日时两丑未受冲刑害破。' },
          { condition: '申害已解、能否论整格救应', met: null, detail: '本条仅有受损附评，未说明解害方式。' },
        ], note: '项目仅以合支受损且原局两丑保留作为附评入口，受损事实保留。' });
    }
    if (!xin && pillars.hour?.stem === '癸' && pillars.hour?.branch === '丑') {
      const allowed = ['丑', '寅', '申', '子', '酉'];
      const inNamedSet = [pillars.year?.branch, month].every(branch => allowed.includes(branch));
      const noOfficerStems = !visible.some(stem => ['戊', '己'].includes(stem));
      const noNamedBreak = !branches.some(branch => ['未', '卯', '巳'].includes(branch));
      const vol9 = { ...YAO_SOURCES.sanming9Chou, quote: '癸丑日癸丑時丑遥巳中丙戌為財官若生丑寅申子酉三合年月' };
      const eligible = inNamedSet && noOfficerStems && noNamedBreak;
      const fullTrines = ['申子辰', '亥卯未', '寅午戌', '巳酉丑']
        .filter(group => [...group].every(branch => branches.includes(branch)));
      views.push({ id: 'SM9-CHOUYAO-GUICHOU-HOUR', name: '卷九·癸丑日癸丑时', source: vol9, established: false,
        status: eligible ? 'candidate_only' : 'source_condition_failed',
        checks: [
          { condition: '癸丑日癸丑时', met: true },
          { condition: '年月支均见于所列集合，干头无戊己，也未见未、卯或实巳', met: eligible,
            detail: `年支${pillars.year?.branch ?? '缺失'}、月支${month ?? '缺失'}。无戊己取同段前句，未卯与实巳分列原句及虚邀条件。` },
          { condition: '逐字读“三合”时另查原局实成三合', met: fullTrines.length > 0,
            detail: fullTrines.length ? `原局齐见${fullTrines.join('、')}；若需实巳，则与卷六虚巳填实忌项分别保留。`
              : '原局没有三支齐全的三合；年月字面符合集合时，仍只能作为另一种读法。' },
          { condition: '“三合年月”的断句、丙戌字形及取用条件', met: null,
            detail: '在本地底本保留丙戌写法；卷六用虚巳戊官，卷九所列子与卷六子羁绊分别展示。' },
        ],
        note: '卷九另载火土运、金水运之说；仅保存为本条异说，暂不转成原局高低或其他岁运判定。' });
    }
  }
  return {
    id: 'chou-yao-si', matrixRuleIds: ['SM6-YAO-CHOU-01'], name: '丑遥巳禄', status: anchor ? 'source_disagreement' : 'not_matched',
    structureMatched: anchor, formationStatus: anchor ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed', chouCount, views,
    conclusion: anchor
      ? views.some(view => view.established) ? '卷六清局分支已确认；各书其他分路继续并列。'
        : '命中辛丑/癸丑日的丑遥巳候选入口；未满足卷六清局判据。“丑多”原文未给数值门槛，其他分支继续并列。'
      : '未命中辛丑/癸丑日入口；不把一般辛日/癸日见丑误列为丑遥巳。',
    scope: '仅按指定日柱登记来源候选；“丑多”不设程序阈值，不覆盖月令本格。',
  };
}

function reviewDaoChongLu(pillars, facts, visibleGods, basePattern) {
  const branches = Object.values(pillars ?? {}).map(pillar => pillar?.branch).filter(Boolean);
  const dayBranch = pillars?.day?.branch;
  const anchor = (facts.dayStem === '丙' && dayBranch === '午')
    || (facts.dayStem === '丁' && dayBranch === '巳');
  const target = facts.dayStem === '丙' && dayBranch === '午' ? '子' : '亥';
  const charger = facts.dayStem === '丙' && dayBranch === '午' ? '午' : '巳';
  const monthHasCharger = pillars?.month?.branch === charger;
  const chargerCount = branches.filter(branch => branch === charger).length;
  const bindingBranches = facts.dayStem === '丙' ? ['未'] : ['辰'];
  const noBinding = !branches.some(branch => bindingBranches.includes(branch));
  const noTargetFill = !branches.includes(target);
  const visibleOfficer = visibleGods.some(item => ['正官', '七杀'].includes(item.tenGod));
  const checks = [
    { condition: '正法日柱：丙午或丁巳', met: anchor },
    { condition: '冲神支数量与月令位置', met: anchor ? null : false,
      detail: anchor ? `四柱见${charger} ${chargerCount}处，月支${monthHasCharger ? '亦见' : '未见'}；古籍称“多”，本程序不设数量阈值。` : '未命中正法日柱。' },
    { condition: `不见目标支${target}填实`, met: anchor ? noTargetFill : null },
    { condition: `不见${bindingBranches.join('、')}羁绊`, met: anchor ? noBinding : null,
      detail: anchor ? `此处依丙午/丁巳分支检查${bindingBranches.join('、')}；不同书对辰、未及合神说法不一。` : null },
    { condition: '官杀是否明透及月令常格改路', met: anchor ? (!visibleOfficer && !monthHasCharger ? null : null) : null,
      detail: `当前月令本格为${basePattern?.name ?? '未定'}；官杀透干=${visibleOfficer ? '是' : '否'}。须先判月令常格，不以倒冲候选覆盖。` },
  ];
  const status = list => !anchor ? 'not_matched'
    : list.some(item => item.met === false) ? 'source_condition_failed' : 'candidate_only';
  const sanmingChecks = [...checks,
    { condition: '卷五正法仅丙午、丁巳；月令冲神及年/月并冲等条件', met: null,
      detail: '卷五正文末称正法仅丙午、丁巳；其间另引六日说，范围冲突保留待裁。' },
  ];
  const shenfengChecks = [...checks,
    { condition: '楠说分别以丙午冲子、丁巳冲亥；岁运也查，运重岁君轻', met: null },
    { condition: '“不论合”与引赋“冲官逢合”并存', met: null,
      detail: '保留篇内说法张力，不把逢合直接当成已救应。' },
  ];
  const views = [
    { id: 'sanming-vol-5-daochong', name: '《三命通会》卷五倒冲禄', source: DAO_CHONG_SOURCES.sanming5,
      status: status(sanmingChecks), checks: sanmingChecks,
      note: '正文正法、异引六日、月令冲神与羁绊条件须分层复核。' },
    { id: 'shenfeng-daochong', name: '《神峰通考》倒冲禄马', source: DAO_CHONG_SOURCES.shenfeng,
      status: status(shenfengChecks), checks: shenfengChecks,
      note: '丙午与丁巳分别取目标；辰/未羁绊及合神解释并列保留。' },
    { id: 'yuanhai-daochong', name: '《渊海子平》短诀', source: DAO_CHONG_SOURCES.yuanhai,
      status: anchor ? 'source_note_only' : 'not_matched',
      checks: [{ condition: '短句并列倒冲天禄、壬骑龙背、辰多冲戌官星', met: anchor ? null : false }],
      note: '短诀不足以确定倒冲的独立成立条件，不与壬骑龙背合并。' },
  ];
  return {
    id: 'dao-chong-lu', matrixRuleIds: ['SM8-DAOC-FEITIAN-01'],
    name: '倒冲禄马', status: anchor ? 'source_disagreement' : 'not_matched',
    structureMatched: anchor, formationStatus: anchor ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed', chargerCount, views,
    conclusion: anchor
      ? `命中${facts.dayStem}${dayBranch}日倒冲禄候选入口；“多”的数量门槛、月令路线、填实羁绊与篇内异说未裁，只列来源条件，不判成格或高低。`
      : '未命中丙午日或丁巳日倒冲禄正法入口。',
    scope: '来源分列的倒冲候选核对；不设“多”的自定阈值，不覆盖月令本格，不与飞天禄马或壬骑龙背合并。',
  };
}

function reviewFeiTianLuMa(pillars, facts, visibleGods, basePattern) {
  const route = {
    '庚子': { charger: '子', target: '午', bind: '丑', support: ['未', '寅', '戌'] },
    '壬子': { charger: '子', target: '午', bind: '丑', support: ['未', '寅', '戌'] },
    '辛亥': { charger: '亥', target: '巳', bind: '寅', support: ['申', '酉', '丑'] },
    '癸亥': { charger: '亥', target: '巳', bind: '寅', support: ['申', '酉', '丑'] },
  }[`${facts.dayStem ?? ''}${pillars?.day?.branch ?? ''}`] ?? null;
  const branches = Object.values(pillars ?? {}).map(pillar => pillar?.branch).filter(Boolean);
  const anchor = Boolean(route);
  const count = route ? branches.filter(branch => branch === route.charger).length : 0;
  const hasParallel = route && Object.entries(pillars ?? {}).some(([key, pillar]) =>
    key !== 'day' && pillar?.branch === route.charger);
  const winterMonth = ['亥', '子'].includes(pillars?.month?.branch);
  const noVisibleOfficerKilling = !visibleGods.some(item => ['正官', '七杀'].includes(item.tenGod));
  const noVisibleWealth = !visibleGods.some(item => ['正财', '偏财'].includes(item.tenGod));
  const noTargetFill = route ? !branches.includes(route.target) : null;
  const noBinding = route ? !branches.includes(route.bind) : null;
  const checkStatus = checks => !anchor ? 'not_matched'
    : checks.some(item => item.met === false) ? 'source_condition_failed' : 'candidate_only';
  const sanmingChecks = [
    { condition: '指定日柱为庚子、壬子、辛亥或癸亥', met: anchor },
    { condition: '冬令亥/子月', met: anchor ? winterMonth : null },
    { condition: '同日支另见于年/月/时以并冲', met: anchor ? hasParallel : null },
    { condition: '无官杀透干、无财透干', met: anchor ? noVisibleOfficerKilling && noVisibleWealth : null },
    { condition: `不见${route?.target ?? '目标'}填实`, met: anchor ? noTargetFill : null },
    { condition: `不见${route?.bind ?? '羁绊'}羁绊；另查合住禄马条件`, met: anchor ? noBinding : null,
      detail: anchor ? `冲神${route.charger}见${count}处；“多”的标准不量化，候选合支${route.support.join('、')}作为原文另列条件。` : null },
  ];
  const shenfengChecks = [
    { condition: '四日型及暗冲目标按日柱分流', met: anchor },
    { condition: `不见${route?.target ?? '目标'}填实`, met: anchor ? noTargetFill : null },
    { condition: `不见${route?.bind ?? '羁绊'}羁绊`, met: anchor ? noBinding : null },
    { condition: '无官星透露、冲神重复与寒暖中和另核', met: anchor ? !visibleGods.some(item => item.tenGod === '正官') : null,
      detail: anchor ? `当前月令本格${basePattern?.name ?? '未定'}；冲神见${count}处，神峰另论子/亥多及寒暖，不设数量阈值。` : null },
  ];
  const views = [
    { id: 'sanming-vol-5-feitian', name: '《三命通会》卷五飞天禄马', source: FEI_TIAN_SOURCES.sanming5,
      status: checkStatus(sanmingChecks), checks: sanmingChecks,
      note: '正文列四日、冬令与并冲条件，篇内歌诀又有缩限，保留异说。' },
    { id: 'shenfeng-feitian', name: '《神峰通考》正飞天禄马', source: FEI_TIAN_SOURCES.shenfeng,
      status: checkStatus(shenfengChecks), checks: shenfengChecks,
      note: '按日柱拆邀星；不把另列倒飞/倒冲路线并入。' },
    { id: 'yuanhai-feitian', name: '《渊海子平》短诀', source: FEI_TIAN_SOURCES.yuanhai,
      status: anchor ? 'source_note_only' : 'not_matched',
      checks: [{ condition: '短诀述及亥丑与飞天禄马，但不足以单独确立四日通则', met: anchor ? null : false }],
      note: '短诀范围较窄，不反向覆盖卷五四日法。' },
  ];
  const flyingZiDay = pillars?.day?.branch === '子' && ['庚', '壬'].includes(facts.dayStem);
  if (flyingZiDay) {
    const geng = facts.dayStem === '庚';
    const dayLabel = `${facts.dayStem}子`;
    const supportBranch = geng ? '未' : '戌';
    const adverse = (facts.relations ?? []).filter(row => ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type)
      && /[子申]/u.test(row.characters) && !(geng && ['子未', '未子'].includes(row.characters) && row.type === '六害'));
    const checks = [
      { condition: '子月两子并冲，申支有日干同干根', met: pillars?.month?.branch === '子' && count === 2
        && Object.entries(pillars ?? {}).some(([key, pillar]) => pillar?.branch === '申'
          && (facts.hidden?.[key] ?? []).some(row => row.stem === facts.dayStem)),
        detail: `原局${branches.join('、')}；两子并见、日干通申是项目取证范围。` },
      { condition: `唯一合支${supportBranch}可按卷五与虚午核合，且无丑绊或实午`,
        met: branches.filter(branch => route.support.includes(branch)).length === 1 && branches.includes(supportBranch)
          && noTargetFill && noBinding },
      { condition: '无显露财官杀及另起冲刑害破', met: noVisibleOfficerKilling && noVisibleWealth && adverse.length === 0,
        detail: adverse.map(row => `${row.columns}${row.type}${row.characters}`).join('、') || '未见明透财官杀之外的支位破项。' },
    ];
    const established = branches.length === 4 && checks.every(check => check.met === true);
    const source = { ...FEI_TIAN_SOURCES.sanming5, quote: '柱要有未或寅戌但得一字合午為妙' };
    const gengWu = geng && visibleGods.some(row => row.stem === '戊');
    views.push({ id: geng ? 'SM5-FEITIAN-GENGZI-WEI' : 'SM5-FEITIAN-RENZI-XU', name: `飞天禄马·${dayLabel}并子得${supportBranch}`,
      source, checks, established, status: established ? 'conditions_matched' : 'source_condition_failed',
      rank: established ? { status: 'source_assessment', level: null, source,
        label: gengWu ? '卷五另载「戊吞啗则减分数」，本条保留减分条件' : '卷五并冲且得一合支的条件成立，各篇层次另核' } : null,
      note: geng ? '未合所邀午是本条专例；保留子未害，戊印另按原文减分。金沉水泛的较宽判据尚待核。'
        : '戌为卷五列出的虚午合支之一；不将虚午计入四柱，不用戌中藏丁替代干上透财。' });
  }
  const flyingHaiDay = pillars?.day?.branch === '亥' && ['辛', '癸'].includes(facts.dayStem);
  if (flyingHaiDay) {
    const xin = facts.dayStem === '辛';
    const dayLabel = `${facts.dayStem}亥`;
    const yinSide = Object.entries(pillars ?? {}).filter(([, pillar]) => pillar?.branch === '亥').map(([key]) => key);
    const youSide = Object.entries(pillars ?? {}).filter(([, pillar]) => pillar?.branch === '酉').map(([key]) => key);
    const disturbed = (facts.relations ?? []).filter(row => ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type)
      && /[亥酉]/u.test(row.characters) && row.characters !== '亥亥');
    const checks = [
      { condition: `${dayLabel}日生亥月，其他柱同见亥以并冲`, met: pillars?.month?.branch === '亥' && hasParallel,
        evidence: yinSide, detail: `亥见${count}处。` },
      { condition: '三亥与一酉（项目核“亥多”及单一合支的范围）', met: count === 3 && youSide.length === 1,
        evidence: youSide, detail: `${xin ? '酉既为辛本气根，也' : '酉'}是卷五明列的单一合支。巳为所邀位置，原局并未出现巳。` },
      { condition: '透干无财官杀，所邀巳未填实，冲亥未被寅合绊',
        met: noVisibleWealth && noVisibleOfficerKilling && noTargetFill && noBinding },
      { condition: '亥、酉不受额外刑冲害破', met: disturbed.length === 0,
        detail: disturbed.map(row => `${row.columns}${row.type}${row.characters}`).join('、') || '保留重复亥的自刑事实，另外的破项单独核查。' },
    ];
    const established = branches.length === 4 && checks.every(check => check.met === true);
    const source = { ...FEI_TIAN_SOURCES.sanming5,
      quote: '辛亥日辛用丙火為官癸亥日癸用戊土為官俱要四柱亥字多衝出巳中丙戊……柱有申或酉丑但得一作合為妙' };
    views.push({ id: xin ? 'SM5-FEITIAN-XINHAI-YOU' : 'SM5-FEITIAN-GUIHAI-YOU', name: `飞天禄马·${dayLabel}三亥一酉`, source, checks, established,
      status: established ? 'conditions_matched' : 'source_condition_failed',
      rank: established ? { status: 'source_assessment', level: null, label: `按卷五${dayLabel}并冲和单一合支论层次，原条未给通用等级`, source } : null,
      note: `${dayLabel}所邀是虚巳中的${xin ? '丙火正官' : '戊土正官'}；原月令及岁运效应仍分别评议。` });
  }
  return {
    id: 'fei-tian-lu-ma', matrixRuleIds: ['SM8-DAOC-FEITIAN-01'], name: '飞天禄马',
    status: anchor ? 'source_disagreement' : 'not_matched',
    structureMatched: anchor, formationStatus: anchor ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed', chargerCount: count, views,
    conclusion: anchor
      ? views.some(view => view.established) ? `卷五${facts.dayStem}${pillars.day.branch}分支已按并冲、单合支及无填实羁绊判定；其他来源继续分列。`
        : `命中${facts.dayStem}${pillars.day.branch}日飞天禄马检索型；具体来源条件未确认，不判成格或高低。`
      : '未命中卷五所列庚子、壬子、辛亥、癸亥四日型。',
    scope: '飞天禄马按来源分列候选及成败；倒冲禄马、倒飞天、壬骑龙背和月令本格分别处理。',
  };
}

function reviewRenQiLongBei(pillars, facts, basePattern) {
  const branches = Object.values(pillars ?? {}).map(pillar => pillar?.branch).filter(Boolean);
  const chenCount = branches.filter(branch => branch === '辰').length;
  const yinCount = branches.filter(branch => branch === '寅').length;
  const dayBranch = pillars?.day?.branch;
  const dayChen = facts.dayStem === '壬' && dayBranch === '辰';
  const dayYinWithChen = facts.dayStem === '壬' && dayBranch === '寅' && chenCount > 0;
  const anchor = dayChen || dayYinWithChen;
  const gengZiRoute = dayChen && pillars.hour?.stem === '庚' && pillars.hour?.branch === '子';
  const renChenYinHourRoute = dayChen && pillars.hour?.stem === '壬' && pillars.hour?.branch === '寅';
  const renYinDayRoute = facts.dayStem === '壬' && dayBranch === '寅'
    && pillars.hour?.stem === '壬' && pillars.hour?.branch === '寅';
  const renYinRoute = renChenYinHourRoute || renYinDayRoute;
  const jiaChenRoute = facts.dayStem === '壬' && pillars.hour?.stem === '甲' && pillars.hour?.branch === '辰';
  const noXu = !branches.includes('戌');
  const sanming6 = [
    { condition: '壬辰日为主；另载壬日坐寅、辰多分支', met: dayChen || dayYinWithChen },
    { condition: '辰数、寅合戌及财官印暗邀作用分别核验', met: null,
      detail: `当前辰${chenCount}处、寅${yinCount}处；古籍“辰多/寅多”未给统一数量门槛，不设阈值。` },
    { condition: '不见戌填实，另核财官显露、巳午与岁运', met: anchor ? noXu : null },
    { condition: '申子辰全、魁罡及月令常格存在另路由', met: null,
      detail: `月令本格${basePattern?.name ?? '未定'}；不以壬骑龙背覆盖润下、杂气财官或其他月令格。` },
  ];
  const sanming9 = [
    { condition: '卷九各时柱原文子型分别匹配', met: gengZiRoute || renYinRoute || jiaChenRoute },
    { condition: '庚子时：月令、纯辰、庚壬透及辰戌丑未条件', met: gengZiRoute ? null : null,
      detail: gengZiRoute ? '命中壬辰日庚子时入口；月令财官与“纯辰透庚壬”等细分条件尚未形成完整路由。' : '未命中壬辰日庚子时子型。' },
    { condition: '壬寅时：壬辰日壬寅时与壬寅日壬寅时分别登记', met: renYinRoute,
      detail: renYinRoute ? `命中${dayBranch}日壬寅时入口；纯辰/纯寅、干头与月令细则尚未合并判格。` : '未命中卷九所列壬日壬寅时子型。' },
    { condition: '六壬日甲辰时：按日支、月令分列结果', met: jiaChenRoute,
      detail: jiaChenRoute ? `命中壬${dayBranch}日甲辰时入口；卷九对壬子、壬寅、壬辰、壬午日及各月令另列结果，须逐项核。` : '未命中六壬日甲辰时子型。' },
  ];
  const shenfeng = [
    { condition: '壬辰日、辰多冲戌及寅多合午的说法', met: dayChen },
    { condition: '“八字中无正格，方以此论”的适用门槛', met: null,
      detail: `月令本格为${basePattern?.name ?? '未定'}；“正格”在该段的范围及与月令本格的关系未裁，不据此自动撤销候选。` },
    { condition: '张楠同时质疑专以此格论祸福，并举壬辰例改按财格', met: dayChen ? null : null,
      detail: '《神峰通考》保留格名，同时明确提出不宜专以此论，并以命例改按财格解释；作为批判立场并列显示。' },
  ];
  const yuanhai = [
    { condition: '短诀列阳水叠辰、辰多荣、寅多富', met: anchor },
    { condition: '见戌无情', met: anchor ? noXu : null },
    { condition: '“多”未定义，短诀不足以判成格', met: null },
  ];
  const views = [
    { id: 'sanming-vol-6-renqi', name: '《三命通会》卷六专篇', source: REN_QI_SOURCES.sanming6,
      status: !anchor ? 'not_matched' : noXu ? 'candidate_only' : 'source_condition_failed', checks: sanming6,
      note: '辰冲戌、寅合财、壬坐寅分支、丑未喜忌及火局财多不清须分别保留。' },
    { id: 'sanming-vol-9-renqi', name: '《三命通会》卷九日时断', source: REN_QI_SOURCES.sanming9,
      status: gengZiRoute || renYinRoute || jiaChenRoute ? 'candidate_only' : 'not_matched', checks: sanming9,
      note: '庚子、壬寅、甲辰时各为子型；月令和透干条件不同，不共用同一准入表。' },
    { id: 'shenfeng-renqi', name: '《神峰通考》立格与辨格并列', source: REN_QI_SOURCES.shenfeng,
      status: dayChen ? 'source_disagreement' : 'not_matched', checks: shenfeng,
      note: '格言称辰多冲戌、寅多合财；张楠另以壬辰命例批评专凭此格名断贵。' },
    { id: 'yuanhai-renqi', name: '《渊海子平》歌诀', source: REN_QI_SOURCES.yuanhai,
      status: !anchor ? 'not_matched' : noXu ? 'candidate_only' : 'source_condition_failed', checks: yuanhai,
      note: '仅记录歌诀线索，不把辰、寅数量词换成程序阈值。' },
  ];
  if (renChenYinHourRoute) {
    const oppositeFill = branches.includes('戌');
    const hourConflicts = (facts.relations ?? []).filter(row => ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type)
      && row.columns?.split(' × ').includes('时柱'));
    const checks = [
      { condition: '壬辰日壬寅时，年、月及日为纯辰', met: chenCount === 3,
        detail: `辰见${chenCount}处；保留叠辰自刑，按卷九“纯辰”分支另审。` },
      { condition: '干头无丙丁戊己，且无实戌', met: noXu && !Object.values(pillars ?? {})
        .some(pillar => ['丙', '丁', '戊', '己'].includes(pillar?.stem)),
        detail: oppositeFill ? '原局出现实戌；不复作虚邀。' : '录文“戊巳”位于干头，本路将透己也列入排除，保留字形异说。' },
      { condition: '时寅无刑冲害破，未改入申子辰润下路线', met: hourConflicts.length === 0
        && !(['申', '子'].every(branch => branches.includes(branch))),
        detail: hourConflicts.map(row => `${row.columns}${row.type}${row.characters}`).join('、') },
    ];
    const source = { ...REN_QI_SOURCES.sanming9, locator: 'knowledge/classics/sources/sanming-09.txt:923',
      quote: '壬辰日壬寅時純辰壬騎龍背格干頭無丙丁戊巳運行比肩大貴' };
    const established = branches.length === 4 && checks.every(check => check.met === true);
    views.push({ id: 'SM9-RENQI-RENCHEN-RENYIN-CLEAR', name: '壬骑龙背·卷九纯辰壬寅时', source, checks, established,
      status: established ? 'conditions_matched' : 'source_condition_failed',
      rank: established ? { status: 'source_assessment', level: null, label: '原条的“大贵”系比肩运评语，原局高低未定', source } : null,
      note: '仅按卷九壬辰壬寅的纯辰分支；比肩运与原局成格分判。' });
  }
  return {
    id: 'ren-qi-long-bei', name: '壬骑龙背', status: anchor ? 'source_disagreement' : 'not_matched',
    structureMatched: anchor, formationStatus: anchor ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed', chenCount, yinCount,
    hourRoutes: { gengZiRoute, renChenYinHourRoute, renYinDayRoute, jiaChenRoute }, views,
    conclusion: anchor
      ? views.some(view => view.established) ? '卷九壬辰日壬寅时纯辰分支已按本条判成；其他来源继续分列。'
        : `命中壬${dayBranch}日及辰支相关候选入口；辰/寅“多”的门槛、时柱分型、月令改路和张楠辨格尚未裁定，不判成格或高低。`
      : '未命中壬辰日，亦未命中壬寅日见辰的旁支入口。',
    scope: '按《三命通会》卷六、卷九、《神峰通考》《渊海子平》分列候选；不与普通杂气辰月、润下格合并，不覆盖月令本格。',
  };
}

function reviewGongLuGongGui(pillars, facts, basePattern) {
  const day = pillars?.day ?? {};
  const hour = pillars?.hour ?? {};
  const matchedRoutes = GONG_ROUTES.filter(route => route.day[0] === day.stem
    && route.day[1] === day.branch && route.hour[0] === hour.stem && route.hour[1] === hour.branch);
  const branches = Object.values(pillars ?? {}).map(pillar => pillar?.branch).filter(Boolean);
  const routeReviews = matchedRoutes.map(route => ({
    id: route.id, type: route.type, target: route.target, sourceLocator: route.locator,
    targetFilled: branches.includes(route.target),
    checks: [
      { condition: `指定日时配对：${route.day.join('')}日${route.hour.join('')}时`, met: true },
      { condition: `所拱${route.target}位未被原局填实`, met: !branches.includes(route.target) },
      { condition: '月令通气、身气与禄贵旺度', met: null },
      { condition: '刑冲破害、空亡及羊刃七杀是否伤日时/拱位', met: null },
    ],
    formationStatus: 'undetermined', rankStatus: 'not_assessed',
  }));
  const anchor = matchedRoutes.length > 0;
  const sanmingChecks = [
    { condition: '卷六列举的指定日时同干配对', met: anchor },
    { condition: '目标禄/贵空位未填实', met: anchor ? routeReviews.every(route => !route.targetFilled) : null },
    { condition: '月令通气、身旺、拱位旺及行运条件', met: null,
      detail: '卷六提出月令通气、身旺及禄贵旺地；此处仅显示候选，不用未校准的旺衰权重判成。' },
    { condition: '刑冲破害、空亡、羊刃七杀不伤日时与拱位', met: null },
  ];
  const sanming8Matches = matchedRoutes.filter(route => [
    'sm6-gong-lu-dingsi-dingwei', 'sm6-gong-lu-wuchen-wuwu',
    'sm6-gong-gui-yiwei-yiyou', 'sm6-gong-gui-wushen-wuwu',
  ].includes(route.id));
  const views = [
    { id: 'sanming-vol-6-gong', name: '《三命通会》卷六拱禄拱贵专篇', source: GONG_SOURCES.sanming6,
      status: !anchor ? 'not_matched' : routeReviews.some(route => route.targetFilled) ? 'source_condition_failed' : 'candidate_only',
      checks: sanmingChecks, note: '卷六又分小/中/大方位拱法，并收不同解释；本实现只识别明列日时配对，不扩为一般缺支虚拱。' },
    { id: 'sanming-vol-8-gong', name: '《三命通会》卷八逐日时断', source: GONG_SOURCES.sanming8,
      status: sanming8Matches.length ? 'candidate_only' : 'not_matched',
      checks: sanming8Matches.length
        ? sanming8Matches.map(route => ({ condition: `${route.day.join('')}日${route.hour.join('')}时`, met: true, detail: `${route.type}，拱${route.target}；卷八另有年月、刑破与填实分支。` }))
        : [{ condition: '卷八已登记的指定日时拱型', met: anchor ? null : false, detail: '本盘配对未见于已登记的卷八子型；不反向否定卷六候选。' }],
      note: '卷八逐日断只补充其明确子型，不与卷六总条件拼成已定算法。' },
    { id: 'shenfeng-gong-critique', name: '《神峰通考》收录与批例并存', source: GONG_SOURCES.shenfeng,
      status: anchor ? 'source_disagreement' : 'not_matched',
      checks: [{ condition: '书中有拱禄拱贵口诀及条件解释', met: anchor ? true : null },
        { condition: '书中亦有拱禄套格被批为无验的命例', met: anchor ? null : null,
          detail: '正面口诀与张楠批例并存；不以单一正例消除其质疑。' }],
      note: '按来源分别展示，不将神峰整体处理成单一肯定或否定立场。' },
    { id: 'yuanhai-gong', name: '《渊海子平》短诀', source: GONG_SOURCES.yuanhai,
      status: anchor ? 'source_note_only' : 'not_matched',
      checks: [{ condition: '短诀提示拱禄拱贵怕填实/刑冲', met: anchor ? null : false }],
      note: '短诀不独立提供完整准入、月令和成格规则。' },
    { id: 'ziping-rejects-gong', name: '《子平真诠·论外格用舍》排除立场', source: GONG_SOURCES.ziping,
      status: anchor ? 'rejected_by_source' : 'not_matched',
      checks: [{ condition: '将拱禄、拱贵列入月令有用时不可另取外格的论述', met: anchor ? null : false,
        detail: '这是沈氏电子录文的流派立场；展示该说，不作为其他书规则的注释或事实型破格。' }],
      note: '沈氏外格排除立场与三命通会等书收录拱格并列，不多数表决。' },
  ];
  return {
    id: 'gong-lu-gong-gui', name: '拱禄／拱贵（指定日时候选）',
    status: anchor ? 'source_disagreement' : 'not_matched', structureMatched: anchor,
    formationStatus: anchor ? 'undetermined' : 'not_assessed', rankStatus: 'not_assessed',
    routes: routeReviews, views,
    conclusion: anchor
      ? `命中${matchedRoutes.map(route => `${route.type}拱${route.target}`).join('、')}指定日时配对；拱位、月令通气、身气、刑冲空亡条件未全部裁定，且沈氏有排除立场，不判成格或高低。`
      : '未命中卷六已登记的拱禄拱贵指定日时配对；未覆盖的一般夹拱法仍不作否定。',
    scope: `月令本格${basePattern?.name ?? '未定'}独立保留；只识别十种卷六明列配对及已登记卷八子型，不覆盖月令取格、不判格成败救应或高低。`,
    method: 'source_review_only',
  };
}

function reviewSixYiShuGui(pillars, facts, visibleGods) {
  const anchor = facts.dayStem === '乙' && pillars?.hour?.stem === '丙' && pillars?.hour?.branch === '子';
  const dayBranch = pillars?.day?.branch ?? null;
  const branches = Object.values(pillars ?? {}).map(pillar => pillar?.branch).filter(Boolean);
  const visibleStems = visibleGods.map(item => item.stem);
  const noVisibleGengXin = !visibleStems.some(stem => ['庚', '辛'].includes(stem));
  const noWuChou = !['午', '丑'].some(branch => branches.includes(branch));
  const woodWangMonth = ['寅', '卯'].includes(pillars?.month?.branch);
  const wuClashesHour = (facts.relations ?? []).filter(row => row.type === '六冲'
    && row.characters?.includes('午') && row.columns?.split(' × ').includes('时柱'));
  const wuClashColumn = wuClashesHour.length === 1
    ? wuClashesHour[0].columns.split(' × ').find(column => column !== '时柱') : null;
  const weiHoldsSameWu = wuClashColumn && (facts.relations ?? []).find(row => row.type === '六合'
    && ['午未', '未午'].includes(row.characters) && row.columns?.split(' × ').includes(wuClashColumn));
  const wuWeiRescue = anchor && Boolean(weiHoldsSameWu) && branchCount(pillars, '午') === 1
    && branchCount(pillars, '未') === 1 && branchCount(pillars, '子') === 1 && pillars?.month?.branch === '寅'
    && noVisibleGengXin && !branches.some(branch => ['丑', '卯', '申', '酉'].includes(branch));
  const sanming6Checks = [
    { condition: '乙日丙子时', met: anchor },
    { condition: '不见午冲子、丑绊子', met: anchor ? noWuChou : null },
    { condition: '庚辛申酉显露的破格/改路条件逐项核验', met: anchor
      ? noVisibleGengXin && !branches.some(branch => ['申', '酉'].includes(branch)) : null,
      detail: '原文对庚辛、申酉的作用分列，但已有正格/月令财官印时可能改路，不能一概判全局败。' },
    { condition: '木旺、月令财官印及夏秋改路', met: null,
      detail: `当前月支${pillars?.month?.branch ?? '未提供'}；月令分路须按卷六原文分别判断，不能由一条特格入口覆盖。` },
  ];
  const sanming8Checks = [
    { condition: '乙日丙子时', met: anchor },
    { condition: '不见庚辛、丑绊、午冲', met: anchor ? noVisibleGengXin && noWuChou : null },
    { condition: '通月气/救助', met: null },
  ];
  const shenfengChecks = [
    { condition: '楠说限定乙亥或乙未日丙子时', met: anchor ? ['亥', '未'].includes(dayBranch) : null },
    { condition: '楠说忌见庚辛', met: anchor ? noVisibleGengXin : null },
    { condition: '已有正格时先取正格', met: null,
      detail: '须由月令本格独立判断；不因鼠贵构造先覆盖正格。' },
  ];
  const shortChecks = [
    { condition: '乙日丙子时短诀结构', met: anchor },
    { condition: '短句不足以核定异名、月令及破格条件', met: null },
  ];
  const status = checks => !anchor ? 'not_matched'
    : checks.some(item => item.met === false) ? 'source_condition_failed' : 'candidate_only';
  const views = [
    { id: 'sanming-vol-6', name: '《三命通会》卷六暗邀庚官口径', source: SIX_YI_SOURCES.sanming6,
      status: status(sanming6Checks), checks: sanming6Checks,
      note: '以子遥巳、巳合申、申中庚官解释；卷六明列月令改路，不能只按时柱定格。' },
    { id: 'sanming-vol-8', name: '《三命通会》卷八丙邀辛化杀口径', source: SIX_YI_SOURCES.sanming8,
      status: status(sanming8Checks), checks: sanming8Checks,
      note: '卷八的丙邀辛、化杀为权链不与卷六庚官暗邀链合并。' },
    { id: 'shenfeng-nan-yue', name: '《神峰通考》楠说窄取口径', source: SIX_YI_SOURCES.shenfeng,
      status: status(shenfengChecks), checks: shenfengChecks,
      note: '该书总论另有批判鼠贵的意见，专篇楠说、旧注与歌诀也有范围差异；本结果只记录楠说条件。' },
    { id: 'sanming-vol-12-note', name: '《三命通会》卷十二注文', source: SIX_YI_SOURCES.sanming12,
      status: anchor ? 'candidate_only' : 'not_matched', checks: shortChecks,
      note: '注文只给喜食印、忌官杀冲刑等摘要，不能补成卷六/卷八完整算法。' },
    { id: 'yuanhai-short', name: '《渊海子平》短诀', source: SIX_YI_SOURCES.yuanhai,
      status: anchor ? 'candidate_only' : 'not_matched', checks: shortChecks,
      note: '“六乙鼠贵”与“乙巳鼠贵”是否同名异法尚待校，不以名称相近合并。' },
    { id: 'ditian-ren-critique', name: '《滴天髓阐微》任氏批判口径', source: SIX_YI_SOURCES.ditian,
      status: anchor ? 'disputed_rejection' : 'not_applicable',
      checks: [{ condition: '任氏以“鼠者耗也，何以为贵”否定鼠贵格名', met: anchor }],
      note: '批判口径单独呈现，不覆盖支持派的文本条件。' },
  ];
  if (anchor && wuClashesHour.length > 0) {
    views.push({ id: 'SM6-SHUGUI-WUWEI', name: '《三命通会》卷六鼠贵午未合缓冲',
      source: { ...SIX_YI_SOURCES.sanming6, quote: '如合䑕貴柱有未合午畧有損壞富而虛名' },
      status: 'candidate_only',
      checks: [
        { condition: '午冲鼠贵时子', met: true, detail: wuClashesHour.map(row => row.columns).join('、') },
        { condition: '未六合冲子的同一午支，且不另见明确竞争破项', met: wuWeiRescue ? true : null,
          evidence: [wuClashesHour[0], weiHoldsSameWu].filter(Boolean),
          detail: wuWeiRescue ? `${weiHoldsSameWu.columns}合${wuClashColumn}午；保留午冲时子与子未害，按该条只记录缓冲。`
            : '须唯一本柱午和未同合、寅月木旺，并排除多子多午、庚辛申酉或丑卯。' },
      ], note: wuWeiRescue ? '该条只说略有损坏并另列层次附评；局部已核实，整格取舍及原局高低仍待判。'
        : '有冲而救因未确证，保持卷六与其余来源各判。',
    });
  }
  return {
    id: 'six-yi-shu-gui', matrixRuleIds: ['SM8-YISHU-01'], name: '六乙鼠贵',
    status: anchor ? 'source_disagreement' : 'not_matched',
    structureMatched: anchor, formationStatus: anchor ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed', views,
    monthContext: { monthBranch: pillars?.month?.branch ?? null, woodWangMonth,
      note: '月令财官印、夏秋月路由与通月气尚未统一算法化，按各书分别审读。' },
    conclusion: anchor
      ? '命中乙日丙子时的六乙鼠贵候选结构；卷六、卷八解释链不同，《神峰通考》有窄取与书内批判，任氏注否定此格。只列各家口径，不判成格或高低。'
      : '未命中乙日丙子时主结构；不据此排除“乙巳鼠贵”等短诀可能另有所指。',
    scope: '仅并列检索已归档的六种文本口径；不合并暗邀机制、不改月令本格、不作成格与高低结论。',
  };
}

function reviewSixYinChaoyang(pillars, facts, visibleGods, allGods) {
  const dayHourStructure = facts.dayStem === '辛'
    && pillars?.hour?.stem === '戊' && pillars?.hour?.branch === '子';
  const branches = Object.values(pillars ?? {}).map(pillar => pillar?.branch).filter(Boolean);
  const visible = visibleGods.map(item => item.stem);
  const noOfficerKillingAnywhere = !allGods.has('正官') && !allGods.has('七杀');
  const noBingDingWu = !visible.some(stem => ['丙', '丁'].includes(stem))
    && !branches.includes('午');
  const noShenfengBreakers = !['未', '卯', '巳', '午'].some(branch => branches.includes(branch));
  const noYuanhaiWuWei = !['午', '未'].some(branch => branches.includes(branch));
  const monthBranch = pillars?.month?.branch ?? null;
  const sourceStatus = checks => !dayHourStructure ? 'not_matched'
    : checks.some(item => item.met === false) ? 'source_condition_failed' : 'candidate_only';

  const sanming6Checks = [
    { condition: '辛日戊子时', met: dayHourStructure },
    { condition: '不见午冲子', met: dayHourStructure ? !branches.includes('午') : null },
    { condition: '不见丑绊子', met: dayHourStructure ? !branches.includes('丑') : null },
    { condition: '不见丙巳填实', met: dayHourStructure
      ? !visible.includes('丙') && !branches.includes('巳') : null },
    { condition: '月令分流原文另列，尚未合并为统一准入条件', met: null,
      detail: '申、辰、亥、卯、未、酉月列可取；四季月作印绶论；丙午、丙寅、丙戌月另作财官论。文本内部范围交叠，保留原说。' },
  ];
  const sanming9Checks = [
    { condition: '辛日戊子时', met: dayHourStructure },
    { condition: '四柱不见丙丁午', met: dayHourStructure ? noBingDingWu : null },
    { condition: '月气/身旺与否需另按卷九原文逐月核定', met: null },
  ];
  const shenfengChecks = [
    { condition: '六辛日戊子时', met: dayHourStructure },
    { condition: '四柱无官杀（透干与藏干）', met: dayHourStructure ? noOfficerKillingAnywhere : null },
    { condition: '不见未、卯、巳、午等该篇所列破项', met: dayHourStructure ? noShenfengBreakers : null },
  ];
  const yuanhaiChecks = [
    { condition: '六辛日戊子时', met: dayHourStructure },
    { condition: '歌诀称嫌午未', met: dayHourStructure ? noYuanhaiWuWei : null },
  ];
  const views = [
    {
      id: 'sanming-vol-6-main', name: '《三命通会》卷六主解释',
      source: SIX_YIN_SOURCES.sanming6,
      status: sourceStatus(sanming6Checks),
      checks: sanming6Checks,
      note: '卷六另说子宜一位、忌午冲/丑绊/丙巳填实；与《神峰通考》对丑字的解释相冲突。这里只登记，不据此定格。',
    },
    {
      id: 'sanming-vol-9', name: '《三命通会》卷九短断',
      source: SIX_YIN_SOURCES.sanming9,
      status: sourceStatus(sanming9Checks),
      checks: sanming9Checks,
      note: '卷九以戊为印、癸为食解释，不能与卷六戊合癸、邀丙官机制合并。',
    },
    {
      id: 'shenfeng-nan-yue', name: '《神峰通考》楠曰',
      source: SIX_YIN_SOURCES.shenfeng,
      status: sourceStatus(shenfengChecks),
      checks: shenfengChecks,
      note: '该篇认为辛未、辛卯有各自破项，并反对丑字必绊子；此说与卷六不同。',
    },
    {
      id: 'yuanhai-short', name: '《渊海子平》摘句',
      source: SIX_YIN_SOURCES.yuanhai,
      status: sourceStatus(yuanhaiChecks),
      checks: yuanhaiChecks,
      note: `另有“季月只作印看”摘句；${monthBranch ?? '月支未提供'}月令口径仍待核底本，故不据短句裁成败。`,
    },
    {
      id: 'ditian-ren-critique', name: '《滴天髓阐微》任氏批判口径',
      source: SIX_YIN_SOURCES.ditian,
      status: dayHourStructure ? 'disputed_rejection' : 'not_applicable',
      checks: [{ condition: '任氏将六辛日逢子时朝阳列为谬格，主张回到月令与生克制化', met: dayHourStructure }],
      note: '这是明确的批判立场，不是支持派格内条件；独立呈现，不覆盖其他文本口径。',
    },
  ];
  return {
    id: 'six-yin-chaoyang',
    name: '六阴朝阳',
    status: dayHourStructure ? 'source_disagreement' : 'not_matched',
    structureMatched: dayHourStructure,
    formationStatus: dayHourStructure ? 'undetermined' : 'not_assessed',
    rankStatus: 'not_assessed',
    views,
    conclusion: dayHourStructure
      ? '命中辛日戊子时的六阴朝阳候选结构；各书对破项、月令、机制及是否承认此格有异说，任氏注明确批判。保留各家并列意见，不判成格或高低。'
      : '未命中辛日戊子时这一常见主结构；不据此排除各书另载的辛日坐亥/亥月得子时等异说。',
    scope: '仅并列核对已归档的五种来源口径；不把异说合成统一算法，不替代月令本格、成败与高低判断。',
  };
}

function stemGods(facts) {
  return facts.visible.map(item => ({
    stem: item.stem,
    tenGod: item.tenGod ?? tenGod(facts.dayStem, item.stem),
    position: item.key,
  }));
}

function branchCount(pillars, branch) {
  return Object.values(pillars ?? {}).filter(pillar => pillar?.branch === branch).length;
}

function makeCandidate(id, name, matched, checked, quote, limit, ruleId = null) {
  return {
    id, name,
    status: matched ? 'candidate_only' : 'not_matched',
    matched,
    checked,
    source: { ...SOURCE, quote, ...(ruleId ? { ruleId } : {}) },
    limit,
  };
}

function reviewSanmingNamedPatterns(pillars, facts, basePattern) {
  const sourceExcerpts = {
    'SM6-RIGUI': '若别成格不論日貴湏分晝夜日生要癸卯丁亥夜生要癸巳丁酉',
    'SM6-KUIGANG-DAY-PROSE': '庚戌庚辰二日無官星若魁罡重叠有情主富高於名但見財則不成局',
    'SM6-KUIGANG-DAY-VERSE': '庚戌庚辰怕官顯戊戌壬辰畏財連',
    'SM6-JINSHEN-JIA-CHEN-FIRE': '此格六甲日為主見此三時作金神論甲子甲辰二日為最月令通舍氣成火局方可取用',
    'SM8-QUQIAN-JIAZI-YIHAI-01': '甲子日乙亥時成趨乾格貴',
    'SM8-QUQIAN-JIAZI-YIHAI-SHEN': '如生申月煞旺合刃權貴',
    'SM8-QUQIAN-JIAZI-YIHAI-YOU': '酉月正官柱稍得土助大貴',
    'SM8-QUQIAN-JIAZI-YIHAI-EARTH': '辰己丑未戌月俱吉',
    'SM6-FUDE-GUI-METAL-CLEAR': '癸巳癸酉癸丑三日是用金神為印見己酉丑金局能生癸水喜秋冬',
    'SM6-FUDE-JI-METAL-WEALTH': '巳酉丑金局皆傷其官亦名盗氣何以為吉殊不知金能生水財',
    'SM6-FUDE-XIN-METAL-CLEAR': '辛巳辛酉辛丑三日柱全金局為妙若見午戌火旺有破反生災咎',
    'SM6-FUDE-YI-METAL-SEAL': '乙巳乙酉乙丑三日是乙用金為煞喜印綬喜制伏不宜生六月逄未以墓上帶旺金能尅木不宜生八月再露其煞',
    'SM6-FUDE-YI-FOOD-CONTROLS-KILLING': '乙用金為煞喜印綬喜制伏',
    'SM6-FUDE-DING-METAL-OFFICER': '丁用壬為官喜金旺生水亦不喜生八月以八月火死功名蹭蹬又不喜生十一月以十一月癸水為煞',
    'SM6-FUDE-XIN-BING-OFFICER': '若通丙火旺為正氣官星',
    'SM6-TIANYUAN-YISI-CAIGUANYIN': '乙巳日坐長生之金為官戊禄為財柱喜再見庚戊引透要壬癸印生助忌辛金七煞',
    'SM8-DAOCHONG-DINGSI-01': '丁巳日乙巳時再生巳月倒衝亥壬為官無水填實破格',
    'SM8-LONGYINHUXIAO-01': '甲寅日戊辰時龍吟虎嘯格貴',
    'SM8-HUANLU-DINGSI-BINGWU-01': '丁巳日丙午時丁禄午丙禄巳互換禄格柱無寅亥子字',
    'SM8-GONGLU-DINGSI-DINGWEI-01': '丁巳日丁未時拱禄格貴年有子字則午為闕門得拱大貴忌空亡填實',
    'SM8-GONGLU-DINGSI-DINGWEI-CLEAR': '丁巳日丁未時拱禄格貴年有子字則午為闕門得拱大貴忌空亡填實',
    'SM8-GONGGUI-YIWEI-YIYOU-CLEAR': '乙未日乙酉時拱貴格無刑破者貴有申填實則非',
    'SM8-GONGLU-WUCHEN-WUWU-CLEAR': '戊辰日戊午時拱禄格年月無寅巳甲乙字貴',
    'SM8-GUILU-HULU-WUWU-DINGSI-01': '戊午日丁巳時柱無甲乙卯寅日禄歸時格又戊禄居時丁禄居日為互換禄高貴行傷食印運吉有甲乙寅卯未字作官印取用亦貴',
    'SM8-HELU-WUZI-GENGSHEN-01': '戊子日庚申時若生亥子月亦是合禄貴',
    'SM8-HELU-WUCHEN-GENGSHEN-01': '戊辰日庚申時専食合禄純寅年月二寅不怕一',
    'SM8-HELU-WUCHEN-GENGSHEN-DUAL-YIN': '戊辰日庚申時専食合禄純寅年月二寅不怕一　衝亦貴',
    'SM8-HELU-WUWU-GENGSHEN-01': '戊午日庚申時未酉丑年月柱無丙甲卯寅入合禄格行西北運貴',
    'SM8-HELU-WUSHEN-GENGSHEN-01': '戊申日庚申時身禄同窠富貴兩全子辰未酉年月行西運入合禄格',
    'SM8-HELU-WUXU-GENGSHEN-01': '戊戌日庚申時灾瘧内子月亦合禄格',
    'SM8-BEILUZHUMA-JIAWU-JIAXU-01': '甲午日甲戌時春生貴人扶持夏背禄逐馬冬印綬吉',
    'SM8-BEILUZHUMA-JIAXU-JIAXU-01': '甲戌日甲戌時背禄逐馬平常秋生官煞有氣貴',
    'SM8-RENSHOU-YIHAI-YIYOU-01': '乙亥日乙酉時春生仁壽格貴',
    'SM8-ZIWU-SHUANGBAO-BINGWU-01': '純子為子午雙包貴格',
    'SM8-GONG-BINGXU-BINGSHEN-01': '丙戌日丙申時柱無壬癸亥子酉字填實作拱格論貴',
    'SM8-YIMU-YIWEI-01': '六乙日墓局　　　身旺用財官四柱無傷尅',
    'SM8-FUJING-BINGJIAWU-01': '六丙日生時甲午　格入伏晶要見土樂逢戊巳最為祥',
    'SM8-RUMAHUA-DINGYOU-JIACHEN-01': '年午月支合局入馬化格尤貴',
    'SM8-XUETANG-YUGUI-DING-YOU-01': '六丁日生時己酉　學堂遇貴格誠稀',
  };
  const day = `${pillars?.day?.stem ?? ''}${pillars?.day?.branch ?? ''}`;
  const hour = `${pillars?.hour?.stem ?? ''}${pillars?.hour?.branch ?? ''}`;
  const branches = Object.values(pillars ?? {}).map(item => item?.branch).filter(Boolean);
  const visible = stemGods(facts);
  const monthOfficer = (facts.hidden?.month ?? []).filter(star =>
    ['正官', '七杀'].includes(star.tenGod));
  const hourDamage = (facts.relations ?? []).filter(relation =>
    ['六冲', '相刑', '三刑', '六害', '相害', '相破', '天克地冲'].includes(relation.type)
      && String(relation.columns ?? '').includes('时柱'));
  const source = (name, locator, id) => ({ book: '三命通会',
    chapter: locator.startsWith('卷八') ? '卷八逐日时断' : `卷六〈${name}〉`,
    locator: locator.startsWith('卷八')
      ? `knowledge/classics/sources/sanming-08.txt:${locator.slice(2)}`
      : `knowledge/classics/sources/sanming-06.txt:${locator}`,
    textLayer: '电子录文，正文与引诀待分层', quote: sourceExcerpts[id] ?? null });
  const item = (id, name, locator, anchor, checks, unresolved, sourceRankLabel = null) => {
    const reference = source(name, locator, id);
    const established = sourceRankLabel !== null && branches.length === 4 && anchor
      && checks.every(check => check.met === true);
    return ({
    id, name, structureMatched: anchor,
    status: !anchor ? 'not_matched' : checks.some(check => check.met === false)
      ? 'source_condition_failed' : established ? 'conditions_matched' : 'candidate_only',
    formationStatus: !anchor ? 'not_assessed' : established ? 'formed' : 'undetermined',
    rankStatus: established ? 'source_assessment' : 'not_assessed',
    satisfiedConditions: anchor ? checks.filter(check => check.met === true) : [],
    failedConditions: anchor ? checks.filter(check => check.met === false) : [],
    unresolvedConditions: anchor ? [
      ...checks.filter(check => check.met === null).map(check => check.condition), ...unresolved,
    ] : [],
    views: [{ id, name: `《三命通会》${locator.startsWith('卷八') ? '卷八' : '卷六'}${name}`,
      source: reference, established,
      rank: established ? { status: 'source_assessment', level: null, label: sourceRankLabel,
        source: reference, nature: 'source_route_specific' } : null,
      status: !anchor ? 'not_matched' : checks.some(check => check.met === false)
        ? 'source_condition_failed' : established ? 'conditions_matched' : 'candidate_only', checks,
      note: `月令本格${basePattern?.name ?? '未定'}保留；${unresolved.join('；')}` }],
    conclusion: anchor
      ? established ? `${name}符合本条成格条件；层次只记录本条原文评语，月令本格仍分列。`
        : `${name}命中来源指定的日时入口；已核条件与未决条件分列，不覆盖月令本格，也不据格名判成败高低。`
      : `未命中《三命通会》${locator.startsWith('卷八') ? '卷八' : '卷六'}${name}指定入口。`,
    scope: '仅按卷六明列入口及可核破项登记候选；不同卷次或作者异说分开。',
    });
  };
  const luHour = { 甲: '寅', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 壬: '亥', 癸: '子' };
  const luAnchor = Boolean(luHour[facts.dayStem]) && luHour[facts.dayStem] === pillars?.hour?.branch;
  const dayGui = ['丁酉', '丁亥', '癸巳', '癸卯'].includes(day);
  const requiredDayGuiPeriod = ['癸卯', '丁亥'].includes(day) ? '昼' : '夜';
  const hourBranch = pillars?.hour?.branch;
  const dayGuiPeriod = ['巳', '午', '未'].includes(hourBranch) ? '昼'
    : ['亥', '子', '丑'].includes(hourBranch) ? '夜' : null;
  const dayGuiDamage = (facts.relations ?? []).filter(row =>
    ['六冲', '相刑', '三刑', '自刑', '六害', '相害', '相破'].includes(row.type)
      && String(row.columns ?? '').includes('日柱'));
  const dayGuiVoid = dayGui ? voidBranches(pillars.day.stem, pillars.day.branch) ?? [] : [];
  const yearVoid = dayGui ? voidBranches(pillars.year?.stem, pillars.year?.branch) ?? [] : [];
  const natalPositions = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
  const dayGuiVoidHits = Object.keys(natalPositions).filter(key => key !== 'day' && dayGuiVoid.includes(pillars[key]?.branch));
  const dayGuiYearVoid = yearVoid.includes(pillars.day?.branch);
  const branchDisturbance = (facts.relations ?? []).filter(row =>
    ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type));
  const branchDamaged = key => branchDisturbance.some(row => row.columns?.split(' × ').includes(natalPositions[key]));
  const dayGuiMutualVoid = dayGuiYearVoid && dayGuiVoidHits.includes('year');
  const emptyPositions = new Set([...dayGuiVoidHits, ...(dayGuiYearVoid ? ['day'] : [])]);
  const dayGuiHelpers = dayGui ? visible.filter(star =>
    ['正印', '偏印', '食神', '正财', '偏财'].includes(star.tenGod)) : [];
  const voidRescue = [...emptyPositions].map(key => {
    const label = natalPositions[key];
    const pairs = (facts.relations ?? []).filter(row => row.type === '六合'
      && row.columns?.split(' × ').includes(label));
    const partner = pairs.length === 1 && Object.keys(natalPositions).find(candidate => candidate !== key
      && pairs[0].columns.split(' × ').includes(natalPositions[candidate]));
    const supportsDayGui = key === 'day' || (facts.hidden?.[key] ?? []).some(row =>
      dayGuiHelpers.some(star => star.stem === row.stem));
    const verified = Boolean(supportsDayGui && !dayGuiMutualVoid && partner && !emptyPositions.has(partner)
      && !branchDamaged(key) && !branchDamaged(partner));
    const reason = dayGuiMutualVoid ? '年日互换空亡' : !partner ? '没有唯一六合对象'
      : emptyPositions.has(partner) ? '合方同空' : branchDamaged(key) || branchDamaged(partner) ? '合位或合方受刑冲害破'
        : '此柱未定位到日贵坐支或透出助神的同干根';
    return { key, label: `${label}${pillars[key].branch}`, verified,
      detail: verified ? `${label}${pillars[key].branch}与${natalPositions[partner]}${pillars[partner].branch}六合，合方不空，两支无刑冲害破。`
        : `${label}${pillars[key].branch}：${reason}，空亡保留。` };
  });
  const rescuedVoidPositions = new Set(voidRescue.filter(row => row.verified).map(row => row.key));
  const dayGuiAssistance = [];
  if (dayGui) {
    const helpers = dayGuiHelpers
      .map(star => ({ ...star, cleanRoots: Object.entries(facts.hidden ?? {}).filter(([key, rows]) =>
        rows.some(row => row.stem === star.stem) && (!emptyPositions.has(key) || rescuedVoidPositions.has(key))
        && !branchDamaged(key))
        .map(([key]) => natalPositions[key]),
      combined: (facts.relations ?? []).some(row => row.type === '天干五合'
        && row.columns?.split(' × ').includes(natalPositions[star.position])),
      }));
    const available = helpers.filter(star => star.cleanRoots.length > 0 && !star.combined);
    const describe = star => `${natalPositions[star.position]}${star.stem}（${star.tenGod}），根在${star.cleanRoots.join('、')}`;
    for (const seal of available.filter(star => ['正印', '偏印'].includes(star.tenGod))) {
      dayGuiAssistance.push({ kind: 'seal_support', detail: `${describe(seal)}，印生${facts.dayStem}日干。` });
    }
    for (const food of available.filter(star => star.tenGod === '食神')) {
      for (const wealth of available.filter(star => ['正财', '偏财'].includes(star.tenGod))) {
        const positions = Object.keys(natalPositions);
        if (Math.abs(positions.indexOf(food.position) - positions.indexOf(wealth.position)) === 1
          && GENERATES[STEM_ELEMENT[food.stem]] === STEM_ELEMENT[wealth.stem]) {
          dayGuiAssistance.push({ kind: 'food_generates_wealth', detail: `${describe(food)}；${describe(wealth)}，相邻食神生财。` });
        }
      }
    }
  }
  const dayDeNames = ['甲寅', '丙辰', '戊辰', '庚辰', '壬戌'];
  const kuiNames = ['庚辰', '壬辰', '戊戌', '庚戌'];
  const dayDe = dayDeNames.includes(day);
  const kui = kuiNames.includes(day);
  const positions = Object.entries(pillars ?? {}).map(([column, pillar]) => ({
    column, pillar: `${pillar?.stem ?? ''}${pillar?.branch ?? ''}`,
  }));
  const dayDeRepeated = positions.filter(entry => dayDeNames.includes(entry.pillar));
  const matchingDayDe = dayDeRepeated.filter(entry => entry.pillar === day);
  const dayDeVoid = voidBranches(pillars.day?.stem, pillars.day?.branch) ?? [];
  const dayDeDamage = (facts.relations ?? []).filter(row => ['六冲', '相刑', '三刑', '六害', '相害', '相破'].includes(row.type)
    && String(row.characters ?? '').includes(pillars.day?.branch ?? '?'));
  const kuiRepeated = positions.filter(entry => kuiNames.includes(entry.pillar));
  const kuiWealth = visible.filter(star => ['正财', '偏财'].includes(star.tenGod));
  const kuiOfficer = visible.filter(star => star.tenGod === '正官');
  const gengKui = ['庚辰', '庚戌'].includes(day);
  const proseObstacles = gengKui ? kuiWealth : day === '壬辰' ? [...kuiWealth, ...kuiOfficer] : kuiOfficer;
  const verseObstacles = gengKui ? kuiOfficer : kuiWealth;
  const describeKuiStars = stars => stars.map(row => `${natalPositions[row.position]}${row.stem}（${row.tenGod}）`).join('、');
  const hiddenKuiStars = kui ? Object.entries(facts.hidden ?? {}).flatMap(([key, rows]) => rows
    .filter(row => ['正财', '偏财', '正官'].includes(row.tenGod)).map(row => ({
      column: key, stem: row.stem, tenGod: row.tenGod, level: row.level,
      monthMain: key === 'month' && row === rows[0], disturbed: branchDamaged(key),
      exposedAt: visible.filter(star => star.stem === row.stem).map(star => natalPositions[star.position]),
    }))) : [];
  const kuiHiddenCheck = {
    condition: '魁罡藏财官的本气、月令与引出情况',
    met: hiddenKuiStars.length ? null : true,
    evidence: hiddenKuiStars,
    detail: hiddenKuiStars.map(row => `${natalPositions[row.column]}藏${row.stem}${row.tenGod}（${row.level}${row.monthMain ? '、月令主气' : ''}）${row.disturbed ? '，支受刑冲害破' : ''}，${row.exposedAt.length ? `同干透于${row.exposedAt.join('、')}` : '未透'}`).join('；')
      || '未见藏财或藏正官。',
  };
  const jiaQian = facts.dayStem === '甲' && pillars?.hour?.branch === '亥';
  const jiaQianNarrow = day === '甲子' && hour === '乙亥';
  const qianMonth = pillars?.month?.branch;
  const qianVisible = jiaQianNarrow ? stemGods(facts) : [];
  const qianColumn = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
  const namedBranchDamaged = key => (facts.relations ?? []).some(row => ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type)
    && row.columns?.split(' × ').includes(qianColumn[key]));
  const qianEarthSupport = qianVisible.filter(star => ['戊', '己'].includes(star.stem)).flatMap(star =>
    Object.entries(facts.hidden ?? {}).filter(([key, roots]) => !namedBranchDamaged(key) && roots.some(root => root.stem === star.stem))
      .map(([key]) => `${qianColumn[star.position]}透${star.stem}，${qianColumn[key]}${pillars[key]?.branch}有同干根`));
  const qianBladeEvidence = jiaQianNarrow && qianMonth === '申' ? {
    book: '三命通会', chapter: '卷五〈官煞去留〉', locator: 'knowledge/classics/sources/sanming-05.txt:97',
    quote: '再得乙木羊刃與庚相合',
  } : null;
  const dingSiDaoChong = day === '丁巳' && hour === '乙巳';
  const dingSiWaterFill = Object.values(pillars ?? {}).some(pillar =>
    ['壬', '癸'].includes(pillar?.stem) || ['亥', '子'].includes(pillar?.branch));
  const dingSiBingWu = day === '丁巳' && hour === '丙午';
  const dingSiDingWei = day === '丁巳' && hour === '丁未';
  const yiWeiYiYou = day === '乙未' && hour === '乙酉';
  const wuChenWuWu = day === '戊辰' && hour === '戊午';
  const gongDayHourDamage = (facts.relations ?? []).filter(row =>
    ['六冲', '相刑', '三刑', '相破'].includes(row.type)
      && row.columns?.split(' × ').some(column => ['日柱', '时柱'].includes(column)));
  const dingGongVoid = dingSiDingWei ? [...new Set([
    ...dayDeVoid, ...(voidBranches(pillars.year?.stem, pillars.year?.branch) ?? []),
  ])] : [];
  const dingGongDamage = dingSiDingWei ? branchDisturbance.filter(row =>
    row.columns?.split(' × ').some(column => ['日柱', '时柱'].includes(column))) : [];
  const wuWuDingSi = day === '戊午' && hour === '丁巳';
  const wuZiGengShen = day === '戊子' && hour === '庚申';
  const wuGengShen = facts.dayStem === '戊' && hour === '庚申';
  const wuChenGengShen = day === '戊辰' && hour === '庚申';
  const dualYinClashes = hourDamage.filter(row => row.type === '六冲' && row.characters === '寅申');
  const dualYinColumns = new Set(dualYinClashes.flatMap(row => row.columns.split(' × ')));
  const dualYinAffectsSameShen = dualYinClashes.length === 2 && dualYinColumns.has('年柱') && dualYinColumns.has('月柱');
  const bingControlsHourGeng = (facts.relations ?? []).filter(row => row.type === '天干相克'
    && row.label === '丙克庚' && row.columns?.split(' × ').includes('时柱'));
  const bingXuBingShenBlocked = Object.values(pillars ?? {}).some(pillar =>
    ['壬', '癸'].includes(pillar?.stem) || ['亥', '子', '酉'].includes(pillar?.branch));
  const dingSiExchangeBlocked = ['寅', '亥', '子'].some(branch => branches.includes(branch));
  const wuWuOfficerRoute = Object.values(pillars ?? {}).some(pillar =>
    ['甲', '乙'].includes(pillar?.stem) || ['寅', '卯', '未'].includes(pillar?.branch));
  const mutualLuDamage = (facts.relations ?? []).filter(row =>
    (['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type)
      && row.columns?.split(' × ').some(column => ['日柱', '时柱'].includes(column)))
    || (row.type === '天干相克' && ['壬克丁', '癸克丁'].includes(row.label)
      && row.columns?.split(' × ').includes('时柱')));
  const jinShen = facts.dayStem === '甲' && ['癸酉', '己巳', '乙丑'].includes(hour);
  const jiaChenJinFire = day === '甲辰' && hour === '己巳';
  const jinFireFang = ['巳', '午', '未'].every(branch => branches.includes(branch));
  const jinFireDamage = branchDisturbance.filter(row => /[巳午未]/u.test(row.characters));
  const jiJinShen = facts.dayStem === '己' && ['癸酉', '己巳', '乙丑'].includes(hour);
  const natalFireBureau = (facts.combinations ?? []).filter(group =>
    group.complete && group.element === '火');
  const fuDeDayStem = ['乙', '丁', '己', '癸', '辛'].includes(facts.dayStem)
    && ['巳', '酉', '丑'].includes(pillars?.day?.branch);
  const fuDeMetalBureau = (facts.combinations ?? []).find(group =>
    group.complete && group.element === '金' && group.branches?.includes('巳')) ?? null;
  const fuDeMonthCautions = {
    乙: '乙日遇未月或酉月另有煞旺、制化取舍，不据月支单项断破。',
    丁: '丁日酉月、子月的官杀与日主强弱须分辨，不据月支单项断破。',
    己: '己日金泄土，原文称火来伤金；火制是否可取须按土金强弱分辨。',
    癸: '癸日巳月或火财伤金须查印星是否实受损。',
    辛: '辛日午戌火势影响金局，官星得位与金局受损另判。',
  };
  const tianYuanAnLu = ['庚寅', '乙巳', '丙申', '己亥'].includes(day);
  const yiSiWaterActors = day === '乙巳' ? facts.visible.filter(star => ['month', 'hour'].includes(star.key)
    && ['壬', '癸'].includes(star.stem)).map(star => ({ key: star.key, stem: star.stem,
    roots: Object.entries(facts.hidden ?? {}).filter(([key, roots]) => !namedBranchDamaged(key)
      && roots.some(root => root.stem === star.stem)).map(([key]) => ({ key, branch: pillars[key]?.branch })),
  })).filter(star => star.roots.length) : [];
  const tianYuanBranches = {
    庚寅: '庚寅日另核丁官是否显露、丙煞是否得壬癸制；寅中火气不能代替丁官透干。',
    乙巳: '乙巳日另核庚官、戊财与壬癸印的透藏及辛杀干扰。',
    丙申: '丙申日另核庚辛财、癸官、甲乙印及戊己伤官的具体作用。',
    己亥: '己亥日亥藏甲官，另核金伤官是否损官。',
  };
  const tianYuanRequired = {
    庚寅: { condition: '庚寅日须核年月时是否透丁正官',
      met: visible.some(row => row.stem === '丁'),
      detail: `丁透${visible.filter(row => row.stem === '丁').map(row => row.position).join('、') || '未见'}；卷六称“年月时中不见丁则无官”。` },
    乙巳: { condition: '乙巳日坐支有庚官之根',
      met: (facts.hidden?.day ?? []).some(row => row.stem === '庚'),
      detail: `巳中藏干：${(facts.hidden?.day ?? []).map(row => `${row.stem}${row.tenGod}`).join('、') || '缺失'}。` },
    丙申: { condition: '丙申日坐支有庚财',
      met: (facts.hidden?.day ?? []).some(row => row.stem === '庚'),
      detail: `申中藏干：${(facts.hidden?.day ?? []).map(row => `${row.stem}${row.tenGod}`).join('、') || '缺失'}；癸官、甲乙印另核透藏。` },
    己亥: { condition: '己亥日坐支有甲官',
      met: (facts.hidden?.day ?? []).some(row => row.stem === '甲'),
      detail: `亥中藏干：${(facts.hidden?.day ?? []).map(row => `${row.stem}${row.tenGod}`).join('、') || '缺失'}；金伤官是否损官另核。` },
  };
  const allHidden = Object.entries(facts.hidden ?? {}).flatMap(([column, rows]) =>
    rows.map(row => ({ ...row, column })));
  const sanQiGod = (names, label) => {
    const exposed = visible.filter(row => names.includes(row.tenGod));
    const concealed = allHidden.filter(row => names.includes(row.tenGod));
    return { condition: label, met: exposed.length + concealed.length > 0,
      detail: `透干：${exposed.map(row => `${row.position}${row.stem}${row.tenGod}`).join('、') || '无'}；藏干：${concealed.map(row => `${row.column}支${row.stem}${row.tenGod}`).join('、') || '无'}。` };
  };
  const sanQiWealth = sanQiGod(['正财', '偏财'], '见财星');
  const sanQiOfficer = sanQiGod(['正官'], '见正官');
  const sanQiSeal = sanQiGod(['正印', '偏印'], '见印星');
  const sanQiFood = sanQiGod(['食神'], '见食神');
  const visibleEarth = visible.filter(star => ['戊', '己'].includes(star.stem));
  const hiddenEarth = allHidden.filter(star => ['戊', '己'].includes(star.stem));
  const jiJinShenRoute = item('SM6-JINSHEN-JI', '己日金神', '59-60', jiJinShen, [
    { condition: '己日见癸酉、己巳或乙丑时', met: jiJinShen },
    { condition: '己日金神的火制与金水取舍须按身势分别核', met: null,
      detail: '《神峰通考》楠曰将己日金神作时上假伤官：身旺宜泄，身衰金重又可取火；不可照搬甲日金神偏宜火制。' },
  ], ['《三命通会》电子录文“六巳日”与《神峰通考》“乙日金神”有字形疑点；两书另句均明写“己日金神”',
    '身势、金气与火金制化作用未核，不判成格或岁运吉凶']);
  jiJinShenRoute.views.push({
    id: 'SF-JINSHEN-JI', name: '《神峰通考》己日金神／时上假伤官',
    source: { book: '神峰通考', chapter: '〈金神格〉楠曰',
      locator: 'knowledge/classics/sources/shenfeng.txt:1291-1296', textLayer: '张楠说' },
    status: jiJinShen ? 'candidate_only' : 'not_matched',
    checks: [{ condition: '己日与三金神时之一', met: jiJinShen }],
    note: '己日按金泄土、身势与火制分别核，不与甲日偏官式金神合并。',
  });
  return [
    item('SM6-JINSHEN-JIA-CHEN-FIRE', '金神·甲辰己巳火方', '59-60', jiaChenJinFire, [
      { condition: '甲辰日己巳时，午月巳午未三会齐', met: pillars?.month?.branch === '午' && jinFireFang },
      { condition: '时支巳确藏庚，月令火本气并透火', met: (facts.hidden?.hour ?? []).some(row => row.stem === '庚')
        && ['丙', '丁'].includes(facts.hidden?.month?.[0]?.stem) && visible.some(row => ['丙', '丁'].includes(row.stem)),
        detail: '本路核完整火方对所坐巳中庚金的制向。' },
      { condition: '火方不受刑冲害破，且无透水、明透庚辛另立用神', met: jinFireDamage.length === 0
        && !visible.some(row => ['壬', '癸', '庚', '辛'].includes(row.stem)),
        detail: jinFireDamage.map(row => `${row.columns}${row.type}${row.characters}`).join('、') || '未见火方支受扰。' },
    ], ['只判卷六午月火方的一支；甲己固定日时共见不能单凭一合断化，张楠火制过度、己日及癸酉转官另核。'],
    '卷六以甲辰见金神时并得火局为可取；高低仍按专条范围记录'),
    item('SM6-RILU', '日禄归时', '43-44', luAnchor, [
      { condition: '本日干禄支落在时支', met: luAnchor, detail: `日干${facts.dayStem}、时支${pillars?.hour?.branch}` },
      { condition: '若月有官星或天干透财官，改按财官本格',
        met: monthOfficer.length === 0
          && !visible.some(star => ['正财', '偏财', '正官'].includes(star.tenGod)),
        detail: `月支藏官杀：${monthOfficer.map(star => `${star.stem}${star.tenGod}`).join('、') || '无'}；透财官：${visible.filter(star => ['正财', '偏财', '正官'].includes(star.tenGod)).map(star => `${star.stem}${star.tenGod}`).join('、') || '无'}。卷六明列月令财官与透财官分流。` },
      { condition: '时禄不受原局刑冲破害', met: hourDamage.length === 0,
        detail: hourDamage.length
          ? hourDamage.map(relation => `${relation.type}${relation.characters ?? ''}（${relation.columns}）`).join('；')
          : '原局关系中未见作用于时柱的刑冲破害；岁运另判。' },
    ], ['身旺、印生、七种子型、空亡死绝与岁运引动须逐型判']),
    item('SM6-RIGUI', '日贵', '61-62', dayGui, [
      { condition: '日柱属丁酉、丁亥、癸巳、癸卯四日', met: dayGui },
      { condition: '癸卯、丁亥取昼生，癸巳、丁酉取夜生',
        met: dayGuiPeriod === null ? null : dayGuiPeriod === requiredDayGuiPeriod,
        detail: `本日柱取${requiredDayGuiPeriod}生；${hourBranch ?? '时支缺失'}${dayGuiPeriod ? `属项目可凭时支划定的${dayGuiPeriod}段` : '无法单凭时支定昼夜'}。` },
      { condition: '日贵所坐日支未见刑冲破害', met: dayGuiDamage.length === 0,
        detail: dayGuiDamage.map(row => `${row.columns}${row.type}${row.characters}`).join('、') || '未见定位到日柱的刑冲破害。' },
      { condition: '日贵空亡位置', met: emptyPositions.size ? null : true,
        detail: `日旬空${dayGuiVoid.join('、') || '未定'}，他柱落空：${dayGuiVoidHits.map(key => `${natalPositions[key]}${pillars[key].branch}`).join('、') || '无'}；年旬空及日坐：${dayGuiYearVoid ? '见' : '未见'}。` },
      ...(voidRescue.length ? [{ condition: '日贵空亡同柱六合局部化解', met: voidRescue.every(row => row.verified) ? true : null,
        detail: voidRescue.map(row => row.detail).join('；'),
        evidence: voidRescue,
        source: { book: '三命通会', chapter: '卷三〈论空亡〉', locator: 'knowledge/classics/sources/sanming-03.txt:192',
          quote: '若祿馬財官福聚之氣全怕空亡散之有空亡却喜見合合則不能空矣' } }] : []),
      { condition: '卷六财食印助格', met: dayGuiAssistance.length ? true : null,
        detail: dayGuiAssistance.map(row => row.detail).join('；') || '未确认明透且有可用同干根的印生身或相邻食神生财。' },
      { condition: '原局另成格取用优先', met: null, detail: '按完整解盘链的月令路线成败结果复核。' },
    ], ['卷六日贵忌空与卷三福聚喜合分列；局部化解限日贵坐支或透出助神的同干根，须唯一六合、合方不空且双方无损。暗藏助力及整格层次另论。']),
    item('SM6-RIDE', '日德', '63-64', dayDe, [
      { condition: '日柱属甲寅、丙辰、戊辰、庚辰、壬戌五日', met: dayDe },
      { condition: '日德重叠二三位', met: dayDeRepeated.length >= 2,
        detail: `四柱日德柱共${dayDeRepeated.length}位：${dayDeRepeated.map(entry => `${entry.column}柱${entry.pillar}`).join('、') || '无'}；仅一位仍以月令财官印食取用。` },
    ], ['二三位以上是否须同一种日德、四位时如何取舍仍待核', '正文末另列存疑日柱，不扩入正条']),
    item('SM6-RIDE-CLEAR', '日德·同柱重逢', '64', dayDe && matchingDayDe.length >= 2, [
      { condition: '日德同一种柱重复二或三位', met: [2, 3].includes(matchingDayDe.length),
        detail: matchingDayDe.map(entry => entry.column).join('、') },
      { condition: '未见财官杀透干与另柱魁罡加临',
        met: !visible.some(star => ['正财', '偏财', '正官', '七杀'].includes(star.tenGod))
          && !positions.some(entry => entry.column !== 'day' && entry.pillar !== day && kuiNames.includes(entry.pillar)) },
      { condition: '重逢日德支无刑冲破害，四支无日旬空亡',
        met: dayDeDamage.length === 0 && !branches.some(branch => dayDeVoid.includes(branch)),
        detail: `${dayDeDamage.map(row => `${row.columns}${row.type}${row.characters}`).join('、')}；日旬空${dayDeVoid.join('、')}` },
    ], ['同种重逢是项目充分条件；伏藏财官和不同种日德相叠另判。'], '原文按日德重逢论，未给通用高低刻度'),
    item('SM6-KUIGANG', '魁罡', '65-66', kui, [
      { condition: '日柱属庚辰、壬辰、戊戌、庚戌四日', met: kui },
      { condition: '魁罡重叠，不以日柱独逢即断格', met: kuiRepeated.length >= 2,
        detail: `四柱魁罡柱共${kuiRepeated.length}位：${kuiRepeated.map(entry => `${entry.column}柱${entry.pillar}`).join('、') || '无'}。` },
      { condition: '月令有财官印食得位则改从月令取用', met: null,
        detail: `月令本格${basePattern?.name ?? '未定'}，是否得位及财官印食作用需专判。` },
      kuiHiddenCheck,
    ], ['重叠与刑冲各有条件；庚辰兼见日德，不合并格名']),
    item('SM6-KUIGANG-DAY-PROSE', '魁罡·卷六又曰分日', '66', kui && kuiRepeated.length >= 2, [
      { condition: '魁罡柱重叠，已进入分日审查', met: kuiRepeated.length >= 2 },
      { condition: '又曰分日所忌的财官未透', met: proseObstacles.length === 0,
        detail: `${day}：${gengKui ? '查透财' : day === '壬辰' ? '查透财与正官' : '查透正官'}；${describeKuiStars(proseObstacles) || '未见'}。` },
      kuiHiddenCheck,
    ], ['此路先查明透；戊戌无财不贵、寒暖身势、庚日冲库时的行运转机及藏神效力另判。']),
    item('SM6-KUIGANG-DAY-VERSE', '魁罡·卷六同篇诗诀', '66', kui && kuiRepeated.length >= 2, [
      { condition: '魁罡柱重叠，已进入分日审查', met: kuiRepeated.length >= 2 },
      { condition: '诗诀分日所忌的财官未透', met: verseObstacles.length === 0,
        detail: `${day}：${gengKui ? '查透正官' : '查透财'}；${describeKuiStars(verseObstacles) || '未见'}。` },
      kuiHiddenCheck,
    ], ['正官与七杀、财透与财藏的适用边界另列；本诗的庚日怕官与又曰怕财并行，不互相替代。']),
    item('SM6-LIUJIA-QIAN', '六甲趋乾', '51-52', jiaQian, [
      { condition: '甲日亥时', met: jiaQian },
      { condition: '不见寅填实', met: !branches.includes('寅') },
      { condition: '不见巳冲亥', met: !branches.includes('巳') },
      { condition: '卯合亥是否妨邀寅禄', met: branches.includes('卯') ? false : true },
    ], ['卷六同段赋、诗对财的喜忌相反，须并列论；不按一条吉凶词定格']),
    item('SM8-QUQIAN-JIAZI-YIHAI-01', '六甲趋乾·甲子乙亥特例', '卷八266-270', jiaQianNarrow, [
      { condition: '甲子日乙亥时', met: jiaQianNarrow },
      { condition: '年月非纯卯，且取子月作为本条确认范围',
        met: pillars?.year?.branch === '卯' && pillars?.month?.branch === '卯' ? false
          : pillars?.month?.branch === '子' ? true : null,
        detail: `月令本格${basePattern?.name ?? '未定'}。申月杀、酉月官、土月杂气按卷八另列，其他月份留候选。` },
      { condition: '原局时亥未受六冲、刑害破（项目清局取法）',
        met: !(facts.relations ?? []).some(row => ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type)
          && row.columns?.split(' × ').includes('时柱')) },
    ], ['卷八甲子乙亥条独立保留；卷六六甲日亥时的暗邀与财忌分说另列。'],
      '卷八甲子乙亥成趋乾条附评「貴」，原局统一层次另核'),
    item('SM8-QUQIAN-JIAZI-YIHAI-SHEN', '六甲趋乾·申月杀刃', '卷八269', jiaQianNarrow && qianMonth === '申', [
      { condition: '申月本气庚七杀，同干另透', met: facts.hidden?.month?.[0]?.stem === '庚'
        && qianVisible.some(star => star.stem === '庚') },
      { condition: '年支见甲日之刃卯', met: pillars?.year?.branch === '卯' },
      { condition: '乙刃透干与月庚的合向，须核隔位及刃根', met: null, source: qianBladeEvidence,
        detail: pillars?.month?.stem === '庚' && pillars?.year?.branch === '卯'
          ? `时乙通年卯，月庚在申得本气；月庚到时乙隔日甲。${namedBranchDamaged('year') ? '年卯另受扰。' : ''}卷五给乙庚合向，卷八该盘式的隔位效力仍待核。`
          : '缺透月庚或年卯，尚不能建立有根时乙与同一庚杀的作用链。' },
    ], ['同书卷五明列甲日乙刃可与庚杀合，但主讲官杀去留；卷八时乙隔日甲，整格与层次只候核。']),
    item('SM8-QUQIAN-JIAZI-YIHAI-YOU', '六甲趋乾·酉月官得土助', '卷八269', jiaQianNarrow && qianMonth === '酉', [
      { condition: '酉月本气辛为甲日正官', met: facts.hidden?.month?.[0]?.stem === '辛' },
      { condition: '透土有未受刑冲害破的同干根（项目助官证据）', met: qianEarthSupport.length > 0,
        detail: qianEarthSupport.join('、') || '未见符合条件的透土同干根。' },
      { condition: '月支受扰后另有辛根保留', met: Object.entries(facts.hidden ?? {}).some(([key, roots]) =>
        key !== 'month' && !namedBranchDamaged(key) && roots.some(root => root.stem === '辛')),
        detail: `甲子日逢酉月记录子酉破；月支${namedBranchDamaged('month') ? '受扰' : '未检出受扰'}，另查辛根。` },
      { condition: '“稍得土助”及财官整体取用', met: null, detail: '只核土根与官根，不从根位直接推官格层次。' },
    ], ['酉月列官星分路；不把子酉破直接当成官尽去。']),
    item('SM8-QUQIAN-JIAZI-YIHAI-EARTH', '六甲趋乾·库月附评', '卷八269',
      jiaQianNarrow && ['辰', '戌', '丑', '未'].includes(qianMonth), [
        { condition: '实际月支为辰、戌、丑或未', met: true, detail: `月支${qianMonth}；录文另夹“己”字，按原字保留。` },
        { condition: '库内可取的财官印及格局成败', met: null,
          detail: (facts.hidden?.month ?? []).map(row => `${row.stem}${row.tenGod}`).join('、') },
      ], ['保留库月附句，未以吉字判断成格或高低。']),
    item('SM8-DAOCHONG-DINGSI-01', '倒冲禄·丁巳乙巳特例', '卷八921-940', dingSiDaoChong, [
      { condition: '丁巳日乙巳时', met: dingSiDaoChong },
      { condition: '生巳月', met: pillars?.month?.branch === '巳',
        detail: `月支${pillars?.month?.branch ?? '未定'}；卷八本特例明列巳月。` },
      { condition: '原局无壬癸亥子填实', met: !dingSiWaterFill,
        detail: dingSiWaterFill ? '原局见壬癸干或亥子支，须核水填实。' : '原局未见壬癸干、亥子支。' },
    ], ['卷五要求多巳有力冲亥中壬并合住禄马，其“时不论此格”与卷八特例分别保留',
      '本结论只覆盖卷八所述原局。辰申羁绊及岁运填实另判'], '原文列入四五品贵的例式'),
    item('SM8-HUANLU-DINGSI-BINGWU-01', '互换禄·丁巳丙午', '卷八947', dingSiBingWu, [
      { condition: '丁巳日丙午时，丁禄在午、丙禄在巳', met: dingSiBingWu },
      { condition: '四柱不见寅亥子字', met: !dingSiExchangeBlocked,
        detail: `四支${branches.join('、')}；${dingSiExchangeBlocked ? '见寅亥子之一' : '未见寅亥子'}。` },
    ], [], '卷八此条评为文章贵显'),
    item('SM8-GONGLU-DINGSI-DINGWEI-01', '拱禄·丁巳丁未', '卷八969', dingSiDingWei, [
      { condition: '丁巳日丁未时，巳未虚拱午', met: dingSiDingWei },
      { condition: '年支见子字的卷八分支', met: pillars?.year?.branch === '子' ? true : null,
        detail: `年支${pillars?.year?.branch ?? '未定'}；未见子仍保留拱禄入口，不套用年子分支。` },
      { condition: '原局午位未被填实', met: !branches.includes('午') },
      { condition: '空亡与刑冲是否伤所拱', met: null },
    ], ['年子分支与一般拱禄分开；财官印并见另按月令取用，不凭虚拱断贵']),
    item('SM8-GONGLU-DINGSI-DINGWEI-CLEAR', '拱禄·丁巳丁未无填实', '卷八969',
      dingSiDingWei && pillars?.year?.branch !== '子', [
        { condition: '丁巳日丁未时，巳午未虚拱午位', met: dingSiDingWei },
        { condition: '所拱午位未被四支填实', met: !branches.includes('午') },
        { condition: '年旬和日旬均不空巳、未与所拱午位（项目清局范围）',
          met: !dingGongVoid.some(branch => ['巳', '午', '未'].includes(branch)), detail: `年、日旬空合查${dingGongVoid.join('、')}` },
        { condition: '日时巳未不见刑冲害破', met: dingGongDamage.length === 0,
          detail: dingGongDamage.map(row => `${row.columns}${row.type}${row.characters}`).join('、') },
      ], ['年子另称“午为阙门”，与年子落日旬空的关系未裁；本条只判一般无填实分支。'], '卷八一般条作拱禄贵评'),
    item('SM8-GONGGUI-YIWEI-YIYOU-CLEAR', '拱贵·乙未乙酉无刑破', '卷八495', yiWeiYiYou, [
      { condition: '乙未日乙酉时，未酉中虚拱申', met: yiWeiYiYou },
      { condition: '原局无申填实', met: !branches.includes('申'), detail: `四支${branches.join('、')}` },
      { condition: '组成虚拱的日时两支无刑、破或冲', met: gongDayHourDamage.length === 0,
        detail: gongDayHourDamage.map(row => `${row.columns}${row.type}${row.characters}`).join('、')
          || '日时两支未见刑破；六冲作为项目排除项另核。' },
    ], ['本条只论卷八的无刑破分支；亥卯月行西运与“一云旺中有刑”保留为独立口径。'],
    '卷八本条称「无刑破者贵」'),
    item('SM8-GONGLU-WUCHEN-WUWU-CLEAR', '拱禄·戊辰戊午', '卷八1215', wuChenWuWu, [
      { condition: '戊辰日戊午时，辰午虚拱巳', met: wuChenWuWu },
      { condition: '年月支无寅巳、干无甲乙', met: [pillars.year, pillars.month].every(pillar =>
        pillar && !['寅', '巳'].includes(pillar.branch) && !['甲', '乙'].includes(pillar.stem)),
        detail: `年月为${positions.filter(row => ['year', 'month'].includes(row.column)).map(row => row.pillar).join('、')}。` },
      { condition: '日时支无刑冲破，取卷八主句与“一云刑凶”无争的范围',
        met: gongDayHourDamage.length === 0, detail: gongDayHourDamage.map(row => `${row.columns}${row.type}${row.characters}`).join('、') },
    ], ['卯申、酉丑亥及南运附评另列；有刑时保留附注，不据主句直接用贵评。'], '卷八对年月无寅巳甲乙分支作贵评'),
    item('SM8-GUILU-HULU-WUWU-DINGSI-01', '日禄归时兼互换禄·戊午丁巳', '卷八1197', wuWuDingSi, [
      { condition: '戊午日丁巳时，戊禄在巳、丁禄在午', met: wuWuDingSi },
      { condition: '柱无甲乙寅卯及未字，保留归禄一路', met: !wuWuOfficerRoute,
        detail: wuWuOfficerRoute ? '原局见甲乙寅卯未之一；卷八改按官印取用，不重复计两格成立。' : '原局未见官印改路字项。' },
      { condition: '日时两禄位无刑冲害破、时丁未受透水所克（项目窄路）', met: mutualLuDamage.length === 0,
        detail: mutualLuDamage.map(row => `${row.columns}${row.label ?? row.type}${row.characters ?? ''}`).join('、') || '两禄位未见独立破因。' },
    ], ['卷八先列“柱无甲乙卯寅”，后列“有甲乙寅卯未字”；不含“未”是两句均适用的保守范围',
      '归禄与互换禄在本条为同一日时关系；食伤印运附评与原局分列'], '卷八本条对合取互换禄的清路作高贵评语'),
    item('SM8-HELU-WUZI-GENGSHEN-01', '合禄·戊子庚申', '卷八1248-1249', wuZiGengShen, [
      { condition: '戊子日庚申时', met: wuZiGengShen },
      { condition: '生亥月或子月，进入卷八“亦是合禄贵”分支',
        met: ['亥', '子'].includes(pillars?.month?.branch),
        detail: `月支${pillars?.month?.branch ?? '未定'}；其他月份不据此条判合禄，但保留庚申时食神事实。` },
      { condition: '庚食神不被丙火夺食', met: !visible.some(star => star.stem === '丙'),
        detail: `透丙：${visible.filter(star => star.stem === '丙').map(star => star.position).join('、') || '无'}；卷八庚申时总论另须核寅巳刑冲。` },
      { condition: '时支申未见寅巳冲刑', met: !branches.some(branch => ['寅', '巳'].includes(branch)) },
      { condition: '不涉透甲转三奇等别例', met: visible.some(star => star.stem === '甲') ? null : true },
    ], ['有甲者卷八总论另有三奇或官杀取法，须并列核对'], '原文此例列合禄贵'),
    ...[
      { id: 'SM8-HELU-WUCHEN-GENGSHEN-01', name: '戊辰日庚申时', day: '戊辰',
        locator: '卷八1252', checks: [
          { condition: '年月纯寅', met: pillars?.year?.branch === '寅' && pillars?.month?.branch === '寅',
            detail: `年支${pillars?.year?.branch ?? '未定'}、月支${pillars?.month?.branch ?? '未定'}；原文另称二寅不怕一冲。` },
        ], unresolved: ['二寅一冲的实际作用与专食合禄链未核'] },
      { id: 'SM8-HELU-WUWU-GENGSHEN-01', name: '戊午日庚申时', day: '戊午',
        locator: '卷八1254', checks: [
          { condition: '以年月两支均在未酉丑内核本条充分条件', met: ['未', '酉', '丑'].includes(pillars?.year?.branch)
            && ['未', '酉', '丑'].includes(pillars?.month?.branch) ? true : null,
            detail: `年支${pillars?.year?.branch ?? '未定'}、月支${pillars?.month?.branch ?? '未定'}；只取两柱均符合的保守分支。` },
          { condition: '原局不见丙甲卯寅', met: !Object.values(pillars ?? {}).some(pillar =>
            ['丙', '甲'].includes(pillar?.stem) || ['卯', '寅'].includes(pillar?.branch)) },
        ], unresolved: ['原文又列“有甲丙”分路，不并入本合禄条件；纯阳句读有疑'],
        sourceRankLabel: '本条入合禄；“行西北运贵”为岁运条件，原局不定高低' },
      { id: 'SM8-HELU-WUSHEN-GENGSHEN-01', name: '戊申日庚申时', day: '戊申',
        locator: '卷八1256', checks: [
          { condition: '年月在子辰未酉范围，进入西运行合禄分支',
            met: ['子', '辰', '未', '酉'].includes(pillars?.year?.branch)
              && ['子', '辰', '未', '酉'].includes(pillars?.month?.branch) ? true : null,
            detail: `年支${pillars?.year?.branch ?? '未定'}、月支${pillars?.month?.branch ?? '未定'}；“年月”逐柱范围待辨；西运属于岁运触发，原局不预断。` },
        ], unresolved: ['丑戌、辰戌及亥巳年月各有别断，不合并为一条合禄成格'] },
      { id: 'SM8-HELU-WUXU-GENGSHEN-01', name: '戊戌日庚申时', day: '戊戌',
        locator: '卷八1260', checks: [
          { condition: '子月亦合禄', met: pillars?.month?.branch === '子',
            detail: `月支${pillars?.month?.branch ?? '未定'}；卯辰年月另属其他断语。` },
          { condition: '时申不受寅巳冲刑；透丙、透甲另有别论',
            met: branches.some(branch => ['寅', '巳'].includes(branch)) ? false
              : visible.some(star => ['丙', '甲'].includes(star.stem)) ? null : true },
        ], unresolved: ['子月合禄与卯辰年月分支分列'], sourceRankLabel: '原文子月分支作合禄，并列文贵评语' },
    ].map(route => item(route.id, `合禄·${route.name}`, route.locator,
      wuGengShen && day === route.day,
      [{ condition: `${route.name}指定日时`, met: wuGengShen && day === route.day }, ...route.checks],
      route.sourceRankLabel ? route.unresolved : [...route.unresolved, '庚申时总论仍须核丙夺食、寅巳刑冲和实际食神作用'],
      route.sourceRankLabel)),
    item('SM8-HELU-WUCHEN-GENGSHEN-DUAL-YIN', '合禄·戊辰庚申二寅', '卷八1252',
      wuChenGengShen && pillars?.year?.branch === '寅' && pillars?.month?.branch === '寅', [
        { condition: '戊辰日庚申时，年月两寅冲同一时申，各柱位清楚', met: dualYinAffectsSameShen,
          detail: dualYinClashes.map(row => `${row.columns}${row.type}${row.characters}`).join('、') },
        { condition: '作用于时申的刑冲限于同一组寅申柱对，无另支破害',
          met: hourDamage.every(row => ['相刑', '六冲'].includes(row.type) && row.characters === '寅申'),
          detail: '卷八逐日特例允许二寅对同一申；同对的六冲、相刑仍保留。' },
        { condition: '透丙不克到时干庚', met: bingControlsHourGeng.length === 0,
          detail: bingControlsHourGeng.map(row => `${row.columns}${row.label}`).join('、') || '未见明透丙火夺时庚。' },
      ], ['仅对卷八二寅一申原例成立；普通庚申总条的无寅巳要求与岁运再来之冲仍各判。'],
      '卷八二寅一申分支有贵评'),
    item('SM8-BEILUZHUMA-JIAWU-JIAXU-01', '背禄逐马·甲午甲戌', '卷八252',
      day === '甲午' && hour === '甲戌', [
        { condition: '甲午日甲戌时', met: day === '甲午' && hour === '甲戌' },
        { condition: '夏生进入背禄逐马一支', met: ['巳', '午', '未'].includes(pillars?.month?.branch),
          detail: `月支${pillars?.month?.branch ?? '未定'}；春生与冬生原文另断，不能同称背禄逐马。` },
      ], ['背禄逐马为本条夏生分支名，不按格名直接推现实吉凶']),
    item('SM8-BEILUZHUMA-JIAXU-JIAXU-01', '背禄逐马·甲戌甲戌', '卷八259',
      day === '甲戌' && hour === '甲戌', [
        { condition: '甲戌日甲戌时', met: day === '甲戌' && hour === '甲戌' },
        { condition: '秋生官杀有气分支', met: ['申', '酉', '戌'].includes(pillars?.month?.branch) ? true : null,
          detail: `月支${pillars?.month?.branch ?? '未定'}；官杀有气需核透藏和月令，非秋月亦可有别路。` },
      ], ['本条称背禄逐马“平常”，秋生、四库月、卯月各有不同断语，不以日时结构代替成败']),
    item('SM8-RENSHOU-YIHAI-YIYOU-01', '仁寿格·乙亥乙酉', '卷八501',
      day === '乙亥' && hour === '乙酉', [
        { condition: '乙亥日乙酉时', met: day === '乙亥' && hour === '乙酉' },
        { condition: '春生进入仁寿格原文分支', met: pillars?.month?.branch ? ['寅', '卯', '辰'].includes(pillars.month.branch) : null,
          detail: `月支${pillars?.month?.branch ?? '未定'}；寅月及行金火运另有分支，不作为原局已发生。` },
      ], ['此处按卷八单条确认日时与春月；其他破救及月令成败独立。'],
      '卷八春生条评「貴」，寅月金火运「大貴」另归岁运，原局不折统一等级'),
    item('SM8-ZIWU-SHUANGBAO-BINGWU-01', '子午双包·丙午戊子', '卷八569',
      day === '丙午' && hour === '戊子', [
        { condition: '丙午日戊子时', met: day === '丙午' && hour === '戊子' },
        { condition: '原文“纯子”分支，年、月亦见子',
          met: !pillars?.year?.branch || !pillars?.month?.branch ? null
            : pillars.year.branch === '子' && pillars.month.branch === '子',
          detail: `年支${pillars?.year?.branch ?? '未定'}、月支${pillars?.month?.branch ?? '未定'}、时支子。本项目以日支以外三支皆子核“纯子”。` },
        { condition: '原局子午冲照列（结构证据）', met: true,
          detail: (facts.relations ?? []).filter(row => row.type === '六冲' && /^[子午]{2}$/u.test(row.characters))
            .map(row => `${row.columns}${row.characters}冲`).join('、') || '未取得逐柱关系。' },
      ], ['卷八另列丙午日刃制合及其他月时，纯子分支保留日午受冲及月令本格。'],
      '卷八纯子条作「貴格」评语，项目保留该条层次，不转换为统一等级'),
    item('SM8-GONG-BINGXU-BINGSHEN-01', '拱格·丙戌丙申', '卷八748',
      day === '丙戌' && hour === '丙申', [
        { condition: '丙戌日丙申时', met: day === '丙戌' && hour === '丙申' },
        { condition: '原局不见壬癸亥子酉填实', met: !bingXuBingShenBlocked,
          detail: bingXuBingShenBlocked ? '原局见填实字项，卷八不按此拱格论。' : '原局未见所列填实字项。' },
      ], ['所拱之位与月令身气、刑冲仍须核；卷八有僧道异说，不由本条断具体人生']),
    item('SM8-GONG-BINGXU-BINGSHEN-CLEAR', '拱格·丙戌丙申清局', '卷八748',
      day === '丙戌' && hour === '丙申', [
        { condition: '丙戌日丙申时，原局未见壬癸亥子酉填实', met: !bingXuBingShenBlocked },
        { condition: '日、时两柱未见六冲或相刑（项目保守入口）',
          met: !(facts.relations ?? []).some(row => ['六冲', '相刑', '三刑'].includes(row.type)
            && row.columns?.split(' × ').some(column => ['日柱', '时柱'].includes(column))) },
      ], ['卷八此条的限定立场；其他拱格、僧道异说和月令本格分别审查。'], '原文此分支作拱格论贵'),
    item('SM8-YIMU-YIWEI-01', '六乙日墓局·癸未时附诀', '卷八449-464',
      facts.dayStem === '乙' && hour === '癸未', [
        { condition: '乙日癸未时段附有“六乙日墓局”诀', met: facts.dayStem === '乙' && hour === '癸未' },
        { condition: '原诀“身旺用财官”须分别核实身势与所用财官', met: null,
          detail: `月令本格${basePattern?.name ?? '未定'}；财官透藏和格局用神不能由癸未时推定。` },
        { condition: '原诀“四柱无伤克”须逐关系核', met: null },
      ], ['附诀是否只限癸未时、乙木墓位和正文关系未裁；不作乙日见未即成格']),
    item('SM8-FUJING-BINGJIAWU-01', '伏晶格·丙日甲午时', '卷八692-708',
      facts.dayStem === '丙' && hour === '甲午', [
        { condition: '丙日甲午时', met: facts.dayStem === '丙' && hour === '甲午' },
        { condition: '原诀“要见土”，分列戊己透藏',
          met: visibleEarth.length + hiddenEarth.length > 0,
          detail: `透土：${visibleEarth.map(star => `${star.position}${star.stem}`).join('、') || '无'}；藏土：${hiddenEarth.map(star => `${star.column}支${star.stem}`).join('、') || '无'}；仅藏土能否满足“见土”待核；录文另作“戊巳”，不可直接改作“戊己”。` },
        { condition: '火炎太过须核日主、月令及土泄火作用', met: null },
      ], ['甲午时歌诀与逐日断语层次分开；“戊巳”字形待核；不可把时柱或见土单项直接判伏晶成格']),
    item('SM8-RUMAHUA-DINGYOU-JIACHEN-01', '入马化格·丁酉甲辰', '卷八913',
      day === '丁酉' && hour === '甲辰', [
        { condition: '丁酉日甲辰时', met: day === '丁酉' && hour === '甲辰' },
        { condition: '年支午，进入“年午月支合局”附带分支', met: pillars?.year?.branch === '午',
          detail: `年支${pillars?.year?.branch ?? '未定'}、月支${pillars?.month?.branch ?? '未定'}；“年午月支合局”句读未定。` },
        { condition: '月支与年午所成之局及化气对象', met: null },
      ], ['仅保留卷八丁酉甲辰的窄入口；所化为何物、马之所指及断句均未核',
        '不能把地支半合直接当作入马化格成立']),
    (() => {
      const route = item('SM8-XUETANG-YUGUI-DING-YOU-01', '学堂遇贵·丁日己酉时', '卷八1003-1005',
        facts.dayStem === '丁' && hour === '己酉', [
          { condition: '丁日己酉时，食神己透且时支酉', met: facts.dayStem === '丁' && hour === '己酉' },
          { condition: '无破无刑作用于时柱', met: hourDamage.length === 0,
            detail: hourDamage.map(relation => `${relation.type}${relation.characters ?? ''}`).join('、') || '原局关系中未见时柱刑冲破害。' },
          { condition: '食神旺及学堂、天乙定位', met: null },
        ], ['本条为学堂与天乙并见的时柱歌诀，不自动列为月令格局或格局成败依据']);
      route.status = route.structureMatched ? 'source_note_only' : 'not_matched';
      route.formationStatus = 'not_assessed';
      route.category = '时柱神煞歌诀，不计为子平月令成格';
      route.views[0].status = route.status;
      return route;
    })(),
    item('SM6-JINSHEN', '金神', '59-60', jinShen, [
      { condition: '甲日遇癸酉、己巳或乙丑时', met: jinShen },
      { condition: '月令通火气成火局方可按金神取用', met: null,
        detail: `原局完整火局：${natalFireBureau.map(group => group.label).join('、') || '未见'}；月支${pillars?.month?.branch ?? '未定'}。卷六另载亥卯未月行火乡等岁运分路，不能只凭原局未见火局否决，也不能以时柱一项判成。` },
      { condition: '卷八甲申日癸酉时明说只作官印论', met: day === '甲申' && hour === '癸酉' ? false : true },
    ], ['卷六与卷八甲申癸酉分流并列；火局与月令条件未核完']),
    jiJinShenRoute,
    item('SM6-FUDE-XIUQI', '福德秀气', '67-68', fuDeDayStem, [
      { condition: '乙丁己癸辛日坐巳酉丑之一', met: fuDeDayStem,
        detail: `${day}；原文按日干分五路，不将其喜忌合并。` },
      { condition: '原局巳酉丑金局齐全', met: Boolean(fuDeMetalBureau),
        detail: fuDeMetalBureau?.label ?? '巳酉丑未齐，不把半合当完整金局。' },
      { condition: '本日干专条的季令与制化', met: null,
        detail: fuDeMonthCautions[facts.dayStem] ?? '本日干不在卷六所列五路。' },
    ], ['金局齐全仅是原文入口；日干各路的用神、喜忌及岁运作用须分别核，不能据格名断吉凶']),
    item('SM6-FUDE-GUI-METAL-CLEAR', '福德秀气·癸日金印生水', '67-68', fuDeDayStem && facts.dayStem === '癸', [
      { condition: '癸巳、癸酉或癸丑日，原局巳酉丑金局齐', met: Boolean(fuDeMetalBureau),
        detail: '取卷六癸日金印分路，所指为地支金局。' },
      { condition: '秋冬月且不见丙丁透财伤印（项目清局范围）',
        met: ['申', '酉', '戌', '亥', '子', '丑'].includes(pillars?.month?.branch)
          && !facts.visible.some(star => ['丙', '丁'].includes(star.stem)) },
      { condition: '透庚辛得同干根，金局成员未受刑冲害破',
        met: facts.visible.some(star => ['庚', '辛'].includes(star.stem)
          && Object.entries(facts.hidden ?? {}).some(([key, roots]) => '巳酉丑'.includes(pillars?.[key]?.branch ?? '缺')
            && roots.some(root => root.stem === star.stem)))
          && !(facts.relations ?? []).some(row => ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type)
            && /[巳酉丑]/u.test(row.characters ?? '')) },
    ], ['只确认癸日秋冬金印清路，金局资源受损、巳月或曰异说及其余四日干须另判。'],
      '卷六本条作金能生癸水论，官印运另核，原局不换算统一等级'),
    item('SM6-FUDE-JI-METAL-WEALTH', '福德秀气·己日金局生财', '67-68', fuDeDayStem && facts.dayStem === '己', [
      { condition: '己巳、己酉或己丑日，四支巳酉丑金局齐', met: Boolean(fuDeMetalBureau) },
      { condition: '巳月另论，四柱不见透丙丁或寅午戌支', met: pillars?.month?.branch !== '巳'
        && !branches.some(branch => ['寅', '午', '戌'].includes(branch))
        && !facts.visible.some(star => ['丙', '丁'].includes(star.stem)) },
      { condition: '金局成员无刑冲害破，金能生实际透出的有根水财（项目清路）',
        met: facts.visible.some(star => ['壬', '癸'].includes(star.stem) && (facts.hidden?.month ?? []).some(root => root.stem === star.stem))
          && branchDisturbance.every(row => !/[巳酉丑]/u.test(row.characters ?? '')),
        detail: '本项目只确认透水同干根在月支、且巳酉丑完整未受破的分支。' },
    ], ['本条按金生水财；原文财运与原局分别判断，财星只藏或遇火有解另核。'],
      '卷六本条论金能生水财，财运另核，原局不换算统一等级'),
    item('SM6-FUDE-XIN-METAL-CLEAR', '福德秀气·辛日金局', '67-68', fuDeDayStem && facts.dayStem === '辛', [
      { condition: '辛巳、辛酉或辛丑日，巳酉丑金局三支齐', met: Boolean(fuDeMetalBureau) },
      { condition: '不见午戌火支或丙丁透，金局支未受刑冲害破（项目清局）',
        met: !branches.some(branch => ['午', '戌'].includes(branch))
          && !facts.visible.some(star => ['丙', '丁'].includes(star.stem))
          && branchDisturbance.every(row => !/[巳酉丑]/u.test(row.characters ?? '')) },
    ], ['保留巳中火气。丙火通旺作为正官的另说与当前金局清路并列。'],
      '卷六称辛日全金局为妙，原局不换算统一等级'),
    item('SM6-FUDE-YI-METAL-SEAL', '福德秀气·乙日金杀用印', '67-68', fuDeDayStem && facts.dayStem === '乙', [
      { condition: '乙巳、乙酉或乙丑日，巳酉丑金局齐，未月及酉月透杀另列',
        met: Boolean(fuDeMetalBureau) && !['未', '酉'].includes(pillars?.month?.branch) },
      { condition: '透辛七杀通酉本气，透癸印通未受扰的丑中同干根',
        met: facts.visible.some(star => star.stem === '辛') && facts.visible.some(star => star.stem === '癸')
          && Object.entries(facts.hidden ?? {}).some(([key, roots]) => pillars[key]?.branch === '丑'
            && !namedBranchDamaged(key) && roots.some(root => root.stem === '癸')),
        detail: '以同一金局的透辛与丑藏癸取杀生印。只核项目用印分支。' },
      { condition: '无财官食伤另透竞路，辛癸未被干合绊，金局未受刑冲害破',
        met: facts.visible.every(star => ['辛', '癸', '甲', '乙'].includes(star.stem))
          && !(facts.relations ?? []).some(row => row.type === '天干五合' && /[辛癸]/u.test(row.characters ?? ''))
          && branchDisturbance.every(row => !/[巳酉丑]/u.test(row.characters ?? '')) },
    ], ['只落实卷六乙日喜印一路。食伤制伏、季令异说及多路救应另判。'],
      '卷六乙日金杀喜印，判本条层次方向，原局不换算统一等级'),
    item('SM6-FUDE-YI-FOOD-CONTROLS-KILLING', '福德秀气·乙日丁食制辛杀', '67-68', fuDeDayStem && facts.dayStem === '乙', [
      { condition: '乙巳、乙酉或乙丑日巳酉丑全，未月与酉月透杀另列',
        met: Boolean(fuDeMetalBureau) && !['未', '酉'].includes(pillars?.month?.branch) },
      { condition: '独透丁食与辛杀，巳本气供同类火，酉为该透辛本气根（项目充分条件）',
        met: ['丁', '辛'].every(stem => facts.visible.filter(star => star.stem === stem).length === 1)
          && branches.includes('巳') && branches.includes('酉'),
        detail: facts.visible.filter(star => ['丁', '辛'].includes(star.stem)).map(star =>
          `${qianColumn[star.key]}${star.stem}（${star.tenGod}）`).join('、') || '未见透丁辛。' },
      { condition: '另外透干仅甲乙，未见杀食合绊或金局刑冲害破',
        met: facts.visible.every(star => ['丁', '辛', '甲', '乙'].includes(star.stem))
          && !(facts.relations ?? []).some(row => row.type === '天干五合' && /[丁辛]/u.test(row.characters ?? ''))
          && branchDisturbance.every(row => !/[巳酉丑]/u.test(row.characters ?? '')) },
    ], ['记录同一透辛受丁火制的项目分路。丁得同类火气，丁辛间的柱距仍列事实；印食相争和整局连锁救应另核。'],
      '卷六乙日金杀喜制伏，本条不换算统一等级'),
    item('SM6-FUDE-DING-METAL-OFFICER', '福德秀气·丁日金生壬官', '67-68', fuDeDayStem && facts.dayStem === '丁', [
      { condition: '丁巳、丁酉或丁丑日巳酉丑全，酉月或子月各依本条忌项',
        met: Boolean(fuDeMetalBureau) && !['酉', '子'].includes(pillars?.month?.branch) },
      { condition: '透壬正官，逐柱分辨壬根、根支受扰和日丁是否与壬紧贴',
        met: facts.visible.some(star => star.stem === '壬') ? true : null,
        detail: `${Object.entries(facts.hidden ?? {}).flatMap(([key, roots]) => roots.filter(star => star.stem === '壬')
          .map(() => `${qianColumn[key]}${pillars[key]?.branch}藏壬${namedBranchDamaged(key) ? '（受扰）' : ''}`)).join('、')
          || '未见壬的同干根'}。${facts.visible.some(star => star.stem === '壬' && ['month', 'hour'].includes(star.key))
            ? '日丁邻位见壬合向。' : '日丁邻位未透壬。'}` },
      { condition: '金局生同一有力壬官，官根及日主可用性', met: null,
        detail: `癸杀${facts.visible.some(star => star.stem === '癸') ? '另透' : '未透'}。金局${branchDisturbance.some(row => /[巳酉丑]/u.test(row.characters ?? '')) ? '存在局支刑冲害破' : '未检出局支刑冲害破'}，另查丁壬作用。` },
    ], ['保留丁日正官分支，卷六另附丑月歌诀，当前未裁整格及高低。']),
    item('SM6-FUDE-XIN-BING-OFFICER', '福德秀气·辛日丙火为官异说', '67-68', fuDeDayStem && facts.dayStem === '辛'
      && facts.visible.some(star => star.stem === '丙'), [
      { condition: '透丙官，核同干火根及根支受扰', met: Object.entries(facts.hidden ?? {}).some(([key, roots]) =>
        !namedBranchDamaged(key) && roots.some(root => root.stem === '丙')) },
      { condition: '核巳月得令、透丙是否与日辛合及被透水制', met: null,
        detail: `月支${pillars?.month?.branch ?? '未定'}；${(facts.relations ?? []).filter(row =>
          (row.type === '天干五合' && /丙辛|辛丙/u.test(row.characters ?? ''))
          || (row.type === '天干相克' && /[壬癸]克丙/u.test(row.label ?? '')))
          .map(row => `${row.columns}${row.label ?? row.characters}`).join('、') || '未见对应干合或透水克丙' }。` },
      { condition: '丙火得势可作为正气官星的整局条件', met: null,
        detail: '丙火正官说与全金局忌旺火为同篇两路；官被合克、火是否破局及其救应须独立核。' },
    ], ['当前提供具名依据和反证；原书“通丙火旺”定性条件并未统一为阈值。']),
    item('SM6-TIANYUAN-ANLU', '天元暗禄', '70-72', tianYuanAnLu, [
      { condition: '日柱为庚寅、乙巳、丙申、己亥之一', met: tianYuanAnLu,
        detail: `日柱${day}；四日的财官印与伤杀喜忌不同。` },
      ...(tianYuanRequired[day] ? [tianYuanRequired[day]] : []),
      { condition: '按本日柱专条核透藏与损用', met: null,
        detail: tianYuanBranches[day] ?? '未入四日明列入口。' },
    ], ['卷六四日仅为入口；各日财官印食的成败作用、位置及岁运须逐条核，不用同一喜忌模板']),
    item('SM6-TIANYUAN-YISI-CAIGUANYIN', '天元暗禄·乙巳财官印助', '70-72', day === '乙巳', [
      { condition: '日巳藏庚官戊财，且同干引透', met: ['庚', '戊'].every(stem =>
        (facts.hidden?.day ?? []).some(star => star.stem === stem) && facts.visible.some(star => star.stem === stem)) },
      { condition: '月干或时干透壬癸，另有未受扰同干水根（项目助印范围）',
        met: yiSiWaterActors.length > 0,
        actors: yiSiWaterActors,
        detail: yiSiWaterActors.map(star => `${qianColumn[star.key]}${star.stem}通${star.roots.map(root =>
          `${qianColumn[root.key]}${root.branch}`).join('、')}`).join('；') || '未见邻日透水与稳定同干根。' },
      { condition: '辛杀透藏俱无，日巳未受刑冲害破，财官印所涉五合未紧贴（项目清路）',
        met: !facts.visible.some(star => star.stem === '辛') && !Object.values(facts.hidden ?? {}).flat()
          .some(star => star.stem === '辛') && !(facts.relations ?? []).some(row =>
          (['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type) && row.columns?.split(' × ').includes('日柱'))
          || (row.type === '天干五合' && /[庚戊壬癸]/u.test(row.characters ?? '')
            && ['年柱 × 月柱', '月柱 × 日柱', '日柱 × 时柱'].includes(row.columns))) },
      { condition: '水印所制为日巳所藏丙火，同支庚官仍引透',
        met: yiSiWaterActors.length > 0 && ['丙', '庚'].every(stem => facts.hidden?.day?.some(star => star.stem === stem)),
        detail: '记同一日巳的丙火与暗官庚，水印可制丙护庚。藏丙与隔位合向照录。',
        source: { book: '三命通会', chapter: '卷六〈天元暗禄〉', locator: 'knowledge/classics/sources/sanming-06.txt:71-72',
          quote: '其巳中原帶丙火旺湏壬癸亥子去其火氣方美' } },
    ], ['局部制火护庚采用项目位置与根气判据。整格额外破因及其他来源另核。'],
      '卷六乙巳专条按财官印引透与印助论，原局不换算统一等级'),
    item('SM6-SANQI-CAIGUANYIN', '三奇真贵·财官印', '69-70',
      sanQiWealth.met && sanQiOfficer.met && sanQiSeal.met,
      [sanQiWealth, sanQiOfficer, sanQiSeal,
        { condition: '外奇明露或内奇暗藏分层', met: null,
          detail: '以上三类分别列透干与藏干；三者是否在月令得位、互生且无损须另核。' }],
      ['原文所列甲生酉丑未、乙生巳申是专例，不当作所有日干的统一月令门槛',
        '伤官、七杀、劫财、刑冲破害是否损及财官印及救应未核；不得仅三神共见断成']),
    item('SM6-SANQI-CAIGUANSHI', '三奇真贵·财官食异说', '69-70',
      sanQiWealth.met && sanQiOfficer.met && sanQiFood.met,
      [sanQiWealth, sanQiOfficer, sanQiFood],
      ['卷六“又曰财官食全备亦为三奇”单列异说，不与财官印合并',
        '食神是否确能生财、财官是否得位与偏印夺食的作用链未核']),
    item('SM8-LONGYINHUXIAO-01', '龙吟虎啸', '卷八116-122',
      day === '甲寅' && hour === '戊辰', [
        { condition: '甲寅日戊辰时', met: day === '甲寅' && hour === '戊辰' },
        { condition: '亥卯未三合支局线索', met: null,
          detail: (facts.combinations ?? []).some(group => group.complete && group.element === '木'
            && group.branches?.includes('亥'))
            ? '原局亥卯未三合齐见；财旺身强及本条断句仍待核。'
            : '原局未见完整亥卯未；半合、拱合不作三合齐见。' },
      ], ['仅卷八短句题名，完整成格条件及断句未校；酉丑申年月异路另核，不得由日时题名推贵']),
    item('SM8-LONGYINHUXIAO-CHEN', '龙吟虎啸·纯辰', '卷八121',
      day === '甲寅' && hour === '戊辰' && pillars?.year?.branch === '辰' && pillars?.month?.branch === '辰', [
        { condition: '甲寅日戊辰时', met: day === '甲寅' && hour === '戊辰' },
        { condition: '年、月、时三支皆辰', met: pillars?.year?.branch === '辰' && pillars?.month?.branch === '辰' },
      ], ['只记录卷八“纯辰”专条；其他年月和常格的刑冲影响分开。'], '本篇纯辰分支列为中贵'),
  ];
}

/**
 * Conservative, source-scoped review of a small subset of outer patterns
 * whose textual conditions are explicit enough to check. This does not
 * replace the month pattern. A source-specific judgment remains separate.
 */
export function applyOuterFormationPriority(review, formation) {
  if (!review?.specialPatternReviews) return review;
  const establishedMonth = ['formed', 'rescued'].includes(formation?.status);
  return {
    ...review,
    specialPatternReviews: review.specialPatternReviews.map(item => {
      if (!item.structureMatched) return item;
      if (item.id === 'six-yi-shu-gui') {
        const monthWealthOfficerSeal = ['正财', '偏财', '正官', '正印', '偏印'].includes(review.gate?.monthMainGod)
          || (formation?.primary ?? []).some(name => ['禄劫用财', '禄劫用官', '官印相生'].includes(name));
        const defer = establishedMonth && monthWealthOfficerSeal;
        const detail = defer ? '月令财官印路线已经成格或确有救应，卷六依月令财官取用。午未局部证据保留，不另立鼠贵。'
          : formation?.status === 'unformed' ? '月令路线已判不成；仍须独立核鼠贵通气、其他破项和暗邀是否可用。'
            : '现有月令结论不足以确认卷六所说的财官印取用优先；午未局部证据保留，整格另核。';
        return {
          ...item, conclusion: defer ? detail : item.conclusion,
          monthContext: { ...item.monthContext, priority: defer ? 'yield_to_established_month_route' : 'priority_unresolved' },
          views: item.views.map(view => {
            if (!['sanming-vol-6', 'SM6-SHUGUI-WUWEI'].includes(view.id)) return view;
            return { ...view, ...(defer ? { status: 'blocked_by_month_pattern', established: false, rank: null } : {}),
              checks: [...view.checks, { condition: '月令财官印取用是否优先', met: defer ? true : null, detail,
                source: { ...SIX_YI_SOURCES.sanming6, quote: '凡月令見財官印旺即以財官取用不以午衝子為禍' } }] };
          }),
        };
      }
      if (!establishedMonth) return item;
      const dayGui = item.id === 'SM6-RIGUI';
      const standaloneKui = item.id === 'SM6-KUIGANG' && item.failedConditions.some(check =>
        check.condition === '魁罡重叠，不以日柱独逢即断格');
      const kuiMonthFamilies = ['正财', '偏财', '正官', '正印', '偏印', '食神'];
      if (!dayGui && !(standaloneKui && kuiMonthFamilies.includes(review.gate?.monthMainGod))) return item;
      const detail = `月令主线已${formation.status === 'rescued' ? '定有救应' : '成格'}，${dayGui
        ? '依卷六「若别成格不論日貴」先论该格。'
        : '依卷六魁罡「日主一位即以財官印食取用」先论月令。'}`;
      return {
        ...item, status: 'blocked_by_month_pattern', formationStatus: 'not_assessed', conclusion: detail,
        views: item.views.map(view => ({
          ...view, status: 'blocked_by_month_pattern', established: false, rank: null,
          checks: view.checks.map(check => ['原局另成格取用优先', '月令有财官印食得位则改从月令取用'].includes(check.condition)
            ? { ...check, met: true, detail } : check),
        })),
      };
    }),
  };
}

export function reviewOuterPatterns(pillars, facts, basePattern) {
  const gods = stemGods(facts);
  const branches = Object.fromEntries(Object.entries(pillars ?? {})
    .map(([key, pillar]) => [key, pillar?.branch ?? null]));
  const allGods = new Set(facts.tenGods ?? gods.map(item => item.tenGod));
  // 《论杂格》总门槛用的是“干头无官无煞”，故只看透干；
  // 个别格另写“命无官星”时，再按其专条检查全盘藏透。
  const noOfficerKillingStem = !gods.some(item => ['正官', '七杀'].includes(item.tenGod));
  const noOfficerKillingAnywhere = !allGods.has('正官') && !allGods.has('七杀');
  const visibleWealthStems = gods.filter(item => ['正财', '偏财'].includes(item.tenGod));
  const sixYinChaoyang = reviewSixYinChaoyang(pillars, facts, gods, allGods);
  const sixYiShuGui = reviewSixYiShuGui(pillars, facts, gods);
  const ziYaoSi = reviewZiYaoSi(pillars, facts, gods, basePattern);
  const chouYaoSi = reviewChouYaoSi(pillars, facts, gods, allGods, basePattern);
  const daoChongLu = reviewDaoChongLu(pillars, facts, gods, basePattern);
  const feiTianLuMa = reviewFeiTianLuMa(pillars, facts, gods, basePattern);
  const renQiLongBei = reviewRenQiLongBei(pillars, facts, basePattern);
  // 《论杂格》总条明言“财透两位”则以财为重，不取外格。
  // “财根深”没有给出可执行定义，本入口不以自定权重代替。
  const doubleVisibleWealth = visibleWealthStems.length >= 2;
  const candidates = [];

  const heLuDay = pillars.hour?.stem === '庚' && branches.hour === '申'
    && ['戊', '癸'].includes(facts.dayStem);
  candidates.push(makeCandidate(
    'ziping-he-lu-wushen-guishen', '合禄格（戊日庚申时／癸日庚申时）',
    heLuDay && noOfficerKillingAnywhere,
    [
      { condition: '戊/癸日且庚申时', met: heLuDay },
      { condition: '命无官星（按藏透全盘保守检查）', met: noOfficerKillingAnywhere },
    ],
    '有合禄成格者，命无官星，借干支以合之。戊日庚申……癸日庚申……',
    '只列原文点名的日干与时支组合；申中合取链及“无官星”的藏透范围尚未裁定，因此仅列候选。',
  ));

  const xingHeDay = facts.dayStem === '癸' && branches.hour === '寅'
    && pillars.hour?.stem === '甲';
  const xingHeUnblocked = !['庚', '申'].some(value =>
    Object.values(pillars ?? {}).some(pillar => pillar?.stem === value || pillar?.branch === value))
    && !gods.some(item => ['正官', '七杀'].includes(item.tenGod));
  candidates.push(makeCandidate(
    'ziping-xing-he-gui-jia-yin', '刑合格（癸日甲寅时）',
    xingHeDay && xingHeUnblocked,
    [
      { condition: '癸日甲寅时', met: xingHeDay },
      { condition: '原局不见庚申冲克寅，且不见戊己透官杀', met: xingHeUnblocked },
    ],
    '有刑合成格者，癸日甲寅时，寅刑巳而得财官……命有庚申，则木被冲克而不能刑；有戊己字，则现透官煞而无待于刑。',
    '“戊己字”在原文是否限于透干、庚申是否须干支俱见，仍需异本与注本核对。',
  ));

  const yaoChouCount = branchCount(pillars, '丑');
  const yaoHeDay = facts.dayStem === '辛' && yaoChouCount > 0;
  const yaoHeUnblocked = !Object.values(pillars ?? {}).some(pillar => pillar?.branch === '子')
    && !gods.some(item => ['丙', '丁', '戊', '己'].includes(item.stem));
  candidates.push(makeCandidate(
    'ziping-yao-he-xinchou', '遥合格（辛日丑多）',
    yaoHeDay && yaoHeUnblocked,
    [
      { condition: '辛日且原局见丑支；“丑多”是否足数未定', met: yaoHeDay },
      { condition: '原文“丑多”的数量门槛', met: null,
        note: `当前见丑${yaoChouCount}处；古籍未给统一数值，不能以本计数判足数。` },
      { condition: '原局不见子字合丑，且官杀未透', met: yaoHeUnblocked },
    ],
    '有遥合成格者，巳与丑会……丑多则会巳而辛丑处官……若命是有子字，则丑与子合而不遥；有丙丁戊己，则辛癸之官煞已透。',
    '本候选只在辛日见丑时作为检索提醒；“丑多”未定义，不设门槛、不判其已满足。',
  ));

  const jingLanShape = facts.dayStem === '庚'
    && ['申', '子', '辰'].every(branch => Object.values(branches).includes(branch));
  const jingLanUnblocked = !gods.some(item => ['丙', '丁'].includes(item.stem))
    && !Object.values(branches).some(branch => ['巳', '午'].includes(branch));
  candidates.push(makeCandidate(
    'ziping-jing-lan-geng-shen-zi-chen', '井栏格候选（庚日申子辰）',
    jingLanShape && jingLanUnblocked,
    [
      { condition: '庚日且原局申、子、辰齐见', met: jingLanShape },
      { condition: '不透丙丁，且不见巳午', met: jingLanUnblocked },
    ],
    '有井栏成格者，庚金生三七月……以申子辰冲寅午戌……若透丙丁，有巳午……非井拦之格矣。',
    '“三七月”及井栏格与倒冲、邀官的关系有异说；生月门槛和成格条件尚不能由此段唯一确定，故不判成立。',
  ));

  const springMonth = ['寅', '卯', '辰'].includes(branches.month);
  const woodDay = ['甲', '乙'].includes(facts.dayStem);
  const branchSet = new Set(Object.values(branches));
  const completeWoodBranchSet = [
    ['亥', '卯', '未'], ['寅', '卯', '辰'],
  ].some(group => group.every(branch => branchSet.has(branch)));
  const yiFangXiuQi = woodDay && springMonth && completeWoodBranchSet && noOfficerKillingStem;
  const waterSealExposed = gods.some(item => ['壬', '癸'].includes(item.stem));
  candidates.push(makeCandidate(
    'ziping-yi-fang-xiu-qi-wood', '一方秀气格候选（甲乙木春生）',
    yiFangXiuQi,
    [
      { condition: '甲/乙日主且生寅卯辰春月', met: woodDay && springMonth },
      { condition: '原局亥卯未或寅卯辰木方齐见', met: completeWoodBranchSet },
      { condition: '干头无官无煞', met: noOfficerKillingStem },
      { condition: '水印透干（原文称“喜印露”，作为喜项而非准入硬条件）', met: waterSealExposed, role: 'preference' },
    ],
    '有取五行一方秀气者，取甲乙全亥卯未、寅卯辰，又生春月之类，本是一派劫财，以五行各得其全体，所以成格，喜印露而体纯。命例：癸亥 乙卯 乙未 壬午。',
    '“甲乙全”的具体语义与“一派劫财”的边界需核版本和注文；这里只依甲乙日、春月、木方齐全作候选检索。“体纯”无可直接执行的完整定义，故不判成格。',
  ));

  const wuNoonCount = branchCount(pillars, '午');
  const hasZiTarget = Object.values(branches).includes('子');
  const allWuWu = facts.dayStem === '戊' && wuNoonCount === 4
    && Object.values(pillars ?? {}).every(pillar => pillar?.stem === '戊' && pillar?.branch === '午');
  const bingNoonRoute = facts.dayStem === '丙' && branches.day === '午';
  const daoChongRoute = (allWuWu || bingNoonRoute) && !hasZiTarget && noOfficerKillingStem;
  candidates.push(makeCandidate(
    'ziping-dao-chong-zi-cai-guan', '倒冲格候选（午多冲子财／官）',
    daoChongRoute,
    [
      { condition: '戊日四柱戊午全，或丙午日进入冲子候选核查', met: allWuWu || bingNoonRoute,
        note: `丙午日当前见午${wuNoonCount}处；只把日柱作为候选检索锚点，“午多”未量化，也不因本数量直接判符合。` },
      { condition: '原局不见子字填实所邀目标', met: !hasZiTarget },
      { condition: '原局干头不见官杀', met: noOfficerKillingStem },
    ],
    '有倒冲成格者，以四柱列财官而对面以冲之，要支中字多，方冲得动……戊午戊午戊午戊午，是冲子财也；甲寅庚午丙午甲午，是冲子官也。运忌填实。',
    '“支中字多”没有数值门槛；丙日路线仅是按书中例式筛候选。填实规则的原局/岁运适用范围及与月令用神门槛的跨篇张力未裁，故仅候选。',
    'ZQ48-06',
  ));

  // 建禄、阳刃月令本身不可直接取作十神用神，不能因其有传统格名
  // 就误判为“月令已有可用之神”；普通有名格则继续挡住外格替代。
  const monthGod = basePattern?.god ?? basePattern?.monthMainGod ?? null;
  const eligible = Boolean(basePattern?.luMonth || basePattern?.yangRenMonth)
    || ['比肩', '劫财'].includes(monthGod);
  const gateUndetermined = !eligible && !monthGod;
  const structuralMatches = candidates.filter(item => item.matched);
  const outerGateOpen = eligible && !doubleVisibleWealth;
  return {
    status: !eligible
      ? gateUndetermined ? 'undetermined_gate' : 'blocked_by_month_pattern'
      : doubleVisibleWealth ? 'blocked_by_visible_wealth'
        : structuralMatches.length ? 'candidate_only' : 'no_supported_candidate',
    gate: {
      ruleId: 'ZQ23-A01',
      eligible: outerGateOpen,
      monthEligible: eligible,
      checked: [
        { condition: '月令本无可直接取用的十神', met: gateUndetermined ? null : eligible,
          detail: `月令本气十神${monthGod ?? '未定'}；建禄、阳刃和月令比劫另列取用，不以本格受损替代“本无用神”。` },
        { condition: '其他外格须按本格专条继续判断', met: null,
          detail: '总准入成立不等于任一外格成立；各外格的完整条件另核。' },
      ],
      visibleWealth: visibleWealthStems.map(item => ({ stem: item.stem, tenGod: item.tenGod, position: item.position })),
      doubleVisibleWealth,
      wealthRootDepth: 'not_assessed：原文“财根深”未给可执行判据，不以自定权重裁决。',
      basis: '《论杂格》称外格因月令无用而权取；月令比劫本身不作十神格用，建禄阳刃亦属月令无用神一类。普通月令有用格不以外格覆盖；用神已破不等同月令本无用。',
      monthBase: basePattern?.name ?? null,
      monthMainGod: monthGod,
      source: { ...SOURCE, ruleId: 'ZQ23-A01',
        quote: '月令本无用神，权而用之。',
        locator: 'knowledge/classics/sources/ziping-wz/chapter-023.txt#段1' },
      wealthSource: WEALTH_GATE_SOURCE,
    },
    candidates: candidates.map(item => ({
      ...item,
      conditionMatched: item.matched,
      matched: outerGateOpen && item.matched,
      status: !eligible && item.matched ? 'blocked_by_month_pattern'
        : eligible && doubleVisibleWealth && item.matched ? 'blocked_by_visible_wealth'
          : item.status,
    })),
    matched: outerGateOpen ? structuralMatches.map(item => item.id) : [],
    specialPatternReviews: [sixYinChaoyang, sixYiShuGui, ziYaoSi, chouYaoSi, daoChongLu, feiTianLuMa, renQiLongBei,
      reviewShenfengTimeKilling(pillars, facts), reviewShenfengJinshen(pillars, facts),
      reviewYuanhaiHeLu(pillars, facts),
      reviewYuanhaiGuiLu(pillars, facts, gods),
      reviewYuanhaiYinShou(pillars, facts, gods),
      reviewYuanhaiXingHe(pillars, facts),
      reviewGongLuGongGui(pillars, facts, basePattern), ...reviewSanmingNamedPatterns(pillars, facts, basePattern)]
      .map(withZipingExclusion),
    sourceMatchedButBlocked: !outerGateOpen ? structuralMatches.map(item => item.id) : [],
    conclusion: gateUndetermined
      ? '月令用神资格本身未定，外格准入暂不能判断。'
      : !eligible
      ? (structuralMatches.length
        ? '检测到外格构造条件，但月令有用神；按外格准入条暂不取外格，构造候选保留以便与来源异说核对。'
        : '月令本格仍在；本轮不以外格覆盖。若只是本格受损，应进入原格成败与救应判断。')
      : doubleVisibleWealth
      ? (structuralMatches.length
        ? '检测到外格构造条件，但两位财星透干；依《论杂格》总条以财为重，不取外格。构造命中仍保留供核。'
        : '两位财星透干；依《论杂格》总条以财为重，不取外格。')
      : structuralMatches.length
        ? '命中所列外格条件候选；古籍条件、版本和跨书异说未全部裁定，不判成格或高低。'
        : '已检查当前实现的外格子集，未命中；不等于已排除其他古籍外格。',
    scope: '仅覆盖合禄、刑合、遥合、井栏、倒冲及一方秀气六项的条件候选检索，并执行“财透两位”总门槛；不代表外格目录穷尽。',
    sourceCaveat: SOURCE.layerStatus,
  };
}
