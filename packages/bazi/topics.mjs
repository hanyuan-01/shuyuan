// 专题模块：事业、财运、婚姻、子女、父母、学业、人际。
//
// 设计原则（对应项目要求第 6 条「专题模块」）：
//   1. 每个专题只从五个已算好的层面取材：原局（宫位+十神）、旺衰、格局成败、
//      八法用神、岁运触及。不新增任何独立评分。
//   2. 每条判断都是「条件 → 结论」形式，条件来自本盘实际事实，结论必须带原文。
//   3. 条件不满足时返回 status='insufficient' 并写明缺什么，不填补、不猜测。
//   4. 同一专题内若两家取法冲突（如子息），两家并列，不合并。
import { tenGod, STEM_ELEMENT, BRANCH_ELEMENT, hiddenStems } from './stem-branch.mjs';

const KEYS = ['year', 'month', 'day', 'hour'];
const LABEL = { year: '年', month: '月', day: '日', hour: '时' };

export const TOPIC_SOURCES = Object.freeze({
  career: {
    book: '渊海子平', chapter: '正官论',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      // 引文照录原文标点：原文此句以「；」收，不改作「。」。
      noble: '正官乃贵气之物，大忌刑冲破害；',
      monthFirst: '大抵要行官旺乡，月令是也。月令者，提纲也。看命先看提纲，方看其餘。',
      bodyStrong: '又曰，于月令得之是也，喜身旺、印綬。',
      tooMany: '正官或多，反不为福。何以言之？盖人之命，宜得中和之气，太过与不及同；',
      mixed: '既用提纲作正官，年时支干位，或有一偏官便杂矣！',
    },
  },
  careerKill: {
    book: '渊海子平', chapter: '论七杀',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      definition: '身旺有气为偏官，身弱无制为七杀。',
      control: '七杀却宜制伏，亦不要制之太过；盖物极则反为祸矣！',
      noControl: '四柱中元有制伏，喜行七杀运；元无制伏，七杀出为祸。',
      blade: '如行身旺乡，更有阳刃，贵不可言；但忌财旺，财能生杀故也。',
      monthHeavy: '月见之重，时见之轻。',
    },
  },
  careerZip: {
    book: '子平真诠', chapter: '论正官',
    url: 'https://changxianyi.com/guji/ziping/wz-20260914/chapter-032/',
    quotes: {
      bothWealthSeal: '以财印并透者论之，两不相碍，其贵也大。',
      sealOrWealth: '若财印不以两用，则单用印不若单用财，以印能护官，亦能泄官，而财生官也。',
    },
  },
  wealth: {
    book: '渊海子平', chapter: '论正财',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      timely: '故财要得时，不要财多。',
      canBear: '若财多则自家日本有力，可以胜任，当化作官。',
      likes: '正财者，喜身旺、印綬，忌官星、忌倒食、忌身弱、比肩劫财。',
      bothLikeSeal: '大抵财不论偏正，皆喜印綬，必能发福。',
      noOfficialBest: '凡用财，不见官星为妙。',
    },
  },
  wealthPian: {
    book: '渊海子平', chapter: '论偏财',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      publicWealth: '偏财者，乃众人之财也，只恐兄弟姊妹有夺之，则福不全；若有官星，祸患百出。',
      notAfraidHidden: '偏财好出、亦不惧藏，惟怕有以分夺，反空亡耳；有一于此，官将不成、财将不住。',
      compareStrength: '财多，须看财与我之日干强弱相等，行官乡便可发禄。',
      weakBody: '若财盛而身弱，运至官乡，是既被财之盗气，复被官之剋身；非惟不发禄，亦防祸患。',
    },
  },
  wealthZip: {
    book: '子平真诠', chapter: '论财',
    url: 'https://changxianyi.com/guji/ziping/wz-20260914/chapter-034/',
    quotes: {
      rootDeep: '财喜根深，不宜太露，然透一位以清用，格所最喜，不为之露。',
      // 原文此处有叠句「盖露不忌，盖露以防劫」，照录不删。
      exposedOk: '然而财旺生官，露亦不忌，盖露不忌，盖露以防劫，生官则劫退，譬如府库钱粮，有官守护，即使露白，谁敢劫之？',
      goodPatterns: '财格之贵局不一，有财旺生官者，身强而不透伤官，不混七煞，贵格也。',
    },
  },
  marriage: {
    book: '渊海子平', chapter: '论妻妾',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      star: '正财为正妻，偏财妾也。',
      harmed: '又见乙木局，亥卯未伤妻。甲寅剋妻也，更主妻不正。',
      weak: '财衰败墓绝，主妻有疾不贤，否则年高再嫁。',
      steal: '比肩分夺、财临沐浴桃花，主妻妾私通。',
      help: '日下月下坐财官，主妻多内助，更得妻财。',
      wifeStronger: '财多身弱，妻反胜夫。',
    },
  },
  // 女命另有一路：〈论妇人总诀〉以官为夫、七杀为偏夫。
  // 男命引〈论妻妾〉，女命不可套用，否则出处与主张对不上。
  marriageFemale: {
    book: '渊海子平', chapter: '论妇人总诀',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      star: '取官为夫，为福星；财旺生官，则夫纳福。',
      extra: '庚申是偏夫；如庚申辛酉重见，乃伤夫再嫁。',
      hurt: '甲日见辛酉是正夫，丁午字伤正夫。',
      mixed: '若财太多，官杀太旺，乃明暗夫集多，淫而且滥。',
    },
  },
  marriageZip: {
    book: '子平真诠', chapter: '论妻子',
    url: 'https://changxianyi.com/guji/ziping/wz-20260914/chapter-025/',
    quotes: {
      seatGood: '以妻论之，坐下财官，妻当贤贵；然亦有坐财官而妻不利，逢伤刃而妻反吉者，何也？此盖月令用神，配成喜忌。',
      notRigid: '其理不可执一。',
      starGood: '妻透而成局，若官格透财、印多逢财、食伤透财为用之类，即坐下无用，亦主内助。',
      starBad: '妻透而破格，若印轻财露、食神伤官、透煞逢财之类，即坐下有用，亦防刑克。',
      clash: '又有妻透成格，或妻宫有用而坐下刑冲，未免得美妻而难偕老。',
      mixed: '又若妻星两透，偏正杂出，何一夫而多妻？亦防刑克之道也。',
      lookHourBranchFirst: '所以八字到手，要看子息，先看时支。',
      refuteMaleFemaleByGod: '虽书有官为女煞为男之说，然终不可以甲用庚男而用阳局，乙用辛男而阴局。盖木为日主，不问甲乙，总以庚为男辛为女，其理为然，拘于官煞，其能验乎？',
    },
  },
  study: {
    book: '渊海子平', chapter: '子平百章论科甲歌',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      woodSpring: '木生春令逢伤食，甲宿文场义理深。',
      wealthSealBalanced: '财印两轻官杀足，甲第连科一举成；',
      killHeavy: '杀重身轻休道弱，如逢印綬作魁星；',
      fireBright: '火明木秀从魁印，金白水清甲第新。',
    },
  },
  studySeal: {
    book: '渊海子平', chapter: '论印綬',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      definition: '甲乙日得亥子月生，丙丁日得寅卯月生，戊己日得巳午月生，庚辛日得辰戌丑未月生，壬癸日得申酉月生者是也。',
      withOfficial: '有官无印，即非真官；有印无官，反成其福。',
      fearWealth: '印綬畏财，主人括囊。故四柱中及运行官贵，反成其福，盖官鬼能生我；只畏其财，而财能反伤我。',
      noDeathLuck: '最怕行印綬死绝之运；或运临死绝，复有物以窃之，即入黄泉，无可疑也。',
    },
  },
  people: {
    book: '渊海子平', chapter: '论兄弟姊妹',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      star: '比肩者，兄弟也。且如，甲见甲为兄，乙为弟妹；寅卯亦然。',
      harmed: '见庚则剋兄，见辛则伤弟。',
      fight: '甲木旺相，兄姊争财；甲乙寅卯既多，则兄弟姊妹夺财不和，争斗是非。',
    },
  },
  peopleJie: {
    book: '渊海子平', chapter: '论劫财',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      difference: '五阳见五阴为败财，主剋妻害子。五阴见五阳为劫财，主破耗、防小人，不剋妻。',
    },
  },
});

