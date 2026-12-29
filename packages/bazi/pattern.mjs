// 月令格局取格。
// 依据：《子平真诠》论用神（专求月令）、论用神变化（本气不透则次气作主）、
// 论杂气如何取用（透干会取其清者用之）、论建禄月劫、论阳刃。
// 本模块只做「取格」这一步：格名、取格依据、候选、变化、纯杂。
// 成败救应与格局高低在 pattern-quality.mjs，两者分开以便逐条校对。
import {
  BRANCHES, STEMS, STEM_ELEMENT, BRANCH_ELEMENT, ELEMENTS, DEFAULT_HIDDEN_RULE,
  elementRelation, tenGod, hiddenStems, hiddenWeights, HIDDEN_STEM_RULE_SETS,
} from './stem-branch.mjs';
import {
  LU_BRANCH, YANG_REN_BRANCH, isLuMonth, isYangRenMonth, isStoreBranch, isDayRen,
  monthCommander, DEFAULT_MONTH_COMMAND_RULE,
} from './month-command.mjs';
import { listNatalRelations } from './relations-trial.mjs';
import { reviewOuterPatterns } from './outer-patterns.mjs';
import { validatePatternInput } from './input-validation.mjs';
import { computeNatalFacts } from './natal-facts.mjs';

export const ZIPING_ORIGIN = 'https://changxianyi.com/guji/ziping/wz-20260914/';
const chapterUrl = number => `${ZIPING_ORIGIN}chapter-${String(number).padStart(3, '0')}/`;
const src = (book, chapter, number) => ({
  book, chapter, url: chapterUrl(number),
  edition: '常先电子参考本 wz-20260914',
  textLayerStatus: 'unadjudicated',
  textLayerNote: '电子录文可定位；正文与后人解释尚未逐段辨明，未核定为沈氏正文。',
});

export const PATTERN_SOURCES = Object.freeze({
  monthOnly: src('子平真诠', '论用神', 9),
  successFailure: src('子平真诠', '论用神成败救应', 10),
  variation: src('子平真诠', '论用神变化', 11),
  purity: src('子平真诠', '论用神纯杂', 12),
  rank: Object.freeze({
    ...src('子平真诠', '论用神格局高低', 13),
    edition: '常先电子参考本 wz-20260914',
    textLayerStatus: 'unadjudicated',
    textLayerNote: '电子录文可定位；正文与后人解释尚未逐段辨明，未核定为沈氏正文。',
  }),
  mixedQi: src('子平真诠', '论杂气如何取用', 17),
  fourFavorable: src('子平真诠', '论四吉神能破格', 19),
  fourOminous: src('子平真诠', '论四凶神能成格', 20),
  luMonth: src('子平真诠', '论建禄月劫', 46),
  yangRen: src('子平真诠', '论阳刃', 44),
  yangRenYuanhai: Object.freeze({
    book: '渊海子平', chapter: '论阳刃', url: 'https://zh.wikisource.org/wiki/淵海子平',
  }),
  xiangShen: src('子平真诠', '论相神紧要', 16),
  sixRelatives: src('子平真诠', '论宫分用神配六亲', 24),
  // 原文逐句对照
  quotes: Object.freeze({
    monthOnly: '八字用神，专求月令，以日干配月令地支，而生克不同，格局分焉。',
    favorable: '财官印食，此用神之善而顺用之者也；煞伤劫刃，用神之不善而逆用之者也。',
    noUsefulGod: '然亦有月令无用神者……如木生寅卯，日与月同，本身不可为用，必看四柱有无财官煞食透干会支，另取用神；然终以月令为主，然后寻用，是建禄月劫之格，非用而即用神也。',
    variation: '即以寅论，甲为本主，如郡之有府，丙其长生，如郡之有同知……假使寅月为提，不透甲而透丙，则如知府不临郡，而同知得以作主。此变化之由也。',
    mixedQi: '四墓者，杂气也……透干会取其清者用之，杂而不杂也。',
    mixedQiMethod: '何谓透干？如甲生辰月，透戊则用偏财，透癸则用正印，透乙则用月劫是也。何谓会支？如甲生辰月，逢申与子会局，则用水印是也。一透则一用，兼透则兼用，透而又会，则透与会并用。',
    luMonth: '建禄者，月建逢禄堂也，禄即是劫……故建禄与月劫，可同一格，不必加分，皆以透干支，别取财官煞食为用。',
    // 《子平真诠》〈论阳刃〉原文如此；「五阳有刃、五阴无刃」是《渊海子平》〈论阳刃〉的说法，
    // 两书同旨而字句不同，分别记录，不混为一句。
    yangRen: '阳刃者，劫我正财之神，乃正财之七煞也。禄前一位，惟五阳有之，故为阳刃。',
    yangRenYuanhai: '甲丙戊庚壬五阳有刃，乙丁己辛癸五阴无刃。',
    purityGood: '何谓纯？互用而两相得者是也。',
    purityMixed: '何谓杂？互用而两不相谋者是也。',
    commander: '支中所藏者主命，谓之人元，名为司事之神，以命术言之，为月令用神。',
  }),
});

// 十格：财官印食四吉（顺用），煞伤劫刃四凶（逆用），加偏印、阳刃、建禄月劫的细分。
// 《子平真诠》以「财」「印」并称正偏，故格名保留正偏，另标顺逆。
const FAVORABLE = new Set(['正官', '正财', '偏财', '正印', '偏印', '食神']);
const UNFAVORABLE = new Set(['七杀', '伤官', '劫财', '阳刃']);
export const PATTERN_NAMES = Object.freeze([
  '正官格', '七杀格', '正财格', '偏财格', '正印格', '偏印格',
  '食神格', '伤官格', '阳刃格', '建禄格', '月劫格', '杂气格',
]);

const CHART_FACT_COLUMNS = Object.freeze(['year', 'month', 'day', 'hour']);
const CHART_FACT_LABELS = Object.freeze({ year: '年', month: '月', day: '日', hour: '时' });

// Distinguish a complete chart-facts table from a partial or internally
// inconsistent object before downstream rules treat an unobserved god/root as absent.
export function hiddenFactsIntegrity(facts) {
  const hidden = facts?.hidden;
  const branches = facts?.branches;
  if (!hidden || typeof hidden !== 'object' || !branches
    || !CHART_FACT_COLUMNS.every(key => typeof branches[key] === 'string'
      && Array.isArray(hidden[key]) && hidden[key].length > 0
      && hidden[key].every(item => typeof item?.stem === 'string'
        && typeof item?.tenGod === 'string'))) {
    return { complete: false, reason: '四柱或藏干明细不完整。' };
  }

  // Older callers that provide a structurally complete facts object without a
  // declared table retain compatibility. Product-generated facts always declare
  // the selected table and therefore receive exact branch-by-branch verification.
  if (!facts.hiddenRule) return { complete: true, reason: null };
  const table = HIDDEN_STEM_RULE_SETS[facts.hiddenRule];
  if (!table) return { complete: false, reason: `藏干表口径未知（${facts.hiddenRule}）。` };
  const visible = facts.visible;
  if (!Array.isArray(visible) || !['year', 'month', 'hour'].every(key =>
    visible.some(item => item?.key === key && typeof item.stem === 'string'
      && item.tenGod === tenGod(facts.dayStem, item.stem)))) {
    return { complete: false, reason: '透干明细不完整或与日干十神不符。' };
  }
  for (const key of CHART_FACT_COLUMNS) {
    const expected = table[branches[key]];
    const actual = hidden[key].map(item => item.stem);
    if (!expected || expected.length !== actual.length
      || expected.some((stem, index) => stem !== actual[index])) {
      return { complete: false, reason: `${CHART_FACT_LABELS[key]}支${branches[key]}的藏干明细与${facts.hiddenRule}表不符。` };
    }
    if (hidden[key].some(item => item.tenGod !== tenGod(facts.dayStem, item.stem))) {
      return { complete: false, reason: `${CHART_FACT_LABELS[key]}支藏干十神与日干不符。` };
    }
  }

  const observedGods = new Set([
    ...visible.map(item => item.tenGod),
    ...CHART_FACT_COLUMNS.flatMap(key => hidden[key].map(item => item.tenGod)),
  ]);
  const summaryAgrees = facts.tenGods instanceof Set
    && observedGods.size === facts.tenGods.size
    && [...observedGods].every(name => facts.tenGods.has(name));
  if (!summaryAgrees) return { complete: false, reason: '透藏明细与十神汇总不一致。' };
  return { complete: true, reason: null };
}

const tenGodToPattern = god => {
  if (god === '正官') return '正官格';
  if (god === '七杀') return '七杀格';
  if (god === '正财') return '正财格';
  if (god === '偏财') return '偏财格';
  if (god === '正印') return '正印格';
  if (god === '偏印') return '偏印格';
  if (god === '食神') return '食神格';
  if (god === '伤官') return '伤官格';
  // 《论杂气如何取用》原文：「何谓透干？如甲生辰月，透戊则用偏财，透癸则用正印，透乙则用月劫是也。」
  // 故四库透出劫财之神，格名作「月劫格」，不是无名之格。
  if (god === '劫财') return '月劫格';
  return null;
};

// 只给原文明列的善神/凶神标顺逆。其他十神（尤其比肩）不因“不在顺用集合”
// 就自动落入逆用；顺逆未有明文分类时必须保留未定。
const useDirection = god => FAVORABLE.has(god)
  ? '顺用'
  : UNFAVORABLE.has(god) ? '逆用' : '顺逆未定（原文未归入顺用或逆用四类）';

/** 顺逆是月令用神的取用方向，不是岁运顺排/逆排，也不直接判格局成败。 */
export function explainUseDirection(direction) {
  if (direction === '顺用') return {
    label: '顺用',
    meaning: '按善神的本格条件顺其所喜取用；具体仍须依格类核验，不能只因出现相关十神就算成格。',
    source: PATTERN_SOURCES.monthOnly,
    quote: PATTERN_SOURCES.quotes.favorable,
  };
  if (direction === '逆用') return {
    label: '逆用',
    meaning: '按该格专条对凶神作制伏、化泄、合去或转用等处理；“逆用”不是逆排大运，也不等于格局已败或已成。',
    source: PATTERN_SOURCES.monthOnly,
    quote: PATTERN_SOURCES.quotes.favorable,
  };
  return {
    label: direction ?? '顺逆未定',
    meaning: '本格未能归入本篇所列顺用或逆用类型；保留门派口径与待核状态，不自行补定方向。',
    source: PATTERN_SOURCES.monthOnly,
    quote: PATTERN_SOURCES.quotes.favorable,
  };
}

// 不用「杂气格」掩盖未识别的格神。杂气是月令类别，不能代替具体格名。
const patternNameOf = god => tenGodToPattern(god) ?? null;

// 三合、三会：用于「会支」判定。与 relations-trial 同表，但这里只关心月支参与与否。
const SAN_HE = [
  { branches: ['申', '子', '辰'], element: '水', name: '申子辰水局', wang: '子' },
  { branches: ['寅', '午', '戌'], element: '火', name: '寅午戌火局', wang: '午' },
  { branches: ['亥', '卯', '未'], element: '木', name: '亥卯未木局', wang: '卯' },
  { branches: ['巳', '酉', '丑'], element: '金', name: '巳酉丑金局', wang: '酉' },
];
const SAN_HUI = [
  { branches: ['寅', '卯', '辰'], element: '木', name: '寅卯辰东方木' },
  { branches: ['巳', '午', '未'], element: '火', name: '巳午未南方火' },
  { branches: ['申', '酉', '戌'], element: '金', name: '申酉戌西方金' },
  { branches: ['亥', '子', '丑'], element: '水', name: '亥子丑北方水' },
];

export function listCombinations(branches) {
  const present = Object.entries(branches).filter(([, branch]) => typeof branch === 'string');
  const found = [];
  for (const group of [...SAN_HE, ...SAN_HUI]) {
    const hits = group.branches.filter(branch => present.some(([, b]) => b === branch));
    if (hits.length === 3) {
      found.push({
        type: group.wang !== undefined ? '三合' : '三会',
        name: group.name,
        label: `${group.name}（${group.wang !== undefined ? '三合' : '三会'}成局）`,
        element: group.element,
        branches: group.branches,
        positions: present.filter(([, b]) => group.branches.includes(b)).map(([key]) => key),
        complete: true,
        involvesMonth: present.some(([key, b]) => key === 'month' && group.branches.includes(b)),
      });
    } else if (hits.length === 2) {
      // 三合半合须带旺神（子午卯酉）方成半合；只带生墓二支而无旺神者为拱合，
      // 古法两者力道不同，故分开标注，不并作一类。
      const isHe = group.wang !== undefined;
      const hasWang = isHe && hits.includes(group.wang);
      const type = isHe ? (hasWang ? '半合参考' : '拱合参考') : '半会参考';
      found.push({
        type,
        name: group.name,
        label: `${hits.join('')}${type === '半合参考' ? '半合' : type === '拱合参考' ? '拱合' : '半会'}${group.element}（缺${group.branches.filter(branch => !hits.includes(branch)).join('')}）`,
        element: group.element,
        branches: group.branches,
        present: hits,
        missing: group.branches.filter(branch => !hits.includes(branch)),
        positions: present.filter(([, b]) => group.branches.includes(b)).map(([key]) => key),
        complete: false,
        involvesMonth: present.some(([key, b]) => key === 'month' && group.branches.includes(b)),
      });
    }
  }
  return found;
}

