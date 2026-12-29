// 岁运推演：原局 × 大运 × 流年 × 流月 × 流日 × 流时 的逐层作用。
//
// 依据（全部为已归档原文，逐条可回查）：
//   《渊海子平》〈论大运〉：「子平之法，大运看支，岁君看干」「月令者，天元也，
//     今运就月上起……月之用神，则知其格，故谓交运如同接木」「干旺宜行衰运，
//     干弱宜旺运」「大运不宜与太岁相剋、相冲者凶」「岁冲剋运者吉；运剋岁者凶，
//     格局不吉者死」「岁运相生者吉」。
//   《滴天髓辑要》〈岁运论〉：「休咎係乎運，尤係乎歲，衝戰視其孰降，和好視其孰切。」
//     注：「日主譬如吾身……大運譬如所歷之地，故重地支，未嘗無天干，太歲譬如
//     所遇之人，故重天干，未嘗無地支。」并明定战、冲、和、好四种关系。
//
// 本模块的立场：不做「今年吉/凶」的断语。它只回答三个问题——
//   1. 这一步运/这一年，与原局的哪些字发生了哪种关系（战、冲、和、好、生、克）；
//   2. 该关系落在原局的哪一个位置（月令？日主坐下？用神所在？）；
//   3. 该关系是否触及本盘已判定的格局用神与成败条件（触及则标出，不代替人判吉凶）。
import {
  STEMS, BRANCHES, STEM_ELEMENT, BRANCH_ELEMENT, elementRelation, tenGod,
  TEN_GOD_GROUPS, hiddenStems, DEFAULT_HIDDEN_RULE,
} from './stem-branch.mjs';
import { listNatalRelations } from './relations-trial.mjs';
import { listFlowMonths, listFlowDays, listFlowHours } from './flow-trial.mjs';
import { pillarPosition } from './sexagenary.mjs';

/**
 * 病药所举之「药」用组名（官杀/财/印/食伤/比劫），与单神名不同表。
 * 只登记病药一法实际会给出的那几个，不预铺全套别名。
 */
const GOD_GROUP_ALIAS = Object.freeze({
  比劫: 'peer', 同类: 'peer',
  食伤: 'output',
  财星: 'wealth', 财: 'wealth',
  官杀: 'officer', 官煞: 'officer',
  印星: 'resource', 印: 'resource', 印綬: 'resource',
});

/** 病药一法所举之药，取来只作说明文字，不参与判定。 */
const disease_label = system => (system.diseases ?? []).map(item => item.药).filter(Boolean).join('、');

const QUALITY_TEN_GODS = ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印'];
function getQualityTenGodReferences(item) {
  // 命中说明含大量「未见、待核」和其他候选星神；只能从规则条文本身
  // 提取触发对象，不能把说明文字里的星神当作本条的岁运触发条件。
  let text = String(item?.text ?? '').replaceAll('七煞', '七杀');
  const exact = new Set(QUALITY_TEN_GODS.filter(name => text.includes(name)));
  for (const name of exact) text = text.replaceAll(name, '');
  const groups = new Set();
  if (/财/.test(text)) groups.add('wealth');
  if (/印|枭/.test(text)) groups.add('resource');
  if (/食伤/.test(text)) groups.add('output');
  if (/比劫|劫财/.test(text)) groups.add('peer');
  if (/官杀|官煞/.test(text)) groups.add('officer');
  else if (/官/.test(text)) exact.add('正官');
  if (/煞|杀/.test(text)) exact.add('七杀');
  return { exact: [...exact], groups: [...groups] };
}

const KEYS = ['year', 'month', 'day', 'hour'];
const LABEL = { year: '年', month: '月', day: '日', hour: '时' };

export const LUCK_SOURCES = Object.freeze({
  dayun: {
    book: '渊海子平', chapter: '论大运',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      // 引文一律照录原文，含原标点，不改句读。
      branchFirst: '子平之法，大运看支，岁君看干，交运同接木。',
      likeGrafting: '月令者，天元也，今运就月上起，譬之树苗，树之见苗，则知名；月之用神，则知其格，故谓交运如同接木。',
      strongWeak: '干旺宜行衰运，干弱宜旺运；',
      clashBad: '大运不宜与太岁相剋、相冲者凶；更刑、冲、相剋者亦忌。',
      suiChongYun: '岁冲剋运者吉；运剋岁者凶，格局不吉者死。',
      mutualGenerate: '岁运相生者吉，禄马、贵人、合交互者亦吉。',
    },
  },
  suiyun: {
    book: '滴天髓辑要', chapter: '岁运论',
    url: 'https://changxianyi.com/guji/ditian/',
    quotes: {
      thesis: '休咎係乎運，尤係乎歲，衝戰視其孰降，和好視其孰切。',
      comment: '日主譬如吾身，局中之神譬如舟馬引從，大運譬如所歷之地，故重地支，未嘗無天干，太歲譬如所遇之人，故重天干，未嘗無地支。',
      // 原文「何謂戰」是小标题，其下另起「如丙運庚年……」。此处照录正文，不加冒号连读。
      zhan: '如丙運庚年，謂之運伐（剋）歲。',
      chong: '如子運午年，謂之運沖歲，',
      he: '如乙運庚年，庚運乙年，則和（乙庚化金），',
      hao: '如庚運辛年，辛運庚年，申運酉年，酉運申年，則好。',
    },
  },
});

// 《滴天髓辑要》〈岁运论〉明定的四种关系。
const pairKey = (a, b) => [a, b].sort().join('');
const HUA_HE = new Map([['甲己', '土'], ['乙庚', '金'], ['丙辛', '水'], ['丁壬', '木'], ['戊癸', '火']]
  .map(([pair, element]) => [pairKey(...pair), element]));

/**
 * 判定「运」与「岁」的关系。
 * 严格按〈岁运论〉所举四例：战（运克岁）、冲（支相冲）、和（干五合）、好（同类）。
 * 另补「生」一档，因〈论大运〉明言「岁运相生者吉」，属另一书另一说，分开标注。
 */