const quote = (group, key) => ({ book: TOPIC_SOURCES[group].book, chapter: TOPIC_SOURCES[group].chapter, url: TOPIC_SOURCES[group].url, quote: TOPIC_SOURCES[group].quotes[key] });

/** 收集本盘某十神出现的所有位置（透干优先，其次藏干）。 */
function occurrences(pillars, dayStem, gods) {
  const out = [];
  for (const key of KEYS) {
    const pillar = pillars[key];
    if (!pillar?.stem) continue;
    if (key !== 'day' && gods.includes(tenGod(dayStem, pillar.stem))) {
      out.push({ where: `${LABEL[key]}干`, stem: pillar.stem, exposed: true, level: null, position: `${LABEL[key]}柱` });
    }
    for (const item of hiddenStems(pillar.branch) ?? []) {
      if (gods.includes(tenGod(dayStem, item.stem))) {
        out.push({ where: `${LABEL[key]}支`, stem: item.stem, exposed: false, level: item.level, position: `${LABEL[key]}柱` });
      }
    }
  }
  return out;
}

const summaryOf = list => list.map(item => `${item.where}${item.stem}${item.exposed ? '（透）' : '（' + item.level + '）'}`).join('、');

/**
 * 岁运一层：把该专题所主之星，与已算定的大运流年触及点对照。
 *
 * 设计理由：专题若只据原局立论，则「大运流年」对专题毫无作用，
 * 而《渊海子平》〈论月令〉「月令有用神，得父母力」、〈论大运〉「干旺宜行衰运，干弱宜旺运」
 * 都是以岁运为断的。故此处不另立吉凶，只做两件可核的事：
 *   1. 列出该专题主星在大运、流年干支上再现（值）或受生助（助）的年份；
 *   2. 列出原局所缺而岁运补足者（缺而逢补），标为「待参」。
 * 不做「某年必发/必败」式判断——原文未立此条。
 *
 * @param ctx.luck analyzeLuck 的结果（可为 null）
 * @param ctx.useGods 八法用神结果（用于标出所触之神是否即本专题主星）
 */
function luckTouchFor(ctx, gods) {
  const luck = ctx.luck;
  if (!luck?.luck?.length && !luck?.years?.length) {
    return {
      status: 'unavailable',
      reason: '未提供大运或流年，岁运一层无从对照。',
      rows: [],
    };
  }
  const rows = [];
  for (const cycle of luck.luck) {
    if (!cycle?.tenGod) continue;
    if (!gods.includes(cycle.tenGod)) continue;
    rows.push({
      scope: '大运',
      pillar: cycle.pillar,
      tenGod: cycle.tenGod,
      years: cycle.startYear && cycle.endYear ? `${cycle.startYear}–${cycle.endYear}` : null,
      // 值：大运干支即本专题主星。触及与否另列，不混为一谈。
      relation: '值',
      touch: cycle.touch?.status === 'ok' ? cycle.touch.summary : null,
    });
  }
  for (const year of luck.years ?? []) {
    if (!year?.tenGod || !gods.includes(year.tenGod)) continue;
    rows.push({
      scope: '流年',
      pillar: year.pillar,
      tenGod: year.tenGod,
      years: String(year.year),
      relation: '值',
      touch: year.touch?.status === 'ok' ? year.touch.summary : null,
    });
  }
  return {
    status: rows.length ? 'ok' : 'no_meeting',
    reason: rows.length ? null : `已算大运流年中，未见${gods.join('、')}临于运年干支。`,
    rows,
    note: '岁运再现本专题主星，只说明该层与主题相关，不等于该期吉凶；'
      + '须结合该运该年所触之条件是成是败、所触之神是喜是忌再论。',
  };
}

/**
 * 事业：以官杀为主星，兼看格局成败与身之强弱。
 * 依据《渊海子平》〈正官论〉〈论七杀〉与《子平真诠》〈论正官〉。
 */
