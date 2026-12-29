import {
  BRANCHES, STEMS, STEM_ELEMENT, BRANCH_ELEMENT, ELEMENTS,
  elementRelation, tenGod, tenGodGroup, growthStage, isYangStem, isYangBranch,
} from './stem-branch.mjs';
import { isStoreBranch, isGrowthBranch, isLuMonth, isYangRenMonth, LU_BRANCH, YANG_REN_BRANCH } from './month-command.mjs';

/**
 * 日主旺衰。
 *
 * 本模块的立场，取自《滴天髓》〈衰旺〉任铁樵注的次序而非某一公式：
 * 先看得令与否，再看得地、得势，三者合看，不以一项定强弱。
 * 《渊海子平》〈论日为主〉亦要求「大要看日加临于甚度，或身旺？或身弱？」，
 * 即先立强弱，再论格局。两书都不给数值。
 *
 * 因此本模块给出的是「程序评分」，不是古籍原定结论：
 * - 所有分值、权重集中在本文件顶部的 WEIGHTS，可整体替换；
 * - 每个加减分项都带 reason、来源与所据柱位，报告必须原样列出；
 * - 评分只用于排序与提示，最终强弱另有 status 与 confidence，
 *   评分接近时返回 balanced_region 而不是硬分强弱。
 * 任何把这里的分值当成「古籍规定」的用法都是误用。
 */

const WEIGHTS = Object.freeze({
  // 天干：透出者按本气计满。
  stemVisible: 1.0,
  // 地支藏干：本气、中气、余气三级。
  branchMain: 1.0,
  branchMiddle: 0.5,
  branchResidual: 0.25,
  // 月支为提纲，其藏干加权最高。依据《渊海子平》〈论月令〉「月为提纲」、
  // 《神峰通考》〈叙〉「月令为用神，岁时为辅佐」。
  monthMultiplier: 2.0,
  // 日支为日主坐下，为根气所聚。
  dayBranchMultiplier: 1.5,
  // 得令：月支本气与日主同类或生我。
  commandBonus: 1.2,
  // 得地：日支通根。
  seatBonus: 0.8,
  // 得势：天干同类或生我者众。
  forcePerPeer: 0.4,
});

const SOURCES = Object.freeze({
  weakStrong: {
    book: '滴天髓', chapter: '通神论〈衰旺〉任铁樵注',
    url: 'https://changxianyi.com/guji/ditian/',
    text: '得时俱为旺论，失令便作衰看，虽是至理，亦死法也。',
  },
  dayMaster: {
    book: '渊海子平', chapter: '〈论日为主〉',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    text: '大要看日加临于甚度，或身旺？或身弱？又看地支有何格局。',
  },
  monthOrder: {
    book: '神峰通考', chapter: '〈叙〉',
    url: 'https://www.qj.hk/jingdian/book/920/13395.html',
    text: '月令为用神，岁时为辅佐。',
  },
  yangRen: {
    book: '渊海子平', chapter: '〈论阳刃〉',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    text: '以禄前一位是也；如甲禄在寅，卯为阳刃。',
  },
  abandon: {
    book: '渊海子平', chapter: '〈弃命从杀论〉',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    text: '弃命从财，须要会财。弃命从杀，须要会杀。从财忌杀；从杀喜财；命逢根气，命殞无猜。',
  },
  weakCharts: {
    book: '渊海子平', chapter: '〈身弱论〉',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    text: '阳木无根，生于丑月；水多转贵，金多则折。',
  },
});

const PILLAR_LABELS = Object.freeze({ year: '年柱', month: '月柱', day: '日柱', hour: '时柱' });

/** 藏干在支中的位置系数。 */
const LEVEL_WEIGHT = Object.freeze({ 本气: 'branchMain', 中气: 'branchMiddle', 余气: 'branchResidual' });

function positionMultiplier(key) {
  if (key === 'month') return WEIGHTS.monthMultiplier;
  if (key === 'day') return WEIGHTS.dayBranchMultiplier;
  return 1;
}

/**
 * 五行力量分布。
 * 天干按本气满值，地支按藏干分级，月支与日支另有加权。
 * 返回的是「相对分值」，不是百分比，因此同时给出 total 以便换算。
 */