export function judgeLuckRelation(luck, year) {
  if (!luck?.stem || !year?.stem) return { status: 'invalid_input' };
  // 干支不认就明说，不让它掉进 elementRelation 的兜底分支。
  // 界面「交运前」一行的大运干支写作「小运」二字，若照单传入，STEM_ELEMENT['小'] 为
  // undefined，elementRelation 抛出 'unreachable element relation'，这条错误会一路冒到
  // 界面的 Show-Chart，冒烟测试在别的控件上报错，排查时完全看不出源头在流月表。
  if (!STEM_ELEMENT[luck.stem] || !STEM_ELEMENT[year.stem]) {
    return {
      status: 'invalid_input',
      reason: `干支无法识别（运「${luck.stem}」、岁「${year.stem}」），本层不作对照。`,
    };
  }
  const relations = [];
  // 战：运干克岁干。
  if (elementRelation(STEM_ELEMENT[luck.stem], STEM_ELEMENT[year.stem]) === 'overcomes') {
    relations.push({ type: '战', detail: `${luck.stem}运克${year.stem}年`, source: LUCK_SOURCES.suiyun.quotes.zhan });
  }
  // 冲：运支冲岁支。
  if (isBranchClash(luck.branch, year.branch)) {
    relations.push({ type: '冲', detail: `${luck.branch}运冲${year.branch}年`, source: LUCK_SOURCES.suiyun.quotes.chong });
  }
  // 和：运干与岁干五合。
  if (HUA_HE.has(pairKey(luck.stem, year.stem))) {
    relations.push({ type: '和', detail: `${luck.stem}${year.stem}相合`, source: LUCK_SOURCES.suiyun.quotes.he });
  }
  // 好：运干与岁干同类，或运支与岁支同类。
  if (STEM_ELEMENT[luck.stem] === STEM_ELEMENT[year.stem]) {
    relations.push({ type: '好', detail: `${luck.stem}${year.stem}同类（${STEM_ELEMENT[luck.stem]}）`, source: LUCK_SOURCES.suiyun.quotes.hao });
  } else if (BRANCH_ELEMENT[luck.branch] === BRANCH_ELEMENT[year.branch]) {
    relations.push({ type: '好', detail: `${luck.branch}${year.branch}同类（${BRANCH_ELEMENT[luck.branch]}）`, source: LUCK_SOURCES.suiyun.quotes.hao });
  }
  // 生：运生岁或岁生运。属《渊海子平》〈论大运〉之说，与上四例不同书，分开标。
  const forward = elementRelation(STEM_ELEMENT[luck.stem], STEM_ELEMENT[year.stem]) === 'generates';
  const backward = elementRelation(STEM_ELEMENT[year.stem], STEM_ELEMENT[luck.stem]) === 'generates';
  if (forward || backward) {
    relations.push({
      type: '生',
      detail: forward ? `${luck.stem}运生${year.stem}年` : `${year.stem}年生${luck.stem}运`,
      source: LUCK_SOURCES.dayun.quotes.mutualGenerate,
      note: '此条出《渊海子平》〈论大运〉，与〈岁运论〉四例非同一书，故单列。',
    });
  }
  return {
    status: relations.length ? 'ok' : 'no_relation',
    relations,
    summary: relations.length ? relations.map(item => item.type).join('、') : '运岁之间未见四例所举之关系',
  };
}

// 地支六冲表（与 relations-trial 的六冲一致，此处独立列出以免循环依赖）。
const BRANCH_CLASH = Object.freeze({
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅',
  卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
});
const isBranchClash = (a, b) => BRANCH_CLASH[a] === b;

function touchEstablishedTransformation(transit, natal, useGods, label, stemGod) {
  const routes = useGods?.systems?.find(system => system.system === '从化')?.sourceRoutes ?? [];
  const effects = [];
  for (const route of routes) {
    if (!route.established || !route.transformation) continue;
    const { pairKeys, supportKeys, element, transientRival, repeatStemsNeutral, disputedTransit } = route.transformation;
    const triggers = [];
    const repeatNeutral = repeatStemsNeutral?.includes(transit.stem);
    for (const key of pairKeys) {
      const pillar = natal[key];
      if (!pillar?.stem) continue;
      if (!repeatNeutral && HUA_HE.has(pairKey(transit.stem, pillar.stem))) triggers.push(`${label}干${transit.stem}再次合${LABEL[key]}干${pillar.stem}`);
      if (!repeatNeutral && elementRelation(STEM_ELEMENT[transit.stem], STEM_ELEMENT[pillar.stem]) === 'overcomes') {
        triggers.push(`${label}干${transit.stem}克合干所在的${LABEL[key]}干${pillar.stem}`);
      }
    }
    for (const key of new Set([...pairKeys, ...supportKeys])) {
      const branch = natal[key]?.branch;
      if (isBranchClash(transit.branch, branch)) triggers.push(`${label}支${transit.branch}冲${LABEL[key]}支${branch}`);
    }
    const rivalPresent = transit.stem === transientRival;
    if (rivalPresent) triggers.push(`${label}干${transit.stem}出现，触发卷二丙辛化水的丁字妒合条件`);
    const disputedPresent = disputedTransit && ((disputedTransit.stem && transit.stem === disputedTransit.stem)
      || (disputedTransit.branch && transit.branch === disputedTransit.branch));
    if (disputedPresent) triggers.push(`${label}${transit.stem}${transit.branch}触及卷二异说：${disputedTransit.condition}`);
    if (!triggers.length) continue;
    effects.push({ system: '化气', kind: '原局化气条件变化', ruleId: route.id,
      effectStatus: 'condition_change_candidate', matchedBy: 'transformation_pair_or_support',
      transitEvidence: { stem: transit.stem, branch: transit.branch, tenGod: stemGod },
      detail: triggers.join('；'), source: route.source,
      natalEvidence: `${route.name}以${pairKeys.map(key => `${LABEL[key]}干${natal[key]?.stem}`).join('与')}成合；化神${element}。`,
      ...(rivalPresent ? { sourceConditionReview: { scope: 'transit_overlay', status: 'source_condition_failed', condition: '无丁妒合' } } : {}),
      ...(disputedPresent ? { sourceConditionReview: { scope: 'transit_overlay', status: 'source_disagreement', condition: disputedTransit.condition } } : {}),
      note: rivalPresent ? `${triggers.join('；')}。将此干作为本步外加条件复算，卷二专条的无丁条件不满足。原局成化仍独立。`
        : disputedPresent ? `${triggers.join('；')}。本步保留两说，原局成化不随其中一说改判。`
          : `${triggers.join('；')}。同一合干或成象支已受引动，须连同在运条件重核争合或破化，原局成化结论保持独立。`,
    });
  }
  return effects;
}

/**
 * 某一柱（运或岁）作用于原局：逐柱列出关系。
 * 这里不判吉凶，只列「作用于何处、发生何种关系」。
 */