function topicCareer(pillars, ctx) {
  const dayStem = pillars.day.stem;
  const official = occurrences(pillars, dayStem, ['正官']);
  const kill = occurrences(pillars, dayStem, ['七杀']);
  const findings = [];
  const strong = ctx.strength?.status === 'strong' || ctx.strength?.label === '偏强' || ctx.strength?.label === '极强';
  const weak = ctx.strength?.status === 'weak' || ctx.strength?.label === '偏弱' || ctx.strength?.label === '极弱';

  if (official.length === 0 && kill.length === 0) {
    findings.push({
      id: 'career-no-guan-sha',
      text: '四柱不见正官七杀，官杀一路无从取论。',
      kind: '缺',
      source: null,
    });
  }
  if (official.length > 0) {
    findings.push({
      id: 'career-guan-present',
      text: `正官见于${summaryOf(official)}。正官为贵气之物，然大忌刑冲破害。`,
      kind: '事实',
      source: quote('career', 'noble'),
    });
    if (strong) {
      findings.push({
        id: 'career-guan-strong',
        text: '日主偏强而见官，身能任官，为正官得用之基本条件。',
        kind: '条件成立',
        source: quote('career', 'bodyStrong'),
      });
    }
    if (weak) {
      findings.push({
        id: 'career-guan-weak',
        text: '日主偏弱而见官，须印綬化官生身，或比劫帮身，否则官反为累。',
        kind: '条件待验',
        source: quote('career', 'bodyStrong'),
      });
    }
  }
  if (kill.length > 0) {
    const controlled = ctx.facts?.tenGods?.has('食神') || ctx.facts?.tenGods?.has('伤官') || ctx.facts?.tenGods?.has('正印') || ctx.facts?.tenGods?.has('偏印');
    findings.push({
      id: 'career-kill-present',
      text: `七杀见于${summaryOf(kill)}。${controlled ? '盘中有食伤或印，具备制化之条件。' : '盘中未见食伤制杀，亦未见印化杀，杀无制化。'}`,
      kind: controlled ? '条件成立' : '条件不成立',
      source: quote('careerKill', controlled ? 'control' : 'noControl'),
    });
    if (strong) {
      findings.push({
        id: 'career-kill-strong',
        text: '身旺有气，七杀可作偏官论，主威权。',
        kind: '条件成立',
        source: quote('careerKill', 'definition'),
      });
    }
    if (kill.some(item => item.position === '月柱') && kill.some(item => item.position === '时柱')) {
      findings.push({
        id: 'career-kill-month-vs-hour',
        text: '杀在月又在时，按原文「月见之重，时见之轻」，轻重不等。',
        kind: '事实',
        source: quote('careerKill', 'monthHeavy'),
      });
    }
  }
  if (official.length > 0 && kill.length > 0) {
    findings.push({
      id: 'career-mixed',
      text: '正官与七杀并见，为官杀混杂，须看有无制伏取清。',
      kind: '事实',
      source: quote('career', 'mixed'),
    });
  }
  // 格局层面：成格则事业有凭，败格则须看救应。
  if (ctx.quality?.status === 'cheng' || ctx.quality?.status === 'cheng_dai_ji') {
    findings.push({
      id: 'career-pattern-cheng',
      text: `本盘格局判定为「${ctx.quality.label}」，格局有凭，事业论有根。`,
      kind: '条件成立',
      source: ctx.quality.source ?? null,
    });
  } else if (ctx.quality?.status === 'bai' || ctx.quality?.status === 'bai_you_jiu') {
    findings.push({
      id: 'career-pattern-bai',
      text: `本盘格局判定为「${ctx.quality.label}」，格局受损，事业之论须先论救应是否得力。`,
      kind: '条件待验',
      source: ctx.quality.source ?? null,
    });
  }

  return {
    id: 'career',
    name: '事业',
    status: findings.some(item => item.kind === '条件成立') ? 'ok' : 'insufficient',
    mainStars: ['正官', '七杀'],
    mappingSources: { 正官: quote('career', 'noble'), 七杀: quote('careerKill', 'definition') },
    luck: luckTouchFor(ctx, ['正官', '七杀']),
    basis: { official, kill, strength: ctx.strength?.label ?? null, pattern: ctx.pattern?.name ?? null, quality: ctx.quality?.label ?? null },
    findings,
    limits: [
      '本专题只论官杀一路，未及「财官相生」「食神制杀」等格的完整推演。',
      '「权轻权重」「位置妥贴」须人读，程序只列事实。',
    ],
  };
}

