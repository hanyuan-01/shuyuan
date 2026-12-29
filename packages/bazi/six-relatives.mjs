// 六亲：宫位法与用神（星）法并列，不合并、不互相校正。
//
// 依据（原文均已归档，可逐句回查）：
//   《子平真诠》〈论宫分用神配六亲〉：「人有六亲，配之八字，亦存于命。其由宫分配之者，
//     则年月日时，自上而下，祖父妻子，亦自上而下。以地相配，适得其宜，不易之位也。
//     其由用神配之者，则正印也母，身所自出，取其生我也。若偏财受我克制，何反为父？
//     偏财者，母之正夫也，正印为母，则偏财为父矣。正财为妻，受我克制，夫为妻纲，
//     妻则从夫。若官煞则克制乎我，何以反为子女也？官煞者，财所生也，财为妻妾，
//     则官煞为子女矣。至于比肩为兄弟，又理之显然者。」
//   《渊海子平》〈六亲总篇〉：「用日干为主：正印正母；偏印偏母及祖父也；偏财是父，
//     乃母之夫星也，亦为偏妻；正财为妻；偏财为妾，为父是也；比肩为兄弟姐妹也；
//     七杀是男；正官是女；食神是男孙；伤官是女孙及祖母也。」「年为祖上，月为父母
//     伯叔兄弟门户，日为妻妾己身。」
//
// 两书在「子息」上的取法**互相抵触**，本模块照实并列，不擅自统一：
//   《渊海子平》〈六亲总篇〉：七杀是男，正官是女。
//   《子平真诠》〈论妻子〉：「虽书有官为女煞为男之说，然终不可以甲用庚男而用阳局，
//     乙用辛男而阴局。盖木为日主，不问甲乙，总以庚为男辛为女，其理为然，拘于官煞，
//     其能验乎？」——沈氏明确反对以官煞分男女，主张以「阳干为男、阴干为女」，
//     且不问日主阴阳。
import { STEM_ELEMENT, tenGod, hiddenStems, DEFAULT_HIDDEN_RULE } from './stem-branch.mjs';

const KEYS = ['year', 'month', 'day', 'hour'];
const LABEL = { year: '年', month: '月', day: '日', hour: '时' };