export function applyToNatal(natal, transit, { label = '运' } = {}) {
  if (!transit?.stem || !natal?.day?.stem) return { status: 'invalid_input' };
  const dayStem = natal.day.stem;
  const effects = [];
  for (const key of KEYS) {
    const pillar = natal[key];
    if (!pillar?.stem) continue;
    const stemRelation = elementRelation(STEM_ELEMENT[transit.stem], STEM_ELEMENT[pillar.stem]);
    const branchRelation = elementRelation(BRANCH_ELEMENT[transit.branch], BRANCH_ELEMENT[pillar.branch]);
    const branchClash = isBranchClash(transit.branch, pillar.branch);
    const stemCombine = HUA_HE.has(pairKey(transit.stem, pillar.stem));

    const items = [];
    if (stemCombine) {
      items.push({
        type: '天干合',
        detail: `${label}干${transit.stem}合${LABEL[key]}干${pillar.stem}`,
        element: HUA_HE.get(pairKey(transit.stem, pillar.stem)),
        note: '合化与否须看月令，此处只标合。',
      });
    }
    if (stemRelation === 'overcomes') {
      items.push({
        type: '天干克',
        detail: `${label}干${transit.stem}克${LABEL[key]}干${pillar.stem}`,
        note: `被克者为${tenGod(dayStem, pillar.stem)}。`,
      });
    } else if (elementRelation(STEM_ELEMENT[pillar.stem], STEM_ELEMENT[transit.stem]) === 'overcomes') {
      items.push({
        type: '天干克',
        detail: `${LABEL[key]}干${pillar.stem}克${label}干${transit.stem}`,
        note: '原局反克运岁，方向与上一条相反。',
      });
    }
    if (branchClash) {
      // 六冲本身已含相克之义，不再重复记「地支克」，以免同一组字报出两条。
      items.push({ type: '地支冲', detail: `${label}支${transit.branch}冲${LABEL[key]}支${pillar.branch}` });
    } else if (branchRelation === 'overcomes') {
      items.push({ type: '地支克', detail: `${label}支${transit.branch}克${LABEL[key]}支${pillar.branch}` });
    } else if (elementRelation(BRANCH_ELEMENT[pillar.branch], BRANCH_ELEMENT[transit.branch]) === 'overcomes') {
      items.push({ type: '地支克', detail: `${LABEL[key]}支${pillar.branch}克${label}支${transit.branch}` });
    }
    if (items.length === 0) continue;
    effects.push({
      position: `${LABEL[key]}柱`,
      pillar: `${pillar.stem}${pillar.branch}`,
      pillarTenGod: key === 'day' ? '日主' : tenGod(dayStem, pillar.stem),
      isMonth: key === 'month',
      isDaySeat: key === 'day',
      items,
    });
  }
  return {
    status: effects.length ? 'ok' : 'no_effect',
    label,
    transit: `${transit.stem}${transit.branch}`,
    effects,
    // 〈论大运〉「大运看支，岁君看干」——故运重支、岁重干，此处标出侧重。
    emphasis: label === '运' ? '重地支（大运看支）' : '重天干（岁君看干）',
    summary: effects.length
      ? effects.map(item => `${item.position}${item.items.map(sub => sub.type).join('+')}`).join('；')
      : `${label}${transit.stem}${transit.branch}与原局四柱未见已实现之合冲克。`,
  };
}

/**
 * 判断某一步运是否触及本盘已定的格局用神与成败条件。
 * 只回答「触及/未触及」与「触及了哪一条」，不给吉凶。
 */