/** 财运：以财星为主，兼看身之能否任财、比劫是否夺财。 */
function topicWealth(pillars, ctx) {
  const dayStem = pillars.day.stem;
  const zhengCai = occurrences(pillars, dayStem, ['正财']);
  const pianCai = occurrences(pillars, dayStem, ['偏财']);
  const biJie = occurrences(pillars, dayStem, ['比肩', '劫财']);
  const findings = [];
  const strong = ctx.strength?.status === 'strong' || ctx.strength?.label === '偏强' || ctx.strength?.label === '极强';
  const weak = ctx.strength?.status === 'weak' || ctx.strength?.label === '偏弱' || ctx.strength?.label === '极弱';

  if (zhengCai.length === 0 && pianCai.length === 0) {
    findings.push({ id: 'wealth-none', text: '四柱不见财星（正财偏财），财一路无从取论。', kind: '缺', source: null });
  }
  if (zhengCai.length > 0) {
    findings.push({
      id: 'wealth-zheng-present',
      text: `正财见于${summaryOf(zhengCai)}。`,
      kind: '事实',
      source: quote('wealth', 'timely'),
    });
  }
  if (pianCai.length > 0) {
    findings.push({
      id: 'wealth-pian-present',
      text: `偏财见于${summaryOf(pianCai)}。偏财为众人之财，最忌兄弟姊妹分夺。`,
      kind: '事实',
      source: quote('wealthPian', 'publicWealth'),
    });
  }
  if ((zhengCai.length || pianCai.length) && strong) {
    findings.push({
      id: 'wealth-can-bear',
      text: '财星有见而日主偏强，身能任财，财可为我用。',
      kind: '条件成立',
      source: quote('wealth', 'canBear'),
    });
  }
  if ((zhengCai.length || pianCai.length) && weak) {
    findings.push({
      id: 'wealth-cannot-bear',
      text: '财星有见而日主偏弱，财盛身弱，财反盗气；原文更言「运至官乡，是既被财之盗气，复被官之剋身」。',
      kind: '条件成立',
      source: quote('wealthPian', 'weakBody'),
    });
  }
  if (biJie.length > 0 && (zhengCai.length || pianCai.length)) {
    findings.push({
      id: 'wealth-robbed',
      text: `比肩劫财见于${summaryOf(biJie)}，与财星并见，为比劫夺财之象，须看官杀能否制之。`,
      kind: '事实',
      source: quote('wealthPian', 'publicWealth'),
    });
  }
  // 「官星」在《渊海子平》常兼官杀而言（〈论偏财〉「运至官乡，是既被财之盗气，复被官之剋身」），
  // 故正官七杀一并核，但在文字里标明所见者究竟是官是杀，不混称。
  const guanStar = occurrences(pillars, dayStem, ['正官']);
  const shaStar = occurrences(pillars, dayStem, ['七杀']);
  if (zhengCai.length > 0 && (guanStar.length > 0 || shaStar.length > 0)) {
    const which = [
      guanStar.length ? `正官（${summaryOf(guanStar)}）` : null,
      shaStar.length ? `七杀（${summaryOf(shaStar)}）` : null,
    ].filter(Boolean).join('、');
    findings.push({
      id: 'wealth-with-guan',
      text: `正财与官杀并见，所见者为${which}。原文一云「凡用财，不见官星为妙」，一云「财旺生官，露亦不忌」——两说并存，须依格局定夺；若所见为七杀而非正官，则属「财生杀」一路，当另参〈论偏财〉「财盛而身弱，运至官乡」之戒。`,
      kind: '分歧',
      source: quote('wealth', 'noOfficialBest'),
      also: quote('wealthZip', 'exposedOk'),
    });
  }
  if (zhengCai.length > 0 && pianCai.length > 0) {
    findings.push({
      id: 'wealth-mixed',
      text: '正财偏财并见。原文「大抵财不论偏正，皆喜印綬」，偏正并见本身不构成吉凶，须看格局所取。',
      kind: '事实',
      source: quote('wealth', 'bothLikeSeal'),
    });
  }
  return {
    id: 'wealth',
    name: '财运',
    status: (zhengCai.length || pianCai.length) ? 'ok' : 'insufficient',
    mainStars: ['正财', '偏财'],
    mappingSources: { 正财: quote('wealth', 'timely'), 偏财: quote('wealthPian', 'publicWealth') },
    luck: luckTouchFor(ctx, ['正财', '偏财']),
    basis: { zhengCai, pianCai, biJie, strength: ctx.strength?.label ?? null },
    findings,
    limits: [
      '只论财星与身之能否任财，未及「财格」诸贵局的完整推演（财旺生官、财用食生、财格佩印）。',
      '财之多少、聚散须结合岁运细论；本版只在 luck 字段列出财星临运临年者，不据此判聚散。',
    ],
  };
}

