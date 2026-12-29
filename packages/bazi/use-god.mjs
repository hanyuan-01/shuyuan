// 用神体系：八种取用法分别独立建模。
// 设计原则（对应项目要求）：
//   1. 八法各自有判断顺序、适用条件、理论出处，互不折算成同一评分；
//   2. 同一张盘可以同时得到多个体系的结论，各结论并列，不合并、不投票；
//   3. 每个体系都返回 status，条件不足时明确说「不适用」，不硬凑结论；
//   4. 所引原句全部来自 knowledge/classics/sources 下已归档的原文，逐条可回查。
import {
  STEMS, BRANCHES, STEM_ELEMENT, BRANCH_ELEMENT, ELEMENTS, elementRelation, tenGod, hiddenStems,
  GENERATES, OVERCOMES, tenGodGroup, DEFAULT_HIDDEN_RULE,
} from './stem-branch.mjs';
import { elementScores, judgeStrength } from './strength.mjs';
import { QIONGTONG_CELLS, QIONGTONG_SEASONS, QIONGTONG_SOURCE } from './qiongtong-table.mjs';
import { PATTERN_SOURCES, resolvePattern, compareHiddenTables, chartFacts } from './pattern.mjs';
import { combinationOfElement, listBranchCombinations } from './branch-combination.mjs';
import { listNatalRelations } from './relations-trial.mjs';

// 藏干表统一走 stem-branch 的通行表；旺衰与五行计分都必须显式传表，
// 缺表即拒绝给结论，避免不同模块各自默认造成口径不一。
const branchHiddenOf = rule => branch => hiddenStems(branch, rule ?? DEFAULT_HIDDEN_RULE);
const defaultBranchHidden = branchHiddenOf(DEFAULT_HIDDEN_RULE);
const scoresOf = (pillars, rule) => {
  const table = branchHiddenOf(rule);
  const map = {};
  for (const branch of BRANCHES) map[branch] = table(branch);
  return elementScores(pillars, map);
};
const strengthOf = (pillars, given, rule) => given ?? judgeStrength(pillars, { branchHidden: branchHiddenOf(rule) });

const ZIPING = 'https://changxianyi.com/guji/ziping/wz-20260914/';
const chapterUrl = number => `${ZIPING}chapter-${String(number).padStart(3, '0')}/`;

/**
 * 版本说明：本模块所引《子平真诠》原句取自 changxianyi.com 电子整理本
 * （本地归档 knowledge/classics/sources/ziping-wz/），非世界图书馆本影印。
 * 该电子本自述「部分段落疑含后人解释，尚未逐段辨明原著与注文」，
 * 故引用时只可称「据电子整理本」，不可径称沈氏原著定本。
 */
export const USE_GOD_EDITION = Object.freeze({
  book: '子平真诠',
  edition: 'changxianyi.com 电子整理本（本地归档 ziping-wz，48 篇）',
  caveat: '该电子本自述部分段落疑含后人解释，尚未逐段辨明原著与注文；引文只可称「据电子整理本」。',
  localPath: 'knowledge/classics/sources/ziping-wz/',
});

export const USE_GOD_SYSTEMS = Object.freeze([
  '格局取用', '扶抑', '调候', '病药', '通关', '专旺', '从格', '从化',
]);

export const USE_GOD_SOURCES = Object.freeze({
  fiveMethods: {
    book: '子平真诠', chapter: '论用神', url: chapterUrl(9),
    quote: '取用之法不一，约略归纳，可分为下列五种：',
  },
  // 格局取用所据的正面条文：专求月令、十格分属、顺逆两途。
  // 先前此处误用 fiveMethods（那是五种取法的开场语，并未说格局取用），
  // 引文虽能在原文核到，却答非所问，等于拿一句泛论给一条具体主张作证。
  byPattern: {
    book: '子平真诠', chapter: '论用神', url: chapterUrl(9),
    quote: '八字用神，专求月令，以日干配月令地支，而生克不同，格局分焉。'
      + '财官印食，此用神之善而顺用之者也；煞伤劫刃，用神之不善而逆用之者也。'
      + '当顺而顺，当逆而逆，配合得宜，皆为贵格。',
  },
  support: {
    book: '子平真诠', chapter: '论用神', url: chapterUrl(9),
    quote: '(一)扶抑。日元强者抑之，日元弱者扶之，此以扶抑为用神也。月令之神太强则抑之，月令之神太弱则扶之，此以扶抑月令为用神也。',
  },
  remedy: {
    book: '子平真诠', chapter: '论用神', url: chapterUrl(9),
    quote: '(二)病药。以扶为喜，则以伤其扶者为病；以抑为喜，则以去其抑者为病。除其病神，即谓之药。此以病药取用神也。',
  },
  climate: {
    book: '子平真诠', chapter: '论用神', url: chapterUrl(9),
    quote: '(三)调候。金水生于冬令，木火生于夏令，气候太寒太燥，以调和气候为急。此以调候为用神也。',
  },
  dominant: {
    book: '子平真诠', chapter: '论用神', url: chapterUrl(9),
    quote: '(四)专旺。四柱之气势，偏于一方其势不可逆，惟有顺其气势为用，或从或化，及一方专旺等格局皆是也。',
  },
  bridge: {
    book: '子平真诠', chapter: '论用神', url: chapterUrl(9),
    quote: '(五)通关。两神对峙，强弱均平，各不相下，须调和之为美，此以通关为用也。',
  },
  remedyShenfeng: {
    book: '神峰通考', chapter: '病药说类',
    url: 'https://www.qj.hk/jingdian/book/920/13395.html',
    quote: '何以为之病？原八字中原所害之神也；何以为之药？如八字原有所害之字，而得一字以去之谓了，如朱子所谓各因其病而药之也。',
  },
  remedyPoem: {
    book: '神峰通考', chapter: '病药说类',
    url: 'https://www.qj.hk/jingdian/book/920/13395.html',
    quote: '有病方为贵，无伤不是奇；格中如去病，财禄两相随。',
  },
  bridgeDitian: {
    book: '滴天髓辑要', chapter: '通隔论',
    url: 'https://changxianyi.com/guji/ditian/',
    quote: '两意本相通，中间有关隔，此关若通也，到处欢相得。',
  },
  bridgeComment: {
    book: '滴天髓辑要', chapter: '通隔论',
    url: 'https://changxianyi.com/guji/ditian/',
    quote: '若中間或被間阻，或被刑沖，或被劫占，皆為關隔，如局中及歲運，得引用會合之神，去其間阻，和其刑沖，制其劫占，乃為通關，關通則滿局皆順遂矣。',
  },
  follow: {
    book: '渊海子平', chapter: '弃命从杀论',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quote: '弃命从财，须要会财。弃命从杀，须要会杀。从财忌杀；从杀喜财；命逢根气，命殞无猜。',
  },
  followZiping: {
    book: '子平真诠（常先电子整理本，版本层级待核）',
    chapter: '论杂格',
    url: chapterUrl(48),
    quote: '有弃命保财者，四柱皆财而身无气……若透印则身赖印生而不从，有官煞则亦无从财兼从煞之理；有弃命从煞者，四柱皆煞，而日主无根……若有伤食，则煞受制而不从，有印则印以化煞而不从。',
  },
  followWeak: {
    book: '渊海子平', chapter: '身弱论',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quote: '癸巳无根，火土重见；透财名彰，露根则贱。',
  },
  transform: {
    book: '三命通会', chapter: '卷二〈论十干化气〉',
    url: 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷02',
    quote: '甲己化土，乙庚化金，丙辛化水，丁壬化木，戊癸化火。',
  },
  transformCondition: {
    book: '三命通会', chapter: '卷二〈论十干合〉',
    url: 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷02',
    quote: '合而不化者，以月令无气也。',
  },
  transformZiping: {
    book: '子平真诠（常先电子整理本，文本层级待核）', chapter: '论杂格·从化取格',
    url: chapterUrl(48),
    quote: '有从化取格者，要化出之物，得时乘令，四支局全。如丁壬化木，地支全亥卯未、寅卯辰，而又生于春月，方为大贵。',
  },
  transformCompetition: {
    book: '滴天髓阐微（任氏注）', chapter: '天干合化注',
    url: 'https://ctext.org/wiki.pl?chapter=826601&if=en',
    quote: '虽合不化，有争合、妒合、分合之别。',
  },
  climateQiongtong: {
    book: '穷通宝鉴', chapter: '逐月十干',
    url: QIONGTONG_SOURCE.url,
    quote: '调候之取，以月令寒暖燥湿为急，先定气候，再论其余。',
  },
});

const ELEMENT_GENERATES = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const ELEMENT_OVERCOMES = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const generating = element => Object.keys(ELEMENT_GENERATES).find(key => ELEMENT_GENERATES[key] === element);
const overcoming = element => Object.keys(ELEMENT_OVERCOMES).find(key => ELEMENT_OVERCOMES[key] === element);

const keys = ['year', 'month', 'day', 'hour'];
const pillarList = pillars => keys.filter(key => pillars?.[key]?.stem).map(key => ({ key, ...pillars[key] }));
const positionName = key => ({ year: '年', month: '月', day: '日', hour: '时' })[key];

// ── 1. 格局取用 ────────────────────────────────────────────
// 依据《子平真诠》「专求月令」。顺用者生之护之，逆用者制之化之。
// 这是主体系，其余七法为「参看」，不能替代它。
export function useByPattern(pillars, options = {}) {
  const resolved = resolvePattern(pillars, options);
  if (resolved.status !== 'resolved') {
    const undetermined = resolved.status === 'undetermined';
    const facts = resolved.facts ?? null;
    return {
      system: '格局取用',
      status: undetermined ? 'undetermined' : 'not_applicable',
      reason: undetermined
        ? '本法适用范围未排除，但月令取格或取用主次未定；保留本格事实与候选，不据此定用神。'
        : '取格未成，无法依月令取用。',
      pattern: resolved.pattern?.name ?? null,
      basePattern: resolved.basePattern ?? null,
      patternExistence: resolved.patternExistence ?? null,
      exposedStars: resolved.exposedStars ?? [],
      candidates: resolved.candidates ?? [],
      patternCandidate: resolved.patternCandidate ?? null,
      formation: resolved.patternStatus ?? null,
      evidence: facts ? {
        monthBranch: facts.monthBranch ?? null,
        dayStem: facts.dayStem ?? null,
        tenGods: [...(facts.tenGods ?? [])],
        visibleGods: [...(facts.visibleGods ?? [])],
      } : null,
      sources: resolved.basePattern?.source ? [resolved.basePattern.source] : [],
    };
  }
  const { pattern, facts } = resolved;
  const dayStem = facts.dayStem;
  const dayElement = facts.dayElement;

  // 顺用四吉：财喜食生官护，官喜财生印护，印喜官煞生比劫护，食喜身旺生财。
  // 逆用四凶：煞喜食制，伤喜印制或财化，刃喜官煞制，月劫喜官制或财化。
  const 顺用 = {
    正财: { name: '生财护财', want: ['食神', '伤官'], protect: ['正官', '七杀'], note: '财喜食神以相生，生官以护财。' },
    偏财: { name: '生财护财', want: ['食神', '伤官'], protect: ['正官', '七杀'], note: '财喜食神以相生，生官以护财。' },
    正官: { name: '生官护官', want: ['正财', '偏财'], protect: ['正印', '偏印'], note: '官喜透财以相生，生印以护官。' },
    正印: { name: '生印护印', want: ['正官', '七杀'], protect: ['比肩', '劫财'], note: '印喜官煞以相生，劫财以护印。' },
    偏印: { name: '生印护印', want: ['正官', '七杀'], protect: ['比肩', '劫财'], note: '印喜官煞以相生，劫财以护印。' },
    食神: { name: '护食生财', want: ['比肩', '劫财'], protect: ['正财', '偏财'], note: '食喜身旺以相生，生财以护食。' },
  };
  const 逆用 = {
    七杀: { name: '制煞', want: ['食神', '伤官'], avoid: ['正财', '偏财', '正印', '偏印'], note: '七煞喜食神以制伏，忌财印以资扶。' },
    伤官: { name: '制伤或化伤', want: ['正印', '偏印'], alternative: ['正财', '偏财'], note: '伤官喜佩印以制伏，生财以化伤。' },
    阳刃: { name: '制刃', want: ['正官', '七杀'], avoid: [], note: '阳刃喜官煞以制伏，忌官煞之俱无。' },
    建禄: { name: '另取财官', want: ['正官', '七杀', '正财', '偏财'], alternative: ['食神', '伤官'], note: '月劫喜透官以制伏，利用财而透食以化劫。' },
  };

  const godName = pattern.name.replace(/（.*）$/, '').replace(/格$/, '');
  const rule = 顺用[godName] ?? 逆用[godName === '月劫' ? '建禄' : godName] ?? null;
  if (!rule) {
    return {
      system: '格局取用',
      status: 'not_applicable',
      reason: `格名「${pattern.name}」不在《论用神》所列八格之内，本法不适用。`,
      pattern: pattern.name,
    };
  }

  const present = facts.tenGods;
  const visible = facts.visibleGods;

  // 建禄、阳刃两格「月令本身不可为用」，须别取财官煞食。
  // 用神因此不是月令之神，而是 alternativeUse 里透出的那一位。
  // 《论建禄月劫》：「皆以透干支，别取财官煞食为用。」
  const isAlternative = ['建禄', '月劫', '阳刃'].includes(godName);
  const alternative = pattern.alternativeUse?.candidates ?? [];
  const alternativeExposed = alternative.filter(item => visible.has(item.tenGod));
  const alternativeKinds = [...new Set(alternativeExposed.map(item => item.tenGod))];
  if (isAlternative && alternativeKinds.length > 1) {
    return {
      system: '格局取用',
      status: 'undetermined',
      pattern: pattern.name,
      basePattern: resolved.basePattern ?? null,
      patternExistence: resolved.patternExistence ?? null,
      exposedStars: resolved.exposedStars ?? [],
      formation: resolved.patternStatus ?? null,
      candidates: alternativeExposed.map(item => ({
        stem: item.stem,
        tenGod: item.tenGod,
        position: positionName(item.key),
        pattern: item.pattern ?? null,
      })),
      reason: `月令为${pattern.name}，四柱透出多类可另取的财官煞食；本法原文未给这些候选的通用优先次序，故不按程序排列顺序择一。`,
      sources: [USE_GOD_SOURCES.byPattern, PATTERN_SOURCES.luMonth],
    };
  }
  const altUse = alternativeKinds.length === 1
    ? alternativeExposed[0]
    : alternativeKinds.length === 0 && alternative.length === 1 ? alternative[0] : null;

  const 相 = [];
  for (const god of rule.want ?? []) {
    if (present.has(god)) {
      相.push({ god, role: '相神', exposed: visible.has(god), text: `${god}${visible.has(god) ? '透干' : '藏支'}，可为相` });
    }
  }
  for (const god of rule.protect ?? []) {
    if (present.has(god)) {
      相.push({ god, role: '护神', exposed: visible.has(god), text: `${god}${visible.has(god) ? '透干' : '藏支'}，可护卫` });
    }
  }
  const 忌 = [];
  for (const god of rule.avoid ?? []) {
    if (present.has(god)) {
      忌.push({ god, exposed: visible.has(god), text: `${god}${visible.has(god) ? '透干' : '藏支'}，为忌` });
    }
  }

  // 用神之神：本格之神即用神；相神为辅助。此处给出的是「以何为用」，
  // 不是「以何为吉」——吉凶仍须合成败救应另判。
  const baseStem = resolved.basePattern?.stem;
  const patternStem = tenGod(dayStem, baseStem) === godName ? baseStem
    : tenGod(dayStem, pattern.useGodStem) === godName ? pattern.useGodStem : null;
  const selectedStem = isAlternative ? altUse?.stem : patternStem;
  const useGod = {
    god: isAlternative ? (altUse?.tenGod ?? '财官煞食（未见透干）') : godName,
    element: STEM_ELEMENT[selectedStem] ?? null,
    stem: selectedStem ?? null,
    direction: pattern.useDirection,
    method: rule.name,
    note: rule.note,
    derivedFrom: isAlternative
      ? '月令本身不可用，故从四柱透干中别取财官煞食。'
      : patternStem && patternStem === baseStem ? '月令本气与本格用神一致。'
        : patternStem ? '本格采用已定的月令取用路线。' : '本格十神可辨，对应取用天干待核。',
    alternatives: isAlternative
      ? alternative.map(item => ({ tenGod: item.tenGod, stem: item.stem, position: positionName(item.key), exposed: visible.has(item.tenGod) }))
      : [],
  };

  // 若相神俱无，用神孤立，按《论相神紧要》「相神无破，贵格已成」反推为孤用。
  const lonely = 相.length === 0;

  return {
    system: '格局取用',
    status: 'ok',
    pattern: pattern.name,
    candidateUse: !isAlternative && pattern.useGodStem && pattern.useGodStem !== patternStem
      ? { stem: pattern.useGodStem, element: STEM_ELEMENT[pattern.useGodStem], god: tenGod(dayStem, pattern.useGodStem), status: 'candidate' } : null,
    patternSource: pattern.source,
    useGod,
    support: 相,
    avoid: 忌,
    lonely,
    conclusion: lonely
      ? `${pattern.name}以${useGod.god}为用，四柱未见相神，属孤用，力薄。`
      : `${pattern.name}以${useGod.god}为用，${相.map(item => item.god).join('、')}为相。`,
    reasoning: [
      `月令${pattern.monthBranch}，${pattern.basis}`,
      rule.note,
      ...(isAlternative && alternative.length
        ? [`别取：${alternative.map(item => `${positionName(item.key)}干${item.stem}为${item.tenGod}${visible.has(item.tenGod) ? '（透）' : '（藏）'}`).join('、')}。`]
        : []),
      ...(相.length ? [`相神：${相.map(item => item.text).join('；')}。`] : ['四柱未见相神。']),
      ...(忌.length ? [`忌神：${忌.map(item => item.text).join('；')}。`] : []),
    ],
    sources: [
      USE_GOD_SOURCES.byPattern,
      isAlternative ? PATTERN_SOURCES.luMonth : PATTERN_SOURCES.monthOnly,
      PATTERN_SOURCES.xiangShen,
    ],
  };
}