export function touchPattern(transit, { pattern, quality, useGods, outerPatternReview, natal, label = '运岁', dayStem: givenDayStem,
  hiddenRule = DEFAULT_HIDDEN_RULE } = {}) {
  if (!transit?.stem) return { status: 'invalid_input' };
  const hits = [];
  // 日干此前只从 pattern.facts.dayStem 取，而 resolvePattern 返回的 pattern 里并没有 facts，
  // 故 stemGod 恒为 null，「成败救应」一支（下方按 stemGod 比对 quality.hits）从不触发。
  // 现改为显式传入，并保留 pattern.facts 作兜底。
  const dayStem = givenDayStem ?? pattern?.facts?.dayStem ?? pattern?.dayStem ?? null;
  const stemGod = dayStem ? tenGod(dayStem, transit.stem) : null;
  if (natal) hits.push(...touchEstablishedTransformation(transit, natal, useGods, label, stemGod));
  const fuDeMetalRoutes = outerPatternReview?.specialPatternReviews?.filter(item =>
    ['SM6-FUDE-JI-METAL-WEALTH', 'SM6-FUDE-XIN-METAL-CLEAR', 'SM6-FUDE-YI-METAL-SEAL',
      'SM6-FUDE-YI-FOOD-CONTROLS-KILLING'].includes(item.id)) ?? [];
  for (const item of fuDeMetalRoutes) {
    const view = item.views?.[0];
    if (!view?.established) continue;
    const targets = Object.entries(natal ?? {}).filter(([, pillar]) => ['巳', '酉', '丑'].includes(pillar?.branch)
      && isBranchClash(transit.branch, pillar.branch));
    if (!targets.length) continue;
    const struck = targets.map(([key, pillar]) => `${LABEL[key]}支${pillar.branch}`).join('、');
    hits.push({ system: '外格', kind: '福德秀气金局复判', ruleId: item.id,
      effectStatus: 'condition_change_candidate', matchedBy: 'outer_pattern_transit_branch',
      transitEvidence: { stem: transit.stem, branch: transit.branch, tenGod: stemGod }, source: view.source,
      natalEvidence: '原局巳酉丑齐，按卷六该日干分支已确认。',
      sourceConditionReview: { scope: 'transit_overlay', status: 'source_condition_failed', condition: '金局成员不受冲' },
      note: `${label}支${transit.branch}冲${struck}，本层卷六清局的无冲条件不满足。原局结论及其他作用仍分列。`,
    });
  }
  const anluWater = outerPatternReview?.specialPatternReviews?.find(item => item.id === 'SM6-TIANYUAN-YISI-CAIGUANYIN')?.views?.[0];
  const anluActors = anluWater?.checks?.find(check => Array.isArray(check.actors))?.actors ?? [];
  if (anluWater?.established && anluActors.length && anluActors.every(actor =>
    actor.roots.every(root => isBranchClash(transit.branch, root.branch)))) {
    const roots = anluActors.flatMap(actor => actor.roots.map(root => `${LABEL[root.key]}支${root.branch}中${actor.stem}`));
    hits.push({ system: '外格', kind: '乙巳暗禄制火护官复判', ruleId: anluWater.id,
      effectStatus: 'condition_change_candidate', matchedBy: 'outer_pattern_transit_branch',
      transitEvidence: { stem: transit.stem, branch: transit.branch, tenGod: stemGod },
      source: anluWater.checks.find(check => check.source)?.source ?? anluWater.source,
      natalEvidence: '原局邻日水印制日巳藏丙，日巳庚官引透。',
      sourceConditionReview: { scope: 'transit_overlay', status: 'source_condition_failed', condition: '制火水印仍有未冲同干根' },
      note: `${label}支${transit.branch}冲及${roots.join('、')}，本层原有水根均受冲，须另核是否有新水根或其他救应。原局结论独立。`,
    });
  }
  const followSourceRoutes = useGods?.systems?.find(system => system.system === '从格')?.sourceRoutes ?? [];
  const winterMetal = followSourceRoutes.find(route => route.id === 'DTCW-FOL-07-WINTER-METAL' && route.established);
  if (label === '运' && winterMetal && transit.stem === '乙' && transit.branch === '未'
    && natal?.month?.branch === '丑' && hiddenStems('未', hiddenRule)?.some(root => root.stem === '乙')) {
    const targets = Object.entries(natal).filter(([, pillar]) => pillar?.branch === '丑')
      .map(([key]) => `${LABEL[key]}支丑`).join('、');
    hits.push({ system: '从格', kind: '季冬双辛金局大运复判', ruleId: winterMetal.id,
      effectStatus: 'condition_change_candidate', matchedBy: 'follow_metal_bureau_clash',
      transitEvidence: { stem: transit.stem, branch: transit.branch, tenGod: stemGod },
      source: { ...winterMetal.source, quote: '乙未运，冲破金局，木得蟠根' },
      sourceConditionReview: { scope: 'transit_overlay', status: 'source_condition_failed', condition: '金局丑位不受异支冲，乙无木根' },
      detail: `运支未冲${targets}，运未藏乙为同干根。`, natalEvidence: '原局巳酉丑金局，双辛透。',
      note: `乙未大运冲${targets}，未中乙为新增同干根，本层同时触及金局受冲与乙根回补。原局结论仍保留。`,
    });
  }
  const springEarth = followSourceRoutes.find(route => route.id === 'DTCW-FOL-07-SPRING-EARTH' && route.established);
  if (springEarth && label === '运' && ['巳', '午'].includes(transit.branch)) {
    hits.push({ system: '从势', kind: '季春财势大运附评', ruleId: springEarth.id,
      effectStatus: 'trigger_candidate', matchedBy: 'decade_fire_branch',
      transitEvidence: { stem: transit.stem, branch: transit.branch, tenGod: stemGod },
      source: { ...springEarth.source, quote: '更喜运走南方火地，秀气流行' },
      natalEvidence: '乙日辰月，四支财土，丙透发土。',
      detail: `大运支${transit.branch}属南方火地，触及季春火生土例。`,
      note: `大运支${transit.branch}按任氏例可助火生财。本条确认地支一侧，干支相悖或原局另受刑冲时继续分证。`,
    });
  }
  const renshou = outerPatternReview?.specialPatternReviews?.find(item => item.id === 'SM8-RENSHOU-YIHAI-YIYOU-01')?.views?.[0];
  const decadeElement = BRANCH_ELEMENT[transit.branch];
  if (label === '运' && natal?.month?.branch === '寅' && renshou?.established
    && ['金', '火'].includes(decadeElement) && STEM_ELEMENT[transit.stem] === decadeElement) {
    hits.push({ system: '外格', kind: '仁寿格大运附评', ruleId: renshou.id,
      effectStatus: 'trigger_candidate', matchedBy: 'decade_element',
      transitEvidence: { stem: transit.stem, branch: transit.branch, tenGod: stemGod },
      source: { ...renshou.source, quote: '乙亥日乙酉時春生仁壽格貴寅月行金火運大貴' },
      natalEvidence: '乙亥日乙酉时，寅月。', detail: `大运干支同属${decadeElement}，触及卷八附评`,
      note: `原局寅月，本步大运干支同属${decadeElement}，符合项目对金火运的明证范围。只列卷八岁运附评。`,
    });
  }
  const remoteSi = outerPatternReview?.specialPatternReviews?.find(item => item.id === 'chou-yao-si');
  for (const view of remoteSi?.views ?? []) {
    const condition = view.transitBreaks?.[transit.branch];
    if (!view.established || !condition) continue;
    const natalTargets = Object.entries(natal ?? {}).filter(([, pillar]) => pillar?.branch === '丑');
    if (!natalTargets.length) continue;
    const natalEvidence = natalTargets.map(([key]) => `${LABEL[key]}支丑`).join('、');
    hits.push({ system: '外格', kind: '丑遥巳禄岁运复判', ruleId: view.id,
      effectStatus: 'condition_change_candidate', matchedBy: 'outer_pattern_transit_branch',
      transitEvidence: { stem: transit.stem, branch: transit.branch, tenGod: stemGod },
      source: { ...view.source, quote: '忌見子絆未衝巳字塡實不過虛名虛利而已歳運同論' },
      sourceConditionReview: { scope: 'transit_overlay', status: 'source_condition_failed', condition },
      detail: `${label}支${transit.branch}触发${condition}`, natalEvidence,
      note: `${label}支${transit.branch}触发${condition}，本层卷六清局条件不满足。原局层次及其他来源仍独立。`,
    });
  }
  const damagedChou = remoteSi?.views?.find(view => view.id === 'SM6-CHOUYAO-XIN-PARTIAL-DAMAGE');
  if (damagedChou && transit.branch === '酉' && natal?.month?.branch === '申'
    && !Object.values(natal).some(pillar => ['卯', '戌', '子', '酉'].includes(pillar?.branch))) {
    hits.push({ system: '外格', kind: '丑遥巳禄岁运增援', ruleId: damagedChou.id,
      effectStatus: 'trigger_candidate', matchedBy: 'outer_pattern_transit_branch',
      transitEvidence: { stem: transit.stem, branch: transit.branch, tenGod: stemGod },
      source: { ...damagedChou.source, quote: '再見申酉得一合住巳字不致貴氣走出為妙' },
      sourceConditionReview: { scope: 'transit_overlay', status: 'local_support', condition: '酉支补同一虚巳合支' },
      detail: `${label}支酉补虚巳的合支`, natalEvidence: '原局年亥害月申，日时两丑保留。',
      note: `${label}支酉按卷六可作同一虚巳的另一合支。原局申亥害仍在，整格救应待判。`,
    });
  }

  if (useGods?.systems) {
    for (const system of useGods.systems) {
      if (system.system === '调候' && system.status === 'candidate') {
        if ((system.candidates ?? []).includes(transit.stem)) hits.push({
          system: '调候', kind: '候选引动', status: 'candidate',
          effectStatus: 'trigger_candidate',
          candidateEvidence: (system.candidateEvidence ?? []).filter(item => item.stem === transit.stem),
          detail: `${transit.stem}触及《穷通宝鉴》该月条文所提的调候候选；取用条件尚未对本盘逐项核实。`,
        });
        continue;
      }
      if (system.status !== 'ok') continue;
      // 八法的 useGod 结构并不统一：格局取用给 {god,element,stem}，调候给候选天干数组，
      // 病药给 diseases[{药}]，专旺/从格给 {want:[五行],avoid:[五行]}。故逐形分别取，不强行归一。
      const wantElements = new Set();
      const wantStems = new Set();
      if (system.useGod?.element) wantElements.add(system.useGod.element);
      if (system.useGod?.stem) wantStems.add(system.useGod.stem);
      for (const element of [].concat(system.useGod?.want ?? [])) wantElements.add(element);
      for (const stem of [].concat(system.candidates ?? [])) {
        if (STEM_ELEMENT[stem]) wantStems.add(stem);
      }
      // 病药所举之「药」是十神组名（官杀/财/印/食伤/比劫），不是天干，
      // 塞进 wantStems 再与 transit.stem 比，永远不相等，故病药从不参与触及。
      // 改为按「本步运岁的天干十神是否落在该组」判定。
      const wantGroups = new Set();
      for (const disease of system.diseases ?? []) {
        const group = TEN_GOD_GROUPS[disease.药] ?? GOD_GROUP_ALIAS[disease.药] ?? null;
        if (group) wantGroups.add(group);
      }
      const element = STEM_ELEMENT[transit.stem];
      const group = stemGod ? (TEN_GOD_GROUPS[stemGod] ?? null) : null;
      if (wantGroups.size && group && wantGroups.has(group)) {
        hits.push({
          system: system.system,
          kind: '值',
          detail: `${transit.stem}为${stemGod}，正属${system.system}所举之药（${disease_label(system)}）`,
        });
      } else if (wantStems.has(transit.stem)) {
        hits.push({
          system: system.system,
          kind: '值',
          detail: `${transit.stem}即${system.system}所举之神`,
        });
      } else if (wantElements.has(element)) {
        hits.push({
          system: system.system,
          kind: '助',
          detail: `${transit.stem}（${element}）属${system.system}所取之${element}`,
        });
      }
    }
  }
  if (pattern?.useGodStem && transit.stem === pattern.useGodStem) {
    hits.push({ system: '格局', kind: '伏吟', detail: `运岁干与用神${pattern.useGodStem}相同` });
  }
  if (quality?.hits) {
    // 只取「与本步运岁干支直接相关」的成败条目：该条涉及的神，须正是本步运岁的天干十神。
    // 原文成败条目讲的是「格中有某神」，运岁逢之才算引动；不相干的条目不应计为触及。
    for (const kind of ['成', '败', '带忌', '救应']) {
      for (const hit of quality.hits[kind] ?? []) {
        const references = getQualityTenGodReferences(hit);
        const group = stemGod ? TEN_GOD_GROUPS[stemGod] : null;
        const changesAbsence = (hit.absenceRequirements ?? []).includes(stemGod);
        const direct = stemGod && (references.exact.includes(stemGod)
          || (group && references.groups.includes(group)) || changesAbsence);
        if (!direct) continue;
        hits.push({
          system: '成败救应',
          kind: changesAbsence ? '原条件变化候选' : kind,
          ruleId: hit.id,
          source: hit.source ?? null,
          natalEvidence: hit.detail ?? null,
          transitEvidence: { stem: transit.stem, branch: transit.branch ?? null, tenGod: stemGod },
          effectStatus: changesAbsence ? 'condition_change_candidate' : 'trigger_candidate',
          ...(changesAbsence ? { conditionAssessment: 'violated_by_exposed_stem' } : {}),
          detail: `${hit.id}：${hit.text}`,
          matched: stemGod,
          ...(changesAbsence ? { absenceScope: hit.absenceScope ?? 'whole_chart' } : {}),
          matchedBy: changesAbsence ? 'absence_requirement'
            : references.exact.includes(stemGod) ? 'exact_ten_god' : 'ten_god_group',
          note: changesAbsence
            ? `本步运岁天干为${transit.stem}（${stemGod}），与原局“${hit.absenceScope === 'exposed' ? '不透' : '无'}${stemGod}”前提相反；是否改变原局${kind}条须重新核格局作用，不能沿用原局${kind}条断岁运。`
            : `本步运岁天干为${transit.stem}（${stemGod}），与该条登记的${references.exact.includes(stemGod) ? '十神' : '十神组'}相符。`,
        });
      }
    }
  }
  // 格局成败条文中有「月令刑冲」一类地支条件，不能只靠运岁天干十神匹配。
  // 此处把岁运支与原局月支的刑、冲、害、破登记为待复核线索；不把关系本身当作破格。
  if (natal?.month?.branch && transit.branch) {
    const relations = listNatalRelations({ ...natal, year: transit }).filter(item =>
      typeof item.columns === 'string'
      && (item.columns === '年柱 × 月柱' || item.columns === '月柱 × 年柱')
      && ['六冲', '相刑', '六害', '相破'].includes(item.type));
    for (const relation of relations) {
      hits.push({
        system: '格局关系',
        kind: '地支触及候选',
        status: 'candidate',
        relatedRuleId: 'jiu-xingchong-huihe',
        natalEvidence: `原局月支${natal.month.branch}`,
        transitEvidence: { stem: transit.stem, branch: transit.branch, tenGod: stemGod },
        effectStatus: 'relation_only',
        relation: relation.type,
        detail: `${label}支${transit.branch}与原局月支${natal.month.branch}见${relation.type}`,
        note: '已登记对月令的岁运关系；仍须核该格神是否受损、是否有会合或制化救应，不据此单独判破格。',
      });
    }
  }
  // 未完整实现的成败条目也可能被岁运引动；只登记“触及候选”，不冒充成败定论。
  for (const candidate of quality?.candidates ?? []) {
    const references = getQualityTenGodReferences(candidate);
    const group = stemGod ? TEN_GOD_GROUPS[stemGod] : null;
    const changesAbsence = (candidate.absenceRequirements ?? []).includes(stemGod);
    if (!stemGod || (!references.exact.includes(stemGod)
      && !(group && references.groups.includes(group)) && !changesAbsence)) continue;
    hits.push({
      system: '成败救应',
      kind: changesAbsence ? '原条件变化候选' : '候选',
      status: 'candidate',
      ruleId: candidate.id,
      source: candidate.source ?? null,
      natalEvidence: candidate.detail ?? null,
      transitEvidence: { stem: transit.stem, branch: transit.branch ?? null, tenGod: stemGod },
      effectStatus: changesAbsence ? 'condition_change_candidate' : 'trigger_candidate',
      ...(changesAbsence ? { conditionAssessment: 'violated_by_exposed_stem' } : {}),
      detail: `${candidate.id}：${candidate.text}`,
      matched: stemGod,
      ...(changesAbsence ? { absenceScope: candidate.absenceScope ?? 'whole_chart' } : {}),
      matchedBy: changesAbsence ? 'absence_requirement'
        : references.exact.includes(stemGod) ? 'exact_ten_god' : 'ten_god_group',
      implementationStatus: candidate.implementationStatus,
      note: changesAbsence
        ? `本步运岁出现${stemGod}，改变该候选规则所需的“${candidate.absenceScope === 'exposed' ? '不透' : '无'}${stemGod}”入口；须重新核对，不把原局${candidate.kind}候选直接延续到本步。`
        : `本步运岁天干为${transit.stem}（${stemGod}），触及一条未完整实现的${candidate.kind}条候选；不作格成/格败判断。`,
    });
  }
  // 原局规则若要求全盘无某神，岁运支新带入的藏干也可能改变该前提。
  // 藏干不等于透干，更不证明格局已变；这里只列出对应规则与具体藏干供复核。
  if (transit.branch && dayStem) {
    const hidden = hiddenStems(transit.branch, hiddenRule);
    if (!hidden) return { status: 'invalid_input', reason: `未知岁运支或藏干表口径：${transit.branch} / ${hiddenRule}` };
    const hiddenGods = hidden.map(item => ({ ...item, tenGod: tenGod(dayStem, item.stem) }));
    const registered = [
      ...['成', '败', '带忌', '救应'].flatMap(kind => (quality?.hits?.[kind] ?? []).map(item => ({ ...item, kind }))),
      ...(quality?.candidates ?? []),
    ];
    for (const item of registered) {
      if (item.absenceScope === 'exposed' || !(item.absenceRequirements ?? []).length) continue;
      const matched = hiddenGods.filter(entry => item.absenceRequirements.includes(entry.tenGod)
        && entry.tenGod !== stemGod);
      if (!matched.length) continue;
      hits.push({
        system: '成败救应', kind: '原条件变化候选', status: 'candidate',
        ruleId: item.id, source: item.source ?? null,
        natalEvidence: item.detail ?? null,
        transitEvidence: { stem: transit.stem, branch: transit.branch,
          hidden: matched.map(entry => ({ stem: entry.stem, tenGod: entry.tenGod, level: entry.level })) },
        effectStatus: 'condition_change_candidate', matchedBy: 'hidden_absence_requirement',
        conditionAssessment: 'hidden_stem_requires_action_review',
        absenceScope: 'whole_chart', hiddenRule,
        detail: `${item.id}：${item.text}`,
        note: `${label}支${transit.branch}按${hiddenRule}藏${matched.map(entry => `${entry.stem}（${entry.tenGod}，${entry.level}）`).join('、')}，与原局“无${matched.map(entry => entry.tenGod).join('、')}”条件有关；藏干是否发挥作用及原局${item.kind}条是否改变须另核，不能直接沿用或反转原判。`,
      });
    }
  }
  return {
    status: hits.length ? 'ok' : 'no_touch',
    stemGod,
    hits,
    summary: hits.length
      ? `触及 ${hits.length} 处：${hits.map(item => `${item.system}·${item.kind}`).join('、')}`
      : '未触及本盘已判定的用神与成败条件。',
    note: '「触及」不等于「吉/凶」。吉凶须结合该条件原本是成是败、以及所触之神是喜是忌再论。',
  };
}