export function elementScores(pillars, hiddenTable) {
  const scores = Object.fromEntries(ELEMENTS.map(element => [element, 0]));
  const contributions = [];

  for (const [key, label] of Object.entries(PILLAR_LABELS)) {
    const pillar = pillars[key];
    if (!pillar) continue;
    const stemElement = STEM_ELEMENT[pillar.stem];
    if (!stemElement) continue;
    const stemValue = WEIGHTS.stemVisible * positionMultiplier(key) * 0.5;
    scores[stemElement] += stemValue;
    contributions.push({
      where: label + '干', character: pillar.stem, element: stemElement,
      level: '天干', value: stemValue, basis: '透干',
    });

    const hidden = hiddenTable[pillar.branch];
    if (!hidden) continue;
    for (const item of hidden) {
      const value = WEIGHTS[LEVEL_WEIGHT[item.level]] * positionMultiplier(key);
      const element = STEM_ELEMENT[item.stem];
      scores[element] += value;
      contributions.push({
        where: label + '支', character: item.stem, element,
        level: item.level, value,
        basis: label + '支藏' + item.level + (positionMultiplier(key) > 1 ? '（提纲／坐下加权）' : ''),
      });
    }
  }

  const total = ELEMENTS.reduce((sum, element) => sum + scores[element], 0);
  return { scores, total, contributions };
}

/** 四柱藏干表的本地构造：只用已确认的通行藏干，司事口径另在格局模块对照。 */
function hiddenMap(branchHidden) {
  const map = {};
  for (const branch of BRANCHES) map[branch] = branchHidden(branch);
  return map;
}

/**
 * 得令：月支与日主的关系。
 * 《子平真诠》〈论用神〉以月令为取用起点，故此处的「令」先取月支本气，
 * 再并列月支整体五行，避免只凭一个藏干下结论。
 */
export function seasonCommand(dayStem, monthBranch, branchHidden) {
  const dayElement = STEM_ELEMENT[dayStem];
  const mainStem = branchHidden(monthBranch)[0].stem;
  const mainElement = STEM_ELEMENT[mainStem];
  const relation = elementRelation(dayElement, mainElement);
  const supported = relation === 'same' || relation === 'generatedBy';
  const lu = isLuMonth(dayStem, monthBranch);
  const ren = isYangRenMonth(dayStem, monthBranch);
  return {
    monthBranch,
    monthMainStem: mainStem,
    monthMainElement: mainElement,
    relation,
    supported,
    isLuMonth: lu,
    isYangRenMonth: ren,
    label: supported ? '得令' : '失令',
    note: lu ? '月支即日干禄位，属建禄。' : ren ? '月支即日干阳刃位。' : null,
    source: SOURCES.monthOrder,
  };
}

/**
 * 得地：日支是否通根，以及四支中通根处的分布。
 * 通根 = 地支藏干中有与日干同类者。
 */
export function rootSupport(dayStem, pillars, branchHidden) {
  const dayElement = STEM_ELEMENT[dayStem];
  const roots = [];
  for (const [key, label] of Object.entries(PILLAR_LABELS)) {
    const pillar = pillars[key];
    if (!pillar) continue;
    const hidden = branchHidden(pillar.branch);
    const matched = hidden.filter(item => STEM_ELEMENT[item.stem] === dayElement);
    if (!matched.length) continue;
    roots.push({
      where: label + '支', branch: pillar.branch,
      stems: matched.map(item => ({ stem: item.stem, level: item.level })),
      strongest: matched[0].level,
      // 与日干同阴阳的根为「本气之根」，异阴阳为「余气之根」。
      samePolarity: matched.some(item => isYangStem(item.stem) === isYangStem(dayStem)),
    });
  }
  const seat = roots.find(root => root.where === '日柱支');
  return {
    roots,
    hasRoot: roots.length > 0,
    rootCount: roots.length,
    seatRooted: Boolean(seat),
    label: roots.length === 0 ? '无根' : seat ? '坐下有根' : '通根他柱',
    detail: roots.length === 0
      ? '四支藏干均无与日干同类者。'
      : roots.map(root => `${root.where}${root.branch}藏${root.stems.map(item => item.stem + '（' + item.level + '）').join('、')}`).join('；'),
    source: SOURCES.dayMaster,
  };
}

/**
 * 得势：天干中同类（比劫）与生我（印）之数，对照克泄耗之数。
 * 只统计天干透出，不含地支；地支之助已在 elementScores 中体现。
 */
export function stemForce(dayStem, pillars) {
  const groups = { peer: [], resource: [], output: [], wealth: [], officer: [] };
  for (const [key, label] of Object.entries(PILLAR_LABELS)) {
    const pillar = pillars[key];
    if (!pillar || key === 'day') continue;
    const group = tenGodGroup(tenGod(dayStem, pillar.stem));
    if (group) groups[group].push({ where: label + '干', stem: pillar.stem, tenGod: tenGod(dayStem, pillar.stem) });
  }
  const support = groups.peer.length + groups.resource.length;
  const drain = groups.output.length + groups.wealth.length + groups.officer.length;
  return {
    groups,
    supportCount: support,
    drainCount: drain,
    net: support - drain,
    label: support > drain ? '得势' : support < drain ? '失势' : '势均',
  };
}