/** 婚姻：宫位（日支）与星（财/官）双看，两书取法并列。 */
function topicMarriage(pillars, ctx) {
  const dayStem = pillars.day.stem;
  const male = ctx.sex !== 'female';
  const stars = male ? occurrences(pillars, dayStem, ['正财']) : occurrences(pillars, dayStem, ['正官']);
  const extra = male ? occurrences(pillars, dayStem, ['偏财']) : occurrences(pillars, dayStem, ['七杀']);
  const findings = [];
  const dayBranch = pillars.day.branch;

  findings.push({
    id: 'marriage-seat',
    text: `日支为${male ? '妻' : '夫'}宫，本盘日支为${dayBranch}（${BRANCH_ELEMENT[dayBranch]}）。`,
    kind: '事实',
    // 〈论妻子〉通篇以「妻宫」立论。男命直引；女命只是宫位同理，
    // 原句说的是妻，不能拿来当女命夫宫的出处，故留空并注明。
    source: male ? quote('marriageZip', 'seatGood') : null,
  });
  // 日支本气十神：坐下何神，是《子平真诠》论妻的第一步。
  const seatHidden = hiddenStems(dayBranch) ?? [];
  const seatMain = seatHidden[0];
  if (seatMain) {
    findings.push({
      id: 'marriage-seat-god',
      text: `日支${dayBranch}本气${seatMain.stem}，对日主${dayStem}为${tenGod(dayStem, seatMain.stem)}。`,
      kind: '事实',
      source: male ? quote('marriageZip', 'seatGood') : null,
    });
  }
  if (male && seatMain) {
    const seatGod = tenGod(dayStem, seatMain.stem);
    const family = ctx.pattern?.basePattern?.name ?? ctx.pattern?.name ?? '';
    const route = [
      { family: /(?:正印|偏印)格/u, god: ['正财', '偏财'], id: 'seal_wealth',
        sourceText: '妻宫坐财，吉也，而印格逢之，反为不美' },
      { family: /伤官格/u, god: ['正官'], id: 'hurt_official',
        sourceText: '妻坐官，吉也，而伤官逢之，岂能顺意' },
      { family: /(?:正财|偏财)格/u, god: ['伤官'], id: 'wealth_hurt',
        sourceText: '妻坐伤官，凶也，而财格逢之，可以生财' },
      { family: /七杀格/u, god: ['伤官'], id: 'kill_hurt',
        sourceText: '煞格逢之，可以制煞' },
    ].find(item => item.family.test(family) && item.god.includes(seatGod));
    if (route) findings.push({
      id: 'marriage-seat-pattern-interface', sourceRuleId: 'ZQ25-P01',
      text: `月令本格${family}，日支${dayBranch}本气${seatMain.stem}为${seatGod}；对应原文「${route.sourceText}」。这是宫位与格局的解释路径，仍须核格神、相神及作用链。`,
      kind: '事实', route: route.id,
      source: { ...quote('marriageZip', 'seatGood'), ruleId: 'ZQ25-P01',
        locator: '本地电子本 chapter-025.txt 第02段', textLayer: '电子录文候选' },
      patternStatus: ctx.quality?.formation?.status ?? ctx.quality?.status ?? 'undetermined',
      effectStatus: 'undetermined', outcomeStatus: 'undetermined',
    });
  }
  if (stars.length === 0) {
    findings.push({
      id: 'marriage-no-star',
      text: `${male ? '妻星（正财）' : '夫星（正官）'}四柱不见，星一路无从取论，只余宫位可看。`,
      kind: '缺',
      source: null,
    });
  } else {
    findings.push({
      id: 'marriage-star',
      text: `${male ? '妻星' : '夫星'}见于${summaryOf(stars)}。`,
      kind: '事实',
      // 男命取妻星，出《子平真诠》〈论妻子〉；女命取夫星，须引《渊海子平》〈论妇人总诀〉。
      source: male ? quote('marriageZip', 'starGood') : quote('marriageFemale', 'star'),
    });
  }
  // 《子平真诠》原文说的是「妻星两透」——指天干透出两位，不是藏干计数，故只数透干。
  const exposedStars = stars.filter(item => item.exposed);
  if (male && exposedStars.length) {
    const wealthRules = ['cheng-guan-cai-yin', 'cheng-cai-sheng-guan', 'cheng-cai-shi-sheng',
      'cheng-cai-yin-tie', 'cheng-yin-duo-cai', 'bai-yin-qing-cai', 'bai-shi-sheng-cai-lu-sha'];
    const qualityEntries = [
      ...Object.values(ctx.quality?.hits ?? {}).flat().map(item => ({ ...item, evidenceStatus: 'hit' })),
      ...(ctx.quality?.pendingCandidates ?? []).map(item => ({ ...item, evidenceStatus: 'candidate' })),
    ].filter(item => wealthRules.includes(item.id));
    const formationStatus = ctx.quality?.formation?.status ?? ctx.quality?.status ?? 'undetermined';
    findings.push({
      id: 'marriage-wealth-pattern-interface',
      sourceRuleId: qualityEntries.some(item => item.kind === '败') ? 'ZQ25-P03' : 'ZQ25-P02',
      text: `财星透于${summaryOf(exposedStars)}。格局规则${qualityEntries.length
        ? `关联${qualityEntries.map(item => `${item.id}（${item.evidenceStatus === 'hit' ? '命中' : '候选'}）`).join('、')}`
        : '未提供可核实的财星成败作用链'}；当前格局状态为${formationStatus}。妻星透出不能单独证明成格、破格或婚姻结局。`,
      kind: '事实',
      source: { ...quote('marriageZip', qualityEntries.some(item => item.kind === '败') ? 'starBad' : 'starGood'),
        ruleId: qualityEntries.some(item => item.kind === '败') ? 'ZQ25-P03' : 'ZQ25-P02' },
      exposedWealth: exposedStars,
      patternRuleEvidence: qualityEntries.map(item => ({ id: item.id, kind: item.kind,
        status: item.evidenceStatus, source: item.source ?? null })),
      patternStatus: formationStatus,
      outcomeStatus: 'undetermined',
    });
  }
  if (exposedStars.length > 1) {
    findings.push({
      id: 'marriage-star-multiple',
      text: `${male ? '妻' : '夫'}星两透（${exposedStars.map(item => item.where + item.stem).join('、')}），原文「妻星两透，偏正杂出」，主防刑克。`,
      kind: '条件成立',
      source: quote('marriageZip', 'mixed'),
    });
  } else if (stars.length > 1) {
    findings.push({
      id: 'marriage-star-several',
      text: `${male ? '妻' : '夫'}星见于${stars.length}处，其中仅${exposedStars.length}处透干；原文所论「两透」指透干，故未构成该条。`,
      kind: '事实',
      source: quote('marriageZip', 'mixed'),
    });
  }
  if (extra.length > 0) {
    findings.push({
      id: 'marriage-extra-star',
      text: `${male ? '偏财（妾）' : '七杀（偏夫）'}亦见于${summaryOf(extra)}，偏正并见。`,
      kind: '事实',
      source: male ? quote('marriage', 'star') : quote('marriageFemale', 'extra'),
    });
  }
  // 妻宫/夫宫受冲：直接引「坐下刑冲」句。
  // 注意 listNatalRelations 给出的是 columns: '年柱 × 日柱' 形式，不是 positions 数组。
  const relations = ctx.relations ?? [];
  const seatClash = relations.filter(item => typeof item.columns === 'string'
    && item.columns.includes('日柱')
    && ['六冲', '相刑', '相破', '六害'].includes(item.type));
  if (seatClash.length > 0) {
    const patternStatus = ctx.quality?.formation?.status ?? 'undetermined';
    findings.push({
      id: 'marriage-seat-clash',
      text: `日支与${seatClash.map(item => item.characters).join('、')}构成${seatClash.map(item => item.type).join('、')}，${male ? '妻' : '夫'}宫受冲。`
        + (male ? '原文另论「妻宫有用而坐下刑冲」，婚姻结局仍需专门证据。' : '女命夫宫同理只记宫位关系，婚姻结局待核。')
        + ` 格局成败状态为${patternStatus}，日支刑冲不自动改写格局结论。`,
      kind: '事实',
      sourceRuleId: 'ZQ25-P04',
      source: male ? { ...quote('marriageZip', 'clash'), ruleId: 'ZQ25-P04' } : null,
      patternEffect: 'none_without_targeted_rule',
      patternStatus,
      outcomeStatus: 'undetermined',
    });
  }
  const weak = ctx.strength?.status === 'weak' || ctx.strength?.label === '偏弱';
  // 「财多身弱，妻反胜夫」是男命条文；女命无此句，不套用。
  if (male && weak && stars.length > 0) {
    findings.push({
      id: 'marriage-wife-stronger',
      text: '日主偏弱而财星有见，原文「财多身弱，妻反胜夫」。',
      kind: '条件成立',
      source: quote('marriage', 'wifeStronger'),
    });
  }
  findings.push({
    id: 'marriage-not-rigid',
    text: '以上只是条件对应。原文自戒「其理不可执一」——妻宫坐财官而妻不利、坐伤刃而妻反吉，皆因月令用神配成喜忌而异。',
    kind: '提醒',
    source: quote('marriageZip', 'notRigid'),
  });

  return {
    id: 'marriage',
    name: '婚姻',
    status: 'ok',
    mainStars: male ? ['正财', '偏财'] : ['正官', '七杀'],
    mappingSources: male
      ? { 正财: quote('marriage', 'star'), 偏财: quote('marriage', 'star') }
      : { 正官: quote('marriageFemale', 'star') },
    luck: luckTouchFor(ctx, male ? ['正财', '偏财'] : ['正官', '七杀']),
    basis: { seat: dayBranch, seatGod: seatMain ? tenGod(dayStem, seatMain.stem) : null, stars, extra, seatClash },
    findings,
    limits: [
      '只列宫位与星的事实对应，不给「婚期」「几次婚姻」之类推断。',
      '《渊海子平》另有「比肩分夺、财临沐浴桃花，主妻妾私通」等条，涉及神煞与桃花，本版未接入。',
    ],
  };
}