/**
 * 同一流年须同时承接所在大运的前提变化。这里仅合并已经逐层核出的
 * “原条件变化候选”，不把两个触及点相加当作格成、格败或救应。
 */
export function combineActivePatternConditions(layers = []) {
  const byRule = new Map();
  for (const layer of layers) {
    for (const hit of layer?.touch?.hits ?? []) {
      if (!hit.ruleId || hit.effectStatus !== 'condition_change_candidate') continue;
      const current = byRule.get(hit.ruleId) ?? {
        ruleId: hit.ruleId,
        source: hit.source ?? null,
        status: 'condition_change_candidate',
        evidence: [],
        note: '岁运各层改变的是原局规则的入口条件；须合并核作用链，不能直接把原局成败反转。',
      };
      current.evidence.push({
        scope: layer.scope,
        pillar: layer.pillar,
        matchedBy: hit.matchedBy,
        conditionAssessment: hit.conditionAssessment ?? 'requires_review',
        absenceScope: hit.absenceScope ?? null,
        transitEvidence: hit.transitEvidence ?? null,
      });
      byRule.set(hit.ruleId, current);
    }
  }
  return [...byRule.values()].map(item => ({
    ...item,
    conditionAssessment: item.evidence.some(entry => entry.conditionAssessment === 'violated_by_exposed_stem')
      ? 'violated_by_exposed_stem' : 'hidden_stem_requires_action_review',
  }));
}