const combinationLabel = item => item?.label ?? item?.name ?? '会合关系待明';

// 把排盘四柱整理成「盘面事实」，后续取格与成败判定都只读这一层，便于复核。
export function chartFacts(pillars, { hiddenRule, monthCommandRule = DEFAULT_MONTH_COMMAND_RULE } = {}) {
  const natalFacts = computeNatalFacts(pillars, { hiddenRule, monthCommandRule });
  const dayStem = pillars.day.stem;
  const dayElement = STEM_ELEMENT[dayStem];
  const stems = { year: pillars.year.stem, month: pillars.month.stem, day: dayStem, hour: pillars.hour?.stem };
  const branches = { year: pillars.year.branch, month: pillars.month.branch, day: pillars.day.branch, hour: pillars.hour?.branch };

  const visible = natalFacts.visible.filter(item => item.exposed)
    .map(item => ({ key: item.key, stem: item.stem, tenGod: item.tenGod }));
  const hidden = {};
  for (const key of ['year', 'month', 'day', 'hour']) {
    const entries = natalFacts.hidden.byPillar[key];
    if (!entries) continue;
    hidden[key] = entries.map((item, index) => ({
      ...item,
      weight: hiddenWeights(entries.length)[index],
    }));
  }

  const count = {};
  const bump = (god, amount) => { count[god] = (count[god] ?? 0) + amount; };
  for (const item of visible) bump(item.tenGod, 1);
  for (const key of Object.keys(hidden)) {
    for (const item of hidden[key]) bump(item.tenGod, item.weight);
  }

  const tenGods = new Set([...visible.map(item => item.tenGod),
    ...Object.values(hidden).flat().map(item => item.tenGod)]);
  const visibleGods = new Set(visible.map(item => item.tenGod));
  const monthMainStem = hiddenStems(branches.month, DEFAULT_HIDDEN_RULE)[0]?.stem ?? null;
  const luMonth = isLuMonth(dayStem, branches.month);
  const yangRenMonth = isYangRenMonth(dayStem, branches.month);
  const monthRobbery = !isStoreBranch(branches.month) && !luMonth && !yangRenMonth
    && tenGod(dayStem, monthMainStem) === '劫财';

  return {
    dayStem, dayElement, stems, branches, visible, visibleGods, hidden, tenGods, count,
    hiddenRule: hiddenRule ?? DEFAULT_HIDDEN_RULE,
    // 高低篇的“合伤存官”“劫与煞作合”须核对具体透干是否构成五合，
    // 将原局关系事实并入 facts，避免只按十神共现冒称有情。
    relations: natalFacts.relations,
    monthBranch: branches.month,
    monthHidden: hidden.month ?? [],
    monthTable: natalFacts.month.table,
    monthMainQi: natalFacts.month.mainQi,
    roots: natalFacts.roots,
    combinations: listCombinations(branches),
    luMonth,
    yangRenMonth,
    // 月劫分类固定按月令本气与日干阴阳关系识别；不可随司令表的藏干排列改变。
    monthRobbery,
    storeMonth: isStoreBranch(branches.month),
    // 日刃只记事实，不参与取格：《子平真诠》无此目，仅《渊海子平》〈论日刃〉三格。
    dayRen: isDayRen(dayStem, branches.day),
    elementOf: stem => STEM_ELEMENT[stem],
    relationOf: stem => elementRelation(dayElement, STEM_ELEMENT[stem]),
  };
}

// 某个天干是否透出（出现在年、月、时干；日干自身不算透，因日干即我）。
const visibleAt = (facts, stem) => facts.visible.filter(item => item.stem === stem).map(item => item.key);

// 日刃只作事实记录，不参与取格。见 month-command.mjs 中 DAY_REN_PILLAR 注释。
function dayRenField(facts) {
  return facts.dayRen
    ? {
      dayRen: true,
      dayRenNote: '日支为刃（日刃）。《渊海子平》〈论日刃〉：「日刃有戊午、丙午、壬子也，与阳刃同法。」'
        + '《子平真诠》全书无日刃一目，故本版不据此改格，只记事实；遇原文以日刃论者，须另按该书取法对照。',
      dayRenSource: { book: '渊海子平', chapter: '论日刃' },
    }
    : { dayRen: false };
}

function branchGodOf(facts, stem) {
  return tenGod(facts.dayStem, stem);
}

// ── 四层结构：月令本格 / 透干十神 / 局部组合 / 成败与高低 ─────────────
// 旧版把「透干之神」直接写成格名，读者无从分辨「月令本格」与「取用之神」，
// 也看不出哪一条只是局部组合。此处把四层分开登记，格名一律以月令本格为准，
// 透干只作第二层记录，组合只作第三层候选，成与不成交 pattern-quality.mjs 判。

const POSITION_LABEL = Object.freeze({ year: '年干', month: '月干', hour: '时干' });

/**
 * 第一层：月令本格。只由月令地支决定，不受透干影响。
 * 《子平真诠》〈论用神〉：「八字用神，专求月令，以日干配月令地支，而生克不同，格局分焉。」
 */
export function buildBasePattern(facts, options = {}) {
  const main = facts.monthHidden[0] ?? null;
  const god = main ? main.tenGod : null;
  const name = patternNameOf(god, facts.storeMonth);
  const dayInMonth = options.dayInMonth;
  let commander = null;
  if (Number.isInteger(dayInMonth)) {
    const resolved = monthCommander(facts.monthBranch, dayInMonth,
      options.monthCommandRule ?? DEFAULT_MONTH_COMMAND_RULE);
    if (resolved?.status === 'ok') {
      commander = {
        stem: resolved.commander.stem ?? resolved.stem ?? main?.stem ?? null,
        tenGod: resolved.commander ? tenGod(facts.dayStem, resolved.commander.stem) : god,
        basis: `月内第${dayInMonth}日，按司令分日`,
        ruleSet: resolved.ruleSet,
      };
    }
  }
  if (!commander) {
    commander = {
      stem: null,
      tenGod: null,
      basis: '未提供有效的交节后日数，司令未定；月令本气另列，不代替司令。',
      ruleSet: null,
      status: 'need_day_in_month',
    };
  }
  return {
    name,
    god,
    stem: main?.stem ?? null,
    basis: '月令本气',
    monthBranch: facts.monthBranch,
    monthMainGod: god,
    commander,
    monthHidden: facts.monthHidden.map(item => ({
      stem: item.stem, level: item.level, tenGod: item.tenGod,
      exposed: visibleAt(facts, item.stem).length > 0,
      exposedAt: visibleAt(facts, item.stem).map(key => POSITION_LABEL[key]),
    })),
    storeMonth: facts.storeMonth,
    luMonth: facts.luMonth,
    yangRenMonth: facts.yangRenMonth,
    monthRobbery: facts.monthRobbery,
    source: PATTERN_SOURCES.monthOnly,
    quote: PATTERN_SOURCES.quotes.monthOnly,
    // 本格只是「月令所定」，成与不成另判；此处不得预写「格成」。
    status: 'base_only',
    note: '本格只由月令地支定，透干不改本格名；成格与否见 pattern-quality.mjs。',
  };
}

// “本气事实已知”与“本气可命名为十神格”是两个不同问题。
// 四库月本气可能是比肩；不能伪造格名，也不该把已知本气显示成资料未定。
function patternExistenceOf(basePattern, { namedLabel = '月令本格已列', unknownLabel = '月令本格未定' } = {}) {
  if (basePattern?.name) return {
    status: 'present', label: namedLabel, name: basePattern.name,
    god: basePattern.god ?? basePattern.monthMainGod ?? null,
    basis: basePattern.basis,
  };
  if (basePattern?.god || basePattern?.monthMainGod) {
    const god = basePattern.god ?? basePattern.monthMainGod;
    return {
      status: 'known_without_named_pattern',
      label: `月令本气已知为${god}，此神不单立十神格名；另取格与成败待判`,
      name: null,
      god,
      basis: basePattern.basis,
    };
  }
  return {
    status: 'undetermined', label: unknownLabel, name: null,
    god: null, basis: basePattern?.basis ?? '缺少可用的月令事实。',
  };
}

/** 第二层：透干十神。只登记事实，不据此改格名。 */
export function listExposedStars(facts, basePattern = null) {
  const mainStem = basePattern?.stem ?? null;
  return facts.visible.map(item => ({
    stem: item.stem,
    tenGod: item.tenGod,
    position: POSITION_LABEL[item.key] ?? item.key,
    key: item.key,
    exposed: true,
    // 是否属月令藏干所透：属者才是「月令透干」，其余为「他柱透干」。
    fromMonth: facts.monthHidden.some(hidden => hidden.stem === item.stem),
    isMonthMain: Boolean(mainStem && item.stem === mainStem),
    pattern: tenGodToPattern(item.tenGod),
  }));
}

// 局部组合定义。每条只描述「哪两个十神构成哪一种配合」，成不成另判。
const LOCAL_COMBOS = Object.freeze([
  { id: 'guan-yin', name: '官印相生', needs: ['正官', '印'], targetGod: '正官', feeds: '印', attacks: null,
    note: '官生印、印护身，官为用而印为相。' },
  { id: 'sha-yin', name: '煞印相生', needs: ['七杀', '印'], targetGod: '七杀', feeds: null, attacks: null,
    note: '煞生印、印化煞，煞为用而印为相。' },
  { id: 'shi-zhi-sha', name: '食神制杀', needs: ['食神', '七杀'], targetGod: '七杀', feeds: null, attacks: '七杀',
    note: '食神制伏七杀，煞为用而食为相。' },
  { id: 'shi-sheng-cai', name: '食神生财', needs: ['食神', '财'], targetGod: '财', feeds: '财', attacks: null,
    note: '食神生财，食为用而财为相。' },
  { id: 'shang-sheng-cai', name: '伤官生财', needs: ['伤官', '财'], targetGod: '财', feeds: '财', attacks: null,
    note: '伤官生财，伤为用而财为相。' },
  { id: 'shang-pei-yin', name: '伤官佩印', needs: ['伤官', '印'], targetGod: '伤官', feeds: null, attacks: null,
    note: '伤官佩印，印制伤以护身。' },
  { id: 'cai-sheng-guan', name: '财旺生官', needs: ['财', '正官'], targetGod: '正官', feeds: '正官', attacks: null,
    note: '财生官，财为用而官为相。' },
  { id: 'cai-zi-sha', name: '财滋七杀', needs: ['财', '七杀'], targetGod: '七杀', feeds: '七杀', attacks: null,
    note: '财党七杀，杀得财生而愈旺，属忌。' },
  { id: 'yin-bi', name: '印比助身', needs: ['印', '比劫'], targetGod: '日主', feeds: '日主', attacks: null,
    note: '印生身、比劫帮身，扶身太过则壅。' },
  { id: 'bi-duo-cai', name: '比劫夺财', needs: ['比劫', '财'], targetGod: '财', feeds: null, attacks: '财',
    note: '比劫分夺财星，财为用而比劫为忌。' },
  { id: 'guan-sha-hun', name: '官杀混杂', needs: ['正官', '七杀'], targetGod: '日主', feeds: null, attacks: '日主',
    note: '官杀并见而无去留，制身太过。' },
]);

const hasGod = (gods, name) => {
  if (name === '印') return gods.has('正印') || gods.has('偏印');
  if (name === '财') return gods.has('正财') || gods.has('偏财');
  if (name === '比劫') return gods.has('比肩') || gods.has('劫财');
  return gods.has(name);
};

/**
 * 第三层：局部组合候选。只看「透干 + 月令本气」这一层可见之神，
 * 藏干（未透者）不计入，避免把暗藏之神当作已成之配合。
 */
