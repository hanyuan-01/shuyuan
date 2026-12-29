import { pillarPosition } from './sexagenary.mjs';

/**
 * 干支基础层。
 *
 * 本文件只做纯查表与算术，不引入任何解读口径。
 * 凡属流派差异的取值（如四库藏干、月令人元司事），一律并列登记，
 * 由调用方显式选择，不在此处擅自合并。
 */

export const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
export const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
export const ELEMENTS = [...'木火土金水'];

export const STEM_ELEMENT = Object.freeze({
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
});

export const BRANCH_ELEMENT = Object.freeze({
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
});

const YANG_STEMS = new Set(['甲', '丙', '戊', '庚', '壬']);
const YANG_BRANCHES = new Set(['子', '寅', '辰', '午', '申', '戌']);

export const isYangStem = stem => YANG_STEMS.has(stem);
export const isYangBranch = branch => YANG_BRANCHES.has(branch);

/** 五行相生：木→火→土→金→水→木 */
export const GENERATES = Object.freeze({ 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' });
/** 五行相克：木克土、土克水、水克火、火克金、金克木 */
export const OVERCOMES = Object.freeze({ 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' });

export const elementGenerates = (from, to) => GENERATES[from] === to;
export const elementOvercomes = (from, to) => OVERCOMES[from] === to;

/** 五行关系：同我、我生、我克、克我、生我。以 self 为基准。 */
export function elementRelation(self, other) {
  if (self === other) return 'same';
  if (GENERATES[self] === other) return 'generates';
  if (OVERCOMES[self] === other) return 'overcomes';
  if (OVERCOMES[other] === self) return 'controlledBy';
  if (GENERATES[other] === self) return 'generatedBy';
  throw new Error('unreachable element relation');
}

/**
 * 十神。以日干为我。
 * 同我：同阴阳比肩，异阴阳劫财。
 * 我生：同阴阳食神，异阴阳伤官。
 * 我克：同阴阳偏财，异阴阳正财。
 * 克我：同阴阳七杀，异阴阳正官。
 * 生我：同阴阳偏印，异阴阳正印。
 * 依据：《渊海子平》〈论日为主〉「分之阴阳，曰官、曰杀……曰正财、偏财……曰印綬、曰倒食……曰食神、曰伤官……曰劫财、曰阳刃」。
 */
export function tenGod(dayStem, otherStem) {
  if (!STEM_ELEMENT[dayStem] || !STEM_ELEMENT[otherStem]) return null;
  const same = isYangStem(dayStem) === isYangStem(otherStem);
  switch (elementRelation(STEM_ELEMENT[dayStem], STEM_ELEMENT[otherStem])) {
    case 'same': return same ? '比肩' : '劫财';
    case 'generates': return same ? '食神' : '伤官';
    case 'overcomes': return same ? '偏财' : '正财';
    case 'controlledBy': return same ? '七杀' : '正官';
    case 'generatedBy': return same ? '偏印' : '正印';
    default: return null;
  }
}

/** 十神归组。用于旺衰与取用，不改变十神本名。 */
export const TEN_GOD_GROUPS = Object.freeze({
  比肩: 'peer', 劫财: 'peer',
  食神: 'output', 伤官: 'output',
  偏财: 'wealth', 正财: 'wealth',
  七杀: 'officer', 正官: 'officer',
  偏印: 'resource', 正印: 'resource',
});

export const tenGodGroup = name => TEN_GOD_GROUPS[name] ?? null;

/** 十二长生顺序 */
export const GROWTH_STAGES = Object.freeze([
  '长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养',
]);

/** 十干长生起点。阳干顺行，阴干逆行。 */
export const GROWTH_START = Object.freeze({
  甲: '亥', 丙: '寅', 戊: '寅', 庚: '巳', 壬: '申',
  乙: '午', 丁: '酉', 己: '酉', 辛: '子', 癸: '卯',
});

export function growthStage(stem, branch) {
  const start = BRANCHES.indexOf(GROWTH_START[stem]);
  const index = BRANCHES.indexOf(branch);
  if (start < 0 || index < 0) return null;
  const direction = isYangStem(stem) ? 1 : -1;
  const offset = (((index - start) * direction) % 12 + 12) % 12;
  return GROWTH_STAGES[offset];
}

/**
 * 藏干。两套并列，不得互相替换：
 * - tongxing-v1（通行表，与 lunar-javascript 1.7.7 一致）：辰戊乙癸、未己丁乙、戌戊辛丁、丑己癸辛。
 * - sanming-sishi-v1（《三命通会》卷二〈论人元司事〉正文）：四库改用墓库之神，
 *   辰戊乙壬、未己丁甲、戌戊辛丙、丑己癸庚；且卯多甲、酉多庚、子多壬、午多丙。
 * 数组顺序一律按本气在前（本气 = 司事日数最长者），便于统一取用。
 * 司事日数与先后另见 month-command.mjs，不在此处合并。
 */
const HIDDEN_TONGXING = Object.freeze({
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'],
  辰: ['戊', '乙', '癸'], 巳: ['丙', '庚', '戊'], 午: ['丁', '己'], 未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
});

const HIDDEN_SANMING = Object.freeze({
  子: ['癸', '壬'], 丑: ['己', '癸', '庚'], 寅: ['甲', '丙', '戊'], 卯: ['乙', '甲'],
  辰: ['戊', '乙', '壬'], 巳: ['丙', '戊', '庚'], 午: ['丁', '丙'], 未: ['己', '丁', '甲'],
  申: ['庚', '戊', '壬'], 酉: ['辛', '庚'], 戌: ['戊', '辛', '丙'], 亥: ['壬', '戊', '甲'],
});

export const HIDDEN_STEM_RULE_SETS = Object.freeze({
  'tongxing-v1': HIDDEN_TONGXING,
  'sanming-sishi-v1': HIDDEN_SANMING,
});

export const DEFAULT_HIDDEN_RULE = 'tongxing-v1';

/** 藏干及其层级：本气 / 中气 / 余气。 */
export function hiddenStems(branch, ruleSet = DEFAULT_HIDDEN_RULE) {
  const table = HIDDEN_STEM_RULE_SETS[ruleSet];
  if (!table) return null;
  const stems = table[branch];
  if (!stems) return null;
  return stems.map((stem, index) => ({
    stem,
    level: index === 0 ? '本气' : index === 1 ? '中气' : '余气',
    tenGodGroupSource: true,
  }));
}

/** 藏干权重：本气 0.6、中气 0.3、余气 0.1；两支藏干时本气 0.7、中气 0.3；单藏干 1.0。 */
export function hiddenWeights(count) {
  if (count === 1) return [1];
  if (count === 2) return [0.7, 0.3];
  return [0.6, 0.3, 0.1];
}

const NAYIN_PAIRS = Object.freeze([
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金',
  '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
  '沙中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木',
  '大溪水', '沙中土', '天上火', '石榴木', '大海水',
]);

/** 纳音。依据六十甲子两两一组，见《三命通会》卷一〈论纳音取象〉。 */
export function naYin(stem, branch) {
  const position = pillarPosition(stem, branch);
  if (position === null) return null;
  return NAYIN_PAIRS[Math.floor(position / 2)];
}

/** 旬空（空亡）。本旬十日所不覆盖的两个地支。 */
export function voidBranches(stem, branch) {
  const position = pillarPosition(stem, branch);
  if (position === null) return null;
  const xunStartBranch = (position - (position % 10)) % 12;
  return [
    BRANCHES[(xunStartBranch + 10) % 12],
    BRANCHES[(xunStartBranch + 11) % 12],
  ];
}

/** 六十甲子索引 */
export const cycleIndex = (stem, branch) => pillarPosition(stem, branch);

/** 校验一个干支对 */
export const isPillar = pair => typeof pair === 'string' && pair.length === 2
  && pillarPosition(...pair) !== null;