// ── 2. 扶抑 ────────────────────────────────────────────────
// 身强则抑（用官杀、食伤、财），身弱则扶（用印、比劫）。
// 与旺衰模块共用同一套评分，但「扶抑」只回答一个问题：该抑还是该扶，抑用什么。
export function useBySupport(pillars, strengthResult, options = {}) {
  const strength = strengthOf(pillars, strengthResult, options.hiddenRule);
  if (!strength || strength.status === 'undetermined') {
    return {
      system: '扶抑',
      status: 'not_applicable',
      reason: `旺衰未定（${strength?.reason ?? '缺藏干表'}），扶抑无从谈起。`,
    };
  }
  if (strength.status === 'balanced_region') {
    return {
      system: '扶抑',
      status: 'borderline',
      reason: '日主强弱在临界区，扶抑两可。按《神峰通考》「八字纯然不旺不弱……此是平常人也」，此处不强断。',
      strength: { score: strength.score, label: strength.label, confidence: strength.confidence },
      sources: [USE_GOD_SOURCES.support, USE_GOD_SOURCES.remedyPoem],
    };
  }
  const strong = strength.status === 'strong';
  const 抑 = ['正官', '七杀', '食神', '伤官', '正财', '偏财'];
  const 扶 = ['正印', '偏印', '比肩', '劫财'];
  const want = strong ? 抑 : 扶;

  // placement 形如 { stems: [...], branches: [...] }，天干与藏干分开列，
  // 这里合并成一张可检索的表，并标出「透」与「藏」——扶抑要取的神，
  // 透干与藏支的分量不同，不能合并成一个布尔。
  const placement = strength.placement ?? {};
  const flat = [
    ...(placement.stems ?? []).map(item => ({ ...item, exposed: true, position: item.where })),
    ...(placement.branches ?? []).map(item => ({ ...item, exposed: false, position: item.where })),
  ];
  const items = flat.filter(item => want.includes(item.tenGod));
  const exposedItems = items.filter(item => item.exposed);

  return {
    system: '扶抑',
    status: 'ok',
    direction: strong ? '抑' : '扶',
    label: strong ? '身强宜抑' : '身弱宜扶',
    candidates: items.map(item => ({
      tenGod: item.tenGod,
      stem: item.stem,
      position: item.position,
      exposed: item.exposed,
      level: item.level ?? null,
    })),
    exposedCount: exposedItems.length,
    hiddenCount: items.length - exposedItems.length,
    strength: {
      status: strength.status,
      label: strength.label,
      score: strength.score,
      supportRatio: strength.supportRatio,
      confidence: strength.confidence,
      ruleVersion: strength.ruleVersion,
    },
    conclusion: strong
      ? `日主${strength.label}（得分 ${strength.score}，生扶占比 ${(strength.supportRatio * 100).toFixed(0)}%），宜抑。`
        + `盘中可抑之神：${items.length ? items.map(item => `${item.tenGod}（${item.exposed ? '透' : item.level ?? '藏'}·${item.position}）`).join('、') : '未见'}。`
        + '官杀制身、食伤泄秀、财耗其气三路，取哪一路须看何者有力有根。'
      : `日主${strength.label}（得分 ${strength.score}，生扶占比 ${(strength.supportRatio * 100).toFixed(0)}%），宜扶。`
        + `盘中可扶之神：${items.length ? items.map(item => `${item.tenGod}（${item.exposed ? '透' : item.level ?? '藏'}·${item.position}）`).join('、') : '未见'}。`
        + '印绶生身、比劫帮身两路，取哪一路须看何者有根。',
    caveat: '扶抑只答「该抑该扶」，不答「抑扶用什么最吉」。后者须与格局取用、调候合看，且本版不合成单一结论。',
    sources: [USE_GOD_SOURCES.support],
  };
}

// ── 3. 调候 ────────────────────────────────────────────────
// 依据《穷通宝鉴》逐月十干原文。只做「取出该格原文」与「标出候选天干」，
// 不把候选直接当成用神——原文往往给两个天干并提先后，取舍须人读。
const SEASON_LABEL = { 寅: '春', 卯: '春', 辰: '春', 巳: '夏', 午: '夏', 未: '夏', 申: '秋', 酉: '秋', 戌: '秋', 亥: '冬', 子: '冬', 丑: '冬' };
const COLD = new Set(['亥', '子', '丑']);
const HOT = new Set(['巳', '午', '未']);
const BRANCH_SEASON = { 寅: '三春', 卯: '三春', 辰: '三春', 巳: '三夏', 午: '三夏', 未: '三夏', 申: '三秋', 酉: '三秋', 戌: '三秋', 亥: '三冬', 子: '三冬', 丑: '三冬' };
const MONTH_NAME = { 寅: '正月', 卯: '二月', 辰: '三月', 巳: '四月', 午: '五月', 未: '六月', 申: '七月', 酉: '八月', 戌: '九月', 亥: '十月', 子: '十一月', 丑: '十二月' };
const MONTH_INDEX = { 寅: 1, 卯: 2, 辰: 3, 巳: 4, 午: 5, 未: 6, 申: 7, 酉: 8, 戌: 9, 亥: 10, 子: 11, 丑: 12 };
const MONTH_NUM = { 正: 1, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };

/**
 * 在季节段正文里找与目标月份相符的逐月小标题。
 * 小标题形式：「四月甲木」「五六月甲木」「正二月甲木」。
 * 合并式按区间判：落在区间内即算命中，并如实返回该区间覆盖的月份。
 */
function findInlineSection(text, dayStem, monthIndex) {
  const pattern = /'''([^']*?)'''/g;
  const marks = [...text.matchAll(pattern)];
  for (let index = 0; index < marks.length; index++) {
    const heading = marks[index][1];
    if (!heading.includes(dayStem)) continue;
    const months = parseMonthRange(heading);
    if (!months.includes(monthIndex)) continue;
    const start = marks[index].index + marks[index][0].length;
    const end = index + 1 < marks.length ? marks[index + 1].index : text.length;
    return {
      heading,
      months,
      text: text.slice(start, end).replace(/^，/, '').trim(),
    };
  }
  return null;
}

function parseMonthRange(heading) {
  // 「五六月」→ [5,6]；「正二月」→ [1,2]；「四月」→ [4]。
  const body = heading
    .replace(/[甲乙丙丁戊己庚辛壬癸][火土金水木]?/g, '')
    .replace(/月/g, '');
  const two = body.match(/^(十[一二]|[正一二三四五六七八九十])([正一二三四五六七八九十])$/);
  if (two) {
    const left = MONTH_NUM[two[1]];
    const right = MONTH_NUM[two[2]];
    if (left && right && right === left + 1) return [left, right];
  }
  const single = body.match(/^(十[一二]|[正一二三四五六七八九十])$/);
  if (single && MONTH_NUM[single[1]]) return [MONTH_NUM[single[1]]];
  return [];
}

// 两月合论的正文有时在段内分别写「五月先……六月先……」。只取目标月的
// 分句；没有清晰的两个分句时保留全文作参考，不把其中的取用当作该月定论。
function splitMergedMonth(body, targetMonth) {
  const marks = [...body.matchAll(/(正|十一|十二|十|[一二三四五六七八九])月/g)]
    .map(match => ({ index: match.index, month: MONTH_NUM[match[1]] }));
  if (new Set(marks.map(mark => mark.month)).size < 2) {
    return { text: body, monthSpecific: false };
  }
  const parts = marks.flatMap((mark, index) => mark.month === targetMonth
    ? [body.slice(mark.index > 0 && body[mark.index - 1] === '或' ? mark.index - 1 : mark.index,
      marks[index + 1]?.index ?? body.length).trim().replace(/或\s*$/, '')]
    : []);
  return { text: parts.join(' '), monthSpecific: parts.length > 0 };
}

export function useByClimate(pillars) {
  const dayStem = pillars?.day?.stem;
  const monthBranch = pillars?.month?.branch;
  if (!dayStem || !monthBranch) {
    return { system: '调候', status: 'not_applicable', reason: '缺日干或月支。' };
  }
  const cell = QIONGTONG_CELLS.find(item => item.stem === dayStem && item.branch === monthBranch);
  // 合并月的行（「五六月甲木」「正二月甲木」）没有单一 branch，
  // 按月份区间匹配后也算逐月原文，但须标出它同时管两个月。
  const merged = cell ? null : QIONGTONG_CELLS.find(item => {
    if (item.stem !== dayStem || item.branch) return false;
    const months = parseMonthRange(item.monthLabel + dayStem);
    return months.includes(MONTH_INDEX[monthBranch]);
  });
  const season = SEASON_LABEL[monthBranch];
  const climate = COLD.has(monthBranch) ? '寒' : HOT.has(monthBranch) ? '燥热' : '平';

  // 原文明说「先癸后丁」这类次序，本模块只如实转述，不代读者排序。
  const readOrder = text => {
    const orderMatch = text.match(/先([甲乙丙丁戊己庚辛壬癸])后([甲乙丙丁戊己庚辛壬癸])/);
    return orderMatch ? [orderMatch[1], orderMatch[2]] : null;
  };
  // 原始资料表中的 candidates 是「按出现次序摘字」，其中会把忌神、反例和日干
  // 一并摘进来。这里只认条文明说的取用语句；没有明说时保留原文，但不向岁运
  // 模块传一个猜出的调候用干。
  const candidatesOf = text => {
    const found = [];
    const evidence = [];
    const add = (stem, phrase, offset) => {
      if (!found.includes(stem)) found.push(stem);
      evidence.push({ stem, phrase, offset });
    };
    const directives = /(?:先取|次取|首取|专用|先用|次用|喜见|喜用|宜见|宜用|先|后|取|用|宜|喜|须|得)([甲乙丙丁戊己庚辛壬癸]{1,2})/g;
    for (const match of text.matchAll(directives)) {
      const before = text.slice(Math.max(0, match.index - 3), match.index);
      if (/(?:不|勿|无|忌|禁|不可)$/.test(before)) continue;
      for (const stem of match[1]) add(stem, match[0], match.index);
    }
    // 「庚金得所」「得丙癸逢」也是原文明确的正向条件，不靠摘字顺序。
    for (const match of text.matchAll(/([甲乙丙丁戊己庚辛壬癸])(?:木|火|土|金|水)?得所|得([甲乙丙丁戊己庚辛壬癸]{1,2})逢/g)) {
      for (const stem of match[1] ?? match[2]) add(stem, match[0], match.index);
    }
    return { stems: found, evidence };
  };

  // 第一级：原文确有此日此月的单条（正月甲木之类）。
  if (cell) {
    const order = readOrder(cell.body);
    const extracted = candidatesOf(cell.body);
    return {
      system: '调候',
      status: extracted.stems.length ? 'candidate' : 'insufficient',
      established: false,
      ruleNature: 'program_text_extraction',
      reason: extracted.stems.length
        ? '从该月原文明确取用语句提取候选天干；尚未核对本盘的全部取用条件，不算已定用神。'
        : '该月条文未能提取明确取用语句；原文保留，不能按出现顺序猜用神。',
      precision: '逐月',
      climate, season, dayStem, monthBranch,
      candidates: extracted.stems,
      candidateEvidence: extracted.evidence,
      mentionedStems: cell.candidates,
      explicitOrder: order,
      text: cell.body,
      heading: cell.heading,
      line: cell.line,
      conclusion: order
        // order 是 [前, 后] 二元数组，取 0 与 1。此处曾误写 1 与 2，
        // 使「后某」永远印成 undefined。
        ? `《穷通宝鉴》${cell.heading}原文：${cell.body}（明定先后：先${order[0]}后${order[1]}）`
        : `《穷通宝鉴》${cell.heading}原文：${cell.body}`,
      caveat: '调候条文常并提两干，且各本用字有出入；本模块照录原文，不代读者定夺。',
      sources: [USE_GOD_SOURCES.climate, USE_GOD_SOURCES.climateQiongtong],
    };
  }

  if (merged) {
    const selected = splitMergedMonth(merged.body, MONTH_INDEX[monthBranch]);
    const order = selected.monthSpecific ? readOrder(selected.text) : null;
    const extracted = selected.monthSpecific ? candidatesOf(selected.text) : { stems: [], evidence: [] };
    return {
      system: '调候',
      status: extracted.stems.length ? 'candidate' : 'insufficient',
      established: false,
      ruleNature: 'program_text_extraction',
      reason: extracted.stems.length
        ? '从两月合论中本月分句提取候选；尚未核对本盘全部取用条件，不算已定用神。'
        : '两月合论未能可靠分出本月的取用语句；不能挪用另一月的候选。',
      precision: selected.monthSpecific ? '逐月（两月合段内分句）' : '两月合论',
      climate, season, dayStem, monthBranch,
      candidates: extracted.stems,
      candidateEvidence: extracted.evidence,
      mentionedStems: merged.candidates,
      explicitOrder: order,
      text: selected.text,
      fullText: merged.body,
      heading: merged.heading,
      line: merged.line,
      mergedMonths: parseMonthRange(merged.monthLabel + dayStem),
      conclusion: order
        ? `《穷通宝鉴》${merged.heading}按本月分句：${selected.text}（明定先后：先${order[0]}后${order[1]}）`
        : `《穷通宝鉴》${merged.heading}原文：${selected.text}`,
      caveat: selected.monthSpecific
        ? '本月取用摘自两月合论中的对应分句，须连读全文核对上下文；不把另一月的先后顺序移来。'
        : '原文两月合论，未能可靠分出本月取用；全文保留，不向岁运传递猜出的候选天干。',
      sources: [USE_GOD_SOURCES.climate, USE_GOD_SOURCES.climateQiongtong],
    };
  }

  // 第二级：原文只按季节合段（如「三夏己土」），退一层取整段。
  // 这不是「无来源」，是原文本身的颗粒度；必须如实标出退了一层，
  // 并说明该段覆盖哪三个月，以免读者误以为是针对本月的专条。
  const seasonKey = BRANCH_SEASON[monthBranch];
  const block = QIONGTONG_SEASONS.find(item => item.stem === dayStem && item.season === seasonKey);
  if (block) {
    // 季节段里若原文本就用 `'''四月甲木'''` 这样的逐月小标题分出，则先取出
    // 与本月相符的那一小节；取到即为逐月原文，不必再退到整段。
    // 小标题有合并式（「五六月甲木」「正二月甲木」），须按月份区间匹配，
    // 不能只找「五月甲木」这一种写法。
    const monthIndex = MONTH_INDEX[monthBranch];
    const inline = findInlineSection(block.text, dayStem, monthIndex);
    const text = inline ? inline.text : block.text;
    const heading = inline
      ? `${inline.heading}（原文季节段内分出，覆盖${inline.months.join('、')}）`
      : `${block.season}${dayStem}`;
    const order = readOrder(text);
    // 整季合段可能在同一段里分别论寅、卯、辰等月。即使某句明说「先丙后甲」，
    // 若没分出本月小节，也不能把它无条件套到该季三个月。
    const extracted = inline ? candidatesOf(text) : { stems: [], evidence: [] };
    return {
      system: '调候',
      status: extracted.stems.length ? 'candidate' : 'insufficient',
      established: false,
      ruleNature: 'program_text_extraction',
      reason: extracted.stems.length
        ? '从季节段内本月小条提取候选；尚未核对本盘全部取用条件。'
        : '原文仅按整季合论，未可靠分出本月取用；不能将季节段所提天干直接当本月用神。',
      precision: inline ? '逐月（季节段内分出）' : '季节',
      climate, season, dayStem, monthBranch,
      candidates: extracted.stems,
      candidateEvidence: extracted.evidence,
      explicitOrder: inline ? order : null,
      text,
      heading: heading + '（' + (block.branches.join('') || '') + '）',
      line: block.line,
      coveredBranches: block.branches,
      conclusion: inline
        ? `《穷通宝鉴》${block.season}${dayStem}段内已分出「${inline.heading}」小条：${text}`
        : `《穷通宝鉴》未为${dayStem}日${monthBranch}月单列条文，原文按「${block.season}${dayStem}」合段论（覆盖${block.branches.join('、')}三月）：${text.slice(0, 120)}…`,
      caveat: inline
        ? '该小条位于季节段之内，前后文仍在论同一季，取用须连读。'
        : '本条为季节合段原文，非本月专条。同段内三个月的取用原文并未再分，不得当作逐月定论。',
      sources: [USE_GOD_SOURCES.climate, USE_GOD_SOURCES.climateQiongtong],
    };
  }

  return {
    system: '调候',
    status: 'missing_source',
    reason: `《穷通宝鉴》既无${dayStem}日${monthBranch}月单条，也无${seasonKey}${dayStem}合段，不能凭空补。`,
    climate, season,
    sources: [USE_GOD_SOURCES.climate, USE_GOD_SOURCES.climateQiongtong],
  };
}

// ── 4. 病药 ────────────────────────────────────────────────
// 依据《神峰通考》〈病药说类〉。原文举了三组具体的病药对应，
// 本模块逐条实现这三组，不推广到原文没说的组合。
//
// 关键约束（旧版在此出错）：原文第二、三组都以「用神已定」为前提——
//   「如用财见比肩为病，喜见官杀为药也。」
//   「如用食神伤官，以印为病，喜财为药也。」
// 两句都是「用财」「用食伤」在前，「见比肩」「以印为病」在后。
// 未确认财或食伤确为用神，就不能只因盘中财与比劫并见而断成「比劫夺财」。
// 故本函数须接收格局取用的 useGod 作为上下文；确认不了就如实报 insufficient，
// 不假设、不把「有财」当成「用财」。
export function useByRemedy(pillars, strengthResult, context = {}) {
  const list = pillarList(pillars);
  if (list.length === 0) return { system: '病药', status: 'not_applicable', reason: '无四柱。' };
  const dayStem = pillars.day.stem;
  const dayElement = STEM_ELEMENT[dayStem];
  const rule = context.hiddenRule;
  const scores = scoresOf(pillars, rule);

  // 用神前提：只认已按格局取用定出的 useGod，或调用方显式给出的 useGod。
  // 两条来源都记下来，报告层可回查是哪一条支撑了病药判断。
  const confirmations = [];
  const patternUse = context.pattern?.useGod;
  if (patternUse?.god) {
    confirmations.push({ from: '格局取用', god: patternUse.god, method: context.pattern?.pattern ?? null });
  }
  if (context.useGod?.god) {
    confirmations.push({ from: '调用方给定', god: context.useGod.god, method: context.useGod.method ?? null });
  }
  const 用财 = confirmations.filter(item => ['正财', '偏财'].includes(item.god));
  const 用食伤 = confirmations.filter(item => ['食神', '伤官'].includes(item.god));

  const diseases = [];
  const candidates = [];
  const unjudged = [];

  // 第一组：「四柱纯土水……是则土为诸格之病，俱喜木为医药，以去其病也。」
  // 原文条件是「四柱纯土水」，比「土占四成」严得多。故分两层：
  // 字面条件成立者记 confirmed；只过占比阈值者记候选，并标明依据是本版程序口径。
  const earthShare = (scores.scores['土'] ?? 0) / (scores.total || 1);
  const waterShare = (scores.scores['水'] ?? 0) / (scores.total || 1);
  const pureEarthWater = list.every(item => {
    const stemElement = STEM_ELEMENT[item.stem];
    const branchElement = BRANCH_ELEMENT[item.branch];
    return ['土', '水'].includes(stemElement) && ['土', '水'].includes(branchElement);
  });
  if (['金', '火', '水'].includes(dayElement) && (pureEarthWater || earthShare >= 0.4)) {
    const 病 = dayElement === '金' ? '土厚埋金' : dayElement === '火' ? '比肩（火）太重' : '杀重身轻';
    const entry = {
      id: 'remedy-earth',
      disease: '土重',
      diseaseDetail: `${病}：土占全局 ${(earthShare * 100).toFixed(0)}%。`,
      药: '木',
      medicineDetail: '木能疏土，为去病之神。',
      quote: '四柱纯土水……是则土为诸格之病，俱喜木为医药，以去其病也。',
      ruleNature: pureEarthWater ? 'text_explicit' : 'program_threshold',
      basis: pureEarthWater
        ? '四柱干支五行尽为土、水，与原文「四柱纯土水」字面相符。'
        : `原文作「四柱纯土水」，本盘并非纯土水；此处仅按土占 ${(earthShare * 100).toFixed(0)}%、水占 ${(waterShare * 100).toFixed(0)}% 的占比阈值作筛，属本版程序口径，非原文条件。`,
    };
    (pureEarthWater ? diseases : candidates).push(entry);
  }

  // 第二组：「如用财见比肩为病，喜见官杀为药也。」——前提是用财。
  const hasWealth = ['正财', '偏财'].some(god => list.some(item => tenGod(dayStem, item.stem) === god)
    || list.some(item => (hiddenStems(item.branch, rule) ?? []).some(hidden => tenGod(dayStem, hidden.stem) === god)));
  const peers = ['比肩', '劫财'].flatMap(god => list
    .filter(item => tenGod(dayStem, item.stem) === god)
    .map(item => ({ god, position: positionName(item.key), exposed: true })));
  if (!用财.length) {
    unjudged.push({
      id: 'remedy-wealth-peer',
      disease: '比劫夺财',
      reason: hasWealth && peers.length
        ? `盘中财星与${peers.map(item => item.god).join('、')}并见，但未确认「用财」，不能断为比劫夺财。`
        : '未确认「用财」，本组不判。',
      药: '官杀',
    });
  } else if (hasWealth && peers.length) {
    diseases.push({
      id: 'remedy-wealth-peer',
      disease: '比劫夺财',
      diseaseDetail: `用财（据${用财.map(item => item.from + '：' + item.god).join('、')}）而见${peers.map(item => item.god + '·' + item.position).join('、')}，财为比劫所夺。`,
      药: '官杀',
      medicineDetail: '官杀制比劫，则财得存。',
      quote: '如用财见比肩为病，喜见官杀为药也。',
      ruleNature: 'text_explicit',
      basis: `病神：${peers.map(item => item.god + '（' + item.position + '干）').join('、')}；用神：财（${用财.map(item => item.from).join('、')}）。`,
    });
  } else if (用财.length && !peers.length) {
    unjudged.push({
      id: 'remedy-wealth-peer',
      disease: '比劫夺财',
      reason: '已确认用财，但天干未见比肩劫财，本组无病神可判。',
      药: '官杀',
    });
  }

  // 第三组：「如用食神伤官，以印为病，喜财为药也。」——前提是用食伤。
  const seals = ['正印', '偏印'].flatMap(god => list
    .filter(item => tenGod(dayStem, item.stem) === god)
    .map(item => ({ god, position: positionName(item.key), exposed: true })));
  if (!用食伤.length) {
    unjudged.push({
      id: 'remedy-output-seal',
      disease: '印夺食伤',
      reason: seals.length
        ? `盘中见${seals.map(item => item.god).join('、')}，但未确认「用食神伤官」，不能断为印夺食伤。`
        : '未确认「用食伤」，本组不判。',
      药: '财',
    });
  } else if (seals.length) {
    diseases.push({
      id: 'remedy-output-seal',
      disease: '印夺食伤',
      diseaseDetail: `用食伤（据${用食伤.map(item => item.from + '：' + item.god).join('、')}）而见${seals.map(item => item.god + '·' + item.position).join('、')}，印制食伤。`,
      药: '财',
      medicineDetail: '财破印，则食伤得伸。',
      quote: '如用食神伤官，以印为病，喜财为药也。',
      ruleNature: 'text_explicit',
      basis: `病神：${seals.map(item => item.god + '（' + item.position + '干）').join('、')}；用神：食伤（${用食伤.map(item => item.from).join('、')}）。`,
    });
  } else if (用食伤.length && !seals.length) {
    unjudged.push({
      id: 'remedy-output-seal',
      disease: '印夺食伤',
      reason: '已确认用食伤，但天干未见正印偏印，本组无病神可判。',
      药: '财',
    });
  }

  // 原文另有一条判断：全局无病则平常。「如八字纯然不旺不弱，原财官印俱无损伤，
  // 日干之气，又得中和，并无起发可观，此是平常人也。」
  // 只有三组都已判过（无 unjudged）且都没命中时，才可据原文说「平常」。
  const plain = diseases.length === 0 && candidates.length === 0 && unjudged.length === 0
    && strengthResult?.status === 'balanced_region';

  const status = diseases.length ? 'ok'
    : candidates.length ? 'candidate'
      : unjudged.length ? 'insufficient'
        : 'no_disease_found';

  return {
    system: '病药',
    status,
    diseases,
    candidates,
    unjudged,
    plain,
    confirmedUseGod: confirmations,
    conclusion: diseases.length
      ? `得病 ${diseases.length} 处：${diseases.map(item => `${item.disease}（药：${item.药}）`).join('、')}。`
      : candidates.length
        ? `仅按本版占比阈值筛出 ${candidates.length} 处疑似病神（${candidates.map(item => item.disease).join('、')}），原文条件未字面满足，只作候选。`
        : unjudged.length
          ? `未成结论：${unjudged.map(item => item.reason).join(' ')}`
          : plain
            ? '按原文「纯然不旺不弱……并无起发可观」，三组病神俱未见，属平常格局。'
            : '本版实现的三种病药对应均未命中，不等于无病，只等于未命中已实现的三组。',
    reason: diseases.length ? null : (candidates.length ? '原文条件未字面满足，只列候选，不判为病。'
      : unjudged.length ? unjudged.map(item => item.reason).join(' ') : null),
    caveat: '《病药说类》所述病药不止三组，本版只实现原文明确举出的三组对应，其余待逐条增补。第二、三组以「用财」「用食伤」为前提，未确认用神者一律不判。',
    sources: [USE_GOD_SOURCES.remedy, USE_GOD_SOURCES.remedyShenfeng, USE_GOD_SOURCES.remedyPoem],
  };
}