/** 子女：两派取法并列，不取其一。 */
function topicChildren(pillars, ctx) {
  const dayStem = pillars.day.stem;
  const findings = [];
  const hour = pillars.hour;
  const hourHidden = hour?.branch ? hiddenStems(hour.branch) ?? [] : [];

  findings.push({
    id: 'child-hour-first',
    text: `原文「要看子息，先看时支」。本盘时支为${hour?.branch ?? '缺'}。`,
    kind: '事实',
    source: quote('marriageZip', 'lookHourBranchFirst'),
  });
  if (hourHidden.length > 0) {
    findings.push({
      id: 'child-hour-hidden',
      text: `时支${hour.branch}藏${hourHidden.map(item => item.stem + '(' + item.level + '·' + tenGod(dayStem, item.stem) + ')').join('、')}。`,
      kind: '事实',
      source: quote('marriageZip', 'lookHourBranchFirst'),
    });
  }
  if (hour?.stem) {
    const hourGod = tenGod(dayStem, hour.stem);
    const family = ctx.pattern?.basePattern?.name ?? ctx.pattern?.name ?? '';
    const route = [
      { family: /(?:正财|偏财)格/u, gods: ['食神'], label: '财格时干透食' },
      { family: /正官格/u, gods: ['正财', '偏财'], label: '官格时干透财' },
    ].find(item => item.family.test(family) && item.gods.includes(hourGod));
    if (route) findings.push({
      id: 'child-hour-pattern-interface', sourceRuleId: 'ZQ25-P05',
      text: `时干${hour.stem}为${hourGod}，月令本格${family}，符合原文「${route.label}」的例式。时支${hour.branch}的生旺状态、格局实际喜忌和子星是否破局须分别判断，不能据此断子息结果。`,
      kind: '事实',
      source: { book: '子平真诠', chapter: '论妻子',
        url: TOPIC_SOURCES.marriageZip.url,
        quote: '如财格而时干透食，官格而时干透财之类，皆谓时干有用',
        locator: '本地电子本 chapter-025.txt 第06段', textLayer: '电子录文候选', ruleId: 'ZQ25-P05' },
      patternStatus: ctx.quality?.formation?.status ?? ctx.quality?.status ?? 'undetermined',
      childStarEffect: 'undetermined', outcomeStatus: 'undetermined',
    });
  }
  // 两派分别给出子/女主星，并注明取值来源，不合并。
  const yuanhaiMale = occurrences(pillars, dayStem, ['七杀']);
  const yuanhaiFemale = occurrences(pillars, dayStem, ['正官']);
  findings.push({
    id: 'child-school-yuanhai',
    text: `【渊海子平派】以七杀为男、正官为女：男星见于${yuanhaiMale.length ? summaryOf(yuanhaiMale) : '无'}；女星见于${yuanhaiFemale.length ? summaryOf(yuanhaiFemale) : '无'}。`,
    kind: '门派',
    // 本派依据须引本派原句。原先把沈氏「反驳」的话当成渊海派的出处，
    // 等于让被反驳的一方用自己的反驳者作证，出处与主张对不上，已改正。
    source: { book: '渊海子平', chapter: '六亲总篇', url: TOPIC_SOURCES.study.url, quote: '七杀是男；正官是女。' },
    also: { book: '渊海子平', chapter: '论子息', url: TOPIC_SOURCES.study.url, quote: '七杀者子也。如甲见庚申是子，辛酉是女。' },
  });
  const element = STEM_ELEMENT[dayStem];
  const map = { 木: ['庚', '辛'], 火: ['壬', '癸'], 土: ['甲', '乙'], 金: ['丙', '丁'], 水: ['戊', '己'] };
  const [m, f] = map[element];
  const zipMale = occurrences(pillars, dayStem, [tenGod(dayStem, m)]);
  findings.push({
    id: 'child-school-ziping',
    text: `【子平真诠派】不问日主阴阳，${element}日以${m}为男、${f}为女：男星（${m}）见于${zipMale.length ? summaryOf(zipMale) : '无'}。`,
    kind: '门派',
    source: quote('marriageZip', 'refuteMaleFemaleByGod'),
  });
  findings.push({
    id: 'child-divergence',
    text: '两派取法直接抵触，本专题并列而不调和。调用方须声明所据门派，不得混用。',
    kind: '分歧',
    source: quote('marriageZip', 'refuteMaleFemaleByGod'),
  });
  return {
    id: 'children',
    name: '子女',
    status: 'divergent',
    mainStars: ['七杀', '正官'],
    luck: luckTouchFor(ctx, ['七杀', '正官']),
    basis: { hourBranch: hour?.branch ?? null, hourHidden, schools: ['渊海子平·官煞分男女', '子平真诠·阳干为男阴干为女'] },
    findings,
    limits: [
      '《渊海子平》「长生四子中旬半」等子女数目歌，本版未实现数目推算。',
      '两派冲突未解决，属项目已记录的待确认理论分歧。',
    ],
  };
}

