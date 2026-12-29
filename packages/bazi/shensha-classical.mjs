import { pillarAt, pillarPosition } from './sexagenary.mjs';
import calendar from './vendor/lunar-javascript-1.7.7.cjs';

const branches = '子丑寅卯辰巳午未申酉戌亥';
const stems = '甲乙丙丁戊己庚辛壬癸';
const volume3 = 'https://zh.wikisource.org/w/index.php?oldid=657369';
const volume5 = 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷05';
const volume6 = 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷06';
const seasonGroups = ['寅卯辰','巳午未','申酉戌','亥子丑'];
const trines = ['寅午戌','亥卯未','申子辰','巳酉丑'];
const rank = '寅卯巳午巳午申酉亥子';
const branchShift = (branch, steps) => branches[(branches.indexOf(branch) + steps + 12) % 12];
const find = (value, groups) => typeof value === 'string' && value.length === 1
  ? groups.findIndex(group => group.includes(value)) : -1;
const pair = pillar => pillar?.stem && pillar?.branch ? pillar.stem + pillar.branch : '';
export const naYinElement = pillar => calendar.LunarUtil.NAYIN[pair(pillar)]?.slice(-1);
export function fourVoidElement(pillar) {
  const index = pillarPosition(pillar?.stem,pillar?.branch);
  return index === null ? undefined : ['水',undefined,'金','水',undefined,'金'][Math.floor(index/10)];
}

