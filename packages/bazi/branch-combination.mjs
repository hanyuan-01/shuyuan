// 地支成局检查：三合、三会。
//
// 用途有二，都要求「成局」这个事实而不是五行占比近似：
//   1. 从格。《渊海子平》〈弃命从杀论〉：「弃命从财，须要会财。弃命从杀，须要会杀。」
//      「会」指地支成局，只看天干与占比并不等于会。
//   2. 专旺。《子平真诠》〈论用神〉：「四柱之气势，偏于一方其势不可逆。」
//      一方之势须成方成局，本模块只回答「三支是否齐见成局」这一事实问题，
//      不作是否成立专旺的判断。
//
// 本模块只列事实，不用来直接下结论：成局与否是条件之一，其余条件另在各法内逐条核。
const TRIPLES = [
  { type: '三合', characters: '申子辰', element: '水', label: '水局' },
  { type: '三合', characters: '寅午戌', element: '火', label: '火局' },
  { type: '三合', characters: '亥卯未', element: '木', label: '木局' },
  { type: '三合', characters: '巳酉丑', element: '金', label: '金局' },
];

const MEETINGS = [
  { type: '三会', characters: '寅卯辰', element: '木', label: '东方木' },
  { type: '三会', characters: '巳午未', element: '火', label: '南方火' },
  { type: '三会', characters: '申酉戌', element: '金', label: '西方金' },
  { type: '三会', characters: '亥子丑', element: '水', label: '北方水' },
];

export const COMBINATION_SOURCES = Object.freeze({
  triple: {
    book: '三命通会', chapter: '卷二〈论支元三合〉',
    url: 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷02',
    quote: '三合者，申子辰合水局，寅午戌合火局，亥卯未合木局，巳酉丑合金局。',
  },
  meeting: {
    book: '滴天髓阐微', chapter: '〈方局〉',
    url: 'https://ctext.org/wiki.pl?chapter=826601&if=en',
    quote: '方是方兮局是局，方要得方莫混局。',
  },
});

const POSITION_LABEL = { year: '年支', month: '月支', day: '日支', hour: '时支' };

/**
 * 四支中已齐见的三合、三会。
 * 只认三支齐见，不把半合、拱合算作「会」——从格原文所要求的「会」是成局。
 */
export function listBranchCombinations(pillars) {
  const entries = ['year', 'month', 'day', 'hour']
    .map(key => [key, pillars?.[key]?.branch])
    .filter(([, branch]) => Boolean(branch));
  const branches = entries.map(([, branch]) => branch);
  const out = [];
  for (const group of [...TRIPLES, ...MEETINGS]) {
    const chars = [...group.characters];
    if (!chars.every(branch => branches.includes(branch))) continue;
    out.push({
      type: group.type,
      characters: group.characters,
      element: group.element,
      label: group.label,
      positions: entries.filter(([, branch]) => chars.includes(branch))
        .map(([key]) => POSITION_LABEL[key]),
      source: group.type === '三合' ? COMBINATION_SOURCES.triple : COMBINATION_SOURCES.meeting,
    });
  }
  return out;
}

/**
 * 指定五行是否已成局。
 * @param {object} pillars 四柱
 * @param {string} element 目标五行
 * @param {object} [options] options.types 限定只认 ['三合'] 或 ['三会']
 */
export function combinationOfElement(pillars, element, options = {}) {
  const types = options.types ?? ['三合', '三会'];
  return listBranchCombinations(pillars).find(item => item.element === element && types.includes(item.type)) ?? null;
}