// ── 5. 通关 ────────────────────────────────────────────────
// 依据《滴天髓辑要》〈通隔论〉：「两意本相通，中间有关隔……得引用会合之神，
// 去其间阻，和其刑冲，制其劫占，乃为通关。」
// 条件：两神对峙、强弱均平。本模块用五行占比判「均平」，阈值集中可调。
const BRIDGE_BALANCE = 0.06; // 两侧占比差在此以内视为均平
const BRIDGE_MIN_SHARE = 0.18; // 两侧各自至少要占全局这个比例，否则谈不上「对峙」

export function useByBridge(pillars, options = {}) {
  const scores = scoresOf(pillars, options.hiddenRule);
  const total = scores.total || 1;
  const share = Object.fromEntries(ELEMENTS.map(element => [element, (scores.scores[element] ?? 0) / total]));
  const dayStem = pillars?.day?.stem;
  const dayElement = dayStem ? STEM_ELEMENT[dayStem] : null;
  if (!dayElement) return { system: '通关', status: 'not_applicable', reason: '缺日干。' };

  const pairs = [];
  for (const a of ELEMENTS) {
    for (const b of ELEMENTS) {
      if (a === b) continue;
      // 只取「相克」的对峙：两神各不相下。
      if (elementRelation(a, b) !== 'overcomes') continue;
      if (share[a] < BRIDGE_MIN_SHARE || share[b] < BRIDGE_MIN_SHARE) continue;
      if (Math.abs(share[a] - share[b]) > BRIDGE_BALANCE) continue;
      // 通关之神：克 a 者（即 a 的「被克者」另一侧）——准确说，是能泄 a 生 b 或
      // 生 a 泄 b 的那一个五行。古法通关多取「中间之神」：a 克 b 时，取能
      // 泄 a 生 b 的五行（即 a 所生），此神使 a 之力转注于 b，不再相争。
      const bridge = ELEMENT_GENERATES[a];
      pairs.push({
        a, b,
        aShare: Number(share[a].toFixed(3)),
        bShare: Number(share[b].toFixed(3)),
        bridge,
        bridgeShare: Number((share[bridge] ?? 0).toFixed(3)),
        relation: `${a}克${b}`,
      });
    }
  }

  if (pairs.length === 0) {
    return {
      system: '通关',
      status: 'not_applicable',
      reason: '全局五行未见强弱均平的两神对峙，不构成通关条件。',
      shares: Object.fromEntries(Object.entries(share).map(([key, value]) => [key, Number(value.toFixed(3))])),
      sources: [USE_GOD_SOURCES.bridge, USE_GOD_SOURCES.bridgeDitian, USE_GOD_SOURCES.bridgeComment],
    };
  }

  return {
    system: '通关',
    status: 'ok',
    pairs,
    shares: Object.fromEntries(Object.entries(share).map(([key, value]) => [key, Number(value.toFixed(3))])),
    conclusion: pairs.map(pair => `${pair.relation}，取${pair.bridge}通关（${pair.bridge}占 ${(pair.bridgeShare * 100).toFixed(0)}%）。`).join('；'),
    caveat: '「强弱均平」的量化阈值是本版所定（差 6% 以内、各自不低于 18%），古籍只说「强弱均平」，不给数字。',
    sources: [USE_GOD_SOURCES.bridge, USE_GOD_SOURCES.bridgeDitian, USE_GOD_SOURCES.bridgeComment],
  };
}

// ── 6. 专旺 ────────────────────────────────────────────────
// 依据《论用神》「四柱之气势，偏于一方其势不可逆，惟有顺其气势为用」。
//
// 三个程序阈值只作筛选，不能冒充古籍条件。古籍五格另按来源分路核对；
// 原文的定性条件和异说未核全时，只列具体候选与缺项。
//   1. 三个阈值一律标 experimental，并写明古籍未载；
//   2. 通过阈值只给 status:'candidate'，另给 established:false；
//   3. pendingConditions 列出尚未核的具体格局条件，报告层据此显示「缺什么」。
const DOMINANT_SHARE = 0.6;
const DOMINANT_MIN_ROOTS = 2;
const DOMINANT_MAX_CONTROL_SHARE = 0.12;