/**
 * 岁运推演主入口。
 * @param natal 原局四柱
 * @param cycles 大运数组（luck-trial 的 cycles，含 {pillar:{stem,branch},startYear,endYear}）
 * @param years 关注年份数组（可选），逐年给出流年与原局、流年与大运的作用
 * @param context {pattern, quality, useGods} 已判定的格局与用神，用于判断是否触及
 */
export function analyzeLuck(natal, cycles = [], { years = [], context = {} } = {}) {
  if (!natal?.day?.stem) return { status: 'invalid_input', reason: '缺原局日柱。' };
  const dayStem = natal.day.stem;
  const issues = [];

  const luckRows = cycles.map((entry, index) => {
    const cycle = entry ?? {};
    if ((cycle.startYear != null || cycle.endYear != null)
        && (!validYear(cycle.startYear) || !validYear(cycle.endYear) || Number(cycle.startYear) > Number(cycle.endYear))) {
      issues.push({ scope: '大运', index, code: 'invalid_interval', message: `第${index + 1}条大运缺少有效起止年，或起年晚于止年。` });
    }
    // 大运既可能传 {pillar:{stem,branch},startYear,endYear}，也可能只传 pillar:'己未'（界面即如此）。
    // 字符串不归一就取 .stem 会得 undefined，整行印成「undefinedundefined（null）」。
    const transit = normalizePillar(cycle.pillar ?? cycle);
    if (!transit) {
      issues.push({ scope: '大运', index, code: 'invalid_pillar', message: `第${index + 1}条大运干支不在六十甲子中。` });
      return {
        index: cycle.index ?? null,
        pillar: null,
        tenGod: null,
        startYear: cycle.startYear ?? null,
        endYear: cycle.endYear ?? null,
        toNatal: { status: 'invalid_input', reason: '大运干支无法识别。' },
        touch: { status: 'invalid_input' },
        relatedYears: [],
      };
    }
    const toNatal = applyToNatal(natal, transit, { label: '运' });
    const touch = touchPattern(transit, { ...context, natal, label: '运', dayStem });
    // years 的元素既可是数字，也可是 {year,pillar}；取年份须先归一，否则 Number(对象) 得 NaN。
    const yearNumbers = years
      .map(item => (typeof item === 'object' && item !== null ? item.year : item))
      .map(Number)
      .filter(Number.isFinite);
    const related = yearNumbers
      .filter(number => number >= Number(cycle.startYear) && number <= Number(cycle.endYear));
    return {
      index: cycle.index ?? null,
      pillar: `${transit.stem}${transit.branch}`,
      tenGod: tenGod(dayStem, transit.stem),
      startYear: cycle.startYear ?? null,
      endYear: cycle.endYear ?? null,
      toNatal,
      touch,
      relatedYears: related,
    };
  });

  const yearRows = years.map((year, index) => {
    // years 的元素既可是 {year,pillar}，也可是纯年份数字（脚本与测试常这么传）。
    // 纯数字原本在下一行就被判 null 丢掉，整节流年凭空消失且不报错——
    // 静默丢弃比报错更坏，故按六十甲子自推干支：公元 4 年为甲子，故 (year-4) 取模。
    const transit = typeof year === 'object' && year !== null
      ? year
      : (validYear(year) ? { year: Number(year) } : null);
    const explicit = transit && (Object.hasOwn(transit, 'pillar') || Object.hasOwn(transit, 'stem') || Object.hasOwn(transit, 'branch'));
    const transitPillar = explicit ? normalizePillar(Object.hasOwn(transit, 'pillar') ? transit.pillar : transit)
      : pillarOfYear(transit?.year);
    if (!transitPillar || transit.year != null && !validYear(transit.year)) {
      issues.push({ scope: '流年', index, code: explicit && !transitPillar ? 'invalid_pillar' : 'invalid_year',
        message: explicit && !transitPillar ? `第${index + 1}条流年指定干支不在六十甲子中。` : `第${index + 1}条流年年份无效。` });
      return null;
    }
    const matchingCycles = cycles.filter(cycle => {
      if (!cycle || !normalizePillar(cycle.pillar ?? cycle)) return false;
      if (!validYear(cycle.startYear) || !validYear(cycle.endYear) || transit.year == null) return false;
      const start = Number(cycle.startYear);
      const end = Number(cycle.endYear);
      return Number(transit.year) >= start && Number(transit.year) <= end;
    });
    const luck = matchingCycles.length === 1 ? matchingCycles[0] : null;
    const toNatal = applyToNatal(natal, transitPillar, { label: '岁' });
    const toLuck = luck
      ? judgeLuckRelation(normalizePillar(luck.pillar ?? luck) ?? {}, transitPillar)
      : matchingCycles.length > 1 ? { status: 'overlapping_cycles', reason: '该年对应多个大运区间，运岁合看待确定所属大运。' }
        : { status: 'no_luck', reason: '该年不在已提供的大运区间内。' };
    const touch = touchPattern(transitPillar, { ...context, natal, label: '岁', dayStem });
    const luckPillar = luck ? normalizePillar(luck.pillar ?? luck) : null;
    const luckTouch = luckPillar
      ? touchPattern(luckPillar, { ...context, natal, label: '运', dayStem }) : null;
    const activeConditionChanges = combineActivePatternConditions([
      ...(luckPillar ? [{ scope: '大运', pillar: pillarText(luckPillar), touch: luckTouch }] : []),
      { scope: '流年', pillar: pillarText(transitPillar), touch },
    ]);
    return {
      year: transit.year ?? null,
      pillar: `${transitPillar.stem}${transitPillar.branch}`,
      tenGod: tenGod(dayStem, transitPillar.stem),
      luckPillar: luck ? pillarText(normalizePillar(luck.pillar ?? luck)) : null,
      toNatal,
      toLuck,
      touch,
      activeConditionChanges,
    };
  }).filter(Boolean);

  return {
    status: 'ok',
    dayMaster: { stem: dayStem, element: STEM_ELEMENT[dayStem] },
    luck: luckRows,
    years: yearRows,
    issues,
    order: ['原局', '大运作用于原局', '流年作用于原局', '流年与大运', '流月引动', '流日流时细化'],
    note: '本模块只列作用关系与触及点，不合成吉凶结论。流月/流日/流时的细化由 flow-trial 提供干支，'
      + '其与原局的作用可继续调用 applyToNatal。',
    sources: [LUCK_SOURCES.dayun, LUCK_SOURCES.suiyun],
  };
}