export function listLocalCombinations(facts, basePattern = null) {
  const gods = new Set(facts.visible.map(item => item.tenGod));
  if (basePattern?.god) gods.add(basePattern.god);
  const out = [];
  for (const combo of LOCAL_COMBOS) {
    if (!combo.needs.every(need => hasGod(gods, need))) continue;
    out.push({
      id: combo.id,
      name: combo.name,
      status: 'candidate',
      targetGod: combo.targetGod,
      feeds: combo.feeds,
      attacks: combo.attacks,
      members: facts.visible
        .filter(item => hasGod(new Set([item.tenGod]), combo.needs[0])
          || hasGod(new Set([item.tenGod]), combo.needs[1])
          || (basePattern?.god && item.tenGod === basePattern.god))
        .map(item => ({ stem: item.stem, tenGod: item.tenGod, position: POSITION_LABEL[item.key] })),
      note: combo.note,
      // 局部组合不等于成格，须经成败与冲突检测后方可称「成」。
      formed: false,
    });
  }
  // 阳刃专篇以“刃宜伏制，官煞皆宜”建立独立主线；不能要求它先符合
  // 普通七杀格的食制/印化，才承认盘中存在阳刃制刃路线。这里只登记
  // 透官/杀与月令阳刃的结构候选，成格仍由第10、44篇专条核验。
  const isYangRen = familyOfPatternName(basePattern?.name) === '刃'
    && facts.yangRenMonth === true;
  const visibleController = facts.visible.find(item => ['正官', '七杀'].includes(item.tenGod));
  if (isYangRen && visibleController) out.push({
    id: 'yangren-control-blade',
    name: '阳刃用官煞',
    status: 'candidate',
    targetGod: '阳刃',
    feeds: null,
    attacks: '阳刃',
    members: [
      { stem: facts.monthHidden?.find(item => item.tenGod === '劫财')?.stem ?? null,
        tenGod: '劫财', position: '月令阳刃' },
      ...facts.visible.filter(item => ['正官', '七杀'].includes(item.tenGod))
        .map(item => ({ stem: item.stem, tenGod: item.tenGod, position: POSITION_LABEL[item.key] ?? item.key })),
    ],
    note: `月令为阳刃，见${facts.visible.filter(item => ['正官', '七杀'].includes(item.tenGod))
      .map(item => item.tenGod).join('、')}透干；依据《子平真诠·论阳刃》“刃宜伏制，官煞皆宜”。仅为本格制刃路线候选，不证明作用有效或格成。`,
    formed: false,
  });
  // 《论建禄月劫》把官、财、煞、伤食列为分立的取用路线。
  // 只记录当前盘面确有的路线候选；财须食伤化劫、煞须制伏、官须辅佐，
  // 无财官而用伤食还须核对“无财官”及泄秀条件，均由成败条文继续判断。
  const isLuJie = familyOfPatternName(basePattern?.name) === '劫'
    && (facts.luMonth === true || facts.monthRobbery === true || basePattern?.god === '劫财'
      || basePattern?.monthMainGod === '劫财');
  if (isLuJie) {
    const route = (id, name, gods, note) => {
      const members = facts.visible.filter(item => gods.includes(item.tenGod));
      if (!members.length) return;
      out.push({
        id, name, status: 'candidate', targetGod: '建禄/月劫',
        feeds: null, attacks: null,
        members: members.map(item => ({
          stem: item.stem, tenGod: item.tenGod,
          position: POSITION_LABEL[item.key] ?? item.key,
        })),
        note: `${note}。依据《子平真诠·论建禄月劫》；此处仅登记透干路线候选，不代表取用成立或格成。`,
        formed: false,
      });
    };
    route('lujie-use-officer', '禄劫用官', ['正官'],
      '月令为禄劫，见正官透干；原文还要求官透为奇并核财印辅佐、官伤去留');
    route('lujie-use-sha', '禄劫用煞', ['七杀'],
      '月令为禄劫，见七杀透干；原文明言必须制伏，当前不能仅凭透杀视作已制');
    route('lujie-use-wealth', '禄劫用财', ['正财', '偏财'],
      `月令为禄劫，见财透干；原文要求食伤化劫生财，当前${facts.visible.some(item => ['食神', '伤官'].includes(item.tenGod)) ? '虽见食伤透干仍须核实作用链' : '未见食伤透干，化劫条件未明'}`);
    const noVisibleWealthOfficer = !facts.tenGods.has('正财') && !facts.tenGods.has('偏财')
      && !facts.tenGods.has('正官') && !facts.tenGods.has('七杀');
    if (noVisibleWealthOfficer) {
      route('lujie-use-output', '禄劫用伤食', ['食神', '伤官'],
        '全盘透藏未见财官而见食伤；原文还要求确以伤食泄其太过，春木秋金的贵显语另核');
    }
  }
  return out;
}

// 各格族的「主线组合」：只有这些组合能作为该格的主线。
const PRIMARY_COMBOS = Object.freeze({
  官: ['财旺生官', '官印相生'],
  财: ['食神生财', '伤官生财', '财旺生官'],
  印: ['官印相生', '煞印相生'],
  食: ['食神生财', '食神制杀'],
  煞: ['食神制杀', '煞印相生'],
  伤: ['伤官生财', '伤官佩印'],
  刃: ['阳刃用官煞', '煞印相生', '官印相生'],
  劫: ['禄劫用官', '禄劫用煞', '禄劫用财', '禄劫用伤食', '煞印相生', '官印相生'],
});

/** 第三层补：从局部组合里认主线，并标出各组合对主线的生克影响。 */
export function resolveLocalCombinations(combinations, basePattern) {
  const family = familyOfPatternName(basePattern?.name);
  const primaryNames = PRIMARY_COMBOS[family] ?? [];
  const marked = combinations.map(combo => ({
    ...combo,
    primary: primaryNames.includes(combo.name),
  }));
  const primary = marked.filter(combo => combo.primary);
  const cross = marked.filter(combo => !combo.primary);
  return { combinations: marked, primary, cross, family, primaryNames };
}

// 格名 → 八族。与 pattern-rank.mjs 的 familyOf 同表，此处自带一份以免循环依赖。
export function familyOfPatternName(name) {
  if (!name) return null;
  const text = String(name);
  if (/正官/.test(text)) return '官';
  if (/七杀|七煞/.test(text)) return '煞';
  if (/正财|偏财|财格/.test(text)) return '财';
  if (/正印|偏印|印格/.test(text)) return '印';
  if (/食神/.test(text)) return '食';
  if (/伤官/.test(text)) return '伤';
  if (/阳刃|羊刃/.test(text)) return '刃';
  if (/建禄|月劫|禄格/.test(text)) return '劫';
  return null;
}

/**
 * 格局候选：由本格 + 透干 + 主线组合得出的「拟用之格」。
 * 只是候选，不是结论；成与不成由成败模块判。
 */
export function resolvePatternCandidate(basePattern, exposedStars, resolved) {
  const family = resolved?.family ?? familyOfPatternName(basePattern?.name);
  const gods = new Set(exposedStars.map(item => item.tenGod));
  const visible = (...names) => names.some(name => gods.has(name));
  const mainStem = basePattern?.stem;
  const mainExposed = Boolean(mainStem && exposedStars.some(item => item.stem === mainStem));

  // 本气已透：格正不变，候选即本格。
  if (mainExposed) return { name: basePattern.name, basis: '月令本气透干，格正而不变', kind: 'base' };

  const candidates = [];
  const addCandidate = (name, basis) => candidates.push({ name, basis, kind: 'combination', status: 'candidate' });

  if (family === '官') {
    if (visible('正印', '偏印') && !visible('七杀') && !visible('伤官')) {
      addCandidate('正官配印', '正官不透而印透；是否构成官印相生仍须核作用链');
    }
    if (visible('正财', '偏财')) {
      addCandidate('财生官候选', '正官不透而财透；财旺及财生官作用链未核');
    }
  }
  if (family === '财') {
    if (visible('食神', '伤官')) addCandidate('食伤生财', '财格见食伤透干；实际生财作用链未核');
    if (visible('正官')) addCandidate('财生官候选', '财格见正官透干；月令财旺及财生官作用链未核');
  }
  if (family === '印') {
    if (visible('正官')) addCandidate('官印相生', '印格见正官透干；生印及印护身的作用链未核');
    if (visible('七杀')) addCandidate('煞印相生', '印格见七杀透干；杀生印及印化杀的作用链未核');
  }
  if (family === '食') {
    if (visible('七杀')) addCandidate('食神制杀', '食格见七杀透干；食神制杀的实际作用链未核');
    if (visible('正财', '偏财')) addCandidate('食神生财', '食格见财透干；食神生财的实际作用链未核');
  }
  if (family === '煞') {
    if (visible('食神')) addCandidate('食神制杀', '煞格见食神透干；食神制杀的实际作用链未核');
    if (visible('正印', '偏印')) addCandidate('煞印相生', '煞格见印透干；杀生印及印化杀的作用链未核');
  }
  if (family === '伤') {
    if (visible('正财', '偏财')) addCandidate('伤官生财', '伤格见财透干；伤官生财的实际作用链未核');
    if (visible('正印', '偏印')) addCandidate('伤官佩印', '伤格见印透干；原文要求的伤官旺、印有根等条件未核');
  }
  if (family === '刃') {
    if (visible('正官', '七杀')) addCandidate('阳刃用官煞', '阳刃见官杀透干；具体制刃作用及官杀去留仍须核验');
    if (visible('正财', '偏财')) addCandidate('阳刃用财', '阳刃见财透干；是否具备食伤化刃生财条件仍须核验');
  }
  if (family === '劫') {
    const routeNames = new Set((resolved?.combinations ?? [])
      .filter(item => item.id?.startsWith('lujie-use-')).map(item => item.name));
    const routeBasis = {
      '禄劫用官': '第46篇禄劫见正官路线；财印辅佐、官伤去留与作用链未核',
      '禄劫用煞': '第46篇禄劫见七杀路线；原文要求制伏，制杀是否得宜未核',
      '禄劫用财': '第46篇禄劫见财路线；食伤化劫生财条件及作用链未核',
      '禄劫用伤食': '第46篇无财官用伤食路线；是否确用伤食泄其太过仍未核',
    };
    for (const name of routeNames) if (routeBasis[name]) addCandidate(name, routeBasis[name]);
    // 兼容只传透干摘要的旧调用方；生产解盘链会传已核过盘面条件的路线组合。
    if (!routeNames.size) {
      if (visible('正官')) addCandidate('禄劫用官', routeBasis['禄劫用官']);
      if (visible('七杀')) addCandidate('禄劫用煞', routeBasis['禄劫用煞']);
      if (visible('正财', '偏财')) addCandidate('禄劫用财', routeBasis['禄劫用财']);
    }
  }
  if (candidates.length === 1) return candidates[0];
  if (candidates.length > 1) return {
    name: null,
    basis: '多条透干组合同时满足表面入口，现有信息不足以择定单一取用主线。',
    kind: 'competing_candidates',
    status: 'undetermined',
    candidates,
  };
  // 无可用之神：不硬凑格名，只保留本格并标为待定。
  return null;
}

// 冲、刑、破三类关系会实际损伤格神或相神；六合、六害、相破只作牵制，不据此断不成。
const DAMAGING_TYPES = new Set(['六冲', '相刑', '天克地冲', '三刑']);
const RESTRAINING_TYPES = new Set(['六合', '六害', '相破', '天干五合', '天干相克']);

// listNatalRelations() 返回数组，元素形如 {type:'六冲', columns:'年柱 × 月柱', characters:'子午'}；
// 此处同时容忍 {list:[...]} 包装，避免调用方形状不一。
function relationList(relations) {
  if (Array.isArray(relations)) return relations;
  return Array.isArray(relations?.list) ? relations.list : [];
}

function touchesMonth(item) {
  const columns = Array.isArray(item?.columns) ? item.columns : [item?.columns ?? ''];
  return columns.some(text => String(text).includes('月柱') || text === 'month');
}

function monthDamagedBy(relations) {
  return relationList(relations).filter(item => DAMAGING_TYPES.has(item.type) && touchesMonth(item));
}

/**
 * 主线冲突检测。
 * 依据：〈论用神成败救应〉逐条所列成格条件，都以「一条主线成立」为前提；
 * 原文又说「有用神而败者，有相神而败者」——主线不明即相神不定，不得累计成格。
 * 此处只判「能否据此断为格成」，不作吉凶断语。
 */