function shenfengDominantRoutes(pillars, hiddenRule) {
  const stem = pillars?.day?.stem;
  const month = pillars?.month?.branch;
  const branches = new Set(Object.values(pillars ?? {}).map(item => item?.branch).filter(Boolean));
  const stems = new Set(Object.values(pillars ?? {}).map(item => item?.stem).filter(Boolean));
  const firePositions = Object.entries(pillars ?? {}).filter(([, pillar]) =>
    ['丙', '丁'].includes(pillar?.stem) || ['巳', '午'].includes(pillar?.branch)).map(([key]) => key);
  const natalRelations = listNatalRelations(pillars);
  const collisions = natalRelations.filter(item => ['六冲', '相刑', '三刑'].includes(item.type));
  const waterGroupDamage = collisions.filter(item => /[申子辰]/u.test(item.characters));
  const fireGroupDamage = collisions.filter(item => /[寅午戌]/u.test(item.characters));
  const earthStorehouses = ['辰', '未', '戌', '丑'];
  const visibleWood = Object.values(pillars ?? {}).filter(pillar => ['甲', '乙'].includes(pillar?.stem));
  const earthOfficer = { 戊: '乙', 己: '甲' }[stem];
  const branchHidden = branchHiddenOf(hiddenRule);
  const woodRootBranches = [...branches].filter(branch => branchHidden(branch)?.some(row => row.stem === earthOfficer));
  const branchDamage = natalRelations.filter(row => ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type));
  const damagedWoodRoots = woodRootBranches.filter(branch => branchDamage.some(row => row.characters?.includes(branch)));
  const bankStems = Object.entries(pillars ?? {}).filter(([, pillar]) => ['戊', '己'].includes(pillar?.stem));
  const bankRoots = bankStems.map(([column, pillar]) => ({ column, stem: pillar.stem,
    roots: [...branches].filter(branch => branchHidden(branch)?.some(row => row.stem === pillar.stem)
      && !branchDamage.some(row => row.characters?.includes(branch))),
  }));
  const bankBound = natalRelations.some(row => row.type === '天干五合'
    && bankStems.some(([, pillar]) => row.characters?.includes(pillar.stem)));
  const bankColumns = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
  const bankObjects = Object.entries(pillars ?? {}).map(([key, pillar]) => ({
    key, stem: pillar?.stem, label: bankColumns[key],
  }));
  const bankActor = element => bankObjects.find(row => STEM_ELEMENT[row.stem] === element);
  const bankEarth = bankActor('土');
  const bankWood = bankActor('木');
  const bankSeal = bankActor('金');
  const bankLink = (from, to) => from && to && natalRelations.find(row => row.type === '天干相克'
    && row.label === `${from.stem}克${to.stem}`
    && [from.label, to.label].every(label => row.columns.split(' × ').includes(label)));
  const woodHurtsBank = bankLink(bankWood, bankEarth);
  const sealControlsWood = bankLink(bankSeal, bankWood);
  const bankAnyBound = natalRelations.some(row => row.type === '天干五合'
    && [bankEarth, bankWood, bankSeal].some(actor => actor && row.columns.split(' × ').includes(actor.label)));
  const bankSupport = actor => actor ? Object.entries(pillars ?? {}).flatMap(([key, pillar]) => {
    if (branchDamage.some(row => row.columns?.split(' × ').includes(bankColumns[key]))) return [];
    return (branchHidden(pillar?.branch) ?? []).filter(row => STEM_ELEMENT[row.stem] === STEM_ELEMENT[actor.stem])
      .map(row => ({ position: bankColumns[key], branch: pillar.branch, stem: row.stem, level: row.level,
        exactStem: row.stem === actor.stem }));
  }) : [];
  const bankWoodSupport = bankSupport(bankWood);
  const bankSealSupport = bankSupport(bankSeal);
  const bankMonthWater = ['壬', '癸'].includes(stem) && month === '子'
    && ['申', '子', '辰'].every(branch => branches.has(branch));
  const bankWaterDamaged = ['卯', '巳'].some(branch => branches.has(branch))
    || branchDamage.some(row => /[申子辰]/u.test(row.characters));
  const fourBranches = Object.values(pillars ?? {}).filter(pillar => STEM_ELEMENT[pillar?.stem] && BRANCH_ELEMENT[pillar?.branch]).length === 4;
  const completes = new Set(['SF-QUZHI', 'SM6-QUZHI', 'SM6-CONGE', 'SM6-RUNXIA',
    'SM6-YANSHANG-HAI', 'SF-YANSHANG-GEJIE', 'SF-YANSHANG-SPRING', 'SF-JIASE-GEJIE', 'SM6-JIASE-FIRE',
    'SM6-JIASE-SINGLE-WOOD', 'SM6-RUNXIA-BANK', 'SM6-RUNXIA-BANK-SEAL', 'SM6-RUNXIA-WINTER-FANG',
    'SM6-YANSHANG-WOOD-CONTROLS-EARTH']);
  const source = { book: '神峰通考', chapter: '专旺格', textLayer: '张楠正文',
    locator: 'shenfeng.txt:1523-1589' };
  const route = (id, name, required, forbidden, unresolved = [], sourceLayer = '张楠正文', sourceOverride = null) => ({
    id, name, source: { ...source, textLayer: sourceLayer, ...(sourceOverride ?? {}) },
    required, forbidden, unresolved,
    status: !required.every(item => item.present) ? 'not_detected'
      : forbidden.some(item => item.present) ? 'blocked_candidate'
        : unresolved.length ? 'candidate' : 'conditions_matched',
    established: fourBranches && completes.has(id) && required.every(item => item.present)
      && forbidden.every(item => !item.present),
    note: completes.has(id)
      ? '按本条准入和破项独立判断；引诗、其他书和岁运另论，当前没有通用等级判据。'
      : '只判该来源列出的准入与破项；是否成格还须与月令取格、清杂和其他成败条件合看。',
  });
  const hasAll = values => values.every(value => branches.has(value));
  const hasAny = values => values.some(value => branches.has(value) || stems.has(value));
  const sanming = (id, name, locator, required, forbidden, unresolved = []) => route(
    id, name, required, forbidden, unresolved, '电子录文，正文与引诗须分层核对',
    { book: '三命通会', chapter: '卷六〈曲直、炎上、稼穑、从革、润下〉',
      locator: `knowledge/classics/sources/sanming-06.txt:${locator}` },
  );
  const bankRescue = route('SM6-RUNXIA-BANK-SEAL', '润下格·金印救堤', [
    { condition: '壬癸日、子月、申子辰齐，木、土、金三类各一透',
      present: bankMonthWater && Boolean(bankEarth && bankWood && bankSeal) },
    { condition: '逐柱确认木克同一透土、金克同一透木', present: Boolean(woodHurtsBank && sealControlsWood),
      evidence: [woodHurtsBank, sealControlsWood].filter(Boolean) },
  ], [
    { condition: '透土无稳定同干根，或木、金印缺未受刑冲害破的同五行根',
      present: bankRoots.length !== 1 || bankRoots[0].roots.length === 0 || bankWoodSupport.length === 0 || bankSealSupport.length === 0,
      evidence: { earth: bankRoots, wood: bankWoodSupport, seal: bankSealSupport } },
    { condition: '木、土或金印参与天干五合', present: bankAnyBound },
    { condition: '见卯巳，或水局成员受刑冲害破', present: bankWaterDamaged },
  ], [], '电子录文，卷六“或曰”口径', { book: '三命通会', chapter: '卷六〈润下〉',
    locator: 'knowledge/classics/sources/sanming-06.txt:114', quote: '如有木傷土要金印救解',
    scope: '同一透木同时是伤土者与金印制约对象，三干不受合。木金取同五行稳根为程序口径，不引用为原文阈值。' });
  if (bankRescue.established === true) {
    bankRescue.rescueEvidence = { status: 'verified', failure: woodHurtsBank, action: sealControlsWood,
      detail: `${bankWood.label}${bankWood.stem}克${bankEarth.label}${bankEarth.stem}，${bankSeal.label}${bankSeal.stem}制住同一${bankWood.label}${bankWood.stem}。` };
  }
  const winterWaterDamage = branchDamage.filter(row => /[亥子丑]/u.test(row.characters));
  const winterWater = route('SM6-RUNXIA-WINTER-FANG', '润下格·冬生全归北方', [
    { condition: '壬癸日生亥子丑月，亥子丑齐', present: ['壬', '癸'].includes(stem)
      && ['亥', '子', '丑'].includes(month) && hasAll(['亥', '子', '丑']) },
  ], [
    { condition: '水方成员受刑冲害破', present: winterWaterDamage.length > 0, evidence: winterWaterDamage },
    { condition: '透木火土另立作用路线（项目前置排除）', present: [...stems].some(value =>
      ['木', '火', '土'].includes(STEM_ELEMENT[value])) },
  ], [], '电子录文，卷六末附诗', { book: '三命通会', chapter: '卷六〈润下〉附诗',
    locator: 'knowledge/classics/sources/sanming-06.txt:114', quote: '天干壬癸喜冬生更値申辰㑹局成或是全歸亥子丑等閒平歩上青雲',
    scope: '只按卷六附诗的亥子丑一路；项目限水方完整未受损及无其他五行透出夺主。正文申子辰及土制成堤另判。' });
  if (winterWater.established === true) winterWater.rank = {
    status: 'source_assessment', level: null, label: '卷六附诗对冬生全归亥子丑另有贵评', source: winterWater.source,
  };
  const fireGroupDisturbed = branchDamage.filter(row => /[寅午戌]/u.test(row.characters));
  const rootedWoodControlsEarth = route('SM6-YANSHANG-WOOD-CONTROLS-EARTH', '炎上格·木制晦火之土', [
    { condition: '丙丁日、午月、寅午戌齐，独透戊土和甲木',
      present: ['丙', '丁'].includes(stem) && month === '午' && hasAll(['寅', '午', '戌'])
        && bankRoots.length === 1 && bankEarth?.stem === '戊' && visibleWood.length === 1 && bankWood?.stem === '甲' },
    { condition: '日火生透戊，透甲通同干稳根并克同一有根戊土',
      present: Boolean(woodHurtsBank) && bankRoots[0]?.roots.length > 0
        && bankWoodSupport.some(root => root.exactStem) && GENERATES[STEM_ELEMENT[stem]] === STEM_ELEMENT[bankEarth?.stem],
      evidence: [woodHurtsBank].filter(Boolean) },
  ], [
    { condition: '木土任何一方五合，或辰丑、金水显露另作破项', present: bankAnyBound
      || hasAny(['辰', '丑', '庚', '辛', '壬', '癸', '申', '酉', '亥', '子']) },
    { condition: '寅午戌火局成员受刑冲害破', present: fireGroupDisturbed.length > 0, evidence: fireGroupDisturbed },
  ], [], '电子录文，卷六炎上正文', { book: '三命通会', chapter: '卷六〈炎上〉',
    locator: 'knowledge/classics/sources/sanming-06.txt:110', quote: '柱有木制成貴',
    scope: '对电子录文“戊巳晦火”的异文保留；本项目只核明透有根戊土受同干有根甲木制约。不以这一条代替亥水相济或其他火局判断。' });
  if (rootedWoodControlsEarth.established === true) {
    rootedWoodControlsEarth.rescueEvidence = { status: 'verified',
      failure: { type: '火泄于土', columns: `日柱 × ${bankEarth.label}`, characters: `${stem}${bankEarth.stem}` },
      action: woodHurtsBank, detail: `日火生${bankEarth.label}${bankEarth.stem}，${bankWood.label}${bankWood.stem}制约同一戊土。` };
    rootedWoodControlsEarth.rank = { status: 'source_assessment', level: null, label: '卷六称木制成贵', source: rootedWoodControlsEarth.source };
  }
  return [
    route('SF-QUZHI', '曲直仁寿格', [
      { condition: '甲日', present: stem === '甲' },
      { condition: '寅卯辰俱全', present: hasAll(['寅', '卯', '辰']) },
    ], [{ condition: '庚辛申酉破东方气', present: hasAny(['庚', '辛', '申', '酉']) }]),
    route('SF-YANSHANG', '炎上格', [
      { condition: '丙丁日', present: ['丙', '丁'].includes(stem) },
      { condition: '寅卯月', present: ['寅', '卯'].includes(month) },
      { condition: '寅午戌俱全', present: hasAll(['寅', '午', '戌']) },
    ], [{ condition: '壬癸亥子水破', present: hasAny(['壬', '癸', '亥', '子']) }],
    ['火虚有焰与火太炎的篇内定性条件未核']),
    route('SF-YANSHANG-SPRING', '炎上格·春木引火', [
      { condition: '丙丁日、寅卯月，寅午戌齐', present: ['丙', '丁'].includes(stem)
        && ['寅', '卯'].includes(month) && hasAll(['寅', '午', '戌']) },
      { condition: '日干外无再透火，支火本气仅午一处（项目清局条件）',
        present: Object.entries(pillars).filter(([key, row]) => key !== 'day' && ['丙', '丁'].includes(row?.stem)).length === 0
          && Object.values(pillars).filter(row => ['巳', '午'].includes(row?.branch)).length === 1 },
    ], [
      { condition: '金水透干或金水本气支', present: hasAny(['庚', '辛', '壬', '癸', '申', '酉', '亥', '子']) },
      { condition: '火局成员受刑冲', present: fireGroupDamage.length > 0, evidence: fireGroupDamage },
    ], [], '张楠正文', { locator: 'knowledge/classics/sources/shenfeng.txt:1561',
      scope: '按月令为春木、火局全且额外干支火受限作为火虚有焰的项目充分条件；不等同所有春火。' }),
    route('SF-YANSHANG-GEJIE', '炎上格·《格解》火方火局', [
      { condition: '丙丁日，巳午未三会或寅午戌三合全',
        present: ['丙', '丁'].includes(stem) && (hasAll(['巳', '午', '未']) || hasAll(['寅', '午', '戌'])) },
      { condition: '月令得火本气，日支本气为火（项目身旺充分结构）',
        present: ['巳', '午'].includes(month) && ['巳', '午'].includes(pillars.day?.branch) },
    ], [
      { condition: '金水透干或金水本气支', present: hasAny(['庚', '辛', '壬', '癸', '申', '酉', '亥', '子']) },
      { condition: '火局支被冲', present: collisions.some(row => row.type === '六冲' && /[寅巳午未戌]/u.test(row.characters)) },
    ], [], '《格解》引文', { locator: 'knowledge/classics/sources/shenfeng.txt:1563',
      scope: '按引文“要身旺”采用日坐与月令皆火的项目充分条件；不用于张楠正文的火虚有焰或卷六亥水相济路线。' }),
    route('SF-JIASE', '稼穑格', [
      { condition: '戊己日', present: ['戊', '己'].includes(stem) },
      { condition: '见土支或火土支结构', present: ['辰', '戌', '丑', '未', '巳', '午'].some(branch => branches.has(branch)) },
    ], [{ condition: '甲乙寅卯官杀', present: hasAny(['甲', '乙', '寅', '卯']) }],
    ['辰戌丑未、巳午未“多”的篇内尺度未核；未月太旺不入、辰戌丑月土弱方入，土势古法轻重尚未定']),
    route('SF-JIASE-GEJIE', '稼穑格·四库用水', [
      { condition: '戊己日，辰戌丑未俱全', present: ['戊', '己'].includes(stem) && hasAll(['辰', '戌', '丑', '未']) },
      { condition: '透壬癸水供取用', present: hasAny(['壬', '癸']) },
    ], [
      { condition: '甲乙木透出克土，或寅卯木本气成候', present: hasAny(['甲', '乙', '寅', '卯']) },
    ], [], '《格解》引文', { chapter: '专旺格·稼穑（引《格解》）',
      locator: 'knowledge/classics/sources/shenfeng.txt:1543',
      quote: '地支要辰戌丑未全，无木克制，有水为用，方成此格。',
      scope: '项目采用透木或木本气为明克条件；四库本有伏藏木，不把藏木一概判为有力克土。' }),
    route('SF-CONGE-OLD', '从革格旧说', [
      { condition: '庚辛日', present: ['庚', '辛'].includes(stem) },
      { condition: '巳酉丑或申酉戌俱全', present: hasAll(['巳', '酉', '丑']) || hasAll(['申', '酉', '戌']) },
    ], [], ['张楠批其多禄杂、不纯，不得视为作者认可'], '《格解》引文／张楠批评'),
    route('SF-RUNXIA-OLD', '润下格旧说', [
      { condition: '壬癸日', present: ['壬', '癸'].includes(stem) },
      { condition: '申子辰或亥子丑俱全', present: hasAll(['申', '子', '辰']) || hasAll(['亥', '子', '丑']) },
    ], [], ['张楠批其多杂不纯，不得视为作者认可'], '《格解》引文／张楠批评'),
    sanming('SM6-QUZHI', '曲直格', '108', [
      { condition: '甲乙日', present: ['甲', '乙'].includes(stem) },
      { condition: '亥卯未俱全', present: hasAll(['亥', '卯', '未']) },
      { condition: '亥字带印', present: branches.has('亥') },
    ], [{ condition: '庚辛申酉白帝金破木局（诗诀层）', present: hasAny(['庚', '辛', '申', '酉']) }],
    []),
    sanming('SM6-YANSHANG', '炎上格', '110', [
      { condition: '丙丁日', present: ['丙', '丁'].includes(stem) },
      { condition: '寅午戌俱全', present: hasAll(['寅', '午', '戌']) },
      { condition: '寅字带印', present: branches.has('寅') },
    ], [{ condition: '辰丑晦火', present: hasAny(['辰', '丑']) }],
    ['原文说火自旺须亥水相济，又说忌水金乡；调济与破火须按位置、气势分别判',
      '原文“戊巳晦火”的字形与作用范围待校']),
    sanming('SM6-YANSHANG-HAI', '炎上格·亥水相济', '110', [
      { condition: '丙丁日、寅午戌齐，月令在寅午戌',
        present: ['丙', '丁'].includes(stem) && hasAll(['寅', '午', '戌']) && ['寅', '午', '戌'].includes(month) },
      { condition: '见亥水相济', present: branches.has('亥') },
    ], [
      { condition: '另透壬癸克火或见子冲午', present: hasAny(['壬', '癸', '子']) },
      { condition: '火局成员受刑冲', present: fireGroupDamage.length > 0, evidence: fireGroupDamage },
    ]),
    sanming('SM6-JIASE', '稼穑格', '115-116', [
      { condition: '戊己日', present: ['戊', '己'].includes(stem) },
      { condition: '生四季月', present: ['辰', '未', '戌', '丑'].includes(month) },
    ], [], ['正文称一木为妙、木多则土虚；“多”无数字界限',
      '辰未见巳午火与丑戌重见分别论，不能统一成土支计数',
      '引诗“四月中”“辰丑未要全逢”与正文四季月另列']),
    sanming('SM6-JIASE-FIRE', '稼穑格·辰未得火', '115-116', [
      { condition: '戊己日，辰或未月，日坐土本气（项目纯土入口）',
        present: ['戊', '己'].includes(stem) && ['辰', '未'].includes(month)
          && ['辰', '戌', '丑', '未'].includes(pillars.day?.branch) },
      { condition: '巳午有一支温土，火不聚成方局',
        present: [...branches].filter(branch => ['巳', '午'].includes(branch)).length === 1
          && Object.values(pillars).filter(pillar => ['巳', '午'].includes(pillar?.branch)).length === 1
          && !hasAll(['寅', '午', '戌']) && !hasAll(['巳', '午', '未']) },
      { condition: '全支以土为主，未见外透金泄或另透木强克',
        present: [...branches].every(branch => ['辰', '戌', '丑', '未', '巳', '午'].includes(branch))
          && !hasAny(['庚', '辛', '甲', '乙']) },
    ], [{ condition: '辰未月支受冲', present: collisions.some(row => row.type === '六冲' && row.columns?.split(' × ').includes('月柱')) }]),
    sanming('SM6-JIASE-SINGLE-WOOD', '稼穑格·一木为官', '116', [
      { condition: '戊己日生四季月，日坐土支，原局支为土或火（项目土势门槛）',
        present: Boolean(earthOfficer) && earthStorehouses.includes(month)
          && earthStorehouses.includes(pillars?.day?.branch)
          && [...branches].every(branch => [...earthStorehouses, '巳', '午'].includes(branch)) },
      { condition: '正官木透干，至少有一处同干根（项目一木为官的取证范围）',
        present: visibleWood.some(pillar => pillar.stem === earthOfficer) && woodRootBranches.length > 0,
        evidence: woodRootBranches },
    ], [
      { condition: '又透木干或透庚辛克泄（本项目纯路排除条件）',
        present: visibleWood.length > 1 || hasAny(['庚', '辛']), evidence: visibleWood },
      { condition: '同干官根全部受刑冲害破，或月支逢冲',
        present: (woodRootBranches.length > 0 && damagedWoodRoots.length === woodRootBranches.length)
          || collisions.some(row => row.type === '六冲' && row.columns?.split(' × ').includes('月柱')),
        evidence: damagedWoodRoots },
    ]),
    sanming('SM6-CONGE', '从革格', '111', [
      { condition: '庚辛日', present: ['庚', '辛'].includes(stem) },
      { condition: '巳酉丑俱全', present: hasAll(['巳', '酉', '丑']) },
      { condition: '丙丁巳午一二位锻炼（同柱计一位）', present: [1, 2].includes(firePositions.length),
        evidence: firePositions },
    ], [{ condition: '辛巳、辛酉、辛丑日生五月受火伤',
      present: stem === '辛' && ['巳', '酉', '丑'].includes(pillars.day?.branch) && month === '午' }]),
    sanming('SM6-RUNXIA', '润下格', '114', [
      { condition: '壬癸日', present: ['壬', '癸'].includes(stem) },
      { condition: '申子辰俱全', present: hasAll(['申', '子', '辰']) },
    ], [
      { condition: '柱中见卯巳死绝', present: hasAny(['卯', '巳']) },
      { condition: '申子辰水局成员受刑冲', present: waterGroupDamage.length > 0,
        evidence: waterGroupDamage.map(item => `${item.columns} ${item.type}${item.characters}`) },
    ]),
    route('SM6-RUNXIA-BANK', '润下格·土制成堤', [
      { condition: '壬癸日、子月，申子辰水局支齐（本项目取水当令的充分范围）',
        present: bankMonthWater },
      { condition: '戊己透一或两柱，各有未受刑冲害破的同干根',
        present: [1, 2].includes(bankRoots.length) && bankRoots.every(row => row.roots.length > 0), evidence: bankRoots },
    ], [
      { condition: '所用土干受五合', present: bankBound },
      { condition: '甲乙透出克土，或木方木局支齐',
        present: hasAny(['甲', '乙']) || hasAll(['寅', '卯', '辰']) || hasAll(['亥', '卯', '未']) },
      { condition: '见卯巳，或水局成员受刑冲害破', present: bankWaterDamaged },
    ], [], '电子录文，卷六“或曰”口径', { book: '三命通会', chapter: '卷六〈润下〉',
      locator: 'knowledge/classics/sources/sanming-06.txt:114',
      quote: '或曰水太泛湏柱有土神一兩位制之得成堤岸既有土怕㑹木為㐫',
      scope: '以子月齐水局、有稳根的透土取可执行范围。与卷六前段及附诗分列；金印救堤另核同一作用对象。' }),
    bankRescue,
    winterWater,
    rootedWoodControlsEarth,
  ];
}

export function useByDominant(pillars, strengthResult, options = {}) {
  const dayStem = pillars?.day?.stem;
  if (!dayStem) return { system: '专旺', status: 'not_applicable', reason: '缺日干。' };
  const classicalRoutes = shenfengDominantRoutes(pillars, options.hiddenRule);
  const strength = strengthOf(pillars, strengthResult, options.hiddenRule);
  if (!Number.isInteger(strength?.root?.rootCount)) {
    const sourceCandidate = classicalRoutes.some(item => ['candidate', 'conditions_matched'].includes(item.status)
      && !item.id.endsWith('-OLD'));
    return {
      system: '专旺', status: sourceCandidate ? 'candidate' : 'undetermined',
      reason: '缺少有效通根结果，不能核验程序筛选根数；古籍分路的已知条件另列，均不判成格。',
      missing: 'strength_root_count',
      classicalRoutes,
    };
  }
  const dayElement = STEM_ELEMENT[dayStem];
  const scores = scoresOf(pillars, options.hiddenRule);
  const total = scores.total || 1;
  const share = (scores.scores[dayElement] ?? 0) / total;
  const rootCount = strength.root.rootCount;
  const controlShare = (scores.scores[overcoming(dayElement)] ?? 0) / total;

  // 成方成局：五格中曲直须寅卯辰、炎上须巳午未、从革须申酉戌、润下须亥子丑，
  // 稼穑须辰戌丑未（四库）。此处只查前三支齐见的三会与三合，其余不冒充。
  const combinations = listBranchCombinations(pillars);
  const groupOfElement = combinations.filter(item => item.element === dayElement);
  const establishedByGroup = groupOfElement.length > 0;

  const conditions = [
    {
      item: `本气${dayElement}占全局 ${(share * 100).toFixed(0)}%`,
      pass: share >= DOMINANT_SHARE,
      threshold: `≥${DOMINANT_SHARE * 100}%`,
      ruleNature: 'program_threshold',
      note: '古籍只有「气势偏于一方」的定性语，未载比例；此数值为本版筛选口径。',
    },
    {
      item: `通根 ${rootCount} 处`,
      pass: rootCount >= DOMINANT_MIN_ROOTS,
      threshold: `≥${DOMINANT_MIN_ROOTS}处`,
      ruleNature: 'program_threshold',
      note: '古籍未载根数下限；此数值为本版筛选口径。',
    },
    {
      item: `克神${overcoming(dayElement)}占 ${(controlShare * 100).toFixed(0)}%`,
      pass: controlShare < DOMINANT_MAX_CONTROL_SHARE,
      threshold: `<${DOMINANT_MAX_CONTROL_SHARE * 100}%`,
      ruleNature: 'program_threshold',
      note: '「不可逆」是原文定性语；此处以克神占比近似，数值为本版口径。',
    },
  ];

  // 尚未逐条实现的具体格局条件：如实列出，不代替判断。
  const pendingConditions = [
    '曲直／炎上／稼穑／从革／润下已按《三命通会》《神峰通考》分路列名和准入；程序占比筛选本身不给格名，定性条件与成败作用链另核。',
    establishedByGroup
      ? `成方成局：已见${groupOfElement.map(item => item.type + '·' + item.characters + '（' + item.label + '）').join('、')}，此项满足。`
      : `成方成局：未见${dayElement}之三会三合齐见，五格中凡须成方成局者此项不满足。`,
    '「不可逆」：须核岁运是否反悖其势，本层只看原局，岁运另在岁运论判。',
  ];

  if (!conditions.every(item => item.pass)) {
    const sourceCandidate = classicalRoutes.some(item => ['candidate', 'conditions_matched'].includes(item.status)
      && !item.id.endsWith('-OLD'));
    return {
      system: '专旺',
      status: sourceCandidate ? 'candidate' : 'not_applicable',
      established: false,
      reason: sourceCandidate
        ? '未通过程序占比筛选，但命中古籍专旺分路的部分准入；古籍不设此占比门槛，只列候选，不判成格。'
        : '未通过程序占比筛选，也未命中本版已登记古籍分路的完整准入；不据此否定其他来源的专旺可能。',
      conditions,
      pendingConditions,
      classicalRoutes,
      share: Number(share.toFixed(3)),
      sources: [USE_GOD_SOURCES.dominant],
    };
  }

  // 通过程序阈值只算「候选」：顺其气势的方向可以给，但格是否成立另说。
  return {
    system: '专旺',
    status: 'candidate',
    established: false,
    element: dayElement,
    share: Number(share.toFixed(3)),
    conditions,
    pendingConditions,
    classicalRoutes,
    combinations: groupOfElement,
    useGod: {
      want: [dayElement, ELEMENT_GENERATES[dayElement]],
      wantGods: ['比肩', '劫财', '食神', '伤官'],
      avoid: [overcoming(dayElement)],
    },
    conclusion: `${dayElement}气偏旺（本气占 ${(share * 100).toFixed(0)}%、通根 ${rootCount} 处、克神 ${(controlShare * 100).toFixed(0)}%），按「顺其气势」只得方向：宜顺用${dayElement}（比劫）与${ELEMENT_GENERATES[dayElement]}（食伤），忌${overcoming(dayElement)}（官杀）克伐。此为本版程序筛选所得候选，专旺格尚未成立。`,
    reason: '程序阈值已过；各书专旺分路另列准入、破项和未决条件，不能凭阈值判成立。',
    caveat: '三个阈值（60%／2处／12%）古籍未载，属本版筛选口径；五格各自条件按来源分路列出，定性条件、异说和成败作用链仍有未决项。候选不等于已定用神。',
    sources: [USE_GOD_SOURCES.dominant],
  };
}

// ── 7. 从格 ────────────────────────────────────────────────
// 依据《渊海子平》〈弃命从杀论〉：「弃命从财，须要会财。弃命从杀，须要会杀。」
//
// 旧版只用五行占比近似「成势」，caveat 里自己承认未校验成局——那等于把
// 原文的硬条件降成备注。当前将可核事实分层：
//   日主无根 + 本气/印气的程序阈值 → 仅作可弃候选筛选，不是古籍定量规则；
//   再分别记录地支是否齐全会财、会杀、会食伤（三合或三会）；
//   从财、从杀、从儿条件不同，不共用一套简化判断；未校准阈值不得单独确认为「从」。
function compareFollowSourceText(pillars, hiddenRule) {
  const current = chartFacts(pillars, { hiddenRule });
  const visible = current.visible.map(item => ({ stem: item.stem, tenGod: item.tenGod, position: item.key }));
  const allTenGods = [...current.tenGods];
  const hasVisible = names => visible.some(item => names.includes(item.tenGod));
  const hiddenRows = facts => Object.entries(facts.hidden).flatMap(([position, items]) =>
    items.map(item => ({ position, stem: item.stem, tenGod: item.tenGod })));

  const wealthExample = chartFacts({
    year: { stem: '庚', branch: '申' }, month: { stem: '乙', branch: '酉' },
    day: { stem: '丙', branch: '申' }, hour: { stem: '己', branch: '丑' },
  }, { hiddenRule });
  const killingExample = chartFacts({
    year: { stem: '乙', branch: '酉' }, month: { stem: '乙', branch: '酉' },
    day: { stem: '乙', branch: '酉' }, hour: { stem: '甲', branch: '申' },
  }, { hiddenRule });

  return [
    {
      type: '从财',
      source: USE_GOD_SOURCES.followZiping,
      status: 'source_internal_conflict',
      textConditions: [
        '四柱皆财、日主无气；透印则身赖印生而不从。',
        '有官煞时，不作从财兼从杀。',
      ],
      currentChart: {
        visible,
        allTenGods,
        exposedResource: hasVisible(['正印', '偏印']),
        exposedOfficerOrKilling: hasVisible(['正官', '七杀']),
      },
      citedExample: {
        pillars: '庚申 乙酉 丙申 己丑',
        visible: wealthExample.visible.map(item => ({ stem: item.stem, tenGod: item.tenGod, position: item.key })),
        hidden: hiddenRows(wealthExample),
        tension: '同段将此造列为弃命保财，但月干乙为丙日正印且透出；与“透印则不从”字面相抵。版本层级与句读未经影印核定，程序不得任选其一。',
      },
    },
    {
      type: '从杀',
      source: USE_GOD_SOURCES.followZiping,
      status: 'interpretation_boundary_open',
      textConditions: [
        '四柱皆煞、日主无根；有伤食则煞受制而不从，有印则印化煞而不从。',
      ],
      currentChart: {
        visible,
        allTenGods,
        exposedOutput: hasVisible(['食神', '伤官']),
        exposedResource: hasVisible(['正印', '偏印']),
        anyResourceIncludingHidden: allTenGods.some(name => ['正印', '偏印'].includes(name)),
      },
      citedExample: {
        pillars: '乙酉 乙酉 乙酉 甲申',
        visible: killingExample.visible.map(item => ({ stem: item.stem, tenGod: item.tenGod, position: item.key })),
        hidden: hiddenRows(killingExample),
        tension: '例造申支藏壬印，但未透；原文未说明“有印”是否专指透印。此处单列透藏事实，不把藏印自动判为破从。',
      },
      crossSourceNote: '《渊海子平》另要求“须要会杀”；“会杀”与本篇命例重复酉、申的对应关系尚未裁定。',
    },
  ];
}