/** 「庚寅」→ {stem:'庚',branch:'寅'}；不合干支则返回 null。 */
function splitPillar(text) {
  if (typeof text !== 'string' || text.length !== 2) return null;
  const [stem, branch] = [text[0], text[1]];
  if (pillarPosition(stem, branch) === null) return null;
  return { stem, branch };
}

/**
 * 把各种形状的干支归一成 {stem,branch}。
 * 岁运数据有三种来源：luck-trial 的 {pillar:{stem,branch}}、界面传的 pillar:'己未'、
 * 以及直接的 {stem,branch}。三种都要认，认不出返回 null 而不是拼出 undefined。
 */
function normalizePillar(value) {
  if (!value) return null;
  if (typeof value === 'string') return splitPillar(value);
  if (typeof value === 'object') {
    if (value.stem && value.branch) {
      if (pillarPosition(value.stem, value.branch) === null) return null;
      return { stem: value.stem, branch: value.branch };
    }
    if (typeof value.pillar === 'string') return splitPillar(value.pillar);
  }
  return null;
}

/** 干支文本；归一失败返回 null，不返回 'undefinedundefined'。 */
function pillarText(value) {
  const pillar = normalizePillar(value);
  return pillar ? `${pillar.stem}${pillar.branch}` : null;
}

/** 公历年 → 该年干支。公元 4 年为甲子，故 (year-4) 对 10/12 取模即得。 */
function pillarOfYear(year) {
  const value = Number(year);
  if (!validYear(year)) return null;
  return {
    stem: STEMS[((value - 4) % 10 + 10) % 10],
    branch: BRANCHES[((value - 4) % 12 + 12) % 12],
  };
}

function validYear(year) {
  return (typeof year === 'number' || typeof year === 'string' && /^\d+$/u.test(year))
    && Number.isSafeInteger(Number(year)) && Number(year) >= 1;
}

function activeLayerTouches(natal, context, dayStem, layers) {
  return layers.flatMap(([scope, value]) => {
    const pillar = normalizePillar(value);
    if (!pillar) return [];
    return [{ scope, pillar: pillarText(pillar),
      touch: touchPattern(pillar, { ...context, natal, label: scope, dayStem }) }];
  });
}

/**
 * 流月引动：一年十二个节令月，逐月列与原局的作用与触及。
 *
 * 只做「引动」一层，即该月干支与原局何字发生何种关系、是否触及已判定的用神与成败条件。
 * 不判该月吉凶——原文于此只言「月令者，天元也」，未立按月断吉凶的条文。
 *
 * @param natal 原局四柱
 * @param year 公历年
 * @param ruleVersion 流运试算规则版本
 * @param context {pattern, quality, useGods, luckPillar, yearPillar}
 *   luckPillar/yearPillar 给出时，另算该月与所在大运、流年的作用；
 *   不给则只算与原局的作用，且明说缺了哪一层，不留空白让人以为是「无作用」。
 */
export function analyzeFlowMonths(natal, year, ruleVersion, context = {}) {
  if (!natal?.day?.stem) return { status: 'invalid_input', reason: '缺原局日柱。' };
  let months;
  try {
    months = listFlowMonths(year, ruleVersion);
  } catch (error) {
    return { status: 'invalid_input', reason: error.message };
  }
  const dayStem = natal.day.stem;
  const upperTouches = activeLayerTouches(natal, context, dayStem,
    [['大运', context.luckPillar], ['流年', context.yearPillar]]);
  const rows = months.map(month => {
    const transit = splitPillar(month.pillar);
    const toNatal = applyToNatal(natal, transit, { label: '月' });
    const touch = touchPattern(transit, { ...context, natal, label: '月', dayStem });
    // 层级作用：月与所在大运、所在流年。
    // 先前只算 toNatal，流月与运年之间完全不发生关系，等于把「流月引动」
    // 当成孤立的一个月看，读者会以为流月不论运年。原文虽未立按月断吉凶之条，
    // 但层级之间确有作用，故按已有同一套四例（战冲和好生）如实列出。
    const toLuck = context.luckPillar
      ? judgeLuckRelation(context.luckPillar, transit)
      : { status: 'no_luck', reason: '未提供该月所在大运，月与运一层无从对照。' };
    const toYear = context.yearPillar
      ? judgeLuckRelation(context.yearPillar, transit)
      : { status: 'no_year', reason: '未提供该月所在流年，月与年一层无从对照。' };
    return {
      name: month.name,
      pillar: month.pillar,
      tenGod: tenGod(dayStem, transit.stem),
      beginsAt: month.beginsAt,
      endsBefore: month.endsBefore,
      toNatal,
      toLuck,
      toYear,
      touch,
      activeConditionChanges: combineActivePatternConditions([
        ...upperTouches, { scope: '流月', pillar: month.pillar, touch },
      ]),
    };
  });
  return {
    status: 'ok',
    year,
    months: rows,
    touchedCount: rows.filter(row => row.touch.status === 'ok').length,
    layers: {
      toNatal: 'ok',
      toLuck: context.luckPillar ? 'ok' : 'missing_luck',
      toYear: context.yearPillar ? 'ok' : 'missing_year',
    },
    note: '流月只列引动与触及，不判该月吉凶。原文于此只言「月令者，天元也」，未立按月断吉凶之条。'
      + (context.luckPillar && context.yearPillar
        ? '逐月另列与所在大运（toLuck）、所在流年（toYear）的作用。'
        : '本次未同时给出所在大运与流年，缺的那一层各月标 no_luck / no_year，不当作「无作用」。'),
  };
}

/**
 * 流日细化：逐日列与原局的作用。日数可达六十余，故只做 applyToNatal，
 * 触及判定另按「触及者单列」的方式给，避免每行都带一份完整 touch 结构。
 *
 * context 可给 pattern/quality/useGods 与 monthPillar / yearPillar / luckPillar，另算日与所在流月、流年、大运的作用。
 * 不给则各层标 no_*，不当作「无作用」。
 */