export const SIX_RELATIVE_SOURCES = Object.freeze({
  zipingPalace: {
    book: '子平真诠', chapter: '论宫分用神配六亲',
    url: 'https://changxianyi.com/guji/ziping/wz-20260914/chapter-024/',
    quotes: {
      palace: '其由宫分配之者，则年月日时，自上而下，祖父妻子，亦自上而下。以地相配，适得其宜，不易之位也。',
      star: '其由用神配之者，则正印也母，身所自出，取其生我也。',
      fatherLogic: '偏财者，母之正夫也，正印为母，则偏财为父矣。',
      wifeLogic: '正财为妻，受我克制，夫为妻纲，妻则从夫。',
      childLogic: '官煞者，财所生也，财为妻妾，则官煞为子女矣。',
      siblingLogic: '至于比肩为兄弟，又理之显然者。',
      howToJudge: '其间有无得力，或吉或凶，则以四柱所存或年月或日时财官伤刃，系是何物，然后以六亲配之用神。局中作何喜忌，参而配之，可以了然矣。',
    },
  },
  zipingWife: {
    book: '子平真诠', chapter: '论妻子',
    url: 'https://changxianyi.com/guji/ziping/wz-20260914/chapter-025/',
    quotes: {
      nearIsClearer: '大凡命中吉凶，于人愈近，其验益灵。富贵贫贱，本身之事，无论矣，至于六亲，妻以配身，子为后嗣，亦是切身之事。',
      wifeStar: '既看妻宫，又看妻星。妻星者，干头之财也。',
      wifeExposedGood: '妻透而成局，若官格透财、印多逢财、食伤透财为用之类，即坐下无用，亦主内助。',
      wifeExposedBad: '妻透而破格，若印轻财露、食神伤官、透煞逢财之类，即坐下有用，亦防刑克。',
      wifeClash: '又有妻透成格，或妻宫有用而坐下刑冲，未免得美妻而难偕老。',
      wifeMixed: '又若妻星两透，偏正杂出，何一夫而多妻？亦防刑克之道也。',
      childSameLogic: '至于子息，其看宫分与星所透喜忌，理与论妻略同。',
      childSong: '长生四子中旬半，沐浴一双保吉祥，冠带临官三子位，旺中五子自成行，衰中二子病中一，死中至老没儿郞，除非养取他之子，入墓之时命夭亡，受气为绝一个子，胎中头产养姑娘，养中三子只留一，男子宫中子细详',
      // 沈氏反对以官煞分男女，此句是分歧的核心证据。
      refuteMaleFemaleByGod: '虽书有官为女煞为男之说，然终不可以甲用庚男而用阳局，乙用辛男而阴局。盖木为日主，不问甲乙，总以庚为男辛为女，其理为然，拘于官煞，其能验乎？',
      lookHourBranchFirst: '所以八字到手，要看子息，先看时支。如甲乙生日，其时果系庚金何宫？或生旺，或死绝，其多寡已有定数，然后以时干子星配之。',
      hourExposedUseful: '如财格而时干透食，官格而时干透财之类，皆谓时干有用，即使时逢死绝，亦主子贵，但不甚繁耳。',
    },
  },
  yuanhai: {
    book: '渊海子平', chapter: '六亲总篇',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      list: '用日干为主：正印正母；偏印偏母及祖父也；偏财是父，乃母之夫星也，亦为偏妻；正财为妻；偏财为妾，为父是也；比肩为兄弟姐妹也；七杀是男；正官是女；食神是男孙；伤官是女孙及祖母也。',
      femaleDifferent: '妇人命取六亲，与男命不同：取官星为夫星；七杀是偏夫；食神是男；伤官是女。',
      classicSaying: '经云：『男取剋干为嗣，女取干生为子息及奴婢也。』',
      palace: '年为祖上，月为父母伯叔兄弟门户，日为妻妾己身。',
      harmedHow: '印綬见财，剋母及祖母也；见比劫阳刃，剋妻妾及父也；官杀多者，难为兄弟；伤官食神多，难为子息；梟印伤孙，剋祖母也。',
      oneToOne: '如甲子之日，甲子之时：庚死于子，死中至老没儿郎；入墓之时难保双；受气绝中一个子；胎中头女有姑娘；养中三子只留二；长生之位，旬中半合，主七个儿子也；沐浴一双保吉康；冠带临官三子位；旺中五子自成行；衰中二子；病中一；自己数至亥病中一。依此推之。',
      countByKill: '八字有一杀一子，二杀二子，无杀无子。',
    },
  },
  yuanhaiFather: {
    book: '渊海子平', chapter: '论父',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      star: '偏财是父，乃印綬之官星也。',
      harmed: '如甲日以戊为父，再见甲寅字、或木局全、或临死绝冲刑之地，主剋父也；不然，主离异不睦、或疾病残伤。',
      saved: '若得庚字申字救，庶无大害。',
      noble: '如戊临生旺、贵人、天月德地，亦主有贵；更得丙丁生助，享父之福无穷。',
    },
  },
  yuanhaiMother: {
    book: '渊海子平', chapter: '论母',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      star: '正印者，乃生我之身也。',
      harmed: '如甲日以癸为母，遇己丑未主剋母；见多，主母嫁二夫。',
      longLife: '如印长生，主母慈淑寿长、益和子母。',
    },
  },
  yuanhaiSibling: {
    book: '渊海子平', chapter: '论兄弟姊妹',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      star: '比肩者，兄弟也。且如，甲见甲为兄，乙为弟妹；寅卯亦然。',
      harmed: '见庚则剋兄，见辛则伤弟。',
      fightWealth: '甲木旺相，兄姊争财；甲乙寅卯既多，则兄弟姊妹夺财不和，争斗是非。',
    },
  },
  yuanhaiWife: {
    book: '渊海子平', chapter: '论妻妾',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      star: '正财为正妻，偏财妾也。',
      harmed: '又见乙木局，亥卯未伤妻。甲寅剋妻也，更主妻不正。',
      weak: '财衰败墓绝，主妻有疾不贤，否则年高再嫁。',
      steal: '比肩分夺、财临沐浴桃花，主妻妾私通。',
      helpHusband: '日下月下坐财官，主妻多内助，更得妻财。',
      concubineStrong: '偏财得位，妾胜于妻。',
      wifeStronger: '财多身弱，妻反胜夫。',
    },
  },
  yuanhaiChild: {
    book: '渊海子平', chapter: '论子息',
    url: 'https://zh.wikisource.org/wiki/淵海子平',
    quotes: {
      star: '七杀者子也。如甲见庚申是子，辛酉是女。',
      harmed: '若见丙火午寅、或杀临阳刃杀宫，主剋子；不然疾病不肖。',
      good: '遇戊己土得令，则子得力和顺。',
      noble: '若杀临长生月德天德，所临之地，贵人、禄马、食神、财乡，言有强父贵子；要稟中和。',
      maleFemale: '阳日阳时男重见；阳日阴时，先男后女；阴日阴时女重见；阴日阳时，先女后男。',
      female: '女命取伤官是子，食神是女；若见印綬梟神，难得子也。',
      shangGuanJianGuan: '伤官见官，子孙凶顽。',
      hourShangGuanKong: '时上伤官及空亡，难为子息。',
    },
  },
});