function renFollowRoutes(pillars, hiddenRule, root) {
  const facts = chartFacts(pillars, { hiddenRule });
  const visible = facts.visible ?? [];
  const hidden = Object.entries(facts.hidden ?? {}).flatMap(([position, items]) =>
    items.map(item => ({ ...item, position: `${position}支藏干` })));
  const all = [...visible, ...hidden];
  const has = names => all.some(item => names.includes(item.tenGod));
  const categories = [
    { name: '财', gods: ['正财', '偏财'] },
    { name: '官杀', gods: ['正官', '七杀'] },
    { name: '食伤', gods: ['食神', '伤官'] },
  ];
  const conditions = [
    { condition: '日主无根', met: root?.hasRoot === false ? true : root?.hasRoot === true ? false : null,
      evidence: root?.hasRoot === false ? '通根检查无根' : root?.hasRoot === true ? '通根检查有根' : '通根缺失' },
    ...categories.map(item => ({
      condition: `${item.name}在四柱有明见或藏见`,
      met: has(item.gods),
      evidence: all.filter(row => item.gods.includes(row.tenGod))
        .map(row => `${row.position ?? row.key ?? '藏干'}${row.stem}(${row.tenGod})`).join('、') || '未见',
    })),
    { condition: '无劫印生扶', met: !has(['比肩', '劫财', '正印', '偏印']),
      evidence: has(['比肩', '劫财', '正印', '偏印']) ? '见比劫或印' : '未见比劫印' },
  ];
  const sourceFor = (id, line, name) => ({
    book: '滴天髓阐微', chapter: `从象·${name}`, textLayer: '任氏注',
    locator: `knowledge/classics/sources/ditian-cw.txt:${line}`, ruleId: id,
  });
  const route = (id, line, name, checks, unresolved, note) => ({
    id, name, source: sourceFor(id, line, name), conditions: checks, unresolved,
    status: checks.some(item => item.met === false) ? 'source_condition_failed'
      : checks.some(item => item.met === null) ? 'undetermined' : 'candidate',
    established: false, note,
  });
  const visiblePeers = visible.filter(item => ['比肩', '劫财'].includes(item.tenGod));
  const monthMain = facts.hidden?.month?.[0]?.tenGod ?? null;
  const noWealthOfficer = !has(['正财', '偏财', '正官', '七杀']);
  const sealPeersOnly = all.every(item => ['正印', '偏印', '比肩', '劫财'].includes(item.tenGod));
  const columnsFor = gods => new Set([
    ...visible.filter(item => gods.includes(item.tenGod)).map(item => item.key),
    ...Object.entries(facts.hidden).filter(([, rows]) => rows.some(item => gods.includes(item.tenGod))).map(([key]) => key),
  ]);
  const sealColumns = columnsFor(['正印', '偏印']);
  const peerColumns = columnsFor(['比肩', '劫财']);
  const inSeason = ['比肩', '劫财'].includes(monthMain);
  const strongPure = visible.length === 3 && Object.keys(facts.hidden).length === 4
    && inSeason && sealPeersOnly && sealColumns.size >= 2 && peerColumns.size >= 2;
  const strongRoute = route('DTCW-FOL-05', '7470', '从强', [
    { condition: '月令本气同日主五行', met: inSeason, evidence: monthMain },
    { condition: '印、比劫俱见', met: sealColumns.size > 0 && peerColumns.size > 0 },
    { condition: '财官杀透藏俱无', met: noWealthOfficer },
  ], strongPure ? [] : ['纯印比多柱路线不足时，仍须核印比强势、食伤泄气和不同藏干口径。'],
  '任氏注的纯印比从强路径，另列于从旺和专旺五格。');
  strongRoute.conditions.push(
    { condition: '专取纯印比结构且两类分别见于多柱（项目充分条件）',
      met: strongPure ? true : null, evidence: { seal: [...sealColumns], peers: [...peerColumns], sealPeersOnly } },
  );
  if (strongPure) {
    strongRoute.status = 'conditions_matched';
    strongRoute.established = true;
  }
  const allPillarsKnown = visible.length === 3 && Object.keys(facts.hidden).length === 4;
  const peerGod = god => ['比肩', '劫财'].includes(god);
  const peerBranchCount = Object.values(facts.hidden).filter(rows => peerGod(rows[0]?.tenGod)).length;
  const natalGroups = listBranchCombinations(pillars);
  const ownGroups = natalGroups.filter(group => group.element === STEM_ELEMENT[facts.dayStem]);
  const branchDisturbances = (facts.relations ?? []).filter(row =>
    ['六冲', '相刑', '三刑', '六害', '相破'].includes(row.type));
  const ownGroupReviews = ownGroups.map(group => ({ ...group, disturbances: branchDisturbances.filter(row =>
    [...String(row.characters ?? '')].some(branch => group.characters.includes(branch))) }));
  const protectedGroup = ownGroupReviews.find(group => group.disturbances.length === 0);
  const controlsOutsideGroup = protectedGroup && Object.entries(facts.hidden).some(([key, rows]) =>
    !protectedGroup.characters.includes(facts.branches[key])
    && ['正财', '偏财', '正官', '七杀'].includes(rows[0]?.tenGod));
  const vigorousGroup = allPillarsKnown && inSeason && protectedGroup && !controlsOutsideGroup
    && visiblePeers.length === 3 && sealColumns.size > 0;
  const vigorousPure = allPillarsKnown && inSeason && sealPeersOnly && visiblePeers.length === 3
    && peerBranchCount >= 3 && sealColumns.size > 0;
  const vigorous = route('DTCW-FOL-04', '7468', '从旺', [
    { condition: '年、月、时干皆比劫', met: visible.length === 3 && visiblePeers.length === 3 },
    { condition: '原局不见官杀透藏', met: !has(['正官', '七杀']) },
    { condition: '原局有印生扶', met: sealColumns.size > 0 },
  ], vigorousPure ? [] : ['未达到极旺的保守结构时，仍须核有效扶助、泄耗和实际地支作用。'], '按任氏从旺独立判断。三支本气同党用于确认纯局，不借旺衰比分。');
  vigorous.conditions.push({ condition: '比劫当令，本气至少三支同党，余气仅印比（项目充分条件）',
    met: vigorousPure ? true : null, evidence: { peerBranchCount, inSeason, sealPeersOnly } });
  if (vigorousPure) Object.assign(vigorous, { status: 'conditions_matched', established: true });
  const vigorousByGroup = route('DTCW-FOL-04-GROUP', '7468', '从旺·比劫方局', [
    { condition: '比劫当令，年、月、时干皆比劫', met: inSeason && visiblePeers.length === 3 },
    { condition: '印见且方局外无财官杀本气支', met: sealColumns.size > 0 && !controlsOutsideGroup },
    { condition: '比劫同气三合或三会全，成员无刑冲害破（项目充分条件）',
      met: Boolean(protectedGroup), evidence: ownGroupReviews },
  ], vigorousGroup ? [] : ['成方成局路线的严格条件未齐；另查纯局与其他取法。'],
  '项目以同气齐局为极旺充分结构，方局内成员按齐局审查，透干及方局外本气的逆势须另核。');
  if (vigorousGroup) Object.assign(vigorousByGroup, { status: 'conditions_matched', established: true });

  const qiByFamily = categories.map(({ name, gods }) => {
    const exposed = visible.filter(item => gods.includes(item.tenGod));
    const exactRoots = exposed.flatMap(star => Object.entries(facts.hidden).filter(([, rows]) =>
      rows.some(item => item.stem === star.stem)).map(([column]) => column));
    const retainedRoots = [...new Set(exactRoots)].filter(key =>
      !branchDisturbances.some(row => row.characters?.includes(facts.branches?.[key])));
    return { name, exposed, exactRoots: [...new Set(exactRoots)], retainedRoots };
  });
  const exclusiveFullGroup = natalGroups.length > 0;
  const threeRooted = qiByFamily.every(item => item.exposed.length === 1 && item.retainedRoots.length > 0);
  const rootBranches = new Set(qiByFamily.flatMap(item => item.retainedRoots.map(key => facts.branches?.[key])));
  const threeFormalForces = allPillarsKnown && conditions.every(item => item.met === true)
    && threeRooted && rootBranches.size > 1 && !exclusiveFullGroup;
  const multiple = route('DTCW-FOL-07', '7474', '从势', [...conditions],
    threeFormalForces ? [] : ['仍须核三势是否各自有根、是否确实不能专从一神或能否按原注“均停”论。'],
  '项目只以三路均有实根且无独成方局作结构型从势；精细旺衰及岁运引通另核，不把均停换算成五行比例。');
  multiple.conditions.push({ condition: '财、官杀、食伤各一透且各有未受刑冲害破的同干根，通根不集中于同一种地支，无完整三合三会独局（项目判据）',
    met: threeFormalForces ? true : null, evidence: qiByFamily });
  if (threeFormalForces) Object.assign(multiple, { status: 'conditions_matched', established: true });
  const branchFamilies = Object.entries(facts.hidden).map(([column, rows]) => ({ column,
    branch: facts.branches?.[column],
    family: categories.find(item => item.gods.includes(rows[0]?.tenGod))?.name ?? null,
    retained: !branchDisturbances.some(row => row.characters?.includes(facts.branches?.[column])),
  }));
  const fullBureauDominates = natalGroups.length === 1;
  const financialMiddle = branchFamilies.find(row => row.column === 'month');
  const left = branchFamilies.find(row => row.column === 'year');
  const right = branchFamilies.find(row => row.column === 'day');
  const allEarthForces = new Set(branchFamilies.map(row => row.family).filter(Boolean));
  const independentlyRootedStems = row => new Set(row.exposed.filter(star => row.retainedRoots.some(key =>
    facts.hidden[key].some(root => root.stem === star.stem))).map(star => star.stem));
  const forceCompetition = qiByFamily.map(row => ({
    family: row.name, exposedCount: row.exposed.length,
    stems: [...independentlyRootedStems(row)].map(stem => ({
      stem, roots: row.exactRoots.flatMap(key => facts.hidden[key].filter(root => root.stem === stem)
        .map(root => ({ key, branch: facts.branches[key], level: root.level, retained: row.retainedRoots.includes(key) }))),
    })),
  }));
  const visibleForcesUnique = forceCompetition.every(row => row.exposedCount < 3 && row.stems.length <= 1);
  const wealthForce = qiByFamily.find(row => row.name === '财');
  const monthWealthStem = facts.hidden?.month?.[0]?.stem;
  const extraWealth = wealthForce.exposed.find(row => row.stem !== monthWealthStem);
  const extraWealthRoots = extraWealth ? wealthForce.retainedRoots.flatMap(key => facts.hidden[key]
    .filter(root => root.stem === extraWealth.stem).map(root => ({ key, level: root.level }))) : [];
  const lightAdditionalWealth = wealthForce.exposed.length === 2 && wealthForce.exposed.some(row => row.stem === monthWealthStem)
    && extraWealthRoots.length > 0 && extraWealthRoots.every(root => root.level === '余气')
    && forceCompetition.filter(row => row.family !== '财').every(row => row.stems.length <= 1);
  const flowingBranchPath = allPillarsKnown && conditions.every(item => item.met === true)
    && natalGroups.length === 0 && branchFamilies.every(row => row.retained)
    && financialMiddle?.family === '财' && new Set([left?.family, right?.family]).has('食伤')
    && new Set([left?.family, right?.family]).has('官杀') && allEarthForces.size === 3
    && (visibleForcesUnique || lightAdditionalWealth) && qiByFamily.some(item => item.exposed.length === 0);
  const multipleBranches = route('DTCW-FOL-07-HIDDEN', '7474', '从势·支气并行', [...conditions],
    flowingBranchPath ? [] : ['三势在支并立时仍须核藏势是否能主事；一方成局时分流专从校验，不以成局直接决定专从。'],
    '项目取年、月、日三支本气食伤生财再生官杀、财居月令居间且无完整方局独成的窄路。三势均停不按此定量，和三透有根路线分开。');
  multipleBranches.conditions.push({ condition: '三类均见地支本气且无单一完整方局',
    met: allEarthForces.size === 3 && !fullBureauDominates ? true : null,
    evidence: branchFamilies.map(row => `${row.branch}${row.family ?? '未归入财官食伤'}${row.retained ? '' : '（受扰）'}`).join('、') });
  multipleBranches.conditions.push({ condition: '月财居间承接两侧食伤、官杀，支气未受扰。同类异干实透时另核副根',
    met: flowingBranchPath ? true : null,
    evidence: `${left?.family ?? '未定'}／月${financialMiddle?.family ?? '未定'}／${right?.family ?? '未定'}${lightAdditionalWealth
      ? `；月令本气透${monthWealthStem}，另透${extraWealth.stem}仅有同干余气根，随同一财路`
      : !visibleForcesUnique ? '；同类异干各有稳根，尚不能定同路或竞争' : ''}` });
  const competingForces = forceCompetition.filter(row => row.stems.length > 1);
  if (competingForces.length) multipleBranches.conditions.push({
    condition: '同类异干分柱核根，比较是否只从同一财路', met: lightAdditionalWealth ? true : null,
    evidence: competingForces.map(row => `${row.family}：${row.stems.map(({ stem, roots }) =>
      `${stem}通${roots.map(root => `${COLUMN_LABEL[root.key]}${root.branch}${root.level}${root.retained ? '' : '（受扰）'}`).join('、')}`).join('与')}`).join('；'),
  });
  if (flowingBranchPath) {
    multipleBranches.status = 'conditions_matched';
    multipleBranches.established = true;
  }
  const summerWealthGroup = natalGroups.find(group => group.characters === '巳午未');
  const hiddenSealPositions = Object.entries(facts.hidden).flatMap(([key, stars]) => stars
    .filter(star => ['正印', '偏印'].includes(star.tenGod)).map(star => ({ key, ...star })));
  const confinedMetalSeal = hiddenSealPositions.length === 1 && hiddenSealPositions[0].level !== '本气'
    && facts.branches?.[hiddenSealPositions[0].key] === '巳';
  const fireLeads = route('DTCW-FOL-07-FIRE-LEADS', '7474', '从势·财方主势', [
    { condition: '壬癸日，巳午得令且巳午未独成火方', met: ['壬', '癸'].includes(facts.dayStem)
      && ['巳', '午'].includes(facts.monthBranch) && Boolean(summerWealthGroup) && natalGroups.length === 1,
      evidence: summerWealthGroup?.characters ?? '未齐火方' },
    { condition: '日主无根，透藏无比劫；仅方内巳藏一处非本气印且印不透',
      met: root?.hasRoot === false && !has(['比肩', '劫财']) && confinedMetalSeal
        && !visible.some(row => ['正印', '偏印'].includes(row.tenGod)),
      evidence: hiddenSealPositions.map(row => `${facts.branches[row.key]}藏${row.stem}（${row.level}）`).join('、') || '不见藏印' },
    { condition: '透火财，食伤及官杀俱见，火方未遭刑冲害破',
      met: visible.some(row => ['正财', '偏财'].includes(row.tenGod)) && has(['食神', '伤官']) && has(['正官', '七杀'])
        && !branchDisturbances.some(row => /[巳午未]/u.test(row.characters)), evidence: monthMain },
  ], [], '源句“何其独旺，则从旺者之势”。本项目只取无劫无印透、仅巳内一处非本气暗印的夏火窄路；三者均停及其他从财结构另判。');
  if (allPillarsKnown && fireLeads.conditions.every(item => item.met === true)) {
    fireLeads.status = 'conditions_matched';
    fireLeads.established = true;
  }
  const earthWealthRoots = visible.filter(star => ['戊', '己'].includes(star.stem)).map(star => ({
    stem: star.stem, columns: Object.entries(facts.hidden).filter(([, rows]) => rows[0]?.stem === star.stem)
      .map(([key]) => key),
  }));
  const springEarth = route('DTCW-FOL-07-SPRING-EARTH', '7494', '从势·季春火生土', [
    { condition: '乙日辰月，四支本气皆土财', met: facts.dayStem === '乙' && facts.monthBranch === '辰'
      && branchFamilies.length === 4 && branchFamilies.every(row => row.family === '财'),
      evidence: branchFamilies.map(row => row.branch).join('、') },
    { condition: '丙透发土，透土财各有同干本气根', met: visible.some(star => star.stem === '丙')
      && earthWealthRoots.length > 0 && earthWealthRoots.every(star => star.columns.length > 0),
      evidence: earthWealthRoots.map(star => `${star.stem}：${star.columns.map(key => `${COLUMN_LABEL[key]}${facts.branches[key]}`).join('、') || '无本气根'}`).join('；') },
    { condition: '外露天干只见丙与土财，地支无完整异类方局', met: visible.every(star => ['丙', '戊', '己'].includes(star.stem))
      && natalGroups.length === 0,
      evidence: visible.map(star => `${COLUMN_LABEL[star.key]}${star.stem}`).join('、') },
  ], [], '任氏季春例明载辰未木根，单列其财势取法。按项目充分条件核四支土与透干，保留库支之间的实际冲刑及藏金水，不推称一般从势允许有根。');
  if (allPillarsKnown && springEarth.conditions.every(item => item.met === true)) {
    springEarth.status = 'conditions_matched';
    springEarth.established = true;
  }
  const springFirePrefix = facts.dayStem === '壬' && facts.monthBranch === '寅';
  const springFireReserve = Object.entries(facts.hidden).flatMap(([key, rows]) => rows
    .filter(star => ['正印', '偏印'].includes(star.tenGod)).map(star => ({ ...star, key })));
  const springFire = route('DTCW-FOL-07-SPRING-FIRE', '7534', '从财·孟春木火相生', [
    { condition: '壬日寅月无水根，四支本气只见木火', met: springFirePrefix && root?.hasRoot === false
      && branchFamilies.length === 4 && branchFamilies.every(row => ['食伤', '财'].includes(row.family))
      && allEarthForces.has('财'), evidence: branchFamilies.map(row => row.branch).join('、') },
    { condition: '年丙坐木火，贴克唯一月庚；时透食伤且支中本气有同类木',
      met: pillars.year?.stem === '丙' && pillars.month?.stem === '庚'
        && visible.some(row => row.key === 'hour' && ['食神', '伤官'].includes(row.tenGod)
          && Object.values(facts.hidden).some(rows => STEM_ELEMENT[rows[0]?.stem] === '木')),
      evidence: `${pillars.year?.stem ?? ''}克${pillars.month?.stem ?? ''}；时干${pillars.hour?.stem ?? ''}` },
    { condition: '庚印只剩一处巳中非本气根，原局不另见冲害破',
      met: springFireReserve.length === 1 && springFireReserve[0].stem === '庚'
        && springFireReserve[0].level !== '本气' && facts.branches[springFireReserve[0].key] === '巳'
        && !branchDisturbances.some(row => !['寅巳', '巳寅'].includes(row.characters)),
      evidence: springFireReserve.map(star => `${COLUMN_LABEL[star.key]}藏${star.stem}（${star.level}）`).join('、') },
  ], [], '本条按任氏“丙火力能锻之”核贴克同一庚印，保留巳藏庚及原例的寅巳关系。藏庚未消失，本确认范围与严格无印从财分列。');
  if (allPillarsKnown && springFire.conditions.every(item => item.met === true)) {
    springFire.status = 'conditions_matched';
    springFire.established = true;
  }
  const springKillingPrefix = facts.dayStem === '庚' && facts.monthBranch === '寅';
  const springKillingGroup = natalGroups.find(group => group.characters === '寅午戌');
  const springWaterRoots = Object.entries(facts.hidden).filter(([, rows]) =>
    rows.some(star => STEM_ELEMENT[star.stem] === '水')).map(([key]) => key);
  const springKillingMetal = Object.entries(facts.hidden).flatMap(([key, rows]) => rows
    .filter(star => STEM_ELEMENT[star.stem] === '金').map(star => ({ ...star, key })));
  const springKilling = route('DTCW-FOL-07-SPRING-KILLING', '7556', '从杀·寅午戌火势', [
    { condition: '庚日寅月，寅午戌独成火局，金仅局内戌藏一处非本气辛',
      met: springKillingPrefix && Boolean(springKillingGroup) && natalGroups.length === 1
        && springKillingMetal.length === 1 && springKillingMetal[0].stem === '辛'
        && springKillingMetal[0].level !== '本气' && facts.branches[springKillingMetal[0].key] === '戌',
      evidence: `${springKillingGroup?.characters ?? '寅午戌未齐'}；${springKillingMetal.map(star =>
        `${COLUMN_LABEL[star.key]}${facts.branches[star.key]}藏${star.stem}（${star.level}）`).join('、') || '无藏金'}` },
    { condition: '年丁与月壬贴合，透丙七杀，原局水无藏根',
      met: pillars.year?.stem === '丁' && pillars.month?.stem === '壬' && pillars.hour?.stem === '丙' && springWaterRoots.length === 0,
      evidence: `${pillars.year?.stem ?? ''}与${pillars.month?.stem ?? ''}；水根${springWaterRoots.map(key => COLUMN_LABEL[key]).join('、') || '未见'}` },
    { condition: '无印比竞透，局支未受外支冲刑害破；卯午破在任例内单列',
      met: visible.every(row => !['正印', '偏印', '比肩', '劫财'].includes(row.tenGod))
        && !branchDisturbances.some(row => [...String(row.characters ?? '')].some(branch => '寅午戌'.includes(branch))
          && !['卯午', '午卯'].includes(row.characters)),
      evidence: branchDisturbances.map(row => `${row.columns}${row.type}${row.characters}`).join('、') },
  ], [], '任氏例说丁壬化木后随火。本项目确认年丁月壬贴合与无水藏根、财生火势。保留藏辛及原局冲破，日主化气独立，不由本条推定丁壬已真化。');
  if (allPillarsKnown && springKilling.conditions.every(item => item.met === true)) {
    springKilling.status = 'conditions_matched';
    springKilling.established = true;
  }
  const winterMetalPrefix = facts.dayStem === '乙' && facts.monthBranch === '丑';
  const winterMetalGroup = natalGroups.find(group => group.characters === '巳酉丑');
  const winterMetal = route('DTCW-FOL-07-WINTER-METAL', '7576', '从杀·季冬金局双辛', [
    { condition: '乙日丑月无木藏根，巳酉丑独成金局且四支不出此局',
      met: winterMetalPrefix && root?.hasRoot === false && Boolean(winterMetalGroup) && natalGroups.length === 1
        && Object.values(facts.branches).every(branch => '巳酉丑'.includes(branch)),
      evidence: Object.values(facts.branches).join('、') },
    { condition: '至少两辛透而同取酉本气根，余下可有无根乙',
      met: visible.filter(row => row.stem === '辛').length >= 2 && visible.every(row => ['辛', '乙'].includes(row.stem)),
      evidence: visible.map(row => `${COLUMN_LABEL[row.key]}${row.stem}`).join('、') },
    { condition: '局支未受另支刑冲害破，酉支重复的自刑照录',
      met: !branchDisturbances.some(row => row.characters !== '酉酉'),
      evidence: branchDisturbances.map(row => `${row.columns}${row.type}${row.characters}`).join('、') },
  ], [], '按任氏季冬例核金局双辛。原例乙比无木根仍列，同干双辛同根取势；酉自刑及丑藏癸均保留，不推广为一切冬月有印比皆能从。');
  if (allPillarsKnown && winterMetal.conditions.every(item => item.met === true)) {
    winterMetal.status = 'conditions_matched';
    winterMetal.established = true;
  }
  const springWoodPrefix = facts.dayStem === '庚' && facts.monthBranch === '寅';
  const springWoodHourStar = visible.find(star => star.key === 'hour');
  const springWood = route('DTCW-FOL-07-SPRING-WOOD', '7514', '从财·孟春木承双壬', [
    { condition: '庚日寅月，四支本气皆木，原局无金藏根',
      met: springWoodPrefix && branchFamilies.length === 4 && branchFamilies.every(row => row.family === '财')
        && !hidden.some(star => STEM_ELEMENT[star.stem] === '金'),
      evidence: branchFamilies.map(row => row.branch).join('、') },
    { condition: '年月双壬透，时仅一透土印，坐木且无同干本气根',
      met: pillars.year?.stem === '壬' && pillars.month?.stem === '壬'
        && ['正印', '偏印'].includes(springWoodHourStar?.tenGod)
        && STEM_ELEMENT[facts.hidden?.hour?.[0]?.stem] === '木'
        && !Object.values(facts.hidden).some(rows => rows[0]?.stem === springWoodHourStar?.stem),
      evidence: `${pillars.year?.stem ?? ''}、${pillars.month?.stem ?? ''}；时${springWoodHourStar?.stem ?? '未定'}坐${pillars.hour?.branch ?? '未定'}` },
    { condition: '寅卯木支无刑冲害破，不见另成异局',
      met: !natalGroups.length && !branchDisturbances.some(row => /[寅卯]/u.test(row.characters ?? '')),
      evidence: branchDisturbances.map(row => `${row.columns}${row.type}${row.characters}`).join('、') },
  ], [], '任氏以双壬引庚生嫩木，另明说寅中戊土难扶。本项目兼核四支木本气及孤印坐木，保留原例戊藏与无同干本气根的卯时变体；土另有本气或木受扰时退出。');
  if (allPillarsKnown && springWood.conditions.every(item => item.met === true)) {
    springWood.status = 'conditions_matched';
    springWood.established = true;
  }
  const strictFollow = (id, name, gods) => {
    const selected = all.filter(item => gods.includes(item.tenGod));
    const entirelyOneFamily = selected.length > 0 && selected.length === all.length;
    const noSupport = !has(['比肩', '劫财', '正印', '偏印']);
    const rooted = root?.hasRoot;
    const monthSupports = gods.includes(monthMain);
    const established = rooted === false && noSupport && monthSupports && entirelyOneFamily;
    const failed = rooted === true || !noSupport;
    return {
      id, name, source: sourceFor(id, '7466', name), established,
      status: failed ? 'source_condition_failed' : established ? 'conditions_matched'
        : !selected.length ? 'not_matched' : 'candidate',
      conditions: [
        { condition: '日主无根', met: rooted === false, evidence: rooted === false ? '无根' : '有根或资料不足' },
        { condition: '四柱无印比生扶', met: noSupport },
        { condition: '该十神类得月令本气', met: monthSupports, evidence: monthMain },
        { condition: '日干以外，透干与各支藏干皆属同一所从类', met: entirelyOneFamily,
          evidence: selected.map(item => `${item.position ?? item.key}${item.stem}（${item.tenGod}）`).join('、') },
      ],
      unresolved: established || failed || !selected.length ? []
        : ['命中较宽的成势或引通条件须依任氏例法另判。'],
      note: '这是任氏“满局”的充分证据口径，采用月令得助且透藏尽属同类的纯局；条件未齐时不据此排除较宽例法，也不代替《渊海子平》的从杀。',
    };
  };
  const metalOutputGroups = natalGroups.filter(group => group.element === '金');
  const intrinsicMetalHarm = row => row.type === '六害' && ['酉戌', '戌酉'].includes(row.characters);
  const usableMetalGroup = metalOutputGroups.find(group => !branchDisturbances.some(row =>
    !(group.characters === '申酉戌' && intrinsicMetalHarm(row))
    && [...String(row.characters ?? '')].some(branch => group.characters.includes(branch))));
  const outputGods = ['食神', '伤官'];
  const wealthGods = ['正财', '偏财'];
  const originalFollowActors = visible.filter(row => [...outputGods, ...wealthGods].includes(row.tenGod))
    .map(row => ({ ...row, roots: Object.entries(facts.hidden).filter(([key, stars]) =>
      stars.some(root => root.stem === row.stem) && !branchDisturbances.some(relation =>
        relation.characters?.includes(facts.branches?.[key]))).map(([key]) => key) }));
  const originalOutput = originalFollowActors.filter(row => outputGods.includes(row.tenGod));
  const originalWealth = originalFollowActors.filter(row => wealthGods.includes(row.tenGod));
  const boundFollowActor = (facts.relations ?? []).some(row => row.type === '天干五合'
    && originalFollowActors.some(actor => row.characters?.includes(actor.stem)));
  const followChild = route('DTCW-FOL-09-METAL-FLOW', '8006', '从儿·戊己金局生水', [
    { condition: '戊己日、食伤当令、申酉戌或巳酉丑齐', met: ['戊', '己'].includes(facts.dayStem)
      && outputGods.includes(monthMain) && metalOutputGroups.length > 0,
      evidence: metalOutputGroups.map(group => `${group.type}${group.characters}`).join('、') || '未齐' },
    { condition: '所取金方或金局未遭另支刑冲害破或自刑', met: Boolean(usableMetalGroup),
      evidence: usableMetalGroup?.characters === '申酉戌' ? '保留方内固有的酉戌害；它不单独排除原注明列的申酉戌' : usableMetalGroup?.characters ?? '未核实完整金局' },
    { condition: '有根透金食伤生有根透水财，两端不受合绊', met: originalOutput.length === 1 && originalWealth.length === 1
      && originalOutput[0].roots.length > 0 && originalWealth[0].roots.length > 0 && !boundFollowActor,
      actors: originalFollowActors,
      evidence: originalFollowActors.map(row => `${row.stem}${row.tenGod}同干根${row.roots.map(key => facts.branches[key]).join('、') || '未见'}`).join('；') || '未见' },
    { condition: '无官杀印透，局外支本气无官杀印截断（项目充分条件）',
      met: !visible.some(row => ['正官', '七杀', '正印', '偏印'].includes(row.tenGod))
        && Boolean(usableMetalGroup) && !Object.entries(facts.hidden).some(([key, rows]) =>
          !usableMetalGroup.characters.includes(facts.branches[key]) && ['正官', '七杀', '正印', '偏印'].includes(rows[0]?.tenGod)),
      evidence: '分别核天干透出与局外本气' },
  ], [], '以完整金方或金局和明透有根的金生水核原注的窄路；保留方内固有酉戌害，另外的冲刑、方局内兼藏与其他从儿结构分列。');
  followChild.source = { ...followChild.source, textLayer: '原注（电子录文）',
    quote: '戊已日遇申酉戌成西方气，或巳酉丑全会金局，不论日主强弱，而又看金能生水气' };
  if (allPillarsKnown && followChild.conditions.every(check => check.met === true)) {
    followChild.status = 'conditions_matched';
    followChild.established = true;
    followChild.rank = { status: 'source_assessment', level: null,
      label: '原注对食伤生财的流通一路另列富贵评语', source: followChild.source };
  }
  const easternWood = natalGroups.find(group => group.characters === '寅卯辰');
  const easternDamage = branchDisturbances.filter(row => /[寅卯辰]/u.test(row.characters)
    && !(row.type === '六害' && ['卯辰', '辰卯'].includes(row.characters)));
  const woodRouteLabels = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
  const fireWealth = visible.filter(row => row.stem === '丙');
  const competitorWater = visible.filter(row => ['壬', '癸'].includes(row.stem));
  const linkedStems = (type, a, b) => (facts.relations ?? []).filter(row => row.type === type && a && b
    && [a, b].every(actor => row.columns?.split(' × ').includes(woodRouteLabels[actor.key])));
  const [wealthFire] = fireWealth;
  const [water] = competitorWater;
  const matchingDing = visible.filter(row => row.stem === '丁');
  const [ding] = matchingDing;
  const waterWeakensFire = linkedStems('天干相克', water, wealthFire).find(row => row.label === '壬克丙');
  const dingBindsWater = linkedStems('天干五合', ding, water)[0];
  const stemCombinations = actor => actor ? (facts.relations ?? []).filter(row => row.type === '天干五合'
    && row.columns?.split(' × ').includes(woodRouteLabels[actor.key])) : [];
  const woodRescue = competitorWater.length === 1 && water?.stem === '壬' && matchingDing.length === 1
    && Boolean(waterWeakensFire && dingBindsWater) && stemCombinations(water).length === 1 && stemCombinations(ding).length === 1;
  const fireRoot = Object.entries(facts.hidden).filter(([key, rows]) => rows.some(row => row.stem === '丙')
    && !easternDamage.some(relation => relation.characters?.includes(facts.branches?.[key]))).map(([key]) => woodRouteLabels[key]);
  const easternFollow = route('DTCW-FOL-09-EASTERN-WOOD', '8028', '从儿·水木成方生火', [
    { condition: '水日寅月，寅卯辰俱见，木食伤当令', met: ['壬', '癸'].includes(facts.dayStem) && facts.monthBranch === '寅'
      && Boolean(easternWood) && outputGods.includes(monthMain), evidence: easternWood?.characters ?? '未齐东方' },
    { condition: '东方成员无额外刑冲害破，保留固有卯辰害', met: easternDamage.length === 0,
      evidence: easternDamage.map(row => `${row.columns}${row.type}${row.characters}`).join('、') || '未见额外扰动' },
    { condition: '丙透财有同干稳根且未合；丁只在合壬救应路出现', met: fireWealth.length === 1 && fireRoot.length > 0
      && stemCombinations(wealthFire).length === 0 && (!matchingDing.length || woodRescue), evidence: fireRoot.join('、') || '未见丙同干稳根' },
    { condition: '无透水争财，或丁单合实际克同一丙财的透壬', met: competitorWater.length === 0 || woodRescue,
      evidence: woodRescue ? `${waterWeakensFire.columns}${waterWeakensFire.label}；${dingBindsWater.columns}丁合同一壬`
        : competitorWater.map(row => `${woodRouteLabels[row.key]}${row.stem}`).join('、') || '日干外无透水' },
    { condition: '没有另外明透官杀印、局外本气无官杀印夺主',
      met: !visible.some(row => ['正官', '七杀', '正印', '偏印'].includes(row.tenGod))
        && !Object.entries(facts.hidden).some(([key, rows]) => !easternWood?.characters.includes(facts.branches[key])
          && ['正官', '七杀', '正印', '偏印'].includes(rows[0]?.tenGod)), evidence: '透干与局外本气分开检查' },
  ], [], '按任氏癸水孟春例抽取水日、寅月齐东方及丙有根可用。保留卯辰固有害；丁壬单合用于项目取证，不据此自动判化木。其他水木从儿另核。');
  easternFollow.source.quote = '癸水生于孟春，支全寅、卯、辰，东方一气，格成水木从儿，以时干丙火为用';
  if (allPillarsKnown && easternFollow.conditions.every(check => check.met === true)) {
    easternFollow.status = 'conditions_matched';
    easternFollow.established = true;
    if (woodRescue) easternFollow.rescueEvidence = { status: 'verified', failure: waterWeakensFire, action: dingBindsWater,
      detail: `${woodRouteLabels[water.key]}壬克${woodRouteLabels[wealthFire.key]}丙，${woodRouteLabels[ding.key]}丁合制约同一壬。` };
  }
  return [
    strictFollow('DTCW-FOL-02', '从财', ['正财', '偏财']),
    strictFollow('DTCW-FOL-03', '从官', ['正官', '七杀']),
    vigorous,
    ...(ownGroups.length ? [vigorousByGroup] : []),
    strongRoute,
    multiple,
    ...(conditions.every(item => item.met === true) && !threeFormalForces ? [multipleBranches] : []),
    ...(['壬', '癸'].includes(facts.dayStem) && summerWealthGroup ? [fireLeads] : []),
    ...(facts.dayStem === '乙' && facts.monthBranch === '辰' ? [springEarth] : []),
    ...(springFirePrefix ? [springFire] : []),
    ...(springKillingPrefix && springKillingGroup ? [springKilling] : []),
    ...(winterMetalPrefix && winterMetalGroup ? [winterMetal] : []),
    ...(springWoodPrefix ? [springWood] : []),
    ...(['戊', '己'].includes(facts.dayStem) && metalOutputGroups.length ? [followChild] : []),
    ...(['壬', '癸'].includes(facts.dayStem) && easternWood ? [easternFollow] : []),
    route('DTCW-FOL-09', '8004-8008', '顺局／从儿', [
      { condition: '月令本气为食伤（门户的可核部分）', met: ['食神', '伤官'].includes(monthMain),
        evidence: `月令本气${monthMain ?? '缺失'}` },
      { condition: '原局食伤有明见或藏见', met: has(['食神', '伤官']), evidence: has(['食神', '伤官']) ? '见食伤' : '未见' },
      { condition: '原局见财，可承食伤之生', met: has(['正财', '偏财']), evidence: has(['正财', '偏财']) ? '见财' : '未见' },
      { condition: '未见印克食伤', met: !has(['正印', '偏印']), evidence: has(['正印', '偏印']) ? '见印，须核实际克向' : '未见印' },
    ], ['食伤“多”无古籍数字门槛', '财是否实际承接食伤及印是否实际阻断，须核作用链'],
    '任氏顺局／从儿不等同普通食神生财。'),
  ];
}