/** 父母：年柱/月柱宫位 + 偏财正印星，两书并看。 */
function topicParents(pillars, ctx) {
  const dayStem = pillars.day.stem;
  const father = occurrences(pillars, dayStem, ['偏财']);
  const mother = occurrences(pillars, dayStem, ['正印']);
  const findings = [];

  findings.push({
    id: 'parent-palace',
    text: `年为祖上、月为父母（《渊海子平》）；《子平真诠》则以年统祖父、月统父母。两说在年柱范围上略有出入。`,
    kind: '事实',
    source: { book: '子平真诠', chapter: '论宫分用神配六亲', url: 'https://changxianyi.com/guji/ziping/wz-20260914/chapter-024/', quote: '其由宫分配之者，则年月日时，自上而下，祖父妻子，亦自上而下。' },
  });
  findings.push({
    id: 'parent-father-star',
    text: father.length
      ? `父星（偏财）见于${summaryOf(father)}。原文「偏财是父，乃印綬之官星也」。`
      : '四柱不见偏财，父星无从取论，只余年柱宫位可看。',
    kind: father.length ? '事实' : '缺',
    source: { book: '渊海子平', chapter: '论父', url: 'https://zh.wikisource.org/wiki/淵海子平', quote: '偏财是父，乃印綬之官星也。' },
  });
  findings.push({
    id: 'parent-mother-star',
    text: mother.length
      ? `母星（正印）见于${summaryOf(mother)}。原文「正印者，乃生我之身也」。`
      : '四柱不见正印，母星无从取论；偏印虽可代，然原文分列「偏印偏母及祖父」，不可径代。',
    kind: mother.length ? '事实' : '缺',
    source: { book: '渊海子平', chapter: '论母', url: 'https://zh.wikisource.org/wiki/淵海子平', quote: '正印者，乃生我之身也。' },
  });
  // 剋父剋母的条件：《渊海子平》以比劫剋父、财剋母。
  const biJie = occurrences(pillars, dayStem, ['比肩', '劫财']);
  if (father.length > 0 && biJie.length > 0) {
    findings.push({
      id: 'parent-father-harmed',
      text: `比肩劫财见于${summaryOf(biJie)}，与父星并见。原文「见比劫阳刃，剋妻妾及父也」。`,
      kind: '条件成立',
      source: { book: '渊海子平', chapter: '六亲总篇', url: 'https://zh.wikisource.org/wiki/淵海子平', quote: '印綬见财，剋母及祖母也；见比劫阳刃，剋妻妾及父也。' },
    });
  }
  const cai = occurrences(pillars, dayStem, ['正财', '偏财']);
  if (mother.length > 0 && cai.length > 0) {
    findings.push({
      id: 'parent-mother-harmed',
      text: `财星见于${summaryOf(cai)}，与母星并见。原文「印綬见财，剋母及祖母也」。`,
      kind: '条件成立',
      source: { book: '渊海子平', chapter: '六亲总篇', url: 'https://zh.wikisource.org/wiki/淵海子平', quote: '印綬见财，剋母及祖母也；见比劫阳刃，剋妻妾及父也。' },
    });
  }
  return {
    id: 'parents',
    name: '父母',
    status: (father.length || mother.length) ? 'ok' : 'insufficient',
    mainStars: ['偏财', '正印'],
    luck: luckTouchFor(ctx, ['偏财', '正印']),
    basis: { father, mother, biJie, cai },
    findings,
    limits: [
      '「剋父」「剋母」原文所列条件不止比劫与财，本版只实现此两条。',
      '未及「父星临生旺贵人则贵」等富贵层判断。',
    ],
  };
}

/** 学业：以印星为主，兼看科甲歌所举条件。 */
function topicStudy(pillars, ctx) {
  const dayStem = pillars.day.stem;
  const seal = occurrences(pillars, dayStem, ['正印', '偏印']);
  const findings = [];

  if (seal.length === 0) {
    findings.push({ id: 'study-no-seal', text: '四柱不见印星，学业一路缺主星。', kind: '缺', source: null });
  } else {
    findings.push({
      id: 'study-seal-present',
      text: `印星见于${summaryOf(seal)}。印为生我之神，主学问所受。`,
      kind: '事实',
      source: quote('studySeal', 'withOfficial'),
    });
  }
  const guan = occurrences(pillars, dayStem, ['正官', '七杀']);
  if (seal.length > 0 && guan.length > 0) {
    findings.push({
      id: 'study-seal-guan',
      text: '印与官杀并见。原文「有官无印，即非真官；有印无官，反成其福」——官印相生为学业之助。',
      kind: '条件成立',
      source: quote('studySeal', 'withOfficial'),
    });
  }
  const cai = occurrences(pillars, dayStem, ['正财', '偏财']);
  if (seal.length > 0 && cai.length > 0) {
    findings.push({
      id: 'study-seal-wealth',
      text: `印与财并见（财在${summaryOf(cai)}）。原文「印綬畏财……财能反伤我」，财旺则伤印，学业之阻。`,
      kind: '条件成立',
      source: quote('studySeal', 'fearWealth'),
    });
  }
  // 科甲歌所举具体条件，逐条核。
  const monthBranch = pillars.month.branch;
  const season = { 寅: '春', 卯: '春', 辰: '春', 巳: '夏', 午: '夏', 未: '夏', 申: '秋', 酉: '秋', 戌: '秋', 亥: '冬', 子: '冬', 丑: '冬' }[monthBranch];
  const shiShang = occurrences(pillars, dayStem, ['食神', '伤官']);
  if (STEM_ELEMENT[dayStem] === '木' && season === '春' && shiShang.length > 0) {
    findings.push({
      id: 'study-kemu-wood-spring',
      text: '木日生于春令而见食伤，正合科甲歌「木生春令逢伤食，甲宿文场义理深」。',
      kind: '条件成立',
      source: quote('study', 'woodSpring'),
    });
  }
  if (guan.length > 0 && ctx.strength?.status === 'weak' && seal.length > 0) {
    findings.push({
      id: 'study-kemu-kill-heavy',
      text: '官杀重而身轻，得印綬，正合「杀重身轻休道弱，如逢印綬作魁星」。',
      kind: '条件成立',
      source: quote('study', 'killHeavy'),
    });
  }
  const lightBoth = seal.length <= 1 && cai.length <= 1 && guan.length >= 2;
  if (lightBoth) {
    findings.push({
      id: 'study-kemu-balanced',
      text: '财印俱轻而官杀足，正合「财印两轻官杀足，甲第连科一举成」。',
      kind: '条件成立',
      source: quote('study', 'wealthSealBalanced'),
    });
  }
  return {
    id: 'study',
    name: '学业',
    status: seal.length ? 'ok' : 'insufficient',
    mainStars: ['正印', '偏印'],
    luck: luckTouchFor(ctx, ['正印', '偏印']),
    basis: { seal, guan, cai, shiShang, season },
    findings,
    limits: [
      '科甲歌所举条件共十条，本版只实现三条可明确判定的。',
      '未接入「学堂」「词馆」等神煞（神煞在本项目定位为辅助，非重点）。',
    ],
  };
}