/**
 * 宫位法：只按《子平真诠》「年月日时，自上而下，祖父妻子」与
 * 《渊海子平》「年为祖上，月为父母伯叔兄弟门户，日为妻妾己身」两说并列。
 * 两说在「月」上不完全一致（子平真诠作父母，渊海作父母伯叔兄弟门户），照实分列。
 */
export function palaceAssignment() {
  return {
    status: 'ok',
    method: '宫位法',
    rows: [
      { palace: '年柱', ziping: '祖、父', yuanhai: '祖上', agree: false,
        note: '《子平真诠》以年统「祖父」，《渊海子平》只言「祖上」。' },
      { palace: '月柱', ziping: '父母', yuanhai: '父母伯叔兄弟门户', agree: false,
        note: '《渊海子平》月柱兼管伯叔兄弟门户，范围较宽。' },
      { palace: '日柱', ziping: '妻', yuanhai: '妻妾己身', agree: true,
        note: '两书一致；日支为妻宫，日干为己身。' },
      { palace: '时柱', ziping: '子', yuanhai: '子息', agree: true,
        note: '两书一致；《子平真诠》〈论妻子〉另言「要看子息，先看时支」。' },
    ],
    sources: [SIX_RELATIVE_SOURCES.zipingPalace, SIX_RELATIVE_SOURCES.yuanhai],
    note: '宫位法只定「哪一柱管哪一亲」，不涉吉凶。吉凶须与用神法合看。',
  };
}

/**
 * 用神（星）法：以日干为准，按十神定六亲。
 * 男命、女命分别列，因《渊海子平》明言「妇人命取六亲，与男命不同」。
 */
export function starAssignment(sex = 'male') {
  const male = sex !== 'female';
  const rows = [
    { relative: '母', stars: ['正印'], note: '《子平真诠》「正印也母，身所自出，取其生我也」；《渊海子平》「正印正母」。两书一致。' },
    { relative: '父', stars: ['偏财'], note: '《子平真诠》「偏财者，母之正夫也，正印为母，则偏财为父矣」；《渊海子平》「偏财是父，乃母之夫星也」。两书一致，且都给了理由。' },
    { relative: '庶母·祖父', stars: ['偏印'], note: '《渊海子平》「偏印偏母及祖父也」；《子平真诠》未及。此条只有一家之说。' },
    { relative: '兄弟姊妹', stars: ['比肩', '劫财'], note: '《子平真诠》「比肩为兄弟，又理之显然者」；《渊海子平》「比肩为兄弟姐妹也」，并细分「甲见甲为兄，乙为弟妹」。' },
    { relative: '妻', stars: male ? ['正财'] : [], note: male
      ? '《子平真诠》「正财为妻，受我克制，夫为妻纲，妻则从夫」；《渊海子平》「正财为妻」。两书一致。'
      : '女命以官星为夫，不以财为妻，见下行。' },
    { relative: '妾', stars: male ? ['偏财'] : [], note: '《渊海子平》「偏财为妾，为父是也」——同一神兼父与妾，原文如此，不作调和。' },
    { relative: '夫', stars: male ? [] : ['正官'], note: male
      ? '男命无此条。'
      : '《渊海子平》〈六亲总篇〉「妇人命取六亲，与男命不同：取官星为夫星；七杀是偏夫」。' },
    { relative: '偏夫', stars: male ? [] : ['七杀'], note: male ? '男命无此条。' : '同上，出《渊海子平》〈六亲总篇〉。' },
  ];
  return {
    status: 'ok',
    method: '用神（星）法',
    sex: male ? 'male' : 'female',
    rows,
    sources: [SIX_RELATIVE_SOURCES.zipingPalace, SIX_RELATIVE_SOURCES.yuanhai],
    note: '星法以十神定六亲，与宫位法并行；两法不一致时并陈，不互相校正。',
  };
}

/**
 * 子息取法的**门派分歧**，必须分别调用，不得合成。
 * 两家在此直接抵触，是本项目已发现的最明确的一处理论对立。
 */
export function childStarSchools() {
  return {
    status: 'divergent',
    topic: '子息以何神为男、何神为女',
    schools: [
      {
        id: 'yuanhai-guan-sha',
        school: '渊海子平 · 官煞分男女',
        male: '七杀', female: '正官',
        quote: SIX_RELATIVE_SOURCES.yuanhai.quotes.list,
        also: SIX_RELATIVE_SOURCES.yuanhaiChild.quotes.star,
        countRule: SIX_RELATIVE_SOURCES.yuanhai.quotes.countByKill,
        url: SIX_RELATIVE_SOURCES.yuanhai.url,
      },
      {
        id: 'ziping-yang-yin',
        school: '子平真诠 · 阳干为男阴干为女（不问日主阴阳）',
        male: '阳干', female: '阴干',
        quote: SIX_RELATIVE_SOURCES.zipingWife.quotes.refuteMaleFemaleByGod,
        lookFirst: SIX_RELATIVE_SOURCES.zipingWife.quotes.lookHourBranchFirst,
        url: SIX_RELATIVE_SOURCES.zipingWife.url,
      },
    ],
    note: '沈氏原文直接反驳「官为女煞为男」，两家不可调和，本版照录两说，不取其一。'
      + '调用方须自行选定门派并声明，不得混用两家的男女子息判断。',
  };
}