export function useByFollow(pillars, strengthResult, options = {}) {
  const dayStem = pillars?.day?.stem;
  if (!dayStem) return { system: '从格', status: 'not_applicable', reason: '缺日干。' };
  const strength = strengthOf(pillars, strengthResult, options.hiddenRule);
  if (typeof strength?.root?.hasRoot !== 'boolean') {
    return {
      system: '从格', status: 'undetermined',
      reason: '缺少有效的旺衰/通根结果，不能确认日主无根，也不能进入从格候选筛选。',
      missing: 'strength_or_root',
      sourceRoutes: [],
      sources: [USE_GOD_SOURCES.follow, USE_GOD_SOURCES.followWeak],
    };
  }
  const sourceRoutes = renFollowRoutes(pillars, options.hiddenRule, strength.root);
  const dayElement = STEM_ELEMENT[dayStem];
  const root = strength.root;
  const scores = scoresOf(pillars, options.hiddenRule);
  const total = scores.total || 1;
  const ownShare = (scores.scores[dayElement] ?? 0) / total;
  const resourceShare = (scores.scores[generating(dayElement)] ?? 0) / total;
  const wealthElement = ELEMENT_OVERCOMES[dayElement];
  const officerElement = overcoming(dayElement);
  const outputElement = ELEMENT_GENERATES[dayElement];
  const wealthShare = (scores.scores[wealthElement] ?? 0) / total;
  const officerShare = (scores.scores[officerElement] ?? 0) / total;
  const outputShare = (scores.scores[outputElement] ?? 0) / total;

  const conditions = [
    { item: '日主无根', pass: !root?.hasRoot, ruleNature: 'text_explicit' },
    { item: `本气占比 ${(ownShare * 100).toFixed(0)}%`, pass: ownShare < 0.22, threshold: '<22%', ruleNature: 'program_threshold', note: '原文只言「命逢根气，命殞无猜」，未载比例；此阈值本版自定。' },
    { item: `生我之神占比 ${(resourceShare * 100).toFixed(0)}%`, pass: resourceShare < 0.15, threshold: '<15%', ruleNature: 'program_threshold', note: '原文“有根气则不能从”有据；将印气占比限定为 15% 是本版筛选口径，不是古籍阈值。' },
  ];

  if (!conditions.every(item => item.pass)) {
    const sourceCandidates = sourceRoutes.filter(item => item.status === 'candidate');
    const sourceEstablished = sourceRoutes.filter(item => item.established === true);
    const programFailures = conditions.filter(item => !item.pass);
    return {
      system: '从格',
      status: sourceEstablished.length || sourceCandidates.length ? 'candidate' : 'not_applicable',
      established: false,
      reason: sourceEstablished.length
        ? `已确认分来源格局：${sourceEstablished.map(item => item.name).join('、')}。这是各条独立结论，综合用神另判。`
        : sourceCandidates.length
        ? `程序筛选未通过（${programFailures.map(item => item.item).join('、')}），但${sourceCandidates.map(item => `任氏注「${item.name}」`).join('、')}的已核来源条件成立；程序比例不能否决该古籍分路，仍需核其定性与破项。`
        : root.hasRoot
          ? '日主有根，不从弃命从财、从杀之路；其他来源分路另见 sourceRoutes。'
          : '日主无根，但未通过程序比例筛选；古籍分路逐项结果另见 sourceRoutes。',
      sourceCandidates: sourceCandidates.map(item => item.id),
      sourceEstablished: sourceEstablished.map(item => item.id),
      conditions,
      sourceRoutes,
      sources: [USE_GOD_SOURCES.follow, USE_GOD_SOURCES.followWeak],
    };
  }

  const combos = listBranchCombinations(pillars);
  const wealthCombination = combinationOfElement(pillars, wealthElement, { types: ['三合', '三会'] });
  const officerCombination = combinationOfElement(pillars, officerElement, { types: ['三合', '三会'] });
  const outputCombination = combinationOfElement(pillars, outputElement, { types: ['三合', '三会'] });

  // 三种从格的原文条件各不相同，分别成条，不合并成「谁占比高就从谁」。
  const assessments = [];
  if (wealthShare >= 0.35) {
    assessments.push({
      type: '从财', element: wealthElement, share: Number(wealthShare.toFixed(3)),
      combination: wealthCombination,
      conditions: [
        { item: `财占 ${(wealthShare * 100).toFixed(0)}%`, pass: true, ruleNature: 'program_threshold', note: '筛选门槛为本版口径。' },
        { item: '会财（财方三合或三会齐见）', pass: Boolean(wealthCombination), ruleNature: 'text_explicit',
          detail: wealthCombination ? `${wealthCombination.type}·${wealthCombination.characters}（${wealthCombination.label}）` : '未见财方成局' },
      ],
      // 成局对应「须要会财」，但本路是否已“从”还依赖程序自定的财势占比阈值；
      // 有成局事实不能把未校准的阈值升级为古籍定论。
      established: false,
      pendingConditions: ['财势比例门槛为程序口径，尚未由古籍或独立命例校准；不得据此定从财。'],
    });
  }
  if (officerShare >= 0.35) {
    assessments.push({
      type: '从杀', element: officerElement, share: Number(officerShare.toFixed(3)),
      combination: officerCombination,
      conditions: [
        { item: `杀占 ${(officerShare * 100).toFixed(0)}%`, pass: true, ruleNature: 'program_threshold', note: '筛选门槛为本版口径。' },
        { item: '会杀（杀方三合或三会齐见）', pass: Boolean(officerCombination), ruleNature: 'text_explicit',
          detail: officerCombination ? `${officerCombination.type}·${officerCombination.characters}（${officerCombination.label}）` : '未见杀方成局' },
      ],
      // 成局对应「须要会杀」，但“杀强/成势”仍以程序占比筛选，不能自动确认为从杀。
      established: false,
      pendingConditions: ['杀势比例门槛为程序口径，尚未由古籍或独立命例校准；不得据此定从杀。'],
    });
  }
  if (outputShare >= 0.35) {
    assessments.push({
      type: '从儿', element: outputElement, share: Number(outputShare.toFixed(3)),
      combination: outputCombination,
      conditions: [
        { item: `食伤占 ${(outputShare * 100).toFixed(0)}%`, pass: true, ruleNature: 'program_threshold', note: '筛选门槛为本版口径。' },
        { item: '会儿（食伤方三合或三会齐见）', pass: Boolean(outputCombination), ruleNature: 'text_explicit',
          detail: outputCombination ? `${outputCombination.type}·${outputCombination.characters}（${outputCombination.label}）` : '未见食伤方成局' },
      ],
      // 「从儿」不见于〈弃命从杀论〉正条，此处只给候选，不判成立。
      established: false,
    });
  }

  if (assessments.length === 0) {
    return {
      system: '从格',
      status: 'undetermined',
      reason: '日主无根，但财、杀、食伤均未成势，无从可弃，须另参。',
      conditions,
      sourceRoutes,
      shares: {
        own: Number(ownShare.toFixed(3)), wealth: Number(wealthShare.toFixed(3)),
        officer: Number(officerShare.toFixed(3)), output: Number(outputShare.toFixed(3)),
      },
      combinations: combos,
      sources: [USE_GOD_SOURCES.follow],
    };
  }

  // 当前从财/从杀路径含有未校准的程序占比阈值；即使三合/三会事实满足，
  // 也只能列候选，不能把阈值当成古籍“成势”的充分判据。
  const confirmed = assessments.filter(item => item.established
    && item.conditions.every(condition => condition.pass && condition.ruleNature !== 'program_threshold'));
  const main = confirmed.length === 1
    ? confirmed[0]
    : !confirmed.length && assessments.length === 1 ? assessments[0] : null;
  const status = confirmed.length ? 'ok' : 'candidate';
  const directionFor = item => ({
    type: item.type,
    element: item.element,
    want: [item.element],
    caution: item.type === '从财'
      ? '从财忌杀：仅在从财一路经核定成立后采用。'
      : item.type === '从杀'
        ? '从杀喜财：仅在从杀一路经核定成立后采用。'
        : '从儿不见于所引正条，仅作候选。',
  });

  return {
    system: '从格',
    status,
    established: confirmed.length > 0,
    type: main?.type ?? null,
    candidates: assessments.map(item => item.type),
    candidateDirections: confirmed.length ? [] : assessments.map(directionFor),
    assessments,
    sourceRoutes,
    sourceComparisons: compareFollowSourceText(pillars, options.hiddenRule),
    conditions,
    combinations: combos,
    shares: {
      own: Number(ownShare.toFixed(3)), wealth: Number(wealthShare.toFixed(3)),
      officer: Number(officerShare.toFixed(3)), output: Number(outputShare.toFixed(3)),
    },
    useGod: main ? {
      want: [main.element],
      // 原文「从财忌杀；从杀喜财」——方向相反，故分开写，不合并。
      caution: main.type === '从财'
        ? '从财忌杀：此为单一候选方向，须待从财条件核定。'
        : main.type === '从杀'
          ? '从杀喜财：此为单一候选方向，须待从杀条件核定。'
          : '从儿：原文正条未及，只作候选。',
    } : null,
    conclusion: confirmed.length
      ? `日主无根而${main.type}既成势（占 ${(main.share * 100).toFixed(0)}%）又成局（${main.combination.type}·${main.combination.characters}），弃命从之。${main.type === '从财' ? '从财忌杀。' : '从杀喜财。'}`
      : `日主无根；${assessments.map(item => item.type + '占 ' + (item.share * 100).toFixed(0) + '%').join('、')}达到本版程序筛选值。${assessments.map(item => {
        const target = item.type === '从财' ? '财' : item.type === '从杀' ? '杀' : '儿';
        return item.combination
          ? `已见${item.combination.type}·${item.combination.characters}「会${target}」`
          : `未见「须要会${target}」所要求的三合或三会`;
      }).join('；')}。比例门槛不是古籍判据，因此仍只列候选。`,
    reason: confirmed.length ? null : '“无根”与成局可按盘面核对；但财/杀成势依赖未校准的程序占比，因此候选不等于从格成立。',
    caveat: '原文「会」指地支成局，本版按三支齐见的三合、三会核；半合、拱合不算。从儿一格不见于〈弃命从杀论〉正条，一律只给候选。',
    sources: [USE_GOD_SOURCES.follow, USE_GOD_SOURCES.followWeak],
  };
}