export function detectPatternConflict({
  basePattern, exposedStars = [], localCombinations = [], relations = null,
  purity = null, family = null, thresholdBased = false,
} = {}) {
  const resolved = resolveLocalCombinations(localCombinations, basePattern);
  const fam = family ?? resolved.family;
  const primary = resolved.primary;
  const byName = name => resolved.combinations.find(combo => combo.name === name) ?? null;
  const has = name => Boolean(byName(name));
  const items = [];
  const uncertainties = [];

  // 禄劫篇将官、财、煞、伤食分作不同取用法。多个入口同现时，
  // 不能以“有一条透干路线”替代《论建禄月劫》的去留与取清判断。
  const luJieRoutes = resolved.combinations.filter(combo =>
    ['禄劫用官', '禄劫用煞', '禄劫用财', '禄劫用伤食'].includes(combo.name));
  if (fam === '劫' && luJieRoutes.length > 1) {
    uncertainties.push({
      id: 'uncertain-lujie-use-route',
      reason: `禄劫篇的多条取用路线同时见于盘面：${luJieRoutes.map(item => item.name).join('、')}；尚未据专条完成去留取清。`,
      detail: '第46篇分别论用官、用财、用煞、无财官而用伤食；保留各路线及其条件，不按十神共见累计成格，也不据路线并见径断格败。',
      source: PATTERN_SOURCES.luMonth,
      quote: PATTERN_SOURCES.quotes.luMonth,
    });
  }

  // 1. 食神制杀与财滋七杀同见，主线互反；格族标签本身不能替两路排主次。
  if (has('食神制杀') && has('财滋七杀')) {
    items.push({
      id: 'conflict-shi-sha-vs-cai-sha',
      reason: '食神制杀与财滋七杀同时出现：一边制杀、一边党杀，主线相反而未去留。',
      detail: '两种局部组合保留为盘面事实；没有专门条件裁定轻重、去留前，不累计为成格。',
    });
  }

  // 2. 食神生财与官印相生同见，财印互损；没有专条确定去留前不得择主。
  if (has('食神生财') && has('官印相生')) {
    items.push({
      id: 'conflict-shi-cai-vs-guan-yin',
      reason: '食神生财与官印相生同时出现：财印互相牵制，主线未定。',
      detail: '原文以「财印不相碍」为相得条件；本盘同时见财印路线，不据十神共见推定两不相碍。',
    });
  }

  // 3. 财、官杀、印、食伤、比劫五类俱见而无主线。
  const groups = new Set();
  for (const item of exposedStars) {
    if (['正财', '偏财'].includes(item.tenGod)) groups.add('财');
    else if (['正官', '七杀'].includes(item.tenGod)) groups.add('官杀');
    else if (['正印', '偏印'].includes(item.tenGod)) groups.add('印');
    else if (['食神', '伤官'].includes(item.tenGod)) groups.add('食伤');
    else if (['比肩', '劫财'].includes(item.tenGod)) groups.add('比劫');
  }
  if (basePattern?.god) {
    if (['正财', '偏财'].includes(basePattern.god)) groups.add('财');
    else if (['正官', '七杀'].includes(basePattern.god)) groups.add('官杀');
    else if (['正印', '偏印'].includes(basePattern.god)) groups.add('印');
    else if (['食神', '伤官'].includes(basePattern.god)) groups.add('食伤');
  }
  if (groups.size === 5 && primary.length === 0) {
    uncertainties.push({
      id: 'uncertain-many-groups',
      reason: `财官印食比劫之中见${groups.size}类同时参与，而无一条主线可据。`,
      detail: '多类透出本身不能证明格败；须依格神、相神及去留条件逐项判断。',
    });
  }

  // 4. 正印、偏印混杂而相神不定（印未落在主线之上）。
  if (exposedStars.some(item => item.tenGod === '正印')
    && exposedStars.some(item => item.tenGod === '偏印')
    && primary.length === 0) {
    uncertainties.push({
      id: 'uncertain-two-seals',
      reason: '正印与偏印并透，而相神未定：两印俱可生身，孰为相神无从据原文定。',
      detail: '正偏印并透首先影响纯杂；不能仅凭并透断格败，仍须核其位置和具体作用。',
    });
  }

  // 官杀两透而去留未定，不得只因当前格属官/杀一类就默认另一星已清。
  const exposedOfficer = exposedStars.some(item => item.tenGod === '正官');
  const exposedKill = exposedStars.some(item => item.tenGod === '七杀');
  if (exposedOfficer && exposedKill) {
    const isKillBase = basePattern?.god === '七杀'
      || /七杀|偏官/.test(String(basePattern?.name ?? ''));
    const removalDetail = isKillBase
      ? '《子平真诠·论偏官》第14—16段将此列为取清候选：可去官留杀，也可去杀留官；原文以月令偏官、杀为用而论轻重。当前只确认官杀俱透，尚未核出哪一神实际被去、取清是否成立，也不能把合干共见当作合去。'
      : '须核合杀留官、制杀留官或其他取清作用是否真实发生；十神同见既不能直接判混杂败格，也不能默认为已取清。';
    uncertainties.push({
      id: 'uncertain-officer-kill-removal',
      reason: '正官与七杀均透，官杀去留未判。',
      detail: removalDetail,
      ...(isKillBase ? {
        source: {
          book: '子平真诠',
          chapter: '论偏官',
          paragraphs: ['14', '15', '16'],
          quote: '有煞而杂官者，或去官，或去煞，取清则贵。',
        },
        candidateRoutes: ['去官留杀', '去杀留官'],
      } : {}),
    });
  }

  // 财印同透存在财克印的相反作用；若前面已记录“食神生财/官印相生”冲突，
  // 不重复添加同一财印牵制事实。
  const exposedWealth = exposedStars.some(item => ['正财', '偏财'].includes(item.tenGod));
  const exposedSeal = exposedStars.some(item => ['正印', '偏印'].includes(item.tenGod));
  const positionIndex = item => ({ '年干': 0, '月干': 1, '日干': 2, '时干': 3,
    year: 0, month: 1, day: 2, hour: 3 })[item.position ?? item.key];
  const elementCycle = ['木', '火', '土', '金', '水'];
  const stemGenerates = (from, to) => {
    const sourceIndex = elementCycle.indexOf(STEM_ELEMENT[from.stem]);
    const targetIndex = elementCycle.indexOf(STEM_ELEMENT[to.stem]);
    return sourceIndex >= 0 && targetIndex === (sourceIndex + 1) % elementCycle.length;
  };
  const separatedLuOfficerRoute = fam === '劫' && primary.includes('禄劫用官')
    && exposedStars.some(officer => officer.tenGod === '正官'
      && exposedStars.some(wealth => ['正财', '偏财'].includes(wealth.tenGod)
        && exposedStars.some(seal => ['正印', '偏印'].includes(seal.tenGod)
          && ((positionIndex(wealth) < positionIndex(officer) && positionIndex(officer) < positionIndex(seal))
            || (positionIndex(seal) < positionIndex(officer) && positionIndex(officer) < positionIndex(wealth)))
          && stemGenerates(wealth, officer)
          && stemGenerates(officer, seal))));
  if (exposedWealth && exposedSeal && !separatedLuOfficerRoute
    && !uncertainties.some(item => item.id === 'uncertain-shi-cai-vs-guan-yin')) {
    uncertainties.push({
      id: 'uncertain-wealth-seal-relation',
      reason: '财星与印星均透，财印相制的主次与实际损益未判。',
      detail: '须按位置、根气、格神与相神身份核验财印是否两不相碍；不因两者同透直接判破，也不直接认定两不相碍。',
    });
  }

  // 5. 冲、刑、破伤及月令（格神所居），主格已受其损。
  const damaged = monthDamagedBy(relations);
  if (damaged.length > 0) {
    uncertainties.push({
      id: 'uncertain-month-relation',
      reason: `月支与其他柱见${damaged.map(item => item.type).join('、')}，需核该关系是否实际损及本格或相神。`,
      detail: '月支关系只作盘面事实；〈论用神成败救应〉的具体刑冲条款按格局条件逐项适用，不据「月支有刑冲」一概判格败。',
    });
  }

  // 6. 相神不明：族属已定而无一条主线组合。
  if (primary.length === 0 && fam) {
    uncertainties.push({
      id: 'uncertain-no-primary',
      reason: `本格属${fam}类，而四柱未见可作主线的配合（${(PRIMARY_COMBOS[fam] ?? []).join('、') || '无'}）。`,
      detail: '未命中本版已编码的主线组合不等于原局一定无格；继续按本格专属成败条文核验，证据不足时标待定。',
    });
  }

  // 7. 局部组合互相削弱：一条组合所生之神，恰是另一条所克。
  const attacks = resolved.combinations.filter(combo => combo.attacks);
  const feeds = resolved.combinations.filter(combo => combo.feeds);
  for (const attack of attacks) {
    const against = feeds.find(combo => combo.feeds === attack.attacks);
    if (against) {
      uncertainties.push({
        id: `uncertain-weaken-${attack.id}-${against.id}`,
        reason: `${against.name}所生之${against.feeds}，正是${attack.name}所克，两组合互相削弱。`,
        detail: '同一五行同时受生受克不自动等于败格；须核力量、位置、去留和原文对应条件。',
      });
    }
  }
  if (fam === '印' && has('食神制杀') && has('食神生财') && has('财滋七杀')) {
    items.push({
      id: 'conflict-competing-sha-lines',
      reason: '食神制杀、食神生财、财滋七杀三条线并见；食神制杀与财滋七杀对七杀一制一生，主次未定。',
      detail: '局部组合均保留作候选，未有足够依据选定唯一主线。',
    });
  }

  // 8. 只凭程序比例阈值，无古籍条件。
  if (thresholdBased) {
    uncertainties.push({
      id: 'uncertain-threshold-only',
      reason: '当前候选只由程序自定的比例阈值支持，未见古籍明文条件。',
      detail: '程序阈值既不能证明格成，也不能证明未成；本格成败须待古籍条件核验。',
    });
  }

  return {
    conflict: items.length > 0,
    status: items.length > 0 ? 'conflict' : uncertainties.length ? 'needs_review' : 'clean',
    items,
    uncertainties,
    reasons: items.map(item => item.reason),
    primary: primary.map(combo => combo.name),
    cross: resolved.cross.map(combo => combo.name),
    family: fam,
    note: '本检测只回答「能否据此断为格成」，不回答格之高下；格之高下另见 pattern-rank.mjs。',
  };
}

/**
 * 前置筛查：先看主线与冲突，再看局部组合。
 * 该函数没有格类成格条文的完整运行证据，因此永不单独返回 formed；
 * 正面成格结论须由 pattern-quality 的本格专条完成。
 */
export function assessPatternFormation({
  basePattern, exposedStars = [], localCombinations = [], relations = null,
  purity = null, thresholdBased = false,
} = {}) {
  const conflict = detectPatternConflict({
    basePattern, exposedStars, localCombinations, relations, purity, thresholdBased,
  });
  const resolved = resolveLocalCombinations(localCombinations, basePattern);
  const reasons = [...conflict.reasons, ...(conflict.uncertainties ?? []).map(item => item.reason)];
  if (conflict.conflict) {
    for (const reason of ['主线混杂', '用神不专', '相神不定']) {
      if (!reasons.includes(reason)) reasons.push(reason);
    }
  }

  // 牵制项：合、害、破只降纯、不改成败，须在原因里写明。
  const restrained = relationList(relations).filter(item => RESTRAINING_TYPES.has(item.type) && touchesMonth(item));
  if (restrained.length > 0) {
    reasons.push(`月支见${restrained.map(item => item.type).join('、')}，只作牵制，降其纯度，不断为不成。`);
  }
  if (purity?.verdict === 'mixed' || purity?.verdict === 'impure') {
    reasons.push(`纯杂判为「${purity.label}」：格神与另一透干之神向背不一。`);
  }

  if (conflict.conflict) {
    return {
      status: 'unformed',
      finalLabel: '未成格',
      conflict,
      uncertainties: conflict.uncertainties ?? [],
      reasons: reasons.length ? reasons : ['主线混杂', '用神不专', '相神不定'],
      primary: conflict.primary,
      cross: conflict.cross,
      note: '只列局部组合与盘面事实，不成完整格局；未成格不评高低。',
    };
  }

  // 未消解的生克对冲不能被「有一条主线」抵消：一条组合被标为主线，
  // 只是分类结果，不是古籍已裁定其压过相反组合。存在未核冲突时不得落 formed。
  if (conflict.uncertainties.length > 0 || resolved.primary.length === 0) {
    return {
      status: 'undetermined',
      finalLabel: '成败未定',
      conflict,
      reasons: reasons.length ? reasons : ['尚未命中可据以判成或判败的本格专属条文。'],
      uncertainties: conflict.uncertainties ?? [],
      primary: resolved.primary.map(combo => combo.name),
      cross: conflict.cross,
      note: conflict.uncertainties.length > 0
        ? '已列出主线候选，但仍有未裁定的盘内关系或组合冲突；不得自动判成或判败。'
        : '本格已定；尚未命中本格专属的成格或格败条文，不能把缺少已编码组合直接判作未成。',
    };
  }

  return {
    status: 'undetermined',
    finalLabel: '主线候选，待本格成格条文核验',
    evidenceType: 'local_combination_only',
    conflict,
    uncertainties: conflict.uncertainties ?? [],
    reasons: [
      ...reasons,
      `仅识别到局部主线候选：${resolved.primary.map(combo => combo.name).join('、')}；尚未命中本格成格专条。`,
    ],
    primary: resolved.primary.map(combo => combo.name),
    cross: resolved.cross.map(combo => combo.name),
    formationEligible: false,
    note: '局部生克组合不等于格成；须命中本格成格专条并通过成败冲突核验后，才可标记成格。',
  };
}