/**
 * 按选定门派，就本盘列出六亲星的落点。
 * @param pillars 四柱
 * @param options {sex, childSchool:'yuanhai-guan-sha'|'ziping-yang-yin'}
 */
export function locateRelatives(pillars, { sex = 'male', childSchool = 'yuanhai-guan-sha', hiddenRule = DEFAULT_HIDDEN_RULE } = {}) {
  if (!pillars?.day?.stem) return { status: 'invalid_input', reason: '缺日柱。' };
  const dayStem = pillars.day.stem;
  const male = sex !== 'female';

  const stars = [];
  for (const key of KEYS) {
    const pillar = pillars[key];
    if (!pillar?.stem) continue;
    if (key === 'day') continue; // 日干为己身，不作他神论
    stars.push({
      palace: `${LABEL[key]}干`,
      position: `${LABEL[key]}柱`,
      stem: pillar.stem,
      tenGod: tenGod(dayStem, pillar.stem),
      exposed: true,
      level: null,
      isDaySeat: false,
    });
  }
  // 地支：本气、中气、余气中的藏干各自成星。原文论六亲并不限于透干，
  // 《渊海子平》〈论子息〉「八字有一杀一子」即以柱中藏杀计数，故藏干必须入列。
  for (const key of KEYS) {
    const pillar = pillars[key];
    if (!pillar?.branch) continue;
    const hidden = hiddenStems(pillar.branch, hiddenRule) ?? [];
    for (const item of hidden) {
      // hiddenStems 返回的是 {stem,level,...} 对象，不是字符串。
      stars.push({
        palace: `${LABEL[key]}支`,
        position: `${LABEL[key]}柱`,
        stem: item.stem,
        tenGod: tenGod(dayStem, item.stem),
        exposed: false,
        level: item.level,
        isDaySeat: key === 'day',
        note: key === 'day' ? (male ? '日支为妻宫。' : '日支为夫宫。') : null,
      });
    }
  }

  const visibleGods = stars.filter(item => item.tenGod).map(item => item.tenGod);
  const find = (...names) => stars.filter(item => names.includes(item.tenGod));

  const located = {
    母: find('正印'),
    父: find('偏财'),
    兄弟姊妹: find('比肩', '劫财'),
    妻: male ? find('正财') : [],
    夫: male ? [] : find('正官'),
    偏夫: male ? [] : find('七杀'),
  };

  if (childSchool === 'yuanhai-guan-sha') {
    located.子 = find('七杀');
    located.女 = find('正官');
  } else {
    // 沈氏：不问日主阴阳，木日总以庚为男辛为女。此处只能对甲乙日给出确定结论；
    // 其余日干须按其所属五行之阳干为男、阴干为女，本函数照此推。
    const element = STEM_ELEMENT[dayStem];
    const map = { 木: ['庚', '辛'], 火: ['壬', '癸'], 土: ['甲', '乙'], 金: ['丙', '丁'], 水: ['戊', '己'] };
    const [maleStem, femaleStem] = map[element];
    located.子 = stars.filter(item => item.stem === maleStem);
    located.女 = stars.filter(item => item.stem === femaleStem);
  }

  return {
    status: 'ok',
    dayMaster: dayStem,
    sex: male ? 'male' : 'female',
    childSchool,
    palace: palaceAssignment(),
    star: starAssignment(sex),
    visibleGods,
    stars,
    located,
    sources: [SIX_RELATIVE_SOURCES.zipingPalace, SIX_RELATIVE_SOURCES.zipingWife,
      SIX_RELATIVE_SOURCES.yuanhai, SIX_RELATIVE_SOURCES.yuanhaiChild],
    limitations: [
      '本函数只列「六亲星落在何柱、何干」，不判六亲吉凶。',
      '《渊海子平》以「剋」论六亲受损（如「印綬见财，剋母」），本函数未实现该层，须另建规则。',
      '同一神兼两亲（偏财兼父与妾）原文如此，本函数照录不调和。',
      '子息取法两派抵触，由 childSchool 参数选定，默认取《渊海子平》，调用方须显式声明。',
    ],
  };
}