// ── 8. 从化 ────────────────────────────────────────────────
// 依据《三命通会》卷二〈论十干化气〉与〈论十干合〉。
// 化气条件苛刻：两干紧贴、月令有气、无破。本模块逐条核，任一条不满足即判「不化」。
//
// 旧版只核相邻与月令，把「无破」写成 caveat 一句了事——caveat 代替不了判断。
// 现把「无破」实做：合化两柱本身不得逢冲、刑、破，合化之干不得被它干所克。
// 「破」的原义包含面更广（岁运来破、合处逢冲等），本版只核原局两柱自身，
// 未覆盖的部分如实写进 limitation。
const HUA_QI = { 甲己: '土', 乙庚: '金', 丙辛: '水', 丁壬: '木', 戊癸: '火' };
const BREAKING_TYPES = new Set(['六冲', '相刑', '相破', '天克地冲']);
const COLUMN_LABEL = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };

/** 合化两柱自身的破：地支逢冲刑破，或合化之干被它干所克。 */
function breakageOfPair(pillars, keyA, keyB) {
  const relations = listNatalRelations(pillars);
  const pairLabel = `${COLUMN_LABEL[keyA]} × ${COLUMN_LABEL[keyB]}`;
  const pairColumns = pairLabel.split(' × ').sort().join(' × ');
  const stems = [pillars[keyA]?.stem, pillars[keyB]?.stem].filter(Boolean);
  const both = new Set(stems);
  const hits = [];
  for (const relation of relations) {
    // 同一对柱之间的地支冲、刑、破即破。此处不按 relation.field 过滤：
    // 六冲/相刑/相破 三类在关系表里没有 field 字段，只按 type 与 columns 取。
    if (BREAKING_TYPES.has(relation.type)
      && String(relation.columns ?? '').split(' × ').sort().join(' × ') === pairColumns) {
      hits.push({ kind: relation.type, columns: relation.columns, label: relation.label ?? relation.type });
    }
    // 只认「合化之干被他干所克」。甲克戊是甲去克人，不是甲己受破，不算。
    // 判断依据是 label 的「克」字右项（被克者）是否为合化之干。
    if (relation.type === '天干相克') {
      const [from, to] = String(relation.label ?? '').split('克');
      if (!to || !both.has(to) || both.has(from)) continue;
      const target = [keyA, keyB].find(key => pillars[key]?.stem === to
        && relation.columns?.split(' × ').includes(COLUMN_LABEL[key]));
      if (target) hits.push({ kind: relation.type, columns: relation.columns, label: relation.label, target });
    }
  }
  return hits;
}

const SANMING_TRANSFORM_MONTHS = Object.freeze({
  土: { months: ['辰', '戌', '丑', '未', '午'], line: 176, intervening: '戊' },
  金: { months: ['巳', '酉', '丑', '申'], line: 177, intervening: '甲' },
  水: { months: ['申', '子', '辰', '亥'], line: 178, rival: '丁' },
  木: { months: ['亥', '卯', '未', '寅'], line: 179, rival: '丙' },
  火: { months: ['寅', '午', '戌', '巳'], line: 180, variant: true },
});

const SANMING_TRANSFORM_HOUR_FORMS = Object.freeze({
  土: { hours: '戊辰', months: ['辰', '戌', '丑', '未'], line: 181 },
  金: { hours: '庚辰', months: ['申', '酉'], line: 182 },
  水: { hours: '壬辰', months: ['亥', '子'], line: 183 },
  木: { hours: '甲辰', months: ['寅', '卯'], line: 184 },
  火: { hours: '丙辰', months: ['午'], line: 185 },
});

function sanmingTransformRoute(item, pillars, list) {
  const { element, pair, keys } = item;
  const rule = SANMING_TRANSFORM_MONTHS[element];
  const month = pillars.month?.branch;
  const intervenersBetween = ([from, to]) => {
    if (!rule.intervening) return [];
    const first = list.findIndex(row => row.key === from);
    const last = list.findIndex(row => row.key === to);
    return list.slice(Math.min(first, last) + 1, Math.max(first, last)).filter(row => row.stem === rule.intervening);
  };
  const intervening = intervenersBetween(keys);
  const rivalry = rule.rival && list.some(row => row.stem === rule.rival);
  const blocked = intervening.length > 0 || Boolean(rivalry);
  const hourForm = SANMING_TRANSFORM_HOUR_FORMS[element];
  const hourPillar = `${pillars.hour?.stem ?? ''}${pillars.hour?.branch ?? ''}`;
  const hourFormMatches = hourForm.months.includes(month) && hourPillar === hourForm.hours;
  const earthInterference = element === '土' && list.some(row =>
    ['丙', '丁'].includes(row.stem) || ['寅', '卯', '巳', '午'].includes(row.branch)
    || (!keys.includes(row.key) && ['甲', '乙'].includes(row.stem)));
  const disputed = element === '火' && list.some(row => row.branch === '巳')
    || element === '木' && Boolean(rivalry);
  const complete = list.length === 4 && list.every(row => STEM_ELEMENT[row.stem] && BRANCH_ELEMENT[row.branch]);
  // 卷二此段允许年、月或时配日干。该卷特举壬辰为水成象之时，
  // 因此仅在这条明例内保留壬时克丙的方向事实，不拿它否决该明例。
  const breaks = (item.adjacent ? item.breakages : breakageOfPair(pillars, ...keys)).filter(hit =>
    !(element === '水' && hourFormMatches && hit.kind === '天干相克'
      && hit.label === '壬克丙' && hit.columns.endsWith(' × 时柱')));
  // 卷二乙庚明确以「甲字间之」否决被隔开的那一对，本例不把甲移到日时合干之间。
  const alternateLinks = item.competition.relatedPairs.filter(link => !link.keys.every(key => keys.includes(key)))
    .map(link => ({ ...link, interveners: intervenersBetween(link.keys) }));
  const remoteIntervened = Boolean(rule.intervening) && item.adjacent && keys.includes('hour') && hourFormMatches
    && alternateLinks.length > 0 && alternateLinks.every(link => link.interveners.length > 0);
  const linkEvidence = ({ keys: positions, stems, interveners }) => `${positions.map((key, index) =>
    `${COLUMN_LABEL[key]}${stems[index]}`).join('与')}：${interveners.length
    ? `间见${interveners.map(row => `${COLUMN_LABEL[row.key]}${row.stem}`).join('、')}`
    : `两柱之间未见${rule.intervening}，保留竞争`}`;
  const gate = breaks.length === 0 && (item.competition.status === 'no_visible_competitor_found' || remoteIntervened);
  const established = complete && hourFormMatches && gate && !blocked && !earthInterference && !disputed;
  const condition = (name, met, evidence = null) => ({ condition: name, met, evidence });
  return {
    id: `SM2-HUA-${element}-${item.positions}`, name: `${pair}化${element}格`, established,
    ...(established ? { transformation: { element, pairKeys: keys, supportKeys: ['month', 'hour'],
      ...(element === '水' ? { transientRival: '丁' } : {}),
      ...(element === '木' ? { disputedTransit: { stem: '丙', condition: '丁壬条有丙字妒合，与成象段喜丙辛两说' } } : {}),
      ...(element === '火' ? { disputedTransit: { branch: '巳', condition: '戊癸条巳字妒合与巳月成象两说' } } : {}),
    } } : {}),
    status: disputed ? 'textual_conflict' : blocked ? 'source_condition_failed' : established ? 'conditions_matched' : 'candidate',
    source: { book: '三命通会', chapter: '卷二〈论十干化气〉',
      locator: `knowledge/classics/sources/sanming-02.txt:${rule.line},${hourForm.line}`,
      textLayer: '电子录文，所引各则分列' },
    conditions: [
      condition('合神为日干配干', true, item.positions),
      condition('本则月令范围', rule.variant ? null : rule.months.includes(month), `${month}月`),
      ...(rule.intervening ? [condition(`两合干之间无${rule.intervening}字`, intervening.length === 0,
        intervening.map(row => `${COLUMN_LABEL[row.key]}${row.stem}`).join('、') || null)] : []),
      ...(rule.rival ? [condition(`柱中不见${rule.rival}字妒合`, !rivalry)] : []),
      condition(`${hourForm.months.join('、')}月、${hourForm.hours}时的${element}成象专条`, hourFormMatches, `${month ?? '月支缺失'}月 ${hourPillar || '时柱缺失'}`),
      ...(element === '土' ? [condition('土成象路线未见外露木火干或木火本气支干扰', !earthInterference)] : []),
      ...(rule.intervening && alternateLinks.length ? [condition(`其他配对是否各被${rule.intervening}间隔`,
        remoteIntervened ? true : null, alternateLinks.map(linkEvidence).join('；'))] : []),
      condition('相合双方未触发本专条的冲刑克破或争合闸门', gate, breaks),
    ],
    unresolved: established || (blocked && !disputed) ? [] : [disputed
      ? element === '火' ? '戊癸条同时见巳字妒合与巳月成象两说。' : '丁壬条同时见丙字妒合与成象喜丙辛两说。'
      : '专条不足以确认；其他月时组合与得气条件另核。'],
    note: remoteIntervened ? `仅按卷二“${rule.intervening}字间之”和${hourForm.hours}成象专条核局部隔位差异；其余来源分别计算。`
      : '本段允许年、月、时配日干。成象采用专条月时与项目破合查验并用的充分判据。壬辰时只在水成象专条内按明文作为成象条件。',
  };
}