// 取格主流程。
// 顺序依《子平真诠》：先看月令是否建禄月劫阳刃（本身不可为用），
// 再看月令本气是否透出，透则用透，不透则按司事之神与次气作主，四库另按透干会支。
function resolvePatternCore(pillars, options = {}) {
  const facts = chartFacts(pillars, options);
  const { dayStem, monthBranch, monthHidden } = facts;
  const notes = [];
  const candidates = [];

  // 1. 建禄、月劫、阳刃：月令即比劫，不能以月令为用，须别取财官煞食。
  // 月劫不只等于日干禄支：阴干月令本气为劫财（如乙日寅月）也走本篇，
  // 不得落入常格“多个余气透出则不择主”的通用分支。
  const monthRobbery = facts.monthRobbery === true;
  if (facts.luMonth || facts.yangRenMonth || monthRobbery) {
    // 阴干无刃（《论阳刃》「甲丙戊庚壬五阳有刃，乙丁己辛癸五阴无刃」），
    // 故月令逢禄即建禄格，阳干逢刃方称阳刃格。
    const resolvedKind = facts.yangRenMonth ? '阳刃格' : facts.luMonth ? '建禄格' : '月劫格';
    const alternative = pickAlternativeUse(facts);
    return {
      status: 'resolved',
      pattern: {
        name: resolvedKind,
        baseName: resolvedKind,
        family: 'special',
        monthBranch,
        monthMainGod: tenGod(dayStem, monthHidden[0]?.stem),
        useDirection: '逆用',
        basis: `${monthBranch}月为日干${dayStem}之${facts.yangRenMonth ? '阳刃' : '禄'}，月令本身不可为用。`,
        source: facts.yangRenMonth ? PATTERN_SOURCES.yangRen : PATTERN_SOURCES.luMonth,
        quote: facts.yangRenMonth ? PATTERN_SOURCES.quotes.yangRen : PATTERN_SOURCES.quotes.luMonth,
        // 阳刃「惟五阳有之」，《子平真诠》与《渊海子平》同旨而异文，两处原句并列备查。
        crossQuotes: facts.yangRenMonth
          ? [{ ...PATTERN_SOURCES.yangRenYuanhai, quote: PATTERN_SOURCES.quotes.yangRenYuanhai }]
          : [],
        alternativeUse: alternative,
      },
      candidates: alternative.candidates,
      notes: [
        facts.yangRenMonth
          ? '月令为阳刃，按《子平真诠》阳刃专篇论制化；取用路线见专条。'
          : '月令为建禄或月劫，按《子平真诠·论建禄月劫》不以月令比劫作用，须看四柱透出的财官煞食另取用。',
        ...(alternative.candidates.length === 0 ? ['四柱未见财官煞食透干，用神待参合岁运与全局气势，本版暂不断。'] : []),
      ],
      facts,
    };
  }

  // 2. 四库（杂气）：透干会取其清者用之。
  if (facts.storeMonth) {
    const exposedInMonth = monthHidden.filter(item => visibleAt(facts, item.stem).length > 0);
    // 月令透出的藏干不等于每一干都能立为十神格。
    // 比肩尤其不能因为先出现在藏干表，就被包装成「杂气格」并标成取用。
    const eligibleExposed = exposedInMonth.filter(item => tenGodToPattern(item.tenGod));
    // 「会支」不止三合成局：带旺神之半合（如未月见卯，卯为亥卯未之旺神）古法即作会局论，
    // 原文命例壬戌 丁未 戊申 乙卯即「透干会支」而卯未只两支。
    // 只带生墓二支而无旺神者（拱合）力道不同，此处不计入会支，另在 notes 标出。
    const combos = facts.combinations.filter(item => item.involvesMonth
      && (item.complete || item.type === '半合参考'));
    if (eligibleExposed.length > 0) {
      // 《论杂气如何取用》原文：「一透则一用，兼透则兼用，透而又会，则透与会并用。」
      // 故兼透而月支又成局时，若某一透干之五行正与会支之局同气，即为「透与会并用」之清者，
      // 当取为主格；仅按藏干次第取第一透者会把它判成兼格之一，与原文相违。
      // 原文命例可验：壬戌 丁未 戊申 乙卯，丁（正印）先透，乙（正官）后透而卯未会木，
      // 原文作「杂气正官，透干会支，最为贵格」——正取会支同气之乙，不取次第在前之丁。
      const clearByCombination = combos.length > 0
        ? eligibleExposed.filter(item => combos.some(combo => STEM_ELEMENT[item.stem] === combo.element))
        : [];
      const hasUniquePrimary = clearByCombination.length === 1
        || (eligibleExposed.length === 1 && clearByCombination.length === 0);
      const primary = hasUniquePrimary
        ? (clearByCombination[0] ?? eligibleExposed[0])
        : null;
      if (!hasUniquePrimary) {
        const basePattern = buildBasePattern(facts, options);
        const useCandidates = eligibleExposed.map(item => ({
          stem: item.stem,
          level: item.level,
          tenGod: item.tenGod,
          pattern: tenGodToPattern(item.tenGod),
          exposedAt: visibleAt(facts, item.stem),
          via: combos.filter(combo => STEM_ELEMENT[item.stem] === combo.element).map(combinationLabel),
        }));
        const concurrentPatterns = exposedInMonth.map(item => ({
          stem: item.stem,
          level: item.level,
          tenGod: item.tenGod,
          pattern: tenGodToPattern(item.tenGod),
          exposedAt: visibleAt(facts, item.stem),
          isPrimary: false,
          eligibleAsPattern: Boolean(tenGodToPattern(item.tenGod)),
        }));
        const reason = clearByCombination.length > 1
          ? '多项透干分别与会支同气，现有原文不足以裁定唯一主格。'
          : '杂气多干并透，原文言「兼透则兼用」，未规定无唯一会支对应时按藏干次序定主次。';
        return {
          status: 'undetermined',
          pattern: null,
          basePattern,
          patternExistence: patternExistenceOf(basePattern, {
            namedLabel: '月令本格已列；透干取用主次未定',
            unknownLabel: '月令本格未定；透干取用主次未定',
          }),
          exposedStars: listExposedStars(facts, basePattern),
          localCombinations: listLocalCombinations(facts, basePattern),
          patternCandidate: {
            kind: 'competing_candidates',
            name: null,
            status: 'undetermined',
            candidates: useCandidates.map(item => ({ name: item.pattern, stem: item.stem, tenGod: item.tenGod, via: item.via })),
            basis: '杂气多干并透；未找到可据原文确定唯一主次的规则。',
          },
          patternStatus: {
            status: 'undetermined',
            finalLabel: '格局待定',
            reasons: [reason],
            formationEligible: false,
          },
          candidates: exposedInMonth.map(item => ({
            stem: item.stem,
            level: item.level,
            tenGod: item.tenGod,
            pattern: tenGodToPattern(item.tenGod),
            exposed: true,
            eligibleAsPattern: Boolean(tenGodToPattern(item.tenGod)),
          })),
          notes: [reason, '本次不按藏干表排列顺序替命盘裁定主格；各透干与局部会支关系分别保留，格局高低不评。'],
          facts,
        };
      }
      const name = patternNameOf(primary.tenGod);
      // 《论杂气如何取用》原文两句须并用：「兼透则兼用，透而又会，则透与会并用」。
      // 兼透时只在唯一透干与月支会支同气等有明文路径下识别主候选；
      // 多透并存而无唯一对应者，上方已返回 undetermined，不按藏干次序择主。
      const multiple = eligibleExposed.length > 1;
      return {
        status: 'resolved',
        pattern: {
          name: `${name}（杂气）`,
          // 透干取用候选与月令本气本格分层；本气若为比肩，不伪造一个本格名。
          baseName: tenGodToPattern(monthHidden[0]?.tenGod),
          useName: name,
          family: 'mixed',
          monthBranch,
          monthMainGod: tenGod(dayStem, monthHidden[0]?.stem),
          useDirection: useDirection(primary.tenGod),
          useDirectionTarget: primary.tenGod,
          useDirectionTargetStem: primary.stem,
          useDirectionBasis: '杂气透干所取之十神依《论用神》善神/不善神顺逆分类；“杂气”本身不单独定顺逆。',
          useGodStem: primary.stem,
          basis: (clearByCombination.length === 1
            ? `${monthBranch}为四库，藏${monthHidden.map(item => item.stem).join('、')}；`
              + `${eligibleExposed.map(item => `${item.stem}（${item.tenGod}）透于${visibleAt(facts, item.stem).map(key => ({ year: '年干', month: '月干', hour: '时干' })[key]).join('、')}`).join('，')}；`
              + `月支参与${combos.filter(combo => STEM_ELEMENT[primary.stem] === combo.element).map(combinationLabel).join('、')}，`
              + `按「透而又会，则透与会并用」，取会支同气之${primary.stem}（${primary.tenGod}）为用。`
            : `${monthBranch}为四库，藏${monthHidden.map(item => item.stem).join('、')}；${primary.stem}（${primary.tenGod}）透于${visibleAt(facts, primary.stem).map(key => ({ year: '年干', month: '月干', hour: '时干' })[key]).join('、')}，列为取用候选。`)
              + (exposedInMonth.some(item => !tenGodToPattern(item.tenGod))
                ? `；另有${exposedInMonth.filter(item => !tenGodToPattern(item.tenGod)).map(item => `${item.stem}（${item.tenGod}）`).join('、')}透出，但不能据此直接立格。`
                : ''),
          source: PATTERN_SOURCES.mixedQi,
          quote: PATTERN_SOURCES.quotes.mixedQiMethod,
          alsoVisible: exposedInMonth.filter(item => item.stem !== primary.stem).map(item => ({ stem: item.stem, tenGod: item.tenGod })),
          combinedBranches: combos.map(item => item.name),
          combinationEvidence: combos.map(item => ({
            name: item.name, label: combinationLabel(item), type: item.type,
            complete: item.complete, present: item.present ?? item.branches,
            missing: item.missing ?? [],
          })),
          // 兼格：库中凡透出者皆列，不因未取为主格而弃。
          concurrentPatterns: exposedInMonth.map(item => ({
            stem: item.stem,
            level: item.level,
            tenGod: item.tenGod,
            pattern: tenGodToPattern(item.tenGod),
            exposedAt: visibleAt(facts, item.stem),
            isPrimary: item.stem === primary.stem,
            eligibleAsPattern: Boolean(tenGodToPattern(item.tenGod)),
          })),
          primaryRule: clearByCombination.length === 1 ? 'exposed_meets_combination' : 'single_exposure',
          primaryRuleNote: clearByCombination.length === 1
            ? '月支成局而透干与会支同气者，按原文「透而又会，则透与会并用」取为主格；'
              + '此有原文规则与命例为据；其他并透条件仍须逐类复核。'
            : '仅一项可立格的透干，不涉及多干主次选择；本字段只记录这一候选，不替代成格判断。',
          multiple,
        },
        candidates: exposedInMonth.map(item => ({ stem: item.stem, tenGod: item.tenGod, pattern: tenGodToPattern(item.tenGod), exposed: true, eligibleAsPattern: Boolean(tenGodToPattern(item.tenGod)) })),
        notes: [
          eligibleExposed.length > 1 ? '库中多干并透，按「兼透则兼用」需再看彼此生克是否有情，纯杂另判。' : '库中可立格之透干仅一项；不具十格对应关系的透干另列，不直接充作格神。',
          ...(combos.length > 0 ? [`月支参与${combos.map(combinationLabel).join('、')}，按「透而又会，则透与会并用」列为取用线索。`] : []),
        ],
        facts,
      };
    }
    if (combos.length > 0) {
      const comboElements = [...new Set(combos.map(item => item.element))];
      if (comboElements.length > 1) {
        const basePattern = buildBasePattern(facts, options);
        const candidatesByElement = comboElements.map(element => {
          const elementStem = STEMS.find(stem => STEM_ELEMENT[stem] === element);
          const god = elementStem ? tenGod(dayStem, elementStem) : null;
          return {
            name: patternNameOf(god, true),
            element,
            tenGod: god,
            via: combos.filter(item => item.element === element).map(combinationLabel),
          };
        });
        const reason = '月支同时参与不同五行的会合候选，原文材料不足以据程序顺序择一。';
        return {
          status: 'undetermined', pattern: null, basePattern,
          patternExistence: patternExistenceOf(basePattern, {
            namedLabel: '月令本格已列；会支取用未定',
            unknownLabel: '月令本格与会支取用均未定',
          }),
          exposedStars: listExposedStars(facts, basePattern),
          localCombinations: listLocalCombinations(facts, basePattern),
          patternCandidate: { kind: 'competing_candidates', name: null, status: 'undetermined', candidates: candidatesByElement, basis: reason },
          patternStatus: { status: 'undetermined', finalLabel: '格局待定', reasons: [reason], formationEligible: false },
          candidates: candidatesByElement,
          notes: [reason, '各会合关系分别保留；成败与高低待取用主线确定后再判。'],
          facts,
        };
      }
      const combo = combos[0];
      // 此处原写 ELEMENTS[combo.element][0]，而 ELEMENTS 是 ['木','火','土','金','水']，
      // 用元素名当索引取到 undefined，一旦走到就抛错；须按五行反查其天干。
      const elementStem = STEMS.find(stem => STEM_ELEMENT[stem] === combo.element);
      const elementGod = elementStem ? tenGod(dayStem, elementStem) : null;
      const comboPatternName = patternNameOf(elementGod, true);
      if (!comboPatternName) {
        const basePattern = buildBasePattern(facts, options);
        const reason = `库中藏干皆未透，月支虽参与${combos.map(combinationLabel).join('、')}，会支候选五行与日主同类，现有月令格名规则不足以据此立为十神格。`;
        const localCombinations = listLocalCombinations(facts, basePattern);
        const resolvedCombinations = resolveLocalCombinations(localCombinations, basePattern);
        return {
          status: 'undetermined',
          pattern: null,
          basePattern,
          patternExistence: patternExistenceOf(basePattern, {
            namedLabel: '月令本格可列；会支格名未定',
            unknownLabel: '月令本格与会支格名均未定',
          }),
          exposedStars: listExposedStars(facts, basePattern),
          localCombinations: resolvedCombinations.combinations,
          patternCandidate: {
            kind: 'unresolved', name: null, status: 'undetermined',
            candidates: [{ name: null, element: combo.element, tenGod: elementGod,
              via: combos.map(combinationLabel) }],
            basis: reason,
          },
          patternStatus: { status: 'undetermined', finalLabel: '格局待定', reasons: [reason], formationEligible: false },
          candidates: [{ name: null, element: combo.element, tenGod: elementGod,
            via: combos.map(combinationLabel) }],
          notes: [reason, '不把同类五行会支改写成十神格名；成败与高低待格名/门派规则确定后再判。'],
          facts,
        };
      }
      return {
        status: 'resolved',
        pattern: {
          name: `${comboPatternName}（杂气会支）`,
          family: 'mixed',
          monthBranch,
          monthMainGod: tenGod(dayStem, monthHidden[0]?.stem),
          useDirection: useDirection(elementGod),
          basis: `${monthBranch}为四库，库中可立格藏干皆未透；月支参与${combos.map(combinationLabel).join('、')}，`+
            `关系所指向的五行为${combo.element}，故只列一个会支取用候选；完整三支未齐时不称三合/三会成局。`,
          source: PATTERN_SOURCES.mixedQi,
          quote: PATTERN_SOURCES.quotes.mixedQiMethod,
          combinedBranches: combos.map(item => item.name),
          combinationEvidence: combos.map(item => ({
            name: item.name, label: combinationLabel(item), type: item.type,
            complete: item.complete, present: item.present ?? item.branches,
            missing: item.missing ?? [],
          })),
        },
        candidates: [{ element: combo.element, tenGod: elementGod, pattern: tenGodToPattern(elementGod), via: combos.map(combinationLabel) }],
        notes: [`库中藏干未透，按${combos.map(combinationLabel).join('、')}列会支取用候选；局神是否有力须再看天干有无生扶。`],
        facts,
      };
    }
    // 四库藏干皆未透、月支也未参与会局：保留本气作为月令事实，
    // 但不能把“藏干表首位”直接当作已经取清的用神。司令分日需要真实的月内日数；
    // 不得用第15日代填，否则会把未知出生日期伪装成已知司令。
    const basePattern = buildBasePattern(facts, options);
    const exposedStars = listExposedStars(facts, basePattern);
    const localCombinations = listLocalCombinations(facts, basePattern);
    const resolvedLocal = resolveLocalCombinations(localCombinations, basePattern);
    const commanderKnown = /^月内第\d+日/.test(basePattern.commander?.basis ?? '')
      && Boolean(basePattern.commander?.stem);
    const commanderOutsideHiddenTable = commanderKnown
      && !monthHidden.some(item => item.stem === basePattern.commander.stem);
    const candidatesInStore = monthHidden.map(item => ({
      stem: item.stem,
      level: item.level,
      tenGod: item.tenGod,
      pattern: tenGodToPattern(item.tenGod),
      exposed: false,
      eligibleAsPattern: Boolean(tenGodToPattern(item.tenGod)),
      commander: commanderKnown && basePattern.commander?.stem === item.stem,
    }));
    if (commanderOutsideHiddenTable) candidatesInStore.push({
      stem: basePattern.commander.stem,
      level: '司令分日候选（异表）',
      tenGod: basePattern.commander.tenGod,
      pattern: tenGodToPattern(basePattern.commander.tenGod),
      exposed: false,
      eligibleAsPattern: Boolean(tenGodToPattern(basePattern.commander.tenGod)),
      commander: true,
      sourceRule: basePattern.commander.ruleSet,
      note: '司令分日所得天干不在当前选择的藏干表内；两种口径并列，不互相覆盖。',
    });
    const reason = commanderKnown
      ? `四库藏干皆未透、月支未成会局；按所给月内日数列出司令${basePattern.commander.stem}${commanderOutsideHiddenTable ? `，但该干不在当前藏干表（${options.hiddenRule ?? DEFAULT_HIDDEN_RULE}）中，须并列保留异表口径` : ''}；现有本派规则不足以据司令单独断定格名与成败。`
      : '四库藏干皆未透、月支未成会局；月令本气保留为候选，但透干会取的取清条件未出现，且缺少可核的月内司令日数，格名与成败待定。';
    const patternCandidate = {
      kind: 'unresolved',
      name: null,
      status: 'undetermined',
      candidates: candidatesInStore.filter(item => item.eligibleAsPattern),
      basis: reason,
    };
    const pattern = basePattern.name ? {
      name: basePattern.name,
      baseName: basePattern.name,
      useName: null,
      nameLayer: 'base',
      nameLayerNote: '只列月令本气事实；四库藏干未透、月支未会，取用主线未定。',
      family: 'mixed',
      monthBranch,
      monthMainGod: basePattern.monthMainGod,
      useDirection: null,
      useGodStem: null,
      changed: false,
      originalGod: null,
      basis: `${monthBranch}为四库，藏干${monthHidden.map(item => `${item.stem}（${item.tenGod}）`).join('、')}均未透，月支未参与会局；仅保留本气${basePattern.stem ?? '未明'}（${basePattern.monthMainGod ?? '未知十神'}）为月令候选，不判取用已定。`,
      source: PATTERN_SOURCES.mixedQi,
      quote: PATTERN_SOURCES.quotes.mixedQiMethod,
      ...dayRenField(facts),
    } : null;
    return {
      status: 'undetermined',
      pattern,
      basePattern,
      patternExistence: patternExistenceOf(basePattern, {
        namedLabel: '月令本气已列；四库取用待定',
        unknownLabel: '月令本格与四库取用均未定',
      }),
      exposedStars,
      localCombinations: resolvedLocal.combinations,
      patternCandidate,
      patternStatus: {
        status: 'undetermined',
        finalLabel: '格局待定',
        reasons: [reason],
        formationEligible: false,
      },
      candidates: candidatesInStore,
      notes: [reason, '月令本气、藏干透出与司令分日分层记录；未将藏干顺序或虚构日期当作定格依据。'],
      facts,
    };
  }

  // 3. 常格：月令本气为用；本气不透而次气透，则次气作主（论用神变化）。
  for (const item of monthHidden) {
    candidates.push({
      stem: item.stem,
      level: item.level,
      tenGod: item.tenGod,
      pattern: tenGodToPattern(item.tenGod),
      exposed: visibleAt(facts, item.stem).length > 0,
      exposedAt: visibleAt(facts, item.stem),
      // 比肩即日干本身，不可为用神：《子平真诠》十格中无比肩一目，
      // 月令本气逢比肩者已由前段建禄／阳刃处理；此处只可能是中气、余气，
      // 若把它选作格神，格名即落空。故标为不可用，仅记录在案。
      usable: item.tenGod !== '比肩',
    });
  }

  const exposed = candidates.filter(item => item.exposed && item.usable);
  const skippedPeer = candidates.filter(item => item.exposed && !item.usable);
  const main = candidates.find(item => item.usable) ?? candidates[0];

  if (exposed.length === 0) {
    // 本气不透，无藏干透出：仍以本气为格，但标明「不透」为变格条件。
    const basePattern = buildBasePattern(facts, options);
    const name = basePattern.name;
    const exposedStars = listExposedStars(facts, basePattern);
    const localCombinations = listLocalCombinations(facts, basePattern);
    const resolvedCombinations = resolveLocalCombinations(localCombinations, basePattern);
    if (!name) {
      const reason = `月令${monthBranch}本气为${main.tenGod}，本法未给该类另立十神格名；保留月令事实，不以“未定格”充当格名。`;
      return {
        status: 'undetermined', pattern: null, basePattern,
        patternExistence: patternExistenceOf(basePattern, { unknownLabel: '月令本格格名未定' }),
        exposedStars, localCombinations: resolvedCombinations.combinations,
        patternCandidate: { kind: 'unresolved', name: null, status: 'undetermined', candidates: [], basis: reason },
        patternStatus: { status: 'undetermined', finalLabel: '格局待定', reasons: [reason], formationEligible: false },
        candidates,
        notes: [reason, ...notes], facts,
      };
    }
    const patternCandidate = resolvePatternCandidate(basePattern, exposedStars, resolvedCombinations);
    const purityRaw = judgePurity({ name, useGodStem: main.stem }, facts);
    const purity = purityRaw.verdict === 'mixed' ? { ...purityRaw, label: '不纯' } : purityRaw;
    const patternStatus = assessPatternFormation({
      basePattern, exposedStars, localCombinations: resolvedCombinations.combinations,
      relations: listNatalRelations(pillars), purity,
    });
    const pattern = {
      name, baseName: name, useName: name, nameLayer: 'base',
      nameLayerNote: '月令本格与透干取用分列；透干不覆盖月令本格。',
      family: 'regular', monthBranch, monthMainGod: main.tenGod,
      useDirection: useDirection(main.tenGod), useGodStem: main.stem,
      changed: false, originalGod: null,
      basis: `月令${monthBranch}本气${main.stem}为${main.tenGod}，四柱天干未见月令藏干透出，按「专求月令」以本气定格。`,
      source: PATTERN_SOURCES.monthOnly, quote: PATTERN_SOURCES.quotes.monthOnly,
      ...dayRenField(facts),
    };
    return {
      status: 'resolved',
      basePattern, exposedStars, localCombinations,
      patternCandidate: patternStatus.status === 'unformed' ? null : patternCandidate,
      patternStatus, pattern, purity,
      candidates,
      notes: [
        '月令本气可作为取格依据；藏干未透，格神显露程度有限，成败与力量另行判断。',
        ...(facts.dayRen ? ['日支为刃（日刃），《渊海子平》另立一目；《子平真诠》无此目，故不改本版取格，只记事实备对照。'] : []),
        ...notes,
      ],
      facts,
    };
  }

  if (exposed.length > 1 && !exposed.some(item => item.stem === main.stem)) {
    const basePattern = buildBasePattern(facts, options);
    const exposedStars = listExposedStars(facts, basePattern);
    const localCombinations = listLocalCombinations(facts, basePattern);
    const resolvedLocal = resolveLocalCombinations(localCombinations, basePattern);
    const reason = '月令本气未透且多个余气透出；现有规则未能裁定哪一透神作主，保留并列候选。';
    const purity = judgePurity(basePattern, facts);
    const pattern = basePattern.name ? {
      name: basePattern.name,
      baseName: basePattern.name,
      useName: null,
      nameLayer: 'base',
      nameLayerNote: '月令本格可辨；多个透干取用候选并列，暂不择主。',
      family: facts.storeMonth ? 'mixed' : 'regular',
      monthBranch,
      monthMainGod: main.tenGod,
      useDirection: null,
      useGodStem: null,
      changed: false,
      originalGod: null,
      basis: `${basePattern.name}仍按月令本格列示；本气未透，多个次气透出，取用主次未定。`,
      source: PATTERN_SOURCES.monthOnly,
      quote: PATTERN_SOURCES.quotes.monthOnly,
    } : null;
    return {
      status: 'undetermined', pattern, basePattern,
      patternExistence: patternExistenceOf(basePattern, {
        namedLabel: '月令本格已列；透干取用未定',
        unknownLabel: '月令本格与透干取用均未定',
      }),
      exposedStars, localCombinations,
      patternCandidate: {
        kind: 'competing_candidates', name: null, status: 'undetermined',
        candidates: exposed.map(item => ({ name: item.pattern, stem: item.stem, tenGod: item.tenGod, exposedAt: item.exposedAt })),
        localCombinations: resolvedLocal.combinations,
        basis: reason,
      },
      patternStatus: { status: 'undetermined', finalLabel: '格局待定', reasons: [reason], formationEligible: false },
      candidates: exposed,
      purity,
      notes: [reason, ...notes], facts,
    };
  }

  const firstExposed = exposed[0];
  const changed = firstExposed.stem !== main.stem;
  const name = patternNameOf(firstExposed.tenGod, facts.storeMonth);
  // 「格名」与「用神名」不是同一件事，须分两层记。
  // 《论用神变化》：「又有变之而不失本格者……虽通月令，格成伤官，戊官忌见。」
  // 又《论伤官》章丞相命：「化伤为财，伤非其伤，作财旺生官而不作伤官见官。」
  // 即：月令所定者为格，透出变化所定者为用；格名与用神名可以不同，古书命例编在某篇下，
  // 说的是格名，非必是取用之神。故此处并记本格与用神，不以后者顶替前者。
  const baseName = patternNameOf(main.tenGod, facts.storeMonth);
  const useName = patternNameOf(firstExposed.tenGod, facts.storeMonth);
  const basePattern = buildBasePattern(facts, options);
  if (!baseName || !useName) {
    const reason = `月令本格或透干取用十神未映射到本法格名；保留透干与候选，不输出占位格名。`;
    const exposedStars = listExposedStars(facts, basePattern);
    const localCombinations = listLocalCombinations(facts, basePattern);
    const resolvedLocal = resolveLocalCombinations(localCombinations, basePattern);
    return {
      status: 'undetermined', pattern: null, basePattern,
      patternExistence: patternExistenceOf({ ...basePattern, name: baseName }, {
        namedLabel: '月令本格可列；取用格名待定',
        unknownLabel: '月令本格与取用格名均待定',
      }),
      exposedStars, localCombinations,
      patternCandidate: {
        kind: 'unresolved', name: null, status: 'undetermined',
        candidates: exposed.map(item => ({ name: item.pattern ?? null, stem: item.stem, tenGod: item.tenGod, exposedAt: item.exposedAt })),
        localCombinations: resolvedLocal.combinations, basis: reason,
      },
      patternStatus: { status: 'undetermined', finalLabel: '格局待定', reasons: [reason], formationEligible: false },
      candidates: exposed,
      notes: [reason, ...notes], facts,
    };
  }
  const basis = changed
    ? `月令${monthBranch}本气${main.stem}（${main.tenGod}）为本格；${firstExposed.stem}（${firstExposed.tenGod}）另透，依月令透干变化法列为取用候选，不覆盖本格。`
    : `月令${monthBranch}本气${main.stem}为${main.tenGod}，且透于${firstExposed.exposedAt.map(key => ({ year: '年干', month: '月干', hour: '时干' })[key]).join('、')}，格正而不变。`;
  const exposedStars = listExposedStars(facts, basePattern);
  const localCombos = listLocalCombinations(facts, basePattern);
  const resolvedCombos = resolveLocalCombinations(localCombos, basePattern);
  const patternCandidate = resolvePatternCandidate(basePattern, exposedStars, resolvedCombos);
  const purityRaw = judgePurity({ name: baseName, useGodStem: main.stem }, facts);
  const purity = purityRaw.verdict === 'mixed' ? { ...purityRaw, label: '不纯' } : purityRaw;
  const formation = assessPatternFormation({
    basePattern,
    exposedStars,
    localCombinations: resolvedCombos.combinations,
    relations: listNatalRelations(pillars),
    purity,
  });
  const pattern = {
    name: baseName,
    baseName,
    useName,
    nameLayer: 'base',
    nameLayerNote: '月令本格与透干取用分列；透干不覆盖月令本格。',
    family: facts.storeMonth ? 'mixed' : 'regular',
    monthBranch,
    monthMainGod: main.tenGod,
    useDirection: useDirection(main.tenGod),
    useGodStem: changed ? firstExposed.stem : main.stem,
    changed,
    originalGod: changed ? main.tenGod : null,
    basis,
    source: PATTERN_SOURCES.monthOnly,
    quote: PATTERN_SOURCES.quotes.monthOnly,
    ...dayRenField(facts),
  };
  return {
    status: 'resolved',
    // ── 四层格局结构 ───────────────────────────────────────
    // 第一层 basePattern：只由月令地支定，透干不改其名。
    // 第二层 exposedStars：透干十神清单。
    // 第三层 localCombinations / patternCandidate：局部组合候选与拟用之格，皆非结论。
    // 第四层 patternStatus：成败（成格／未成格／成败未定）与高低另判。
    // pattern 字段保留旧形状以兼容既有调用方，但其 name 不再承担「最终格名」之责。
    basePattern,
    exposedStars,
    localCombinations: localCombos,
    patternCandidate: formation.status === 'unformed' ? null : patternCandidate,
    patternStatus: formation,
    pattern,
    purity,
    candidates,
    notes,
    facts,
  };
}