/** 十神在四柱的分布，供旺衰与后续专题共用。 */
export function tenGodPlacement(dayStem, pillars, branchHidden) {
  const stems = [];
  const branches = [];
  for (const [key, label] of Object.entries(PILLAR_LABELS)) {
    const pillar = pillars[key];
    if (!pillar) continue;
    if (key !== 'day') {
      stems.push({ where: label + '干', stem: pillar.stem, tenGod: tenGod(dayStem, pillar.stem), group: tenGodGroup(tenGod(dayStem, pillar.stem)) });
    }
    for (const item of branchHidden(pillar.branch)) {
      const name = tenGod(dayStem, item.stem);
      branches.push({
        where: label + '支', branch: pillar.branch, stem: item.stem, level: item.level,
        tenGod: name, group: tenGodGroup(name),
      });
    }
  }
  const byGroup = {};
  for (const item of [...stems, ...branches]) {
    byGroup[item.group] ??= [];
    byGroup[item.group].push(item);
  }
  return { stems, branches, byGroup };
}

/** 生我之五行。木生火，故火之生我为木。 */
export const resourceElement = dayElement => ELEMENTS.find(element => elementRelation(element, dayElement) === 'generates') ?? null;

/**
 * 特殊格局：专旺、从格、化格。
 * 《渊海子平》〈弃命从杀论〉给出条件：从财须会财，从杀须会杀，且「命逢根气，命殞无猜」，
 * 即日主有根则不能从。此处按「有无根气 + 主导五行是否成局」给出候选与依据，
 * 不作最终判定，因为从格成立还需岁运与全局印证。
 */
export function specialStructure(dayStem, pillars, scores, root) {
  const dayElement = STEM_ELEMENT[dayStem];
  const total = ELEMENTS.reduce((sum, element) => sum + scores[element], 0);
  const share = element => total ? scores[element] / total : 0;
  const candidates = [];

  const sameShare = share(dayElement);
  const resource = resourceElement(dayElement);
  const generatedShare = resource ? share(resource) : 0;
  const own = sameShare + generatedShare;

  if (!root.hasRoot && own < 0.25) {
    const dominant = ELEMENTS.filter(element => element !== dayElement)
      .sort((left, right) => scores[right] - scores[left])[0];
    const dominantShare = share(dominant);
    if (dominantShare >= 0.45) {
      const relation = elementRelation(dayElement, dominant);
      candidates.push({
        type: relation === 'overcomes' ? '弃命从财候选' : relation === 'controlledBy' ? '弃命从杀候选' : '从儿格候选',
        dominantElement: dominant,
        dominantShare: Number(dominantShare.toFixed(3)),
        ownShare: Number(own.toFixed(3)),
        reason: `日主${dayStem}无根，${dominant}占全局${(dominantShare * 100).toFixed(1)}%。`,
        condition: '原书另要求「会财」「会杀」，即地支须成局或会方；此项须再核。',
        source: SOURCES.abandon,
        status: 'candidate',
      });
    }
  }

  if (own >= 0.72 && root.rootCount >= 3) {
    candidates.push({
      type: '专旺候选',
      dominantElement: dayElement,
      ownShare: Number(own.toFixed(3)),
      reason: `日主${dayStem}之同类与生我合计占${(own * 100).toFixed(1)}%，且通根${root.rootCount}处。`,
      condition: '专旺须无官杀破局、且成方成局；此处仅按力量与根气提示。',
      source: SOURCES.weakCharts,
      status: 'candidate',
    });
  }

  return {
    dayElement,
    ownShare: Number(own.toFixed(3)),
    candidates,
    note: candidates.length ? '以上为候选，须按原书条件逐项复核后才能采用。' : '未触发从格或专旺的力量条件。',
  };
}

/**
 * 综合旺衰判定。
 * 返回 status ∈ {strong, weak, balanced_region, undetermined}，
 * 并保留 score、各分项、以及为何如此判定的文字说明。
 */