/** 人际：以比劫为主，区分败财与劫财。 */
function topicPeople(pillars, ctx) {
  const dayStem = pillars.day.stem;
  const bi = occurrences(pillars, dayStem, ['比肩']);
  const jie = occurrences(pillars, dayStem, ['劫财']);
  const findings = [];

  findings.push({
    id: 'people-count',
    text: `比肩见于${bi.length ? summaryOf(bi) : '无'}；劫财见于${jie.length ? summaryOf(jie) : '无'}。`,
    kind: '事实',
    source: quote('people', 'star'),
  });
  if (bi.length + jie.length >= 3) {
    findings.push({
      id: 'people-too-many',
      text: '比劫众多。原文「甲乙寅卯既多，则兄弟姊妹夺财不和，争斗是非」。',
      kind: '条件成立',
      source: quote('people', 'fight'),
    });
  }
  if (jie.length > 0) {
    findings.push({
      id: 'people-jie-distinction',
      text: '劫财与败财须分：原文「五阳见五阴为败财，主剋妻害子。五阴见五阳为劫财，主破耗、防小人，不剋妻」。本盘日主为'
        + `${dayStem}（${['甲', '丙', '戊', '庚', '壬'].includes(dayStem) ? '阳' : '阴'}干）。`,
      kind: '事实',
      source: quote('peopleJie', 'difference'),
    });
  }
  return {
    id: 'people',
    name: '人际关系',
    status: (bi.length + jie.length) ? 'ok' : 'insufficient',
    mainStars: ['比肩', '劫财'],
    mappingSources: { 比肩: quote('people', 'star'), 劫财: quote('peopleJie', 'difference') },
    luck: luckTouchFor(ctx, ['比肩', '劫财']),
    basis: { bi, jie },
    findings,
    limits: ['只论比劫一路，未及「官杀多者难为兄弟」等条。'],
  };
}

/**
 * 专题完成度四层，逐条分开计数。
 *
 * 依据（项目口径，非古籍）：关系展示不等于吉凶预测。十神与宫位只说「谁在哪一柱」，
 * 是事实层；「条件成立」才是有原文条件的判断；「岁运触及」只说该期再现本专题主星，
 * 不判该期吉凶；「暂未实现」须显式登记，否则读者会把「没写」当作「无事」。
 */
function levelsOf(topic) {
  const count = kind => (topic.findings ?? []).filter(item => item.kind === kind).length;
  const luckRows = topic.luck?.rows ?? [];
  return {
    // 已实现的命理判断：有原文条件、条件成立者。这是唯一可以称作「判断」的一层。
    judged: count('条件成立'),
    // 仅有的事实陈列：宫位、十神、藏干等，不含吉凶。
    facts: count('事实'),
    // 条件存在但本盘不足以判定，或原文未给判据。
    pending: count('条件待验') + count('条件不成立'),
    // 缺失：原文该路在盘中无对应之物（如夫星不见）。
    missing: count('缺'),
    // 门派并列与分歧，不折中。
    schools: count('门派') + count('分歧'),
    // 岁运一层：只列主星临于运年者，不判吉凶。
    luck: {
      status: topic.luck?.status ?? 'unavailable',
      rows: luckRows.length,
      touched: luckRows.filter(row => row.touch).length,
    },
    // 暂未实现：本专题 limits 中明写未做者，逐条保留原话。
    unimplemented: topic.limits ?? [],
  };
}

/**
 * 专题状态须由「有没有判断」定，不能由「有没有星」定。
 *
 * 依据（项目口径，非古籍）：原实现里婚姻、财运、人际关系只要盘中有星就标 ok，
 * 而它们的 findings 全是「事实」层，一条「条件成立」也没有——把关系展示当成了判断。
 * 故此处按 levels 重定：有判断才 ok，只有事实标 facts_only，两派相左标 divergent。
 */
function statusOf(topic, levels) {
  if (topic.status === 'divergent') return 'divergent';
  if (levels.judged > 0) return 'ok';
  if (levels.facts > 0 || levels.missing > 0) return 'facts_only';
  return 'insufficient';
}

/**
 * 专题总入口。
 * @param pillars 四柱
 * @param context {sex, strength, pattern, quality, facts, relations}
 */
export function analyzeTopics(pillars, context = {}) {
  if (!pillars?.day?.stem) return { status: 'invalid_input', reason: '缺日柱。' };
  const ctx = { sex: context.sex ?? 'male', ...context };
  const topics = [
    topicCareer(pillars, ctx),
    topicWealth(pillars, ctx),
    topicMarriage(pillars, ctx),
    topicChildren(pillars, ctx),
    topicParents(pillars, ctx),
    topicStudy(pillars, ctx),
    topicPeople(pillars, ctx),
  ].map(topic => {
    const levels = levelsOf(topic);
    return { ...topic, levels, status: statusOf(topic, levels) };
  });
  return {
    status: 'ok',
    order: topics.map(item => item.name),
    topics,
    summary: topics.map(item => `${item.name}:${item.status}`).join('；'),
    note: '每个专题只从原局宫位十神、旺衰、格局成败、八法用神、岁运五层取材，'
      + '每条判断均为「条件→结论」并附原文。条件不足即标 insufficient，不填补。'
      + 'levels 一栏把「已实现的判断」「仅有的事实」「岁运触及」「暂未实现」分开计数：'
      + '事实与岁运触及都不构成吉凶结论。',
    luckLayer: ctx.luck?.luck?.length || ctx.luck?.years?.length
      ? `岁运一层已接入：逐专题在 luck.rows 列出该专题主星临于大运流年者，共 ${topics.reduce((sum, item) => sum + (item.luck?.rows?.length ?? 0), 0)} 条。`
      : '岁运一层未接入：本次未提供大运或流年，故各专题 luck.status 为 unavailable。',
  };
}