/** Normalize legacy/special-method exits to the same four-layer contract. */
export function resolvePattern(pillars, options = {}) {
  const validated = validatePatternInput(pillars, options);
  const inputError = validated.status === 'ok' ? null : validated.reason;
  if (inputError) return {
    status: 'invalid_input',
    reason: inputError,
    issues: validated.issues,
    pattern: null,
    basePattern: null,
    patternExistence: { status: 'undetermined', label: '输入不完整，未判格', name: null, basis: inputError },
    exposedStars: [],
    localCombinations: [],
    patternCandidate: null,
    patternStatus: { status: 'undetermined', finalLabel: '输入不完整，未判格', reasons: [inputError], formationEligible: false },
    candidates: [],
    notes: [inputError],
    facts: null,
  };
  options = validated.patternOptions;
  const result = resolvePatternCore(pillars, options);
  result.inputBasis = validated.basis;
  if (result.basePattern) {
    result.patternExistence ??= patternExistenceOf(result.basePattern, {
      namedLabel: '本格已定', unknownLabel: '本格未定',
    });
    result.outerPatternReview = reviewOuterPatterns(pillars, result.facts ?? chartFacts(pillars, options), result.basePattern);
    return result;
  }
  const facts = result.facts ?? chartFacts(pillars, options);
  const ordinaryBase = buildBasePattern(facts, options);
  const pattern = result.pattern ?? null;
  // Lu, blade and store-month methods keep their historical method label as
  // the named base, while the ordinary hidden-stem base remains available as
  // the evidence source.
  const hasExplicitBaseName = Boolean(pattern && Object.hasOwn(pattern, 'baseName'));
  const basePattern = pattern
    ? {
      ...ordinaryBase,
      // 取用格名不能回填为月令本格。特殊法若确有独立本格名，必须显式给 baseName；
      // 未声明时一律保留由月令本气推得的 ordinaryBase（比肩月令可仍为 null）。
      name: hasExplicitBaseName ? pattern.baseName : ordinaryBase.name,
      basis: hasExplicitBaseName ? (pattern.basis ?? ordinaryBase.basis) : ordinaryBase.basis,
      source: hasExplicitBaseName ? (pattern.source ?? ordinaryBase.source) : ordinaryBase.source,
      methodFamily: pattern.family ?? null,
    }
    : ordinaryBase;
  // Keep the reported month-base facts intact, but evaluate a selected
  // special/mixed pattern under its own family when the base qi has no
  // standalone pattern name (e.g. 比肩月令取四库透出的伤官为用).
  const analysisBasePattern = !basePattern?.name && pattern?.name
    ? { ...basePattern, name: pattern.name, methodFamily: pattern.family ?? null }
    : basePattern;
  const exposedStars = listExposedStars(facts, basePattern);
  const localCombinations = listLocalCombinations(facts, basePattern);
  const resolved = resolveLocalCombinations(localCombinations, analysisBasePattern);
  const inferredCandidate = resolvePatternCandidate(analysisBasePattern, exposedStars, resolved);
  // A special/mixed-month resolver can select a use pattern while the ordinary
  // month-main ten-god has no standalone pattern name (for example, 比肩 in a
  // four-store month). The generic "main qi is exposed" shortcut then returns
  // an empty base candidate. Preserve the method's selected pattern instead;
  // competing/unresolved candidates must remain unresolved.
  const methodCandidate = pattern?.name && !basePattern?.name
    ? { name: pattern.name, basis: pattern.basis, kind: 'method', status: 'candidate' }
    : null;
  const patternCandidate = ['competing_candidates', 'unresolved'].includes(inferredCandidate?.kind)
    ? inferredCandidate
    : methodCandidate ?? inferredCandidate;
  const purity = result.purity ?? judgePurity(pattern ?? basePattern, facts);
  const patternStatus = assessPatternFormation({
    basePattern: analysisBasePattern,
    exposedStars,
    localCombinations: resolved.combinations,
    relations: listNatalRelations(pillars),
    purity,
  });
  const patternExistence = patternExistenceOf(basePattern, {
    namedLabel: '本格已定', unknownLabel: '本格未定',
  });
  return {
    ...result,
    basePattern,
    patternExistence,
    exposedStars,
    localCombinations,
    patternCandidate: patternStatus.status === 'unformed' ? null : patternCandidate,
    patternStatus,
    purity,
    outerPatternReview: reviewOuterPatterns(pillars, facts, basePattern),
  };
}