export function judgeStrength(pillars, { branchHidden, dayStem } = {}) {
  const stem = dayStem ?? pillars?.day?.stem;
  if (!stem || !STEM_ELEMENT[stem]) {
    return {
      status: 'undetermined',
      reason: '日干缺失或非法，无法判定旺衰。',
      missing: 'day_stem',
    };
  }
  if (typeof branchHidden !== 'function') {
    return {
      status: 'undetermined',
      reason: '未提供藏干表，旺衰判定拒绝在缺表情况下给结论。',
      missing: 'hidden_table',
    };
  }
  // 月支是提纲：缺月柱时「得令」无从判断，而得分的第一权重项正是得令，
  // 若继续算下去只能把缺失当成失令，等于凭空造出一个结论，故直接拒绝。
  if (!pillars?.month?.branch || !BRANCHES.includes(pillars.month.branch)) {
    return {
      status: 'undetermined',
      reason: '月柱地支缺失或非法，得令一项无从判断，旺衰不作结论。',
      missing: 'month_branch',
    };
  }
  const missingBranches = ['year', 'day', 'hour'].filter(key => pillars?.[key] && !BRANCHES.includes(pillars[key].branch));
  if (missingBranches.length) {
    return {
      status: 'undetermined',
      reason: `柱位地支非法：${missingBranches.map(key => PILLAR_LABELS[key]).join('、')}。`,
      missing: 'invalid_branch',
      invalidPillars: missingBranches,
    };
  }

  const scores = elementScores(pillars, hiddenMap(branchHidden));
  const command = seasonCommand(stem, pillars.month.branch, branchHidden);
  const root = rootSupport(stem, pillars, branchHidden);
  const force = stemForce(stem, pillars);
  const placement = tenGodPlacement(stem, pillars, branchHidden);

  const dayElement = STEM_ELEMENT[stem];
  const generatingElement = resourceElement(dayElement);
  const supportElements = [dayElement, generatingElement].filter(Boolean);
  const support = supportElements.reduce((sum, element) => sum + scores.scores[element], 0);
  const drain = scores.total - support;
  const ratio = scores.total ? support / scores.total : 0;

  const items = [];
  if (command.supported) {
    items.push({ item: '得令', delta: WEIGHTS.commandBonus, reason: `月令${command.monthBranch}本气${command.monthMainStem}为${command.monthMainElement}，与日主${dayElement}${command.relation === 'same' ? '同类' : '相生'}。`, source: SOURCES.monthOrder });
  } else {
    items.push({ item: '失令', delta: -WEIGHTS.commandBonus, reason: `月令${command.monthBranch}本气${command.monthMainStem}为${command.monthMainElement}，非日主${dayElement}之同类或生我。`, source: SOURCES.monthOrder });
  }
  if (root.seatRooted) {
    items.push({ item: '坐下有根', delta: WEIGHTS.seatBonus, reason: root.detail, source: SOURCES.dayMaster });
  } else if (root.hasRoot) {
    items.push({ item: '通根他柱', delta: WEIGHTS.seatBonus / 2, reason: root.detail, source: SOURCES.dayMaster });
  } else {
    items.push({ item: '无根', delta: -WEIGHTS.seatBonus, reason: root.detail, source: SOURCES.dayMaster });
  }
  items.push({
    item: force.label,
    delta: force.net * WEIGHTS.forcePerPeer,
    reason: `天干比劫印绶${force.supportCount}位，食伤财官${force.drainCount}位。`,
    source: SOURCES.weakStrong,
  });
  if (command.isLuMonth) items.push({ item: '建禄', delta: 0.3, reason: '月支为日干禄位，原文另作建禄格处理，强弱上不加判死。', source: SOURCES.monthOrder });
  if (command.isYangRenMonth) items.push({ item: '月刃', delta: 0.4, reason: '月支为日干阳刃位，属帮身之力。', source: SOURCES.yangRen });

  const special = specialStructure(stem, pillars, scores.scores, root);
  const delta = items.reduce((sum, item) => sum + item.delta, 0);
  const balance = ratio - 0.5;
  const score = Number((balance * 4 + delta).toFixed(3));

  let status;
  let label;
  if (special.candidates.some(candidate => candidate.type.includes('从'))) {
    status = 'undetermined';
    label = '从格候选，强弱须先定是否从';
  } else if (special.candidates.some(candidate => candidate.type.includes('专旺'))) {
    status = 'strong';
    label = '专旺候选，按旺论';
  } else if (Math.abs(score) < 0.6) {
    status = 'balanced_region';
    label = '强弱在临界带';
  } else if (score > 0) {
    status = 'strong';
    label = '偏强';
  } else {
    status = 'weak';
    label = '偏弱';
  }

  const grades = [
    { key: 'strong', text: '身强' }, { key: 'weak', text: '身弱' },
  ];
  const grade = status === 'strong' ? '身强' : status === 'weak' ? '身弱' : null;

  return {
    status,
    label,
    grade,
    score,
    supportRatio: Number(ratio.toFixed(3)),
    supportScore: Number(support.toFixed(3)),
    drainScore: Number(drain.toFixed(3)),
    elements: scores,
    command,
    root,
    force,
    placement,
    items,
    special,
    confidence: Math.abs(score) > 1.5 ? 'clear' : Math.abs(score) > 0.6 ? 'leaning' : 'borderline',
    ruleVersion: 'strength-score-v1',
    weights: WEIGHTS,
    limitation: '本判定的分值为程序设定，非古籍原定；古籍只给次序与条件。评分接近临界时不得据此强断身强身弱。',
    sources: [SOURCES.weakStrong, SOURCES.dayMaster, SOURCES.monthOrder],
    unusedGrades: grades,
  };
}

export { WEIGHTS as STRENGTH_WEIGHTS, SOURCES as STRENGTH_SOURCES };