export function extraClassicalShensha(pillars, sex) {
  const year = pillars.year ?? {};
  const month = pillars.month ?? {};
  const day = pillars.day ?? {};
  const season = find(month.branch, seasonGroups);
  const yearSeason = find(year.branch, seasonGroups);
  const yearTrine = find(year.branch, trines);
  const monthTrine = find(month.branch, trines);
  const yearStem = stems.indexOf(year.stem ?? '-');
  const dayStem = stems.indexOf(day.stem ?? '-');
  const monthIndex = branches.indexOf(month.branch ?? '-');
  const yearBranch = branches.indexOf(year.branch ?? '-');
  const forward = (sex === 'male' || sex === 'female') && yearStem >= 0
    ? (yearStem % 2 === 0) === (sex === 'male') : null;
  const sexBasis = forward === null ? '' : (forward ? '阳男阴女' : '阴男阳女');
  const hits = [];
  function add(name, anchor, basis, basisBranch, field, targets, description, only, volume = 3, variant) {
    if (!targets || !basisBranch) return;
    for (const [position, pillar] of Object.entries(pillars)) {
      if (!pillar || (only && position !== only)) continue;
      const value = field === 'pillar' ? pair(pillar) : pillar[field];
      if (!value || !targets.includes(value)) continue;
      hits.push({
        name, position, basis, basisBranch, targetBranch: value, targetField: field, description, variant,
        source: '《三命通会》卷' + ({3:'三',5:'五',6:'六'}[volume]) + '〈' + anchor + '〉',
        url: ({3:volume3,5:volume5,6:volume6}[volume]) + '#' + anchor,
      });
    }
  }
  const branchFromYear = (name, chapter, target, description) =>
    add(name, chapter, 'year', year.branch, 'branch', target, description);
  const dayOnly = (name, chapter, targets, description, volume = 3) =>
    add(name, chapter, 'dayPillar', pair(day), 'pillar', targets, description, 'day', volume);

  const luowang = {'戌':['天罗','亥'],'亥':['天罗','戌'],'辰':['地网','巳'],'巳':['地网','辰']}[year.branch];
  if (luowang) {
    branchFromYear(luowang[0]+'（支位候选）','論天羅地網',luowang[1],
      '本条只标原篇的年支与对方支位互见，原篇另外区分男女重轻和年命纳音是否适用。');
  }
  if (yearSeason >= 0) {
    branchFromYear('孤辰','論孤辰寡宿','巳申亥寅'[yearSeason],'按年支所属方，取该方末支顺进一位。原篇另有隔角、互换和连属诸说。');
    branchFromYear('寡宿','論孤辰寡宿','丑辰未戌'[yearSeason],'按年支所属方，取该方首支逆退一位。原篇另有异说。');
  }
  if (yearTrine >= 0) {
    branchFromYear('六厄','論六厄','酉午卯子'[yearTrine],'取年支三合局的死位。');
    branchFromYear('攀鞍','論驛馬','酉午卯子'[yearTrine],'取年支驿马顺行下一支。与六厄同位时，分别列出两个原文名目。');
    const specialPairs = [['癸巳','癸亥'],['壬寅','壬申'],['丁亥','丁巳'],['丙申','丙寅']][yearTrine];
    const spouseBranch = '巳寅亥申'[yearTrine];
    for (const [position, pillar] of Object.entries(pillars)) {
      const value = pair(pillar);
      if (!specialPairs.includes(value)) continue;
      add(pillar.branch === spouseBranch ? '真亡神' : '真劫煞','亡神十六般','year',year.branch,'pillar',value,
        '按原局年支三合组查附录列出的完整干支，分辨落在亡神位还是劫煞位。此处只标查法命中。',position);
    }
    const robbery = '亥申巳寅'[yearTrine];
    for (const [name, offset] of [['天煞（劫前）',2],['地煞（劫前）',5],['岁煞（劫前）',3],['刑煞（劫前）',7]]) {
      add(name,'亡神十六般','year',year.branch,'branch',branchShift(robbery,offset),
        '由原局年支定劫煞在'+robbery+'，再按卷三附录顺数 '+offset+' 支。当其他起例有同名神煞时分开查。');
    }
  }
  if (yearBranch >= 0) {
    branchFromYear('暗金的煞','論暗金的煞',['巳','丑','酉'][yearBranch % 3],'按年支四仲、四孟、四季查巳、酉、丑。原篇另提以月取的择日红煞。');
    if (forward !== null) {
      const step = forward ? 1 : -1;
      branchFromYear('元辰','論元辰',branchShift(year.branch,6+step),'按年干阴阳及性别取对冲位，再顺进或逆退一支。当前为' + sexBasis + '。');
      branchFromYear('勾煞','論勾絞',branchShift(year.branch,3*step),'按年支前后三辰查。当前为' + sexBasis + '。');
      branchFromYear('绞煞','論勾絞',branchShift(year.branch,-3*step),'按年支前后三辰查。当前为' + sexBasis + '。');
    }
  }
  const yearElement = naYinElement(year);
  const academicRanks = { 木:'亥寅',火:'寅巳',土:'申亥',金:'巳申',水:'申亥' }[yearElement];
  if (academicRanks) {
    for (const [position, pillar] of Object.entries(pillars)) {
      if (position === 'year' || !pillar || naYinElement(pillar) !== yearElement) continue;
      const rankIndex = academicRanks.indexOf(pillar.branch);
      if (rankIndex < 0) continue;
      add(rankIndex === 0 ? '学堂（纳音法）' : '词馆（纳音法）','論學堂詞館',
        'yearPillar',pair(year),'pillar',pair(pillar),
        '以年柱纳音五行为起点，候选柱须纳音同类并坐长生或临官位。刑冲、空亡与会禄等附加取法另查。',position);
    }
  }
  if (yearStem >= 0) {
    add('太极贵（年干法）','論太極貴','yearStem',year.stem,'branch',['子午','卯酉','辰戌丑未','寅亥','申巳'][Math.floor(yearStem/2)],
      '按年干取本篇对应地支。戊己取所列四库支，本项只标支位。');
    add('金舆','論金轝','yearStem',year.stem,'branch',branchShift(rank[yearStem],2),
      '采用年干禄位顺行二辰法。原篇同时记有按驿马另取的异说。');
    add('文昌贵（古歌）','論太極貴','yearStem',year.stem,'branch','巳亥戌辰申午寅未卯丑'[yearStem],
      '依本篇文昌贵古歌按年干查。与现代另见的日干文昌表分开。',null,3,'三命通会古歌');
  }
  if (yearSeason >= 0) {
    add('旌钺煞（四方法）','論天月徳','year',year.branch,'pillar',['癸酉','癸卯','戊子','戊午'][yearSeason],
      '按年支所属四方核整柱。与同篇三合取时法分开。');
  }
  if (yearTrine >= 0) {
    add('三公煞','論天月徳','year',year.branch,'pillar',['壬子','辛酉','乙卯','丙午'][yearTrine],
      '按年支三合分组查原篇所列整柱。');
  }
  if (yearStem >= 0) {
    add('岁干德','論天月徳','yearStem',year.stem,'stem','甲庚丙壬戊'[yearStem%5],
      '甲己取甲、乙庚取庚、丙辛取丙、丁壬取壬、戊癸寄戊。此处取岁干口径。');
  }
  const monthStemIndex = stems.indexOf(month.stem ?? '-');
  if (monthStemIndex >= 0) {
    add('月干德','論天月徳','monthStem',month.stem,'stem','甲庚丙壬戊'[monthStemIndex%5],
      '同岁干德分组，但由月干起查；与按月支的月德分别列出。');
  }
  if (dayStem >= 0) {
    const blade = { 甲:'卯', 丙:'午', 庚:'酉', 壬:'子' }[day.stem];
    if (blade) add('飞刃','論羊刃','dayStem',day.stem,'branch',branchShift(blade,6),'现用四阳干羊刃对冲位。阴干与戊己取法另编。');
    add('截路空亡','論空亡','dayStem',day.stem,'branch',['申酉','午未','辰巳','寅卯','戌亥'][dayStem%5],
      '按日干起查，只查时支。与各柱旬空不同。','hour');
  }
  if (dayStem >= 0) {
    const foodStemIndex = (dayStem+2)%10;
    const foodStem = stems[foodStemIndex];
    const foodRank = rank[foodStemIndex];
    if (Object.values(pillars).some(pillar => pillar?.stem === foodStem)) {
      for (const [position, pillar] of Object.entries(pillars)) {
        if (pillar?.branch !== foodRank) continue;
        hits.push({
          name:'天厨禄（干支全见）', position, basis:'dayStem', basisBranch:day.stem,
          targetBranch:foodRank, targetField:'branch',
          description:'以日干取食神，须原局同时透食神干 '+foodStem+' 和见其禄支 '+foodRank+'，仅见一字不标。',
          source:'《三命通会》卷五〈论食神〉天厨禄条',
          url:'https://ctext.org/wiki.pl?chapter=864968&if=gb',
        });
      }
    }
  }
  if (yearTrine >= 0 && yearStem >= 0) {
    const robbery = '亥申巳寅'[yearTrine];
    for (const [position, pillar] of Object.entries(pillars)) {
      if (!pillar?.stem || pillar.branch !== robbery) continue;
      const god = calendar.LunarUtil.SHI_SHEN[year.stem+pillar.stem];
      const names = {正财:'劫头见财（原例口径）',正官:'劫头见鬼（原例口径）'};
      if (!names[god]) continue;
      add(names[god],'亡神十六般','yearPillar',pair(year),'pillar',pair(pillar),
        '先用年支查劫煞，再以年干核命中柱的天干十神。当前按原文例子，将'+god+' 单列；近似组合和吉凶另论。',position);
    }
  }
  if (['戊午','丙午','壬子'].includes(pair(day))) {
    hits.push({
      name:'日刃（三日法）',position:'day',basis:'dayPillar',basisBranch:pair(day),
      targetBranch:pair(day),targetField:'pillar',
      source:'《渊海子平》〈论日刃〉',url:'https://zh.wikisource.org/w/index.php?oldid=2593607#论日刃',
      description:'《渊海子平》在此篇列戊午、丙午、壬子，只核本命日柱。这一日刃口径与按日干查阳刃支位分列。',
    });
  }
  if (monthIndex >= 0) {
    const virtueStem = [null,'庚','丁',null,'壬','辛',null,'甲','癸',null,'丙','乙'];
    const target = virtueStem[monthIndex];
    if (target && day.stem === target) {
      hits.push({
        name:'天德（干位日见）', position:'day', basis:'monthBranch', basisBranch:month.branch,
        targetBranch:target, targetField:'stem',
        description:'参《新命理探原》引古歌，以月建起查，当日天干命中。卯、午、酉、子四卦月不纳入此口径。',
        source:'袁树珊《新命理探原》卷四〈神煞·天德〉',
        url:'https://commons.wikimedia.org/wiki/File:NCL-000002203_新命理探原.pdf',
      });
    }
    const xieji05 = 'https://zh.wikisource.org/w/index.php?oldid=787341';
    const virtuePartner = [null,'乙','壬',null,'丁','丙',null,'己','戊',null,'辛','庚'][monthIndex];
    if (virtuePartner && day.stem === virtuePartner) {
      hits.push({
        name:'天德合（历例干位）',position:'day',basis:'monthBranch',basisBranch:month.branch,
        targetBranch:virtuePartner,targetField:'stem',variant:'《历例》八个月的干位法',
        source:'《钦定协纪辨方书》卷五〈天德合〉',url:xieji05+'#天徳合',
        description:'按《历例》核当日天干。四仲月的四维方向另列，不作为日干命中。',
      });
    }
    const fourCorner = {卯:['申','未'],午:['亥','戌'],酉:['寅','丑'],子:['巳','辰']}[month.branch];
    if (fourCorner?.includes(day.branch)) {
      const variantIndex = fourCorner.indexOf(day.branch);
      const variant = variantIndex === 0 ? '邻支说' : '墓位说';
      hits.push({
        name:'天德四维（日支'+variant+'）',position:'day',basis:'monthBranch',basisBranch:month.branch,
        targetBranch:day.branch,targetField:'branch',variant:'《蠡海集》四维候选·'+variant,
        source:'《钦定协纪辨方书》卷五〈天道天德〉引《蠡海集》',url:xieji05,
        description:'按四仲月核日支。原书转引两种取法，并辨析直接用地支的争议；只标这一说的支位命中，与干位天德、方位取法分列。',
      });
    }
    add('月厌','論天月徳','monthBranch',month.branch,'branch',branchShift('戌',-((monthIndex+10)%12)),
      '按月支取位，寅月起戌，逐月逆行。');
  }
  if (monthTrine >= 0) {
    for (const position of ['day','hour']) {
      add('旌德煞','論天月徳','monthBranch',month.branch,'stem','丙甲壬庚'[monthTrine],
        '以月支三合取指定天干，仅查日时。', position);
    }
    add('旌钺煞（三合法）','論天月徳','monthBranch',month.branch,'branch','寅亥申巳'[monthTrine],
      '以月支三合取指定时支，只看时柱。本篇另有按年支所属四方查整柱一法。','hour');
    add('月煞','論天月徳','monthBranch',month.branch,'branch','丑戌未辰'[monthTrine],
      '按月支所属三合组取相应月煞位。');
    const branchesOfVirtue = ['丙丁','甲乙','壬癸戊己','庚辛'][monthTrine];
    const stemsOfRefinement = ['戊癸','丁壬','丙辛甲己','乙庚'][monthTrine];
    add('德秀·德干','論徳秀','monthBranch',month.branch,'stem',branchesOfVirtue,'仅标原书各组所列德干的透出位置。');
    add('德秀·秀干','論徳秀','monthBranch',month.branch,'stem',stemsOfRefinement,'仅标原书各组所列秀干的透出位置，冲克等条件另议。');
  }
  if (season >= 0) {
    add('天喜神（四季法）','論天月徳','monthBranch',month.branch,'branch','戌丑辰未'[season],
      '按月支所属四季查天喜神。与年支红鸾天喜表分开。');
    dayOnly('四废日（正文）','論十惡大敗',['庚申','壬子','甲寅','丙午'][season],
      '按月支定四季，日柱命中正文所列项。');
    dayOnly('四废日（三历会同补列）','論十惡大敗',['辛酉','癸亥','乙卯','丁未'][season],
      '按月支定四季，日柱命中篇中转录的补列项。');
    dayOnly('天地转日','論十惡大敗',[['乙卯','辛卯'],['丙午','戊午'],['辛酉','癸酉'],['壬子','丙子']][season],
      '按月支定四季核原文所列日柱。');
  }
  if (yearStem >= 0) {
    const fortuneBranches = ['寅子','丑','寅子','亥','申','未','午','巳','辰','丑'][yearStem];
    const fortunePillars = [...fortuneBranches].map(branch => year.stem + branch);
    const officerBranches = '酉申子亥卯寅午巳午巳';
    const wuxingUrl = 'https://zh.wikisource.org/w/index.php?oldid=10494296';
    for (const [position, pillar] of Object.entries(pillars)) {
      if (!pillar || position === 'year') continue;
      if (fortunePillars.includes(pair(pillar))) hits.push({
        name:'福星贵（阎东叟整柱法）', position, basis:'yearStem', basisBranch:year.stem,
        targetBranch:pair(pillar), targetField:'pillar',
        description:'此取《五行精纪》所引阎东叟列举的同年干整柱。前面的歌诀另列乙癸见卯等，应与本法并读。',
        variant:'《五行精纪》阎东叟逐柱例', source:'《五行精纪》第十三卷〈福星贵〉',
        url:wuxingUrl+'#福星貴',
      });
      if (pillar.branch === officerBranches[yearStem]) hits.push({
        name:'天官贵（阴官贵歌）', position, basis:'yearStem', basisBranch:year.stem,
        targetBranch:pillar.branch, targetField:'branch',
        description:'按《五行精纪》卷十三阴官贵古歌，以年干起查。原文还列官遁等方法，此项仅用歌诀对照。',
        variant:'《五行精纪》支位歌诀', source:'《五行精纪》第十三卷〈阴官贵〉',
        url:wuxingUrl+'#陰官貴',
      });
    }
  }
  const missedElement = fourVoidElement(year);
  if (missedElement) {
    for (const [position, pillar] of Object.entries(pillars)) {
      if (!pillar || position === 'year' || naYinElement(pillar) !== missedElement) continue;
      add('四大空亡（生年纳音法）','論空亡','yearPillar',pair(year),'pillar',pair(pillar),
        '按生年所属旬定缺项：甲子、甲午旬缺水；甲寅、甲申旬缺金。此柱纳音为'+missedElement+'。与按日柱查地支的旬空分开。',position);
    }
  }
  const mismatchDays = ['丙子','丁丑','戊寅','辛卯','壬辰','癸巳','丙午','丁未','戊申','辛酉','壬戌','癸亥'];
  for (const position of ['day','hour']) {
    const value = pair(pillars[position]);
    if (!mismatchDays.includes(value)) continue;
    const isDay = position === 'day';
    hits.push({
      name:'阴错阳差（'+(isDay?'日辰':'时柱')+'法）',position,basis:isDay?'dayPillar':'hourPillar',basisBranch:value,
      targetBranch:value,targetField:'pillar',
      description:'限'+(isDay?'日柱':'时柱')+'对照古籍列举的十二干支。日辰与时柱分别注明版本；命中仅标原书名目。',
      source:isDay?'《三命通会》卷十「明六干生子」日辰注':'《渊海子平》〈论命细法〉',
      url:isDay?'https://zh.wikisource.org/w/index.php?oldid=761703':'https://zh.wikisource.org/w/index.php?oldid=2593607#论命细法',
    });
  }
  const dayIndex = pillarPosition(day.stem,day.branch);
  if (dayIndex !== null) {
    const xunStart = Math.floor(dayIndex/10)*10;
    const voids = pillarAt(xunStart+10).branch + pillarAt(xunStart+11).branch;
    add('日旬空','論空亡','dayPillar',pair(day),'branch',voids,'从日柱所属旬推其未配两支。区别于盘面各柱独立计算的自旬空亡。');
    if (voids.includes(rank[dayStem])) dayOnly('十恶大败（禄入旬空）','論十惡大敗',pair(day),
      '取本篇基本定义：日干禄位落本日之旬空。此法得己丑；本篇录文一处作乙丑，其余年、月附加异说另存。');
  }
  for (const [name, chapter, targets] of [
    ['魁罡日','魁罡',['庚辰','壬辰','戊戌','庚戌']],
    ['日贵候选','日貴',['丁酉','丁亥','癸巳','癸卯']],
    ['日德候选','日德',['甲寅','丙辰','戊辰','庚辰','壬戌']],
  ]) { dayOnly(name,chapter,targets,'只核该篇明确列出的日柱，格局及其附加条件另查。',6); }
  if ('甲己'.includes(day.stem ?? '-')) {
    add('金神候选','金神','dayStem',day.stem,'pillar',['癸酉','己巳','乙丑'],
      '按卷六甲、己日见三组时柱查候选，成格仍看月令及原文另列条件。','hour',6);
  }
  const flagPairs = {
    甲寅:'己亥',丙寅:'辛亥',戊寅:'癸亥',庚寅:'乙亥',壬寅:'丁亥',
    甲申:'己巳',丙申:'辛巳',戊申:'癸巳',庚申:'乙巳',壬申:'丁巳',
  };
  const flagTarget = flagPairs[pair(year)];
  if (flagTarget) {
    add('旌旗煞（劫煞相合）','亡神十六般','yearPillar',pair(year),'pillar',flagTarget,
      '按原篇十组年柱、目标干支的列举对照，命中位置限定在日柱。','day');
    add('英雄煞（劫煞相合）','亡神十六般','yearPillar',pair(year),'pillar',flagTarget,
      '按原篇十组年柱、目标干支的列举对照，命中位置限定在时柱。','hour');
  }
  if (yearBranch >= 0) {
    const red = branchShift('卯', -yearBranch);
    const joy = branchShift(red, 6);
    const chineseSource = '《神峰通考》卷二红鸾天喜起例';
    const redUrl = 'https://upload.wikimedia.org/wikipedia/commons/d/d1/NLC511-027032013020556-10361_神峯通考_第2卷.pdf#page=14';
    for (const [name,target] of [['红鸾（年支法）',red],['天喜（红鸾对冲法）',joy]]) {
      for (const [position,pillar] of Object.entries(pillars)) {
        if (pillar?.branch !== target) continue;
        hits.push({name,position,basis:'year',basisBranch:year.branch,targetBranch:target,targetField:'branch',
          variant:'年支起例，红鸾与天喜对冲',source:chineseSource,url:redUrl,
          description:'子起卯，按原局年支逆行定红鸾；天喜取红鸾的对冲支。当前年支 '+year.branch+'，红鸾 '+red+'，天喜 '+joy+'。与四季天喜、择日成日天喜及红鸾天印分列。'});
      }
    }
  }
  if (yearStem >= 0) {
    const imprint = branchShift(rank[yearStem],8);
    for (const [position,pillar] of Object.entries(pillars)) {
      if (pillar?.branch !== imprint) continue;
      hits.push({
        name:'国印（年干星宗参照）',position,basis:'yearStem',basisBranch:year.stem,
        targetBranch:imprint,targetField:'branch',variant:'年干禄位起第一，顺数第九',
        source:'《张果星宗》〈禄勋、阳刃、唐符、国印〉',
        url:'https://fortunetellerhk.com/verify/zhangguo-xingzong-01-194?engine=astrology',
        description:'以年干禄位 '+rank[yearStem]+' 为第一位，顺数第九为国印 '+imprint+'。这里把星宗起位用于四柱地支对照；按日干起查的今用口径另列。',
      });
    }
  }
  if (dayStem >= 0) {
    const imprint = branchShift(rank[dayStem],8);
    for (const [position,pillar] of Object.entries(pillars)) {
      if (pillar?.branch !== imprint) continue;
      hits.push({
        name:'国印贵人（日干今用法）',position,basis:'dayStem',basisBranch:day.stem,
        targetBranch:imprint,targetField:'branch',variant:'近现代四柱按日干起查',
        source:'《四柱预测讲义》国印贵人条',url:'https://files.yijingyixue.com/documents/BZP001_cd50f01b5c.pdf#page=46',
        description:'以日干查国印支。所用地支对照与禄位顺行八支相同；此处是现代实务口径，星宗年干起位另列。',
      });
    }
  }
  const modernSpiritDays = ['甲辰','乙亥','丙辰','丁酉','戊午','庚寅','庚戌','辛亥','壬寅','癸未'];
  if (modernSpiritDays.includes(pair(day))) hits.push({
    name:'十灵日（近现代通行表）',position:'day',basis:'dayPillar',basisBranch:pair(day),
    targetBranch:pair(day),targetField:'pillar',variant:'近现代日柱对照；古籍原始出处未核',
    source:'陆致极《八字命理动态分析教程》日柱表',
    url:'https://www.vr-d.com/pdf-file/命理/八字命理动态分析教程-陆致极.pdf#page=294',
    description:'只查日柱，通行表列甲辰、乙亥、丙辰、丁酉、戊午、庚寅、庚戌、辛亥、壬寅、癸未。命中标的是表中名目。',
  });
  for (const [name, pairs, allowedPositions, description] of [
    ['孤鸾（卷三列日）',['乙巳','丁巳','辛亥','戊申','甲寅','丙午','戊午','壬子'],['day'],
      '按《三命通会》卷三明列的八组日柱核对。卷十二另举甲寅、丁巳、戊申、辛亥等日对读。'],
    ['九丑（卷三列柱）',['壬子','壬午','戊子','戊午','己酉','己卯','乙酉','乙卯','辛酉','辛卯'],['day'],
      '此处限定日柱。虽然名为九丑，当前采用的卷三录文实际列了十组干支；《五行精纪》另引己酉单例。'],
    ['八专（卷三列柱）',['甲寅','乙卯','己未','丁未','庚申','辛酉','戊戌','癸丑'],['day','hour'],
      '按卷三列举的八组查日、时两处，各自单列。另有格局章取同类日柱的口径。'],
  ]) {
    for (const position of allowedPositions) {
      const value = pair(pillars[position]);
      if (!pairs.includes(value)) continue;
      const nameForSource = name.startsWith('孤鸾') ? '孤鸞寡鵠煞' : '淫慾妨害煞';
      hits.push({name,position,basis:position === 'day' ? 'dayPillar' : 'hourPillar',
        basisBranch:value,targetBranch:value,targetField:'pillar', description,
        variant:'卷三干支列案',source:'《三命通会》卷三「'+nameForSource+'」',url:volume3});
    }
  }
  const imprintHour = {丙:'戊戌',辛:'癸丑',壬:'甲辰',乙:'丁未'}[day.stem];
  if (imprintHour && pair(pillars.hour) === imprintHour) {
    add('红鸾天印（日时格）','紅鸞天印','dayStem',day.stem,'pillar',imprintHour,
      '按原篇指定日干与时柱成对核对。年支起的红鸾是另一个条目。','hour',5);
  }

  const sequence = ['year','month','day','hour'];
  for (const [offset, sequenceName] of [[0,'年月日'],[1,'月日时']]) {
    const window = sequence.slice(offset,offset+3);
    const value = window.map(key => pillars[key]?.stem ?? '-').join('');
    if (!['乙丙丁','甲戊庚'].includes(value)) continue;
    add('三奇（顺布）','論三奇','stemSequence',sequenceName,'stem',value[2],
      '仅标 '+sequenceName+' 三干相邻顺布 '+value+'；名称归属、昼夜、得地及辛壬癸另有异说。',window[2]);
  }
  return hits;
}