export function useByTransform(pillars, { hiddenRule = DEFAULT_HIDDEN_RULE } = {}) {
  const list = pillarList(pillars);
  if (list.length < 2) return { system: '从化', status: 'not_applicable', reason: '柱数不足。' };
  const dayStem = pillars.day?.stem;
  if (!dayStem) return { system: '从化', status: 'undetermined', reason: '缺日干；化气以日干为主，不能从其他两干代判。' };
  const monthBranch = pillars.month?.branch;
  const monthElement = BRANCH_ELEMENT[monthBranch];

  const found = [];
  const day = list.find(item => item.key === 'day');
  for (const other of list.filter(item => item.key !== 'day')) {
      const a = day;
      const b = other;
      // 不能按码点排序取键：HUA_QI 的键是「甲己」「乙庚」等固定次序，
      // 而「己」(U+5DF1) 码点小于「甲」(U+7532)，sort() 会把甲己排成「己甲」而查不到，
      // 五组干合中甲己一组必失。此处两种次序都试，不依赖字面顺序。
      const element = HUA_QI[`${a.stem}${b.stem}`] ?? HUA_QI[`${b.stem}${a.stem}`];
      const pair = `${a.stem}${b.stem}`;
      if (!element) continue;
      // 化气以日干为主；日干与另一干还须相邻紧贴。其他两干相合只记干合关系，不能代日主化气。
      const adjacent = Math.abs(list.findIndex(item => item.key === a.key) - list.findIndex(item => item.key === b.key)) === 1;
      // 月令有气：化神五行须得月令之气（月支五行即化神，或月支生化神）。
      const monthSupports = monthElement === element
        || ELEMENT_GENERATES[monthElement] === element;
      // 无破：合化两柱自身不逢冲刑破，合化之干不被它干所克。
      const breakages = adjacent ? breakageOfPair(pillars, a.key, b.key) : [];
      const unbroken = breakages.length === 0;
      const competingPartners = list.filter(item => item.key !== 'day' && item.stem === b.stem);
      const duplicateDayStems = list.filter(item => item.key !== 'day' && item.stem === dayStem);
      const competition = {
        partnerCount: competingPartners.length,
        duplicateDayStemCount: duplicateDayStems.length,
        relatedPairs: competingPartners.flatMap(partner => [a, ...duplicateDayStems].map(master => ({
          keys: [master.key, partner.key], stems: `${master.stem}${partner.stem}`,
          adjacent: Math.abs(list.indexOf(master) - list.indexOf(partner)) === 1,
        }))),
        status: competingPartners.length > 1 || duplicateDayStems.length > 0 ? 'unresolved_competition' : 'no_visible_competitor_found',
      };
      const rootEvidence = [a, b].map(member => ({ key: member.key, stem: member.stem,
        nativeRoots: list.flatMap(row => (hiddenStems(row.branch, hiddenRule) ?? [])
          .filter(root => root.stem === member.stem).map(root => ({ key: row.key, branch: row.branch, level: root.level }))),
      }));
      const branchCombinations = listBranchCombinations(pillars).filter(item => item.element === element);
      const fullBranchGroup = branchCombinations.length > 0;
      const springMonth = ['寅', '卯', '辰'].includes(monthBranch);
      const zipingSpecific = element === '木'
        ? { fullBranchGroup, springMonth, status: fullBranchGroup && springMonth ? 'text_example_conditions_met' : 'conditions_not_met' }
        : { fullBranchGroup, seasonRule: '此条明举丁壬化木，其他四化的同类支局与季令门槛尚未逐项从对应古籍核定。', status: 'not_generalized' };
      const checks = [
        { item: `${a.stem}${b.stem}相邻紧贴`, pass: adjacent, ruleNature: 'text_explicit' },
        { item: `月令${monthBranch}（${monthElement}）${monthSupports ? '有气' : '无气'}`, pass: monthSupports, ruleNature: 'text_explicit' },
        {
          item: `无破：${unbroken ? '两柱不逢冲刑破、合干不受克' : '逢' + breakages.map(item => item.kind).join('、')}`,
          pass: unbroken,
          ruleNature: 'text_explicit',
          detail: breakages,
        },
        { item: '争合/妒合/分合', pass: competition.status === 'no_visible_competitor_found',
          ruleNature: 'source_dispute', detail: competition,
          note: '任氏注另提出争合、妒合、分合；此处仅标可见重复配干事实，不据此自动裁化。' },
        { item: '支局与季令：按《子平真诠·论杂格》化木条核对', pass: zipingSpecific.status === 'text_example_conditions_met',
          ruleNature: 'text_explicit', detail: zipingSpecific,
          note: element === '木' ? '该书明言化木需亥卯未或寅卯辰全，并生春月；这里只核此明文条件。'
            : '不得把化木例的支局、春令条件直接推广到其余四化。' },
      ];
      found.push({
        pair: `${a.stem}${b.stem}`,
        keys: [a.key, b.key],
        positions: `${positionName(a.key)}干 × ${positionName(b.key)}干`,
        element,
        adjacent,
        monthSupports,
        unbroken,
        breakages,
        candidateEligible: adjacent && monthSupports && unbroken
          && competition.status === 'no_visible_competitor_found',
        competition,
        rootEvidence,
        formationStatus: 'candidate_only',
        branchCombinations,
        zipingSpecific,
        checks,
        quote: '合而不化者，以月令无气也。',
      });
  }

  const unresolvedCompetition = found.some(item => item.competition.status === 'unresolved_competition'
    && item.adjacent && item.monthSupports && item.unbroken);
  const candidates = found.filter(item => item.candidateEligible);
  const trueTransformSeasons = { 土: ['辰', '戌', '丑', '未'], 金: ['申', '酉', '戌'], 水: ['亥', '子', '丑'],
    木: ['寅', '卯', '辰'], 火: ['巳', '午', '未'] };
  const trueTransformRoutes = found.filter(item => item.adjacent && trueTransformSeasons[item.element].includes(monthBranch)
    && list.some(row => row.branch === '辰') && (item.element !== '土' || dayStem === '甲')).map(item => {
    const { element, pair, keys, competition, unbroken, rootEvidence } = item;
    const closePairs = competition.relatedPairs.filter(link => link.adjacent);
    const sameActorContested = keys.some(key => closePairs.filter(link => link.keys.includes(key)).length > 1);
    const source = { book: '滴天髓阐微', chapter: '化象', locator: 'knowledge/classics/sources/ditian-cw.txt:7682',
      textLayer: '原注（电子录文）', quote: '独自相合，又得龙以运之，此为真化矣。' };
    const rootedAgainst = rootEvidence.some(actor => STEM_ELEMENT[actor.stem] !== element
      && actor.nativeRoots.filter(root => root.level === '本气' && root.branch !== '辰').length >= 2);
    const established = list.length === 4 && unbroken && !rootedAgainst && competition.status === 'no_visible_competitor_found';
    return {
      id: `DTCW-HUA-TRUE-${element}-${item.positions}`, name: `${pair}化${element}·原注真化`, source, established,
      status: established ? 'conditions_matched' : sameActorContested || !unbroken ? 'source_condition_failed' : 'candidate',
      ...(established ? { transformation: { element, pairKeys: keys,
        supportKeys: [...new Set(['month', ...list.filter(row => row.branch === '辰').map(row => row.key)])],
        ...(element === '土' ? { repeatStemsNeutral: ['甲', '乙'] } : {}),
      } } : {}),
      conditions: [
        { condition: '符合原注各化得时且原局见辰，日干与合干相邻', met: true, evidence: `${monthBranch}月见辰` },
        { condition: '原注“独自相合”：同一干无两个紧贴合配', met: sameActorContested ? false
          : competition.status === 'no_visible_competitor_found' ? true : null,
          evidence: closePairs.map(link => `${link.keys.map(key => COLUMN_LABEL[key]).join('与')}${link.stems}`).join('、') || '未见' },
        { condition: '合干与坐支未受实际破合', met: unbroken,
          evidence: item.breakages.map(hit => `${hit.columns}${hit.label}`).join('、') || '未见' },
        { condition: '未见合干本气在两个非辰支反制成象（项目充分条件）', met: rootedAgainst ? null : true,
          evidence: rootEvidence.map(actor => `${actor.stem}本气根${actor.nativeRoots.filter(root => root.level === '本气').map(root => root.branch).join('、') || '未见'}`).join('；') },
      ],
      unresolved: established ? [] : [sameActorContested ? '同一实际合干被两个紧贴干竞争，原注本条不成；其他来源各判。'
        : rootedAgainst ? '原五行本气重根的反制效力仍核' : '隔位重复配干及其取舍另核'],
      note: '按原注季节、辰和独合条件取项目充分范围；隔位重复不直接视为同一紧贴争合。真化土之后运岁再见甲乙另按原注。',
    };
  });
  const zipingWoodRoutes = found.filter(item => item.element === '木').map(item => {
    const source = {
      book: '子平真诠', chapter: '论杂格', ruleId: 'ZQ48-04',
      locator: 'knowledge/classics/sources/ziping-wz/chapter-048.txt#段4',
      textLayer: '电子录文，正文与注文层级待核',
      quote: '如丁壬化木，地支全亥卯未、寅卯辰，而又生于春月，方为大贵。',
    };
    const established = item.candidateEligible && item.zipingSpecific.status === 'text_example_conditions_met';
    const hardFailure = !item.adjacent || !item.unbroken;
    return {
      id: `ZQ48-04-${item.positions}`,
      name: '丁壬化木格', source, established,
      ...(established ? { transformation: { element: item.element, pairKeys: item.keys,
        supportKeys: list.filter(row => item.branchCombinations.some(group => group.characters.includes(row.branch))).map(row => row.key),
      } } : {}),
      status: established ? 'conditions_matched' : hardFailure ? 'source_condition_failed' : 'candidate',
      conditions: item.checks,
      unresolved: established || hardFailure ? [] : ['春月齐局路线未完全满足；亥未月次等分支及争合须另核。'],
      rank: established ? { status: 'judged', level: 'high', label: '本篇列为大贵', source,
        nature: 'source_route_specific' } : null,
      note: '按第48篇丁壬化木春月全局专条并列；对合化之干受克和对应柱冲刑破仍使用现有程序破化口径。',
    };
  });
  if (found.length === 0) {
    return {
      system: '从化',
      status: 'not_applicable',
      reason: '四柱天干未见五合之配。',
      sources: [USE_GOD_SOURCES.transform, USE_GOD_SOURCES.transformCondition],
    };
  }

  // 紧贴、月令有气、无破只是候选筛查，不足以宣称成化。
  // 《子平真诠》另要求支局与季令；其余四化的同类门槛尚未逐条核齐。
  return {
    system: '从化',
    status: unresolvedCompetition ? 'undetermined' : candidates.length ? 'candidate' : 'not_applicable',
    established: false,
    sourceRoutes: [...zipingWoodRoutes, ...found.map(item => sanmingTransformRoute(item, pillars, list)), ...trueTransformRoutes],
    pairs: found,
    transformCandidates: candidates,
    candidateDirections: candidates.map(item => ({
      type: item.pair,
      element: item.element,
      want: [item.element],
      note: '仅为日干五合初筛候选；支局、季令、根气与争合破化尚未完成核定。',
    })),
    transforming: [],
    // 不成立时 reason 与 conclusion 同给：八法逐法成条时，读者须知道「为何不成立」，
    // 只留 conclusion 会让汇总层把该法印成空白原因（岳飞盘即此）。
    reason: unresolvedCompetition
      ? '日干五合初筛命中，但可见干存在争合/妒合竞争，竞争关系的古法取舍尚未核定，故保留未定。'
      : candidates.length
      ? null
      : (found.length
        ? `天干有合而不化：${found.map(item => `${item.pair}（${item.positions}；${item.checks.filter(check => !check.pass).map(check => check.item).join('、')}）`).join('；')}。`
        : '四柱天干未见五合之配。'),
    conclusion: unresolvedCompetition
      ? '日干有五合且初筛条件部分满足，但见竞争配干；暂不定化，也不将候选方向计入八法成立。'
      : candidates.length
      ? `${candidates.map(item => `${item.positions}有${item.pair}合化${item.element}候选`).join('；')}。紧贴、月令有气、无破仅通过初筛；还须核对支局、季令、日主根气及格局纯杂，当前不判成化。`
      : '虽有五合之配，紧贴、月令有气、无破三项未能俱备，皆不作化论，只作合看。',
    sourceComparisons: found.filter(item => item.candidateEligible || item.competition.status === 'unresolved_competition')
      .map(item => ({
      type: `日干${item.pair}化${item.element}`,
      status: item.competition.status === 'unresolved_competition' ? item.competition.status : item.zipingSpecific.status,
      observed: { monthBranch, branchCombinations: item.branchCombinations, dayStem },
      criteria: { ...item.zipingSpecific, competition: item.competition, rootEvidence: item.rootEvidence },
      note: item.competition.status === 'unresolved_competition'
        ? `可见竞争：${item.competition.relatedPairs.map(pair => `${pair.keys.map(key => COLUMN_LABEL[key]).join('与')}${pair.stems}（${pair.adjacent ? '紧贴' : '隔位'}）`).join('、')}。${USE_GOD_SOURCES.transformCompetition.quote}这是任氏注的取法提示，不能替代各家化气成格条件。`
        : item.element === '木'
        ? '《子平真诠》此条明言化木须四支木局全、且生春月；即便该条件满足，也只覆盖该书明文的一路，尚不能替代整盘成化审定。'
        : '《子平真诠》所举完整条件仅明举丁壬化木；其余四化的支局、季令、根气与清纯门槛须逐条据对应古籍核定，不将化木条件直接推广。',
    })),
    limitation: '初筛与各来源成化专条分别登记。合干根气、紧贴或隔位竞争与已成专条的岁运冲克触发均留证；未覆盖的各种化神得时、争合取舍及岁运整盘成败另核。',
    sources: [USE_GOD_SOURCES.transform, USE_GOD_SOURCES.transformCondition,
      USE_GOD_SOURCES.transformZiping, USE_GOD_SOURCES.transformCompetition],
  };
}

// ── 汇总：八法并列，不合并 ──────────────────────────────────

/** 病药一法所举之「药」用组名，此处补一层组名 → 十神组 的映射。 */
const GOD_GROUP_ALIAS = Object.freeze({
  比劫: 'peer', 同类: 'peer',
  食伤: 'output',
  财星: 'wealth', 财: 'wealth',
  官杀: 'officer', 官煞: 'officer',
  印星: 'resource', 印: 'resource', 印綬: 'resource',
});

/**
 * 从各法各自不同的输出形态里抽出「此法指向哪些五行」。
 *
 * 八法的 useGod 结构并不统一，这是各法自身的性质，不宜为了汇总而强行归一：
 *   格局取用 → useGod {god,element,stem}
 *   扶抑     → useGod 是「可扶/可抑之神」的数组 [{tenGod,stem,element?}]
 *   调候     → candidates 是天干字符串数组 ['丙','戊','辛']
 *   病药     → diseases[].药 是十神名（官杀/财/印），须先转五行
 *   通关     → pairs[].bridge 是五行
 *   专旺/从格 → useGod.want / useGod.avoid 是五行数组
 *   从化     → 只有经核定成化的 transforming[].element 是五行；候选不进入指向
 * 先前只取 useGod.element，故除格局取用外其余七法全被静默跳过，
 * 「指向」字段实际只反映一种方法，读者却会以为是八法汇总。
 */
function elementsOf(system) {
  const out = new Set();
  const addElement = value => { if (ELEMENTS.includes(value)) out.add(value); };
  const addStem = value => { if (STEM_ELEMENT[value]) out.add(STEM_ELEMENT[value]); };
  const addGod = value => {
    // 十神名转五行：先按日干推该神所属五行，缺日干时退回按十神组粗归。
    // 病药一法所举之「药」是组名（官杀/财/印/食伤/比劫），不是单神名，
    // 故须先认组名，否则 tenGodGroup 返回 null，病药永远进不了「指向」。
    const group = tenGodGroup(value) ?? GOD_GROUP_ALIAS[value] ?? null;
    if (group && system.dayStem) {
      const target = targetElementOf(system.dayStem, group);
      if (target) addElement(target);
    }
  };
  const addAny = value => { addElement(value); addStem(value); addGod(value); };

  for (const god of [].concat(system.useGod ?? [])) {
    if (typeof god === 'string') addAny(god);
    else if (god) { addAny(god.element); addAny(god.stem); addAny(god.tenGod); }
  }
  for (const item of [].concat(system.candidates ?? [])) {
    if (typeof item === 'string') addAny(item);
    else if (item) { addAny(item.element); addAny(item.stem); addAny(item.tenGod); }
  }
  for (const disease of system.diseases ?? []) addAny(disease.药);
  for (const pair of system.pairs ?? []) addAny(pair.bridge);
  for (const item of system.transforming ?? []) addAny(item.element);
  return [...out];
}

/** 十神组 → 相对日干的五行。比劫同我、食伤我生、财我克、官杀克我、印生我。 */
function targetElementOf(dayStem, group) {
  const self = STEM_ELEMENT[dayStem];
  if (!self) return null;
  if (group === 'peer') return self;
  if (group === 'output') return GENERATES[self];
  if (group === 'wealth') return OVERCOMES[self];
  if (group === 'officer') return Object.keys(OVERCOMES).find(key => OVERCOMES[key] === self) ?? null;
  if (group === 'resource') return Object.keys(GENERATES).find(key => GENERATES[key] === self) ?? null;
  return null;
}

export function resolveUseGods(pillars, { strength, pattern, patternOptions, useGod } = {}) {
  // 全局只声明一次藏干表版本：主格局与本八法都用同一个 rule id。
  // 旧版这里写成 `useByPattern(pillars, pattern ? {} : {})`，两个分支都是空对象，
  // 调用方声明的 hiddenRule 被静默丢弃，于是「格局」步用声明表、八法却用默认表，
  // 同一张盘出现两套取格口径。现改为原样透传，并把声明版本一并返回供报告标注。
  const declared = patternOptions ?? {};
  const hiddenRule = declared.hiddenRule ?? DEFAULT_HIDDEN_RULE;
  const effectiveStrength = strengthOf(pillars, strength, hiddenRule);
  const patternStep = useByPattern(pillars, declared);
  const results = [
    patternStep,
    useBySupport(pillars, effectiveStrength, declared),
    useByClimate(pillars),
    // 调用方可用 useGod 显式声明「所据何法已定某神为用」；病药一类以用神为前提的法
    // 只认这条声明与格局取用的结论，不做任何推断。
    useByRemedy(pillars, effectiveStrength, { pattern: patternStep, resolvedPattern: pattern, hiddenRule, useGod }),
    useByBridge(pillars, declared),
    useByDominant(pillars, effectiveStrength, declared),
    useByFollow(pillars, effectiveStrength, declared),
    useByTransform(pillars, declared),
  ];
  // 两套藏干表若在本盘取格上分道，八法结论也随之分道：如实并列，不取其一。
  const tables = compareHiddenTables(pillars, declared);
  const diverge = tables?.status === 'diverge';
  const applicable = results.filter(item => item.status === 'ok');
  const undetermined = results.filter(item => item.status === 'undetermined');
  const insufficient = results.filter(item => item.status === 'insufficient');
  const notApplicable = results.filter(item => item.status === 'not_applicable');
  return {
    systems: results,
    applicableCount: applicable.length,
    hiddenRule,
    hiddenTables: {
      used: hiddenRule,
      comparison: tables,
      diverge,
    },
    // 只做归类，不做投票：把各法「指向的五行」列出来，供人看分歧。
    指向: (() => {
      const map = {};
      for (const item of applicable) {
        const dayStem = item.dayStem ?? pillars.day?.stem ?? null;
        for (const element of elementsOf({ ...item, dayStem })) (map[element] ??= []).push(item.system);
      }
      return map;
    })(),
    // 未适用的法也要列，否则读者会以为八法只有四法有意见。
    // 候选单列一层：候选是「已过程序条件、原文条件未核完」，与「本盘不适用」是两回事，
    // 混在「未适用」里会被读成该法毫无意见。
    未适用: notApplicable
      .map(item => ({ system: item.system, status: item.status, reason: item.reason })),
    未定: undetermined
      .map(item => ({ system: item.system, status: item.status, reason: item.reason, evidence: item.evidence ?? null, candidates: item.candidates ?? null })),
    信息不足: insufficient
      .map(item => ({ system: item.system, status: item.status, reason: item.reason })),
    候选: results.filter(item => item.status === 'candidate')
      .map(item => ({ system: item.system, reason: item.reason, pendingConditions: item.pendingConditions ?? null })),
    note: '八法并列，各自保留判断依据与出处。本版不把它们折算成单一用神，也不投票取多。',
    // 「指向」与「未适用」只收 status==='ok' 者。候选一律不进指向，
    // 否则报告层会把「程序筛出的候选」读成「已按规则定出的用神」。
    statusNote: [
      '仅 status==="ok" 的法进入「指向」与 applicableCount；status 为 candidate／undetermined／insufficient 者只列依据，不参与归类。',
      // 藏干表分歧会影响取格，进而影响八法所据：不点明就会读成八法本有分歧。
      diverge
        ? `本盘两套藏干表分道（现用 ${hiddenRule}，对照 sanming-sishi-v1 等），八法依据亦随之分道，已并列，未取其一。`
        : '',
    ].filter(Boolean).join(''),
  };
}