// 建禄月劫格：从四柱透出的财官煞食中找可用之神。
function pickAlternativeUse(facts) {
  // 《论建禄月劫》原文只许「别取财官煞食为用」，印绶不在其列。
  // 因此这里严格限定四类，透印不取——若四柱只有印透，本法即无可用之神，
  // 由调用方返回「未见透干」而不擅自改用印。
  const ALLOWED = new Set(['正官', '七杀', '正财', '偏财', '食神', '伤官']);
  const candidates = [];
  for (const item of facts.visible) {
    if (['比肩', '劫财'].includes(item.tenGod)) continue;
    if (!ALLOWED.has(item.tenGod)) continue;
    candidates.push({ key: item.key, stem: item.stem, tenGod: item.tenGod, pattern: tenGodToPattern(item.tenGod) });
  }
  // 仅按原局柱位列候选，不预设财、官、杀、食之间的通用主次。
  return {
    candidates,
    excluded: facts.visible.filter(item => !['比肩', '劫财'].includes(item.tenGod) && !ALLOWED.has(item.tenGod))
      .map(item => ({ key: item.key, stem: item.stem, tenGod: item.tenGod, reason: '原文只许别取财官煞食，印绶不取' })),
    source: PATTERN_SOURCES.luMonth,
    quote: PATTERN_SOURCES.quotes.luMonth,
  };
}

// 纯杂：互用而两相得者为纯，两不相谋者为杂。
// 只判「格神」与「另一透出之神」的关系，逐对给出，不合并成一个总评。
const MUTUAL = {
  正官: { 正财: '相生', 偏财: '相生', 正印: '相生', 偏印: '相生', 食神: '相克', 伤官: '相克', 七杀: '同类混杂' },
  七杀: { 正财: '相生', 偏财: '相生', 正印: '相生', 偏印: '相生', 食神: '相克得宜', 伤官: '相克得宜' },
  正财: { 正官: '相生', 七杀: '相生', 食神: '相生', 伤官: '相生', 比肩: '相克', 劫财: '相克', 正印: '相克', 偏印: '相克' },
  偏财: { 正官: '相生', 七杀: '相生', 食神: '相生', 伤官: '相生', 比肩: '相克', 劫财: '相克', 正印: '相克', 偏印: '相克' },
  正印: { 正官: '相生', 七杀: '相生', 比肩: '相生', 劫财: '相生', 正财: '相克', 偏财: '相克' },
  偏印: { 正官: '相生', 七杀: '相生', 比肩: '相生', 劫财: '相生', 正财: '相克', 偏财: '相克', 食神: '相克' },
  食神: { 比肩: '相生', 劫财: '相生', 正财: '相生', 偏财: '相生', 正印: '相克', 偏印: '相克', 七杀: '相克得宜' },
  伤官: { 正财: '相生', 偏财: '相生', 正印: '相生', 偏印: '相生', 正官: '相克为忌', 七杀: '相克得宜' },
};

export function judgePurity(pattern, facts) {
  // Purity cannot certify absence of every regular and special pattern.
  // A missing name here is only missing input to this sub-judgment.
  if (!pattern?.name) return { status: 'undetermined', reason: '缺少已命名格局，不能判断纯杂；这不构成无格证据。' };
  // Strip method annotations first: e.g. 「偏财格（杂气）」 must normalize to
  // 「偏财」. Removing 格 before the suffix used to leave 「偏财格」 and skip
  // every purity relation, falsely yielding 「一神独透」.
  const geShen = pattern.name.replace(/（[^）]*）/gu, '').replace(/格$/u, '');
  if (!MUTUAL[geShen]) {
    return {
      status: 'undetermined',
      verdict: 'undetermined',
      label: '未定',
      reason: `「${geShen}」格尚无已核的纯杂关系表；不以没有命中关系冒充一神独透。`,
      pairs: [],
      unclassified: facts.visible
        .filter(item => item.stem !== pattern.useGodStem)
        .map(item => ({ stem: item.stem, tenGod: item.tenGod, key: item.key })),
    };
  }
  const pairs = [];
  const unclassified = [];
  for (const item of facts.visible) {
    if (item.stem === pattern.useGodStem) continue;
    if (item.tenGod === '比肩' || item.tenGod === '劫财') {
      // 比劫对财格为忌，对其它格为帮身，仍列出但不作为纯杂主判。
    }
    const relation = MUTUAL[geShen]?.[item.tenGod];
    if (!relation) {
      unclassified.push({ stem: item.stem, tenGod: item.tenGod, key: item.key });
      continue;
    }
    pairs.push({
      other: item.stem,
      otherGod: item.tenGod,
      at: ({ year: '年干', month: '月干', hour: '时干' })[item.key],
      relation,
      pure: ['相生', '相克得宜'].includes(relation),
      text: `${item.stem}（${item.tenGod}）与${geShen}${relation}`,
    });
  }
  if (unclassified.length > 0) {
    return {
      status: 'undetermined',
      verdict: 'undetermined',
      label: '未定',
      pairs,
      unclassified,
      reason: `已有${pairs.length}项纯杂关系可列，但${unclassified.map(item => `${item.stem}${item.tenGod}`).join('、')}未纳入「${geShen}」格的关系判据；不得据已分类部分给整盘定纯杂。`,
      source: PATTERN_SOURCES.purity,
      note: '已判关系与未覆盖关系分列，纯杂总断待定。',
    };
  }
  const pure = pairs.filter(item => item.pure);
  const impure = pairs.filter(item => !item.pure);
  let verdict = 'undetermined';
  if (pairs.length === 0) verdict = 'single_god';
  else if (impure.length === 0) verdict = 'pure';
  else if (pure.length === 0) verdict = 'impure';
  else verdict = 'mixed';
  return {
    status: 'ok',
    verdict,
    label: ({ single_god: '一神独透', pure: '纯', impure: '杂', mixed: '纯杂并见', undetermined: '未定' })[verdict],
    pairs,
    source: PATTERN_SOURCES.purity,
    quote: verdict === 'impure' ? PATTERN_SOURCES.quotes.purityMixed : PATTERN_SOURCES.quotes.purityGood,
    note: '纯杂只判格神与另一透干之神的向背，不代替成败与高低。',
  };
}