export function analyzeFlowDays(natal, year, monthIndex, ruleVersion, context = {}) {
  if (!natal?.day?.stem) return { status: 'invalid_input', reason: '缺原局日柱。' };
  let days;
  try {
    days = listFlowDays(year, monthIndex, ruleVersion);
  } catch (error) {
    return { status: 'invalid_input', reason: error.message };
  }
  const dayStem = natal.day.stem;
  const upperTouches = activeLayerTouches(natal, context, dayStem,
    [['大运', context.luckPillar], ['流年', context.yearPillar], ['流月', context.monthPillar]]);
  const rows = days.map(day => {
    const transit = splitPillar(day.pillar);
    const touch = touchPattern(transit, { ...context, natal, label: '日', dayStem });
    const toNatal = applyToNatal(natal, transit, { label: '日' });
    return {
      date: day.date,
      pillar: day.pillar,
      tenGod: tenGod(dayStem, transit.stem),
      beginsAt: day.beginsAt,
      endsBefore: day.endsBefore,
      toNatal,
      summary: toNatal.summary,
      toMonth: context.monthPillar
        ? judgeLuckRelation(context.monthPillar, transit)
        : { status: 'no_month', reason: '未提供该日所在流月，日与月一层无从对照。' },
      toYear: context.yearPillar
        ? judgeLuckRelation(context.yearPillar, transit)
        : { status: 'no_year', reason: '未提供该日所在流年，日与年一层无从对照。' },
      toLuck: context.luckPillar
        ? judgeLuckRelation(context.luckPillar, transit)
        : { status: 'no_luck', reason: '未提供该日所在大运，日与运一层无从对照。' },
      touch: touch.status === 'ok' ? touch.summary : null,
      touchDetails: touch,
      activeConditionChanges: combineActivePatternConditions([
        ...upperTouches, { scope: '流日', pillar: day.pillar, touch },
      ]),
    };
  });
  return {
    status: 'ok',
    year,
    monthIndex,
    days: rows,
    touchedCount: rows.filter(row => row.touch).length,
    layers: {
      toMonth: context.monthPillar ? 'ok' : 'missing_month',
      toYear: context.yearPillar ? 'ok' : 'missing_year',
      toLuck: context.luckPillar ? 'ok' : 'missing_luck',
    },
    note: '流日逐日列出，只标作用与触及；触及者已在 touch 字段标出，其余留空，不表示「无事」。',
  };
}

/**
 * 流时细化：一日十三段（子时跨两日者按流运试算规则分段），逐段列与原局的作用。
 *
 * context 可给 pattern/quality/useGods 与 dayPillar / monthPillar / yearPillar / luckPillar，另算时与各上层的作用。
 * 时与日同柱者不必再算（同一字自比），故 toDay 只在时柱与日柱不同时给出。
 */
export function analyzeFlowHours(natal, date, ruleVersion, context = {}) {
  if (!natal?.day?.stem) return { status: 'invalid_input', reason: '缺原局日柱。' };
  let hours;
  let monthSegments;
  try {
    hours = listFlowHours(date, ruleVersion);
    const year = Number(String(date).slice(0, 4));
    monthSegments = [
      ...listFlowMonths(year - 1, ruleVersion).map(month => ({ ...month, solarYear: year - 1 })),
      ...listFlowMonths(year, ruleVersion).map(month => ({ ...month, solarYear: year })),
    ];
  } catch (error) {
    return { status: 'invalid_input', reason: error.message };
  }
  const dayStem = natal.day.stem;
  const rows = hours.map(hour => {
    const transit = splitPillar(hour.pillar);
    // 晚子时可能归属次日，须按每段实际日柱核对，不能把界面传入的单一日柱
    // 套到整天十三个时段。
    const actualDay = hour.dayPillar ? splitPillar(hour.dayPillar) : context.dayPillar;
    const monthAtStart = monthSegments.find(month => month.beginsAt <= hour.beginsAt
      && hour.beginsAt < month.endsBefore);
    const crossing = monthSegments.find(month => hour.beginsAt < month.beginsAt
      && month.beginsAt < hour.endsBefore);
    const actualMonth = monthAtStart ? splitPillar(monthAtStart.pillar) : context.monthPillar;
    const actualYear = monthAtStart ? pillarOfYear(monthAtStart.solarYear) : context.yearPillar;
    const touch = touchPattern(transit, { ...context, natal, label: '时', dayStem });
    const toNatal = applyToNatal(natal, transit, { label: '时' });
    const upperTouches = activeLayerTouches(natal, context, dayStem, [
      ['大运', context.luckPillar], ['流年', actualYear], ['流月', actualMonth], ['流日', actualDay],
    ]);
    return {
      pillar: hour.pillar,
      dayPillar: hour.dayPillar,
      tenGod: tenGod(dayStem, transit.stem),
      beginsAt: hour.beginsAt,
      endsBefore: hour.endsBefore,
      toNatal,
      summary: toNatal.summary,
      toDay: actualDay
        ? judgeLuckRelation(actualDay, transit)
        : { status: 'no_day', reason: '未提供该时所在流日，时与日一层无从对照。' },
      toMonth: crossing
        ? { status: 'crosses_month_boundary',
          reason: `本时段跨${crossing.name}交节（${crossing.beginsAt}），前后月柱不同，须按交节时刻分段。`,
          beforePillar: monthAtStart?.pillar ?? null, afterPillar: crossing.pillar,
          boundaryAt: crossing.beginsAt }
        : actualMonth
        ? judgeLuckRelation(actualMonth, transit)
        : { status: 'no_month', reason: '未提供该时所在流月，时与月一层无从对照。' },
      toYear: crossing?.name === '立春'
        ? { status: 'crosses_year_boundary',
          reason: `本时段跨立春（${crossing.beginsAt}），前后年柱不同，须按交节时刻分段。`,
          beforePillar: monthAtStart ? pillarText(pillarOfYear(monthAtStart.solarYear)) : null,
          afterPillar: pillarText(pillarOfYear(crossing.solarYear)), boundaryAt: crossing.beginsAt }
        : actualYear
        ? judgeLuckRelation(actualYear, transit)
        : { status: 'no_year', reason: '未提供该时所在流年，时与年一层无从对照。' },
      toLuck: context.luckPillar
        ? judgeLuckRelation(context.luckPillar, transit)
        : { status: 'no_luck', reason: '未提供该时所在大运，时与运一层无从对照。' },
      touch: touch.status === 'ok' ? touch.summary : null,
      touchDetails: touch,
      activeConditionChanges: combineActivePatternConditions([
        ...upperTouches, { scope: '流时', pillar: hour.pillar, touch },
      ]),
      activeConditionStatus: crossing ? 'boundary_split_required' : 'layered_candidate',
    };
  });
  return {
    status: 'ok',
    date,
    hours: rows,
    touchedCount: rows.filter(row => row.touch).length,
    layers: {
      toDay: rows.every(row => row.toDay?.status !== 'no_day') ? 'ok' : 'missing_day',
      toMonth: rows.some(row => row.toMonth?.status === 'crosses_month_boundary')
        ? 'boundary_split_required'
        : rows.every(row => row.toMonth?.status !== 'no_month') ? 'ok' : 'missing_month',
      toYear: rows.some(row => row.toYear?.status === 'crosses_year_boundary')
        ? 'boundary_split_required'
        : rows.every(row => row.toYear?.status !== 'no_year') ? 'ok' : 'missing_year',
      toLuck: context.luckPillar ? 'ok' : 'missing_luck',
    },
    note: '流时只列作用与触及。原文未立按时辰断吉凶之条，本节不作吉凶判断。',
  };
}