// 藏干表分歧对照。
// 起因：《子平真诠》徐乐吾自造「丙戌 壬辰 丙申 丙申」原文作「辰中壬水透出」，
// 而通行藏干表（与 lunar-javascript 一致）辰藏戊乙癸，无壬；《三命通会》卷二
// 〈论人元司事〉四库用墓库之神，辰藏戊乙壬。两种表并存于古籍，不能私定一说。
// 本函数把同一张盘在两表下的取格结果并列，供人工判断，不做合并。
export function compareHiddenTables(pillars, options = {}) {
  const first = resolvePattern(pillars, { ...options, hiddenRule: 'tongxing-v1' });
  const second = resolvePattern(pillars, { ...options, hiddenRule: 'sanming-sishi-v1' });
  const signature = result => JSON.stringify({
    status: result.status,
    pattern: result.pattern?.name ?? null,
    candidates: result.patternCandidate?.candidates?.map(item => item.name).sort() ?? [],
  });
  const same = signature(first) === signature(second);
  return {
    status: same ? 'agree' : 'diverge',
    tables: [
      {
        rule: 'tongxing-v1',
        label: '通行藏干（同 lunar-javascript）',
        hidden: first.facts.monthHidden.map(item => `${item.stem}${item.tenGod}`),
        pattern: first.pattern?.name ?? null,
        candidates: first.patternCandidate?.candidates ?? [],
        status: first.status,
        basis: first.pattern?.basis ?? first.patternCandidate?.basis ?? first.notes?.join('；') ?? null,
      },
      {
        rule: 'sanming-sishi-v1',
        label: '《三命通会》〈论人元司事〉四库用墓库之神',
        hidden: second.facts.monthHidden.map(item => `${item.stem}${item.tenGod}`),
        pattern: second.pattern?.name ?? null,
        candidates: second.patternCandidate?.candidates ?? [],
        status: second.status,
        basis: second.pattern?.basis ?? second.patternCandidate?.basis ?? second.notes?.join('；') ?? null,
      },
    ],
    note: same
      ? '两表取格相同，藏干差异不影响格名。'
      : '两表取格不同，须依所据注家定表；本版并列保留，不代读者取舍。',
    source: { book: '三命通会', chapter: '卷二〈论人元司事〉', url: 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷02' },
  };
}

// 第二取格法：以「四柱中最旺之藏干之神」取格（通根为重）。
//
// 来源与理由：本版主法（resolvePattern）严格依《论用神》「专求月令」，
// 只认月令藏干透出。但同一部书的正格各篇命例，格名常与月令本气不符，
// 例如：
//   · 汪学士 甲子 辛未 辛酉 壬辰，〈论财〉列于财格，而月令未之本气为己（偏印）。
//     原文明言「甲透未库」，即甲木偏财自未库透出，故以财为格。
//   · 岳飞 癸未 乙卯 甲子 己巳，〈论阳刃〉列于阳刃格，而月令卯之本气为乙（劫财），
//     劫财即刃，两说本相通。
//   · 脱丞相 壬辰 甲辰 丙戌 戊戌，〈论偏官〉列于七煞格，原文「辰中暗煞，壬以透之」，
//     壬为辰之余气而非本气。
// 可见古人在「月令本气」之外，另重「四柱中何神最旺有根」。
// 这一层《子平真诠》未立为条文，故本版不把它混进主法，
// 而是单列为第二法，两法结论并列，由读者依所据注家取舍。
export const PATTERN_METHODS = Object.freeze({
  'month-qi-v1': '月令藏干取格（《子平真诠》论用神·专求月令）',
  'rooted-god-v1': '通根取格（依同书正格各篇命例所行之实法，本版归纳，未见于条文）',
});

// 通根取格：统计每个十神在四柱中的根气（透干记 1，藏干按本气/中气/余气递减），
// 取根气最重且属「财官印食杀伤」八神者为格；建禄阳刃仍先判。
function resolvePatternByRootCore(pillars, options = {}) {
  const facts = chartFacts(pillars, options);
  const { dayStem, monthBranch } = facts;

  if (facts.luMonth || facts.yangRenMonth) {
    const resolvedKind = facts.yangRenMonth ? '阳刃格' : '建禄格';
    const alternative = pickAlternativeUse(facts);
    return {
      status: 'resolved',
      method: 'rooted-god-v1',
      pattern: {
        name: resolvedKind,
        family: 'special',
        monthBranch,
        monthMainGod: tenGod(dayStem, facts.monthHidden[0]?.stem),
        useDirection: '逆用',
        basis: `${monthBranch}月为日干${dayStem}之${facts.yangRenMonth ? '阳刃' : '禄'}，`
          + '月令本身不可为用，两法同判。',
        source: facts.yangRenMonth ? PATTERN_SOURCES.yangRen : PATTERN_SOURCES.luMonth,
        quote: facts.yangRenMonth ? PATTERN_SOURCES.quotes.yangRen : PATTERN_SOURCES.quotes.luMonth,
        alternativeUse: alternative,
      },
      candidates: alternative.candidates,
      notes: ['建禄阳刃在两法下同判，无须另议。'],
      facts,
    };
  }

  // 根气统计：透干优先（每透一处记 3），藏干按层级递减（本气 2 / 中气 1.5 / 余气 1）。
  const score = new Map();
  const bump = (god, value, where) => {
    if (!god) return;
    const item = score.get(god) ?? { tenGod: god, score: 0, places: [] };
    item.score += value;
    item.places.push(where);
    score.set(god, item);
  };
  for (const item of facts.visible) bump(item.tenGod, 3, `${item.key}干${item.stem}透`);
  for (const key of ['year', 'month', 'day', 'hour']) {
    for (const item of facts.hidden[key] ?? []) {
      const value = item.level === '本气' ? 2 : item.level === '中气' ? 1.5 : 1;
      bump(item.tenGod, value, `${key}支藏${item.stem}`);
    }
  }

  // 比肩、劫财不取为格（月令即比劫者已在上一步处理）。
  const usable = [...score.values()]
    .filter(item => !['比肩', '劫财'].includes(item.tenGod))
    .sort((a, b) => b.score - a.score);

  if (usable.length === 0) {
    return {
      status: 'undetermined',
      method: 'rooted-god-v1',
      reason: '四柱除比劫外别无财官印食杀伤，本法无从取格。',
      facts,
    };
  }

  const top = usable[0];
  const ties = usable.filter(item => item.score === top.score);
  if (ties.length > 1) {
    const tiedCandidates = ties.map(item => ({
      tenGod: item.tenGod,
      pattern: patternNameOf(item.tenGod, facts.storeMonth),
      score: item.score,
      places: item.places,
    }));
    return {
      status: 'undetermined',
      method: 'rooted-god-v1',
      pattern: null,
      candidates: tiedCandidates,
      ranking: usable.map(item => ({ tenGod: item.tenGod, score: item.score, places: item.places })),
      notes: [
        '通根取格只看根气轻重，不辨月令司权，与主法「专求月令」取舍不同。',
        `${ties.map(item => item.tenGod).join('、')}根气同分；第二法自身未提供平分时的裁决规则，故不任取其一。`,
      ],
      facts,
    };
  }
  const name = patternNameOf(top.tenGod, facts.storeMonth);

  return {
    status: 'resolved',
    method: 'rooted-god-v1',
    pattern: {
      name,
      family: facts.storeMonth ? 'mixed' : 'regular',
      monthBranch,
      monthMainGod: tenGod(dayStem, facts.monthHidden[0]?.stem),
      useDirection: useDirection(top.tenGod),
      useGodStem: null,
      basis: `四柱中${top.tenGod}根气最重（${top.score}），`
        + `见于${top.places.slice(0, 4).join('、')}，故取以为格。`,
      source: PATTERN_SOURCES.monthOnly,
      quote: PATTERN_SOURCES.quotes.monthOnly,
      // 明确声明此法非原文条文，而是依同书命例归纳。
      derivation: 'derived_from_examples',
      derivationNote: '本格名非据《论用神》条文推得，而是依同书正格各篇命例所行之实法归纳，'
        + '原文未立此条，须与命例逐条复核。',
      tied: ties.length > 1 ? ties.map(item => ({ tenGod: item.tenGod, score: item.score })) : [],
    },
    ranking: usable.map(item => ({ tenGod: item.tenGod, score: item.score, places: item.places })),
    notes: [
      '通根取格只看根气轻重，不辨月令司权，与主法「专求月令」取舍不同。',
      ...(ties.length > 1 ? [`${ties.map(item => item.tenGod).join('、')}根气相等，格名两可，须参合月令与透干位置定之。`] : []),
    ],
    facts,
  };
}

/**
 * The rooted-god method is a derived way to nominate a pattern, not a formation
 * judgment. Keep its pick in the candidate layer and reuse the month method's
 * independently computed month-base / exposed-stem / local-combination facts.
 */
export function resolvePatternByRoot(pillars, options = {}) {
  const monthQi = resolvePattern(pillars, options);
  if (monthQi.status === 'invalid_input') {
    return {
      ...monthQi,
      method: 'rooted-god-v1',
      selectionStatus: 'undetermined',
      pattern: null,
      patternCandidate: null,
      patternStatus: {
        status: 'undetermined',
        finalLabel: '输入不完整，未判格',
        reasons: [monthQi.reason],
        formationEligible: false,
      },
    };
  }

  const result = resolvePatternByRootCore(pillars, options);
  const patternCandidate = result.pattern
    ? {
      name: result.pattern.name,
      basis: result.pattern.basis,
      kind: 'rooted_god_method',
      status: 'candidate',
      method: 'rooted-god-v1',
      evidenceNature: 'derived_from_examples',
    }
    : result.candidates?.length
      ? {
        kind: 'competing_candidates',
        status: 'undetermined',
        method: 'rooted-god-v1',
        candidates: result.candidates,
        basis: '通根取格权重并列，保留候选，不据排序位置裁决。',
      }
      : null;

  return {
    ...result,
    // `status: resolved` is retained for compatibility and means the scoring
    // routine found a unique top item; it does not mean that a classical
    // pattern or a formed structure has been established.
    selectionStatus: patternCandidate?.status === 'candidate' ? 'candidate' : 'undetermined',
    // 月令本格不由全盘根气排名覆盖。
    basePattern: monthQi.basePattern,
    patternExistence: monthQi.patternExistence,
    exposedStars: monthQi.exposedStars,
    localCombinations: monthQi.localCombinations,
    patternCandidate,
    // 取格候选与成格判定是不同步骤；本方法本身不提供成格依据。
    patternStatus: {
      status: 'not_assessed',
      finalLabel: '通根取格法仅列取格候选，成格与格局高低未由本法判定',
      reasons: ['此法为依命例归纳的根气排序法，不含通用成格、破格、救应及高低的完整判据。'],
      formationEligible: false,
    },
    monthQiAssessment: {
      status: monthQi.patternStatus?.status ?? 'undetermined',
      patternCandidate: monthQi.patternCandidate ?? null,
      patternStatus: monthQi.patternStatus ?? null,
    },
  };
}

// 两法并列：不合并、不投票，逐项给出异同与各自依据。
export function comparePatternMethods(pillars, options = {}) {
  const byMonth = resolvePattern(pillars, options);
  const byRoot = resolvePatternByRoot(pillars, options);
  const a = byMonth.pattern?.name ?? null;
  const b = byRoot.pattern?.name ?? null;
  const strip = text => (text ?? '').replace(/（.*?）/g, '').replace(/格$/, '');
  const same = Boolean(a && b) && strip(a) === strip(b);
  const status = same ? 'agree'
    : byMonth.status === 'undetermined' || byRoot.status === 'undetermined' ? 'undetermined'
      : 'diverge';
  return {
    status,
    statusMeaning: '两法取格候选的比较状态；agree 不表示格局已经成格。',
    methods: [
      {
        method: 'month-qi-v1',
        label: PATTERN_METHODS['month-qi-v1'],
        status: byMonth.status,
        pattern: a,
        candidates: byMonth.patternCandidate?.candidates ?? byMonth.candidates ?? [],
        // 本格（月令本气所定）与用神名（透出变化所成）分列，供与原文篇题比对。
        baseName: byMonth.pattern?.baseName ?? a,
        useName: byMonth.pattern?.useName ?? a,
        nameLayer: byMonth.pattern?.nameLayer ?? null,
        basis: byMonth.pattern?.basis ?? byMonth.reason ?? null,
        source: byMonth.pattern?.source ?? null,
        quote: byMonth.pattern?.quote ?? null,
      },
      {
        method: 'rooted-god-v1',
        label: PATTERN_METHODS['rooted-god-v1'],
        status: byRoot.status,
        pattern: b,
        baseName: byRoot.basePattern?.name ?? null,
        patternCandidate: byRoot.patternCandidate ?? null,
        patternStatus: byRoot.patternStatus ?? null,
        exposedStars: byRoot.exposedStars ?? [],
        localCombinations: byRoot.localCombinations ?? [],
        candidates: byRoot.candidates ?? [],
        basis: byRoot.pattern?.basis ?? byRoot.reason ?? byRoot.notes?.join('；') ?? null,
        source: byRoot.pattern?.source ?? PATTERN_SOURCES.monthOnly,
        quote: byRoot.pattern?.quote ?? PATTERN_SOURCES.quotes.monthOnly,
        derivation: byRoot.pattern?.derivation ?? 'derived_from_examples',
      },
    ],
    note: same
      ? '两法取格候选相同；这不等于格局已经成格，成败与高低须另行评定。'
      : status === 'undetermined'
        ? '至少一法存在并列候选或规则条件未定；候选分别保留，不将未定伪装成两法分歧或确定格名。'
        : '两法取格不同：主法依月令藏干透出，第二法依四柱根气轻重。'
        + '本版并列保留，不判谁对；古人命例中两法各有其用，须依所据注家取舍。',
  };
}
